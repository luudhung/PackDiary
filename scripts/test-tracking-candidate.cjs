const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const worker = fs.readFileSync(path.join(__dirname, '../public/scanner-worker.js'), 'utf8');
const context = vm.createContext({
    importScripts() {},
    self: { postMessage() {} },
    ZXingWASM: { prepareZXingModule: () => Promise.resolve() }
});
vm.runInContext(worker, context);
const match = (text, format = 'Code128', contentType = 'Text') =>
    context.trackingCandidate({ text, format, contentType })?.code ?? null;
assert.equal(match('42001234\x1d9400000000000000000001'), '9400000000000000000001');
assert.equal(match('1Z 071 5X1 01 9064 7079'), '1Z0715X10190647079');
assert.equal(match('[)>\x1e01\x1dUSA\x1d1Z0715X10190647079\x1e', 'MaxiCode'), '1Z0715X10190647079');
assert.equal(match('SPXVN123456789', 'QRCodeModel2'), 'SPXVN123456789');
assert.equal(match('LEAVEIT', 'QRCodeModel2'), 'LEAVEIT');
assert.equal(match('JJD012345678901234567'), 'JJD012345678901234567');
assert.equal(match('2LMY50672+48000001'), null);
assert.equal(match('HI 967 9-02'), null);
assert.equal(match('BinaryPostalData', 'PDF417', 'Binary'), null);
assert.equal(match('https://example.org/package', 'QRCodeModel2'), null);
console.log('PASS: tracking identifiers, stop card, routing and binary payloads');
