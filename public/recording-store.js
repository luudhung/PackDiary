const recordingStore = (() => {
    const volatile = new Map();
    const rows = new Map();
    const inFlight = new Map();
    let writing = 0;
    let connection;
    function database() {
        if (!connection) connection = new Promise((resolve, reject) => {
            const open = indexedDB.open('PackDiaryRecordings', 1);
            open.onupgradeneeded = () => open.result.createObjectStore('pending', { keyPath: 'id' });
            open.onsuccess = () => resolve(open.result);
            open.onerror = () => reject(open.error);
        }).catch(error => { connection = null; throw error; });
        return connection;
    }
    async function transaction(mode, action) {
        const db = await database();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('pending', mode);
            const request = action(tx.objectStore('pending'));
            tx.oncomplete = () => resolve(request.result);
            tx.onabort = () => reject(tx.error || new Error('Storage transaction aborted'));
            tx.onerror = () => reject(tx.error);
        });
    }
    const read = id => volatile.get(id) || transaction('readonly', store => store.get(id));
    function download(href, name) {
        const a = document.createElement('a');
        a.href = href;
        a.download = name;
        document.body.append(a);
        a.click();
        a.remove();
    }
    function showPending(record) {
        if (rows.has(record.id)) return;
        const row = document.createElement('div');
        row.className = 'pending-row';
        const label = document.createElement('strong');
        label.textContent = record.code;
        const status = document.createElement('span');
        status.textContent = t(volatile.has(record.id) ? 'Giữ trang mở để lưu video' : 'Đang chờ lưu');
        const retry = document.createElement('button');
        retry.textContent = t('Thử lưu lại');
        retry.onclick = () => deliver(record.id);
        const backup = document.createElement('button');
        backup.textContent = t('Tải bản dự phòng');
        backup.onclick = async () => {
            const saved = await read(record.id);
            if (!saved) return;
            const url = URL.createObjectURL(saved.blob);
            download(url, saved.code + (saved.blob.type.includes('mp4') ? '.mp4' : '.webm'));
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        };
        rows.set(record.id, row);
        row.append(label, status, retry, backup);
        document.getElementById('pending-recordings').append(row);
    }
    async function upload(id) {
        const record = await read(id);
        if (!record) { rows.get(id)?.remove(); rows.delete(id); return; }
        const { blob, ...meta } = record;
        const response = await fetch('/api/recordings?' + new URLSearchParams(meta), {
            method: 'POST', headers: { 'Content-Type': blob.type.includes('mp4') ? 'video/mp4' : 'video/webm' },
            body: blob, signal: AbortSignal.timeout(180000)
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const ack = await response.json();
        if (!ack.success || !ack.relativePath) throw new Error('Missing acknowledgement');
        if (!volatile.has(id)) await transaction('readwrite', store => store.delete(id));
        volatile.delete(id);
        rows.get(id)?.remove();
        rows.delete(id);
        const href = '/api/videos/download?path=' + encodeURIComponent(ack.relativePath);
        const last = document.getElementById('last-saved');
        last.hidden = false;
        last.href = href;
        last.textContent = t('Đã lưu') + ' · ' + ack.filename;
        if (localStorage.getItem('autoDownload') !== 'false') download(href, ack.filename);
    }
    function deliver(id) {
        if (!inFlight.has(id)) {
            const run = () => upload(id);
            const job = navigator.locks ? navigator.locks.request('recording-' + id, run) : run();
            inFlight.set(id, job.catch(async error => {
                console.warn('[Save]', error);
                const record = await read(id);
                if (record) showPending(record);
            }).finally(() => inFlight.delete(id)));
        }
        return inFlight.get(id);
    }
    async function save(record) {
        writing++;
        try {
            try { await transaction('readwrite', store => store.put(record)); }
            catch { volatile.set(record.id, record); }
            await deliver(record.id);
        } finally { writing--; }
    }
    let recovering = false;
    async function recover() {
        if (recovering) return;
        recovering = true;
        try {
            const ids = await transaction('readonly', store => store.getAllKeys()).catch(() => []);
            for (const id of new Set([...ids, ...volatile.keys()])) await deliver(id);
        } finally { recovering = false; }
    }
    window.addEventListener('online', recover);
    window.addEventListener('DOMContentLoaded', recover);
    setInterval(() => { if (rows.size) recover(); }, 30000);
    return { save, busy: () => writing > 0 || volatile.size > 0 || inFlight.size > 0 };
})();
