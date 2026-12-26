// zxing-wasm 3.1.9, reader-only build served from the local installation.
importScripts('vendor/zxing/index.js');
const ready = ZXingWASM.prepareZXingModule({
    overrides: { locateFile: name => new URL('vendor/zxing/' + name, self.location.href).href },
    fireImmediately: true
});
ready.then(() => self.postMessage({ type: 'ready' })).catch(error =>
    self.postMessage({ type: 'error', error: error.message }));

// Keep routing, binary postage and address records visible in inspection, but
// never silently use them as the order identifier.
function trackingCandidate(result) {
    const raw = result.text.trim();
    if (/^(?:SNV-\d+|LEAVEIT)$/.test(raw)) return { code: raw, rank: 100 };
    const postal = /^420(?:\d{5}|\d{9})\x1d(9\d{19,25})$/.exec(raw);
    if (postal) return { code: postal[1], rank: 95 };
    const compact = raw.replace(/ /g, '');
    if (result.format === 'MaxiCode' && raw.startsWith('[)>\x1e01')) {
        const ups = raw.split(/[\x1d\x1e]/).find(field => /^1Z[A-Z0-9]{16}$/i.test(field));
        return ups ? { code: ups.toUpperCase(), rank: 94 } : null;
    }
    if (/^1Z[A-Z0-9]{16}$/i.test(compact)) return { code: compact.toUpperCase(), rank: 95 };
    if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(raw)) return { code: raw, rank: 90 };
    if (/^JJD\d{12,24}$/.test(raw)) return { code: raw, rank: 90 };
    if (!raw || raw.length > 120 || /[\x00-\x1f\x7f]/.test(raw) ||
        /^(?:#|www\.|[a-z]+:\/\/|\[\)>|2L[A-Z]{2}\d|[A-Z]{2} \d{3} \d-\d{2}$)/i.test(raw) ||
        ['Binary','Mixed','ISO15434'].includes(result.contentType)) return null;
    if (!/^[\p{L}\p{N}][\p{L}\p{N} ./_:+()-]*$/u.test(raw)) return null;
    return { code: raw, rank: /QR/.test(result.format) ? 65 : /Code128|ITF/.test(result.format) ? 60 : 40 };
}

let canvas, context;
function pixels(image, width, height) {
    if (!canvas) {
        canvas = new OffscreenCanvas(width, height);
        context = canvas.getContext('2d', { willReadFrequently: true, alpha: false });
    }
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.fillStyle = 'white';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    return context.getImageData(0, 0, width, height);
}

async function decode(data, thorough, formats = [], minLineCount = 2, binarizer = 'LocalAverage') {
    return ZXingWASM.readBarcodes(data, { formats, tryHarder: thorough, tryRotate: true,
        tryInvert: thorough, tryDenoise: thorough && formats.length === 0, minLineCount, binarizer, textMode: 'Plain', maxNumberOfSymbols: 16 });
}

// ZXing's MaxiCode reader expects one upright symbol in its own image.
// Split a printed label at white gutters and horizontal rules before trying square regions.
async function isolatedMaxiCodes(frame) {
    const step = Math.max(1, Math.ceil(Math.max(frame.width, frame.height) / 1000));
    const cols = Math.ceil(frame.width / step), rows = Math.ceil(frame.height / step);
    const ink = new Uint8Array(cols * rows);
    const rowTotals = new Uint16Array(rows);
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const i = 4 * (y * step * frame.width + x * step);
            if ((frame.data[i] + 2 * frame.data[i+1] + frame.data[i+2]) < 512) {
                ink[y * cols + x] = 1;
                rowTotals[y]++;
            }
        }
    }
    function bands(count, active, minGap) {
        const out = [];
        let start = -1, last = -1;
        for (let i = 0; i < count; i++) {
            if (active(i)) {
                if (start < 0) start = i;
                last = i;
            } else if (start >= 0 && i - last >= minGap) {
                out.push([start,last + 1]); start = -1;
            }
        }
        if (start >= 0) out.push([start,last + 1]);
        return out;
    }
    const regions = [];
    for (const [top, bottom] of bands(rows, y => rowTotals[y] > 0 && rowTotals[y] < cols * 0.94, 4)) {
        const height = bottom - top;
        if (height < 25) continue;
        const totals = new Uint16Array(cols);
        for (let y = top; y < bottom; y++) {
            for (let x = 0; x < cols; x++) totals[x] += ink[y * cols + x];
        }
        for (const [left, right] of bands(cols, x => totals[x] > 0, 4)) {
            const ratio = (right - left) / height;
            if (ratio < 0.78 || ratio > 1.3) continue;
            regions.push({x:left*step, y:top*step, w:Math.min(frame.width, right*step)-left*step,
                h:Math.min(frame.height, bottom*step)-top*step});
        }
    }
    const results = [];
    for (const {x,y,w,h} of regions.sort((a,b) => b.w*b.h - a.w*a.h).slice(0,8)) {
        const crop = new ImageData(w,h);
        for (let row=0; row<h; row++) {
            const offset = 4*((row+y)*frame.width+x);
            crop.data.set(frame.data.subarray(offset,offset+w*4),row*w*4);
        }
        results.push(...await ZXingWASM.readBarcodes(crop, {formats:['MaxiCode'],isPure:true,textMode:'Plain'}));
    }
    return results;
}

async function inspect(bitmap) {
    const found = new Map();
    for (const factor of [1, 2, 3]) {
        const scale = Math.min(factor, 3000 / Math.max(bitmap.width, bitmap.height));
        const frame = pixels(bitmap, Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
        const results = await decode(frame, true);
        if (!results.length && factor > 1) {
            results.push(...await decode(frame, true, ['Code128','Code39','ITF'], 2, 'GlobalHistogram'));
        }
        if (factor === 1 && !results.some(r => r.format === 'MaxiCode')) results.push(...await isolatedMaxiCodes(frame));
        for (const result of results) {
            const binary = result.contentType === 'Binary' || /[\x00-\x03\x05-\x08]/.test(result.text);
            found.set(result.format + '\n' + result.text, { format: result.format, binary,
                text: binary ? '' : result.text, code: trackingCandidate(result)?.code || '' });
        }
        if (scale < factor) break;
    }
    return [...found.values()];
}

self.onmessage = async ({ data: message }) => {
    const { bitmap, width, height, thorough, scanId, fixedThreshold } = message.data;
    try {
        await ready;
        if (message.type === 'inspect') {
            self.postMessage({ type: 'inspection', results: await inspect(bitmap) });
            return;
        }
        const frame = bitmap ? pixels(bitmap, width, height) : message.data.imageData;
        const best = results => results.map(trackingCandidate).filter(Boolean).sort((a,b) => b.rank - a.rank)[0];
        let selected = best(await decode(frame, thorough));
        let requiresConfirmation = false;
        if (!selected && thorough) {
            selected = best(await decode(frame, true, ['Code128','ITF','Code39'], 1,
                fixedThreshold ? 'FixedThreshold' : 'LocalAverage'));
            if (!selected && !fixedThreshold) selected = best(await isolatedMaxiCodes(frame));
            requiresConfirmation = !!selected;
        }
        self.postMessage({ type: 'result', scanId, code: selected?.code, requiresConfirmation });
    } catch (error) {
        self.postMessage({ type: 'error', scanId, error: error.message });
    } finally {
        bitmap?.close();
    }
};
