/* Pro layer: additive features, no changes to app.js logic */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  const video = $('sourceVideoPlayer'), canvas = $('waveformCanvas');
  const sIn = $('trimStartRange'), eIn = $('trimEndRange'), fileInput = $('fileInput');
  const host = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast-host', ariaLive: 'polite' }));
  const toast = msg => { const t = Object.assign(document.createElement('div'), { className: 'toast', textContent: msg }); host.appendChild(t); setTimeout(() => t.remove(), 2800); };
  const setRange = (el, pct) => { el.value = Math.min(100, Math.max(0, pct)); el.dispatchEvent(new Event('input')); };
  const pctNow = () => (video.currentTime / (video.duration || 1)) * 100;

  // Playhead + click-to-seek on the waveform
  const head = Object.assign(document.createElement('div'), { className: 'playhead' });
  canvas.parentElement.appendChild(head);
  const moveHead = () => { head.style.left = pctNow() + '%'; };
  video.addEventListener('timeupdate', moveHead);
  video.addEventListener('seeked', moveHead);
  canvas.addEventListener('click', e => {
    const r = canvas.getBoundingClientRect();
    video.currentTime = ((e.clientX - r.left) / r.width) * (video.duration || 0);
  });

  // Trim tools: set in/out from playhead, preview selection
  const tools = Object.assign(document.createElement('div'), { className: 'trim-tools' });
  tools.innerHTML = `<button type="button" class="outline-btn" id="markIn">اجعل الحالي بداية (I)</button>
    <button type="button" class="outline-btn" id="markOut">اجعل الحالي نهاية (O)</button>
    <button type="button" class="outline-btn" id="previewSel">معاينة الجزء المحدد</button>`;
  $('waveformStudio').appendChild(tools);
  const markIn = () => { setRange(sIn, pctNow()); toast('تم تحديد البداية'); };
  const markOut = () => { setRange(eIn, pctNow()); toast('تم تحديد النهاية'); };
  const preview = () => {
    const d = video.duration || 0;
    video.currentTime = (sIn.value / 100) * d;
    video.play();
    const stop = () => { if (video.currentTime >= (eIn.value / 100) * d) { video.pause(); video.removeEventListener('timeupdate', stop); } };
    video.addEventListener('timeupdate', stop);
  };
  $('markIn').onclick = markIn; $('markOut').onclick = markOut; $('previewSel').onclick = preview;

  // Shortcuts: I / O / J / L (ignored while typing or on other tabs)
  document.addEventListener('keydown', e => {
    if (!$('tab-studio').classList.contains('active') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (k === 'i') markIn(); else if (k === 'o') markOut();
    else if (k === 'j') video.currentTime -= 5; else if (k === 'l') video.currentTime += 5;
  });

  // Drop a video anywhere on the page (studio tab)
  let depth = 0;
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  addEventListener('dragenter', e => { if (hasFiles(e)) { depth++; document.body.classList.add('dragging-file'); } });
  addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('dragging-file'); } });
  addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  addEventListener('drop', e => {
    depth = 0; document.body.classList.remove('dragging-file');
    if (!hasFiles(e) || e.target.closest('.dropzone')) return;
    e.preventDefault();
    const f = [...e.dataTransfer.files].find(f => f.type.startsWith('video/'));
    if (!f) return toast('اسحب ملف فيديو فقط');
    document.querySelector('[data-tab="studio"]').click();
    const dt = new DataTransfer(); dt.items.add(f); fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
  });

  // Toast when a new track is extracted
  let last = 0;
  new MutationObserver(() => { const n = +$('outputsCountBadge').textContent; if (n > last) toast('تم استخراج المسار الصوتي ✓'); last = n; })
    .observe($('outputsCountBadge'), { childList: true, characterData: true, subtree: true });
});
