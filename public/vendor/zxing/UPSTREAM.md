# ZXing reader

PackDiary bundles the reader-only IIFE and matching WebAssembly binary from
[zxing-wasm 3.1.9](https://www.npmjs.com/package/zxing-wasm/v/3.1.9). They are
copied from `dist/iife/reader/index.js` and `dist/reader/zxing_reader.wasm`.
The app loads both from the local server.

- [zxing-wasm license](LICENSE)
- [ZXing-C++ source at the bundled revision](https://github.com/zxing-cpp/zxing-cpp/tree/16f1d281f280700abb73ea14b16f6af197a98a09)
- [Apache 2.0 license](LICENSE-Apache-2.0.txt)
- [Additional upstream notices](https://github.com/Sec-ant/zxing-wasm#license)
