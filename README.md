# Shop Scanner: Arabic RTL barcode scanner (demo)

An Arabic (RTL) shop barcode scanner that links barcodes to products, built as a demo project. **Demo only. Not client work.**

Live demo: https://shop-scanner-app.pages.dev/

## How to open it

No build step, no framework. Open `index.html` in a browser, or serve the folder with any static server. Camera scanning needs HTTPS or localhost.

## What's inside

- `index.html`: camera panel, result card, sample barcodes
- `app.js`: scan handling and product lookup
- `data.js`: product data
- `ean.js`, `style.css`
- `vendor/`: zxing-wasm barcode reader (see `vendor/ZXING-WASM-LICENSE`)
- `critique.md`: self-critique notes from the build

## What's mocked

- Products and barcodes are sample data. Nothing is stored or sent anywhere.

## Hosting

Static files on Cloudflare Pages.
