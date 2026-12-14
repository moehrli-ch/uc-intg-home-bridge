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

**Two of them ship no licence file of their own.** Their notices are therefore given here:

| Library | License | Copyright |
|---|---|---|
| [node-persist](https://github.com/simonlast/node-persist) | MIT | Simon Last, Ben Monro, Aziz Khoury |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | MIT | Kazuhiko Arase |

Their MIT licence text in full, as it applies to those two libraries:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
> documentation files (the "Software"), to deal in the Software without restriction, including without limitation
> the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
> to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of
> the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
> THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
> CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
> IN THE SOFTWARE.

Every other library carries its own licence file in `node_modules/<name>/` inside the package – `sax` under the
Blue Oak Model License 1.0.0, the rest under MIT, Apache-2.0, BSD-3-Clause, 0BSD or the Unlicense.

**Tests only (not in the package):** [hap-controller](https://github.com/Apollon77/hap-controller-node) (MPL-2.0) acts
as an iPhone in `npm test`. It is a dev dependency, installed only for testing and never shipped.

"Apple", "Apple Home", "HomeKit" and "Siri" are trademarks of Apple Inc. "Swisscom" and "blue TV" are trademarks of
Swisscom (Schweiz) AG. All are used descriptively only. This project is not made, certified or supported by Apple,
Unfolded Circle or Swisscom.
