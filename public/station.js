(() => {
    const el = id => document.getElementById(id);
    el('language').value = uiLocale;
    const busy = () => recordingStore.busy() || [...cameraStates.values()].some(state =>
        state.isStartingRecording || state.isRecording || state.awaitingEncoder);
    window.addEventListener('beforeunload', event => {
        if (busy()) { event.preventDefault(); event.returnValue = ''; }
    });
    el('language').onchange = event => {
        if (busy()) {
            event.target.value = uiLocale;
            showError(t('Chờ lưu xong video trước khi đổi ngôn ngữ.'));
            return;
        }
        localStorage.setItem('language', event.target.value);
        location.reload();
    };
    el('theme').onclick = () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', next);
        document.documentElement.dataset.theme = next;
        el('theme').setAttribute('aria-pressed', String(next === 'dark'));
    };
    el('theme').setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'dark'));
    el('auto-download').checked = localStorage.getItem('autoDownload') !== 'false';
    el('auto-download').onchange = event => localStorage.setItem('autoDownload', event.target.checked);
    const dialog = el('inspect-dialog');
    let worker;
    let generation = 0, deadline;
    function cancel() {
        generation++;
        clearTimeout(deadline);
        worker?.terminate();
        worker = null;
    }
    el('inspect-open').onclick = () => dialog.showModal();
    el('inspect-close').onclick = () => dialog.close();
    dialog.onclose = () => {
        cancel();
        el('inspection-status').textContent = '';
        el('inspection-results').replaceChildren();
        el('label-image').value = '';
    };
    el('label-image').onchange = async event => {
        cancel();
        const job = generation;
        const file = event.target.files[0];
        const results = el('inspection-results');
        const status = el('inspection-status');
        results.replaceChildren();
        if (!file) return;
        status.textContent = t('Đang đọc ảnh…');
        let bitmap;
        try {
            bitmap = await createImageBitmap(file);
            if (job !== generation) return;
            worker = new Worker('scanner-worker.js');
            const fail = () => { status.textContent = t('Không đọc được ảnh. Hãy chọn ảnh khác.'); cancel(); };
            worker.onerror = fail;
            deadline = setTimeout(fail, 15000);
            worker.onmessage = ({ data }) => {
                if (data.type === 'error') return fail();
                if (data.type !== 'inspection') return;
                status.textContent = data.results.length ? t('Số mã đọc được') + ' · ' + data.results.length :
                    t('Chưa đọc được mã. Thử ảnh gốc rõ hơn.');
                for (const result of data.results) {
                    const title = document.createElement('strong');
                    title.textContent = result.format;
                    const value = document.createElement('div');
                    value.className = 'inspection-value';
                    value.textContent = result.binary ? t('Dữ liệu nhị phân') : result.text.replace(/[\x00-\x1f]/g, ' · ');
                    if (result.code && result.code !== result.text) value.append(document.createTextNode('\n' + t('Mã vận đơn') + ' · ' + result.code));
                    results.append(title, value);
                }
                cancel();
            };
            worker.postMessage({ type: 'inspect', data: { bitmap } }, [bitmap]);
            bitmap = null;
        } catch {
            if (job === generation) status.textContent = t('Không đọc được ảnh. Hãy chọn ảnh khác.');
        } finally { bitmap?.close(); }
    };
})();
