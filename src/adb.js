"use strict";
/**
 * Minimaler ADB-Client über TCP (Port 5555), ohne adb-Programm.
 *
 * Protokoll: https://android.googlesource.com/platform/packages/modules/adb/+/refs/heads/main/protocol.txt
 * Nachricht = 24-Byte-Kopf (command, arg0, arg1, data_length, data_crc, magic) + Daten.
 * Anmeldung: Box schickt AUTH-Token → wir signieren es mit unserem RSA-Schlüssel.
 * Kennt die Box den Schlüssel noch nicht, schicken wir den öffentlichen Schlüssel;
 * dann erscheint am TV "USB-Debugging zulassen?".
 */
const net = require("net");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");

const CMD = { CNXN: 0x4e584e43, AUTH: 0x48545541, OPEN: 0x4e45504f, OKAY: 0x59414b4f, CLSE: 0x45534c43, WRTE: 0x45545257 };
const A_VERSION = 0x01000001;
const MAX_DATA = 256 * 1024;
const AUTH_TOKEN = 1, AUTH_SIGNATURE = 2, AUTH_RSAPUBLICKEY = 3;
// ASN.1 DigestInfo-Präfix für SHA-1: ADB signiert das 20-Byte-Token, als wäre es ein SHA-1-Hash.
const SHA1_PREFIX = Buffer.from("3021300906052b0e03021a05000414", "hex");

function packet(cmd, arg0, arg1, data = Buffer.alloc(0)) {
  const h = Buffer.alloc(24);
  let sum = 0;
  for (const b of data) sum = (sum + b) >>> 0;
  h.writeUInt32LE(cmd, 0);
  h.writeUInt32LE(arg0 >>> 0, 4);
  h.writeUInt32LE(arg1 >>> 0, 8);
  h.writeUInt32LE(data.length, 12);
  h.writeUInt32LE(sum, 16);
  h.writeUInt32LE((cmd ^ 0xffffffff) >>> 0, 20);
  return Buffer.concat([h, data]);
}

/** Lädt oder erzeugt den RSA-Schlüssel des Plugins (im beschreibbaren Konfig-Ordner). */
function loadKey(dir) {
  const file = path.join(dir, "adbkey.pem");
  // Persönlicher Schlüssel im Paket (nur private Builds): bleibt bei Neuinstallation gleich →
  // keine erneute Freigabe am TV. Öffentliche Pakete enthalten keinen und erzeugen einen eigenen.
  const bundled = path.join(__dirname, "..", "assets", "adbkey.pem");
  if (!fs.existsSync(file) && fs.existsSync(bundled)) {
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(bundled, file);
  }
  if (!fs.existsSync(file)) {
    const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048, publicExponent: 65537 });
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, privateKey.export({ type: "pkcs1", format: "pem" }), { mode: 0o600 });
  }
  return crypto.createPrivateKey(fs.readFileSync(file));
}

/** Öffentlicher Schlüssel im Android-Format (mincrypt RSAPublicKey, base64) + Name. */
function androidPublicKey(privateKey, name) {
  const jwk = privateKey.export({ format: "jwk" });
  const nBuf = Buffer.from(jwk.n, "base64url");
  const n = BigInt("0x" + nBuf.toString("hex"));
  const words = nBuf.length / 4; // 64 bei 2048 Bit
  const out = Buffer.alloc(4 + 4 + words * 4 * 2 + 4);
  const mod32 = 1n << 32n;
  const n0 = n % mod32;
  // n0inv = -1 / n[0] mod 2^32
  let inv = 1n;
  for (let i = 0; i < 32; i++) inv = (inv * (2n - n0 * inv)) % mod32;
  const n0inv = (mod32 - inv) % mod32;
  const rr = (1n << BigInt(words * 32 * 2)) % n;
  let o = 0;
  out.writeUInt32LE(words, o); o += 4;
  out.writeUInt32LE(Number(n0inv), o); o += 4;
  let t = n;
  for (let i = 0; i < words; i++) { out.writeUInt32LE(Number(t % mod32), o); o += 4; t >>= 32n; }
  t = rr;
  for (let i = 0; i < words; i++) { out.writeUInt32LE(Number(t % mod32), o); o += 4; t >>= 32n; }
  out.writeUInt32LE(Number(BigInt("0x" + Buffer.from(jwk.e, "base64url").toString("hex"))), o);
  return Buffer.from(out.toString("base64") + " " + name + "\0");
}

class AdbConnection extends EventEmitter {
  /**
   * @param {object} opts host, port, keyDir, keyName
   * Events: "close", "auth-pending" (Box zeigt Zulassen-Dialog)
   */
  constructor({ host, port = 5555, keyDir, keyName = "remote3@bluetv" }) {
    super();
    this.host = host;
    this.port = port;
    this.key = loadKey(keyDir);
    this.keyName = keyName;
    this.sock = null;
    this.buf = Buffer.alloc(0);
    this.streams = new Map();
    this.nextId = 1;
    this.connected = false;
    this.maxData = MAX_DATA;
  }

  /** Verbindet und meldet an. timeoutMs gilt inkl. Warten auf "Zulassen" am TV. */
  connect(timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      let sentSig = false, sentKey = false, done = false;
      const finish = (err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this.off("_packet", onPacket);
        if (err) { this.close(); reject(err); } else resolve();
      };
      const timer = setTimeout(() => finish(new Error(sentKey ? "AUTH_TIMEOUT" : "TIMEOUT")), timeoutMs);
      const onPacket = (p) => {
        if (p.cmd === CMD.CNXN) {
          this.connected = true;
          this.maxData = Math.min(p.arg1 || MAX_DATA, MAX_DATA);
          finish();
        } else if (p.cmd === CMD.AUTH && p.arg0 === AUTH_TOKEN) {
          if (!sentSig) {
            sentSig = true;
            const sig = crypto.privateEncrypt(
              { key: this.key, padding: crypto.constants.RSA_PKCS1_PADDING },
              Buffer.concat([SHA1_PREFIX, p.data]));
            this.#send(packet(CMD.AUTH, AUTH_SIGNATURE, 0, sig));
          } else if (!sentKey) {
            sentKey = true;
            this.emit("auth-pending");
            this.#send(packet(CMD.AUTH, AUTH_RSAPUBLICKEY, 0, androidPublicKey(this.key, this.keyName)));
          }
        }
      };
      this.on("_packet", onPacket);
      this.sock = net.createConnection({ host: this.host, port: this.port });
      this.sock.setNoDelay(true);
      this.sock.setKeepAlive(true, 30000);
      this.sock.on("connect", () => this.#send(packet(CMD.CNXN, A_VERSION, MAX_DATA, Buffer.from("host::\0"))));
      this.sock.on("data", (d) => this.#onData(d));
      this.sock.on("error", (e) => { if (!done) finish(e); });
      this.sock.on("close", () => {
        const was = this.connected;
        this.connected = false;
        for (const s of this.streams.values()) s.emit("close");
        this.streams.clear();
        if (!done) finish(new Error("CLOSED"));
        if (was) this.emit("close");
      });
    });
  }

  close() {
    if (this.sock) this.sock.destroy();
    this.sock = null;
  }

  #send(buf) {
    if (this.sock && !this.sock.destroyed) this.sock.write(buf);
  }

  #onData(d) {
    this.buf = Buffer.concat([this.buf, d]);
    while (this.buf.length >= 24) {
      const len = this.buf.readUInt32LE(12);
      if (this.buf.length < 24 + len) break;
      const p = {
        cmd: this.buf.readUInt32LE(0),
        arg0: this.buf.readUInt32LE(4),
        arg1: this.buf.readUInt32LE(8),
        data: this.buf.subarray(24, 24 + len),
      };
      this.buf = this.buf.subarray(24 + len);
      this.emit("_packet", p);
      this.#route(p);
    }
  }

  #route(p) {
    const s = this.streams.get(p.arg1);
    if (!s) return;
    if (p.cmd === CMD.OKAY) {
      if (!s.remoteId) { s.remoteId = p.arg0; s.emit("open"); }
      else { s.canWrite = true; s.flush(); } // Box hat letzte Schreib-Nachricht bestätigt
    } else if (p.cmd === CMD.WRTE) {
      this.#send(packet(CMD.OKAY, s.localId, s.remoteId));
      s.emit("data", Buffer.from(p.data));
    } else if (p.cmd === CMD.CLSE) {
      this.#send(packet(CMD.CLSE, s.localId, s.remoteId));
      this.streams.delete(s.localId);
      s.emit("close");
    }
  }

  /** Öffnet einen Stream ("shell:…"). Gibt EventEmitter mit data/close/open zurück. */
  open(service) {
    if (!this.connected) throw new Error("NOT_CONNECTED");
    const s = new EventEmitter();
    s.localId = this.nextId++;
    s.remoteId = 0;
    // Schreiben (stdin des Befehls): ADB erlaubt erst die nächste Nachricht, wenn die vorige bestätigt ist
    const queue = [];
    s.canWrite = false;
    s.on("open", () => { s.canWrite = true; s.flush(); });
    s.flush = () => {
      if (!s.canWrite || !queue.length || !s.remoteId) return;
      s.canWrite = false;
      this.#send(packet(CMD.WRTE, s.localId, s.remoteId, queue.shift()));
    };
    s.write = (data) => {
      const b = Buffer.from(data);
      for (let i = 0; i < b.length; i += this.maxData) queue.push(b.subarray(i, i + this.maxData));
      s.flush();
    };
    s.close = () => {
      if (this.streams.has(s.localId)) {
        this.#send(packet(CMD.CLSE, s.localId, s.remoteId));
        this.streams.delete(s.localId);
        s.emit("close");
      }
    };
    this.streams.set(s.localId, s);
    this.#send(packet(CMD.OPEN, s.localId, 0, Buffer.from(service + "\0")));
    return s;
  }

  /** Führt einen Shell-Befehl aus und liefert die komplette Ausgabe. */
  shell(cmd, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      let s;
      try { s = this.open("shell:" + cmd); } catch (e) { reject(e); return; }
      const chunks = [];
      const timer = setTimeout(() => { s.close(); reject(new Error("SHELL_TIMEOUT: " + cmd)); }, timeoutMs);
      s.on("data", (d) => chunks.push(d));
      s.on("close", () => { clearTimeout(timer); resolve(Buffer.concat(chunks).toString("utf8")); });
    });
  }

  /** Startet einen Dauer-Befehl (z. B. logcat) und ruft onLine für jede Zeile auf. */
  stream(cmd, onLine) {
    const s = this.open("shell:" + cmd);
    let rest = "";
    s.on("data", (d) => {
      rest += d.toString("utf8");
      const lines = rest.split("\n");
      rest = lines.pop();
      for (const l of lines) onLine(l.replace(/\r$/, ""));
    });
    return s;
  }
}

module.exports = { AdbConnection };
