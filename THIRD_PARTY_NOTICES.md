# Third-party software

The package contains these open-source libraries (unchanged, from npm):

| Library | License | Purpose |
|---|---|---|
| [hap-nodejs](https://github.com/homebridge/HAP-NodeJS) | Apache-2.0 | HomeKit Accessory Protocol (the bridge) |
| [@homebridge/ciao](https://github.com/homebridge/ciao) | MIT | Bonjour / mDNS announcement |
| [@unfoldedcircle/integration-api](https://github.com/unfoldedcircle/integration-node-library) | Apache-2.0 | Integration API of the Unfolded Circle remote |
| [ws](https://github.com/websockets/ws) | MIT | WebSocket |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | MIT | QR code for pairing |

and their dependencies (see `node_modules/*/LICENSE` in the package).

**Tests only (not in the package):** [hap-controller](https://github.com/Apollon77/hap-controller-node) (MPL-2.0) acts
as an iPhone in `npm test`. It is a dev dependency, installed only for testing and never shipped.

"Apple", "Apple Home", "HomeKit" and "Siri" are trademarks of Apple Inc. This project is not made, certified or supported
by Apple or Unfolded Circle.
