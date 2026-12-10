/* Video editor (timeline, clips, effects, color, export) - mobile-editor layout: preview on top, timeline, bottom toolbar + sheets */
(() => { const run = () => {
  const $ = s => document.querySelector(s), C = window.NabraCtx, E = NabraEngines, row = $('.tl-row[data-m=image]');
  if (!C || !row) return;
  const st = document.createElement('style'); st.textContent = `
.ed{display:flex;flex-direction:column;gap:10px;flex:1 1 100%;min-width:0}
.ed-top{position:sticky;top:var(--ed-top,0px);z-index:20;background:var(--surface-card);padding:6px 0 4px;display:flex;flex-direction:column;gap:8px}
.ed-stage{position:relative;height:clamp(170px,32vh,340px);background:#000;border-radius:14px;overflow:hidden;cursor:pointer}
#edCv{width:100%;height:100%;object-fit:contain;display:block}
.ed-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#fff;cursor:pointer;text-align:center;padding:12px}
.ed-empty[hidden]{display:none}
.ed-empty b{font-size:1rem}.ed-empty small{opacity:.7;font-size:.78rem}
.ed-plus{width:54px;height:54px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-size:1.9rem;line-height:1}
.ed-note{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:rgba(0,0,0,.78);color:#fff;padding:6px 14px;border-radius:999px;font-size:.8rem;opacity:0;pointer-events:none;transition:opacity .2s;max-width:92%;text-align:center}
.ed-note.on{opacity:1}
.ed-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}
.ed-time{font-size:.85rem;font-weight:700;direction:ltr;unicode-bidi:isolate;justify-self:start}
.ed-ctl{display:flex;align-items:center;gap:10px}
.ed-ct{width:40px;height:40px;border-radius:50%;border:1px solid var(--border-color);background:var(--surface-elevated);color:var(--text-main);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
#edPlay{width:48px;height:48px;border-radius:50%;border:0;background:var(--accent);color:#fff;font-size:1rem;flex:none;cursor:pointer}
#edZ{justify-self:end;width:min(100%,110px);direction:ltr;accent-color:var(--accent)}
.ed-tl{direction:ltr;overflow-x:auto;background:var(--surface-subtle);border:1px solid var(--border-color);border-radius:12px;padding:8px 0}
.ed-in{position:relative;min-width:100%}
.ed-lane{position:relative;height:60px;margin:4px 0}
.ed-au{height:44px;background:var(--surface-elevated);border-radius:6px}
.ed-au canvas{height:100%;display:block}
.ed-c{position:absolute;top:0;height:100%;border-radius:8px;background:var(--accent) center/cover;border:2px solid rgba(255,255,255,.5);overflow:hidden;color:#fff;font-size:.7rem;touch-action:none;cursor:grab;box-sizing:border-box}
.ed-c.video{background-color:#3b6ea5}.ed-c.text{background-color:#7b4ab8}
.ed-c.on{border-color:#fff;box-shadow:0 0 0 2px var(--accent)}
.ed-c span{position:absolute;left:4px;right:24px;bottom:2px;text-shadow:0 1px 2px #000;white-space:nowrap;overflow:hidden}
.ed-c i{position:absolute;right:0;top:0;bottom:0;width:22px;background:rgba(255,255,255,.6);cursor:ew-resize}
.ed-ph{position:absolute;top:0;bottom:0;width:2px;background:#ff3b30;z-index:5;pointer-events:none}
.ed-hd{font-size:.76rem;color:var(--text-muted);text-align:center}
.ed-tb{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;padding:6px 2px;border-top:1px solid var(--border-color)}
.ed-tb::-webkit-scrollbar{display:none}
.ed-t{flex:0 0 auto;min-width:70px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;border:0;background:none;color:var(--text-main);font:inherit;font-size:.72rem;font-weight:600;border-radius:12px;cursor:pointer}
.ed-t svg{width:24px;height:24px}
.ed-t i{display:flex;font-style:normal;font-size:1.3rem;line-height:1}
.ed-t.on{background:var(--accent-soft);color:var(--accent)}
.ed-t.dis{opacity:.4}
.ed-t:active{transform:scale(.95)}
.ed-sep{flex:0 0 1px;background:var(--border-color);margin:8px 6px}
.ed-sheet{position:fixed;left:0;right:0;bottom:0;z-index:90;max-width:680px;margin:0 auto;background:var(--surface-card);border:1px solid var(--border-color);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.28);padding:2px 16px calc(16px + env(safe-area-inset-bottom));max-height:46vh;overflow-y:auto;transform:translateY(105%);visibility:hidden;transition:transform .25s ease,visibility .25s}
.ed-sheet.open{transform:none;visibility:visible}
.ed-sheet [hidden]{display:none!important}
.ed-grip{width:44px;height:5px;border-radius:3px;background:var(--border-strong);margin:8px auto 12px;touch-action:none;cursor:grab}
.ed-sh-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;font-weight:700}
.ed-done{border:0;background:var(--accent);color:#fff;font:inherit;font-weight:700;font-size:.85rem;padding:8px 18px;border-radius:999px;min-height:40px;cursor:pointer}
.ed-sub{font-size:.82rem;color:var(--text-muted);margin-bottom:8px}
.ed-chips{display:flex;flex-wrap:wrap;gap:8px}
.ed-chip{border:1.5px solid var(--border-color);background:var(--surface-elevated);color:var(--text-main);padding:10px 14px;border-radius:999px;font:inherit;font-size:.85rem;font-weight:600;min-height:44px;cursor:pointer}
.ed-chip.on{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
.ed-sl{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin-top:10px;font-size:.82rem;font-weight:600}
.ed-sl b{color:var(--accent);direction:ltr}
.ed-sl input{grid-column:1/-1;width:100%;direction:ltr;accent-color:var(--accent)}
.ed-set{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.ed-go{margin-top:10px}
`;
  document.head.append(st);
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><filter id="edSh"><feConvolveMatrix id="edK" order="3" kernelMatrix="0 0 0 0 1 0 0 0 0" preserveAlpha="true"/></filter></svg>');
  const op = (a, d) => a.map(x => `<option value="${x[0]}"${x[0] == d ? ' selected' : ''}>${x[1]}</option>`).join('');
  // Export containers: only offer what this browser's MediaRecorder can really write (no fake MOV).
  const MT = { mp4: ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'], webm: ['video/webm;codecs=vp9,opus', 'video/webm'] };
  const can = k => !!window.MediaRecorder && MT[k].some(m => MediaRecorder.isTypeSupported(m));
  const FM = [['mp4', 'MP4'], ['webm', 'WebM']].filter(x => can(x[0]));
  if (!FM.length) FM.push(['webm', 'WebM']);
  const SL = [['b', 'السطوع', 0, 200, 100], ['c', 'التباين', 0, 200, 100], ['s', 'تشبّع الألوان', 0, 300, 100], ['h', 'درجة اللون', -180, 180, 0], ['sh', 'الحدة', 0, 10, 0], ['bl', 'التمويه', 0, 10, 0]];
  const FX = [['none', 'بدون مؤثر'], ['zin', 'تكبير بطيء'], ['zout', 'تصغير بطيء'], ['fade', 'تلاشي'], ['pan', 'حركة جانبية']];
  const PRESETS = [['none', 'بدون فلتر', {}], ['bw', 'أبيض وأسود', { g: 100, c: 110 }], ['warm', 'دافي', { sp: 25, s: 115, b: 105, h: -8 }], ['cool', 'بارد', { h: 10, s: 95, c: 105 }], ['vint', 'قديم', { sp: 60, c: 90, b: 105, s: 85 }], ['vivid', 'حيوي', { s: 160, c: 115 }], ['drama', 'درامي', { c: 140, b: 90, s: 110 }], ['fade', 'باهت', { c: 85, b: 110, s: 80 }]];
  const BASE = { b: 100, c: 100, s: 100, h: 0, sh: 0, bl: 0, g: 0, sp: 0 };
  const TITLES = { flt: 'الفلاتر', fx: 'المؤثرات', adj: 'الألوان والإضاءة', txt: 'إضافة نص', set: 'إعدادات الفيديو' };
  const SVG = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${d}</svg>`;
  const IC = { prev: SVG('<path d="M6 6h2v12H6zM9.5 12 18 6v12z"/>'), next: SVG('<path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z"/>') };
  const tb = (k, ic, em, label) => `<button type="button" class="ed-t" data-sh="${k}"><i data-lucide="${ic}">${em}</i><span>${label}</span></button>`;
  const act = (id, ic, em, label) => `<button type="button" class="ed-t" id="${id}"><i data-lucide="${ic}">${em}</i><span>${label}</span></button>`;

  row.innerHTML = `<div class="ed">
<div class="ed-top">
  <div class="ed-stage" id="edStage"><canvas id="edCv"></canvas>
    <label class="ed-empty" id="edEmpty" for="edAdd"><span class="ed-plus">+</span><b>أضف فيديو أو صورة</b><small>هتظهر هنا فوق، وبعدها تظبطها من الشريط اللي تحت</small></label>
    <div class="ed-note" id="edNote" role="status"></div></div>
  <div class="ed-bar"><span class="ed-time" id="edT">0:00 / 0:00</span>
    <div class="ed-ctl"><button type="button" class="ed-ct" id="edPrev" aria-label="للبداية">${IC.prev}</button><button type="button" id="edPlay" aria-label="تشغيل">▶</button><button type="button" class="ed-ct" id="edNext" aria-label="للنهاية">${IC.next}</button></div>
    <input type="range" id="edZ" min="15" max="120" value="40" title="تكبير التايم لاين" aria-label="تكبير التايم لاين"></div>
</div>
<div class="ed-tl" id="edTl"><div class="ed-in" id="edIn"><div class="ed-ph" id="edPh"></div><div class="ed-lane" id="edLane"></div><div class="ed-lane ed-au"><canvas id="edWf" height="44"></canvas></div></div></div>
<div class="ed-hd">اسحب الكليب لتحريكه • اسحب الطرف الأبيض لتطويله • الصوت تحت</div>
<div class="ed-tb" id="edTb">
  <label class="ed-t" for="edAdd"><i data-lucide="image-plus">🎞</i><span>إضافة</span></label><input type="file" id="edAdd" accept="image/*,video/*" multiple>
  ${tb('txt', 'type', 'T', 'نص')}${act('edSplit', 'scissors', '✂', 'تقسيم')}${act('edDel', 'trash-2', '🗑', 'حذف')}<span class="ed-sep"></span>
  ${tb('fx', 'sparkles', '✨', 'تأثيرات')}${tb('flt', 'wand-2', '🪄', 'فلتر')}${tb('adj', 'sliders-horizontal', '🎨', 'ألوان')}${tb('set', 'settings-2', '⚙', 'إعدادات')}
</div></div>`;

  document.body.insertAdjacentHTML('beforeend', `<div class="ed-sheet" id="edSheet" role="dialog" aria-label="أدوات التعديل">
<div class="ed-grip" id="edGrip"></div>
<div class="ed-sh-hd"><b id="edShT"></b><button type="button" class="ed-done" id="edDone">تم ✓</button></div>
<div data-p="fx" hidden><p class="ed-sub" id="edFxNote">اختار كليب صورة أو فيديو من التايم لاين الأول.</p><div class="ed-chips">${FX.map(f => `<button type="button" class="ed-chip" data-fx="${f[0]}">${f[1]}</button>`).join('')}</div></div>
<div data-p="flt" hidden><p class="ed-sub">الفلتر بيتطبق على الفيديو كله، وتقدر تظبطه بعدها من "ألوان".</p><div class="ed-chips">${PRESETS.map(f => `<button type="button" class="ed-chip" data-pre="${f[0]}">${f[1]}</button>`).join('')}</div></div>
<div data-p="adj" hidden>${SL.map(s => `<label class="ed-sl"><span>${s[1]}</span><b>${s[4]}</b><input type="range" data-a="${s[0]}" min="${s[2]}" max="${s[3]}" value="${s[4]}"></label>`).join('')}<button type="button" class="outline-btn" id="edRst" style="margin-top:12px">إعادة ضبط</button></div>
<div data-p="txt" hidden><input class="select-input" id="edTxtIn" placeholder="اكتب النص هنا" maxlength="120"><div class="ed-chips" style="margin-top:10px"><button type="button" class="ed-chip" data-pos="bottom">النص تحت</button><button type="button" class="ed-chip" data-pos="top">النص فوق</button></div><button type="button" class="primary-btn ed-go" id="edTxtGo">إضافة النص</button></div>
<div data-p="set" hidden><div class="ed-set"><div class="control-field"><label for="edAr">أبعاد الفيديو</label><select class="select-input" id="edAr">${op([['16:9', 'أفقي 16:9'], ['9:16', 'طولي 9:16 (ريلز)'], ['1:1', 'مربع 1:1'], ['4:5', 'بورتريه 4:5']], '16:9')}</select></div><div class="control-field"><label for="edRes">الدقة</label><select class="select-input" id="edRes">${op([[640, 'منخفضة (أسرع)'], [1280, 'HD 720'], [1920, 'Full HD 1080']], 1280)}</select></div><div class="control-field"><label for="edFps">الإطارات/ثانية</label><select class="select-input" id="edFps">${op([[24, '24'], [30, '30']], 30)}</select></div><div class="control-field"><label for="edFmt">صيغة التصدير</label><select class="select-input" id="edFmt">${op(FM, FM[0][0])}</select></div></div></div>
</div>`);
  if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (e) {} }

  const clips = [], adj = { b: 100, c: 100, s: 100, h: 0, sh: 0, bl: 0, g: 0, sp: 0 }, fmt = C.fmt;
  let sel = null, T = 0, playing = false, pps = 40, ac = null, srcN = null, t0 = 0, from = 0, raf = 0, txtPos = 'bottom', cur = null, pre = 'none';
  const cv = $('#edCv'), cx = cv.getContext('2d'), ph = $('#edPh'), lane = $('#edLane'), sheet = $('#edSheet');
  const all = s => document.querySelectorAll(s);

  // keep the sticky preview just under the page header
  const setTop = () => { const n = $('.navbar'); document.documentElement.style.setProperty('--ed-top', (n ? Math.round(n.getBoundingClientRect().height) : 0) + 'px'); };
  setTop(); addEventListener('resize', setTop);

  const note = t => { const n = $('#edNote'); n.textContent = t; n.classList.add('on'); clearTimeout(note.t); note.t = setTimeout(() => n.classList.remove('on'), 2400); };
  const updTb = () => { ['edSplit', 'edDel'].forEach(i => $('#' + i).classList.toggle('dis', !sel)); };
  const markTb = () => all('#edTb [data-sh]').forEach(b => b.classList.toggle('on', b.dataset.sh === cur));
  function closeSh() { cur = null; sheet.classList.remove('open'); markTb(); }
  function openSh(k) {
    if (cur === k) return closeSh();
    cur = k; sheet.querySelectorAll('[data-p]').forEach(p => p.hidden = p.dataset.p !== k);
    $('#edShT').textContent = TITLES[k]; sheet.classList.add('open'); markTb(); syncPanel();
  }

  const dims = () => { const [a, b] = $('#edAr').value.split(':').map(Number), L = +$('#edRes').value; let w, h; if (a >= b) { w = L; h = Math.round(L * b / a); } else { h = L; w = Math.round(L * a / b); } return [w & ~1, h & ~1]; };
  const total = () => Math.max(C.buf ? C.buf.duration : 0, ...clips.map(k => k.start + k.dur), 1);
  const flt = () => `brightness(${adj.b}%) contrast(${adj.c}%) saturate(${adj.s}%) hue-rotate(${adj.h}deg) blur(${adj.bl}px) grayscale(${adj.g}%) sepia(${adj.sp}%)` + (adj.sh ? ' url(#edSh)' : '');
  function sync(t) {
    clips.forEach(k => { if (k.type !== 'video') return; const on = t >= k.start && t < k.start + k.dur, w = t - k.start + (k.trim || 0);
      if (on) { if (Math.abs(k.el.currentTime - w) > .3 || !playing) k.el.currentTime = w; if (playing && k.el.paused) k.el.play().catch(() => {}); if (!playing) k.el.pause(); } else if (!k.el.paused) k.el.pause(); });
  }
  function render(t) {
    const [W, H] = dims(); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    cx.filter = 'none'; cx.globalAlpha = 1; cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); cx.filter = flt();
    for (const k of clips) {
      if (k.type === 'text' || t < k.start || t >= k.start + k.dur) continue;
      const p = (t - k.start) / k.dur, s0 = k.el, sw = s0.videoWidth || s0.naturalWidth, sh = s0.videoHeight || s0.naturalHeight; if (!sw) continue;
      let z = 1, dx = 0, al = 1;
      if (k.fx === 'zin') z = 1 + .15 * p; else if (k.fx === 'zout') z = 1.15 - .15 * p; else if (k.fx === 'fade') al = Math.min(1, (t - k.start) / .6, (k.start + k.dur - t) / .6); else if (k.fx === 'pan') { z = 1.15; dx = (p - .5) * .1 * W; }
      const s = Math.min(W / sw, H / sh) * z; cx.globalAlpha = Math.max(0, al); cx.drawImage(s0, (W - sw * s) / 2 + dx, (H - sh * s) / 2, sw * s, sh * s);
    }
    cx.globalAlpha = 1; cx.filter = 'none'; cx.textAlign = 'center'; cx.font = `700 ${Math.round(H * .07)}px IBM Plex Sans Arabic, sans-serif`; cx.lineWidth = H * .012; cx.strokeStyle = '#000'; cx.fillStyle = '#fff';
    for (const k of clips) if (k.type === 'text' && t >= k.start && t < k.start + k.dur) { const y = k.pos === 'top' ? H * .13 : H * .92; cx.strokeText(k.text, W / 2, y, W * .9); cx.fillText(k.text, W / 2, y, W * .9); }
  }
  const tick = () => { sync(T); render(T); ph.style.left = T * pps + 'px'; $('#edT').textContent = fmt(T) + ' / ' + fmt(total()); };
  function stop() { playing = false; cancelAnimationFrame(raf); try { srcN && srcN.stop(); } catch (e) {} if (ac) ac.close(); ac = null; clips.forEach(k => k.type === 'video' && k.el.pause()); $('#edPlay').textContent = '▶'; }
  function play() {
    if (playing) return stop(); if (T >= total() - .05) T = 0; playing = true; from = T; ac = new AudioContext(); $('#edPlay').textContent = '❚❚';
    if (C.buf) { srcN = ac.createBufferSource(); srcN.buffer = C.buf; srcN.connect(ac.destination); srcN.start(0, T); }
    t0 = ac.currentTime; const f = () => { if (!playing) return; T = from + ac.currentTime - t0; if (T >= total()) { T = total(); stop(); tick(); return; } tick(); raf = requestAnimationFrame(f); }; f();
  }
  function wave() {
    const c = $('#edWf'), D = C.buf ? C.buf.duration : 0; c.width = Math.max(1, Math.round(D * pps)); if (!D) return;
    const g = c.getContext('2d'), pk = E.computeWaveformPeaks(C.buf, Math.max(40, Math.floor(c.width / 3))), bw = c.width / pk.length;
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c2593f'; pk.forEach((v, i) => { const h = Math.max(2, v * 40); g.fillRect(i * bw, (44 - h) / 2, Math.max(1, bw - 1), h); });
  }
  function drag(e, k, m) {
    e.stopPropagation(); sel = k; syncPanel(); const x0 = e.clientX, s0 = k.start, d0 = k.dur;
    const mv = ev => { const dt = (ev.clientX - x0) / pps; if (m === 'm') k.start = Math.max(0, Math.round((s0 + dt) * 10) / 10); else k.dur = Math.min(k.max, Math.max(.5, Math.round((d0 + dt) * 10) / 10)); drawTL(); T = k.start; tick(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', () => removeEventListener('pointermove', mv), { once: true });
  }
  function drawTL() {
    $('#edIn').style.width = total() * pps + 80 + 'px'; lane.innerHTML = '';
    clips.forEach(k => { const d = document.createElement('div'); d.className = 'ed-c ' + k.type + (k === sel ? ' on' : ''); d.style.left = k.start * pps + 'px'; d.style.width = Math.max(28, k.dur * pps) + 'px'; if (k.thumb) d.style.backgroundImage = `url(${k.thumb})`; d.innerHTML = `<span>${k.type === 'text' ? 'T ' : ''}${k.name}</span>${k.type === 'text' ? '' : '<i></i>'}`; d.onpointerdown = e => drag(e, k, e.target.tagName === 'I' ? 'r' : 'm'); lane.append(d); });
    $('#edEmpty').hidden = clips.length > 0; updTb();
    wave();
  }
  function syncPanel() {
    const ok = !!sel && sel.type !== 'text';
    all('#edSheet [data-fx]').forEach(b => b.classList.toggle('on', ok && (sel.fx || 'none') === b.dataset.fx));
    $('#edFxNote').hidden = ok;
    if (sel && sel.type === 'text') txtPos = sel.pos || 'bottom';
    all('#edSheet [data-pos]').forEach(b => b.classList.toggle('on', b.dataset.pos === txtPos));
    updTb();
  }

  // timeline background: tap/drag to move the playhead
  $('#edIn').onpointerdown = e => { const sk = ev => { const r = $('#edIn').getBoundingClientRect(); if (playing) stop(); T = Math.max(0, Math.min(total(), (ev.clientX - r.left) / pps)); tick(); }; sel = null; sk(e); addEventListener('pointermove', sk); addEventListener('pointerup', () => { removeEventListener('pointermove', sk); drawTL(); syncPanel(); }, { once: true }); };

  // playback controls
  $('#edPlay').onclick = play;
  $('#edStage').onclick = () => { if (clips.length) play(); };
  $('#edPrev').onclick = () => { if (playing) stop(); T = 0; tick(); };
  $('#edNext').onclick = () => { if (playing) stop(); T = total(); tick(); };
  $('#edZ').oninput = e => { pps = +e.target.value; drawTL(); tick(); };
  ['edAr', 'edRes'].forEach(i => $('#' + i).onchange = tick);

  // bottom toolbar + sheets
  all('#edTb [data-sh]').forEach(b => b.onclick = () => openSh(b.dataset.sh));
  $('#edDone').onclick = closeSh;
  $('#edGrip').onpointerdown = e => { const y0 = e.clientY, up = ev => { removeEventListener('pointerup', up); if (ev.clientY - y0 > 30 || Math.abs(ev.clientY - y0) < 6) closeSh(); }; addEventListener('pointerup', up); };
  all('.tl-mode,.tab-btn').forEach(b => b.addEventListener('click', closeSh));

  all('#edSheet [data-fx]').forEach(b => b.onclick = () => {
    if (!sel || sel.type === 'text') return note('اختار كليب صورة أو فيديو الأول');
    sel.fx = b.dataset.fx; syncPanel(); tick();
  });
  all('#edSheet [data-pos]').forEach(b => b.onclick = () => { txtPos = b.dataset.pos; if (sel && sel.type === 'text') { sel.pos = txtPos; tick(); } syncPanel(); });
  $('#edTxtGo').onclick = () => {
    const s = $('#edTxtIn').value.trim(); if (!s) return note('اكتب النص الأول');
    clips.push(sel = { type: 'text', name: s.slice(0, 14), text: s, pos: txtPos, start: T, dur: 3, max: 60, fx: 'none' });
    $('#edTxtIn').value = ''; drawTL(); tick(); syncPanel(); closeSh();
  };

  $('#edDel').onclick = () => { if (!sel) return note('اختار كليب من التايم لاين الأول'); clips.splice(clips.indexOf(sel), 1); sel = null; drawTL(); tick(); syncPanel(); };
  $('#edSplit').onclick = () => {
    const k = sel; if (!k) return note('اختار كليب من التايم لاين الأول');
    if (T <= k.start + .2 || T >= k.start + k.dur - .2) return note('حرّك المؤشر لنص الكليب الأول');
    const n = { ...k, start: T, dur: k.start + k.dur - T, trim: (k.trim || 0) + T - k.start }; k.dur = T - k.start; clips.splice(clips.indexOf(k) + 1, 0, n); sel = n; drawTL(); tick(); syncPanel();
  };
  $('#edAdd').onchange = async e => {
    for (const f of e.target.files) {
      const url = URL.createObjectURL(f), v = f.type.startsWith('video'); let el;
      if (v) { el = document.createElement('video'); el.src = url; el.muted = true; el.playsInline = true; el.preload = 'auto'; await new Promise(r => { el.onloadedmetadata = r; el.onerror = r; }); } else { el = new Image(); el.src = url; await el.decode().catch(() => {}); }
      const last = clips.reduce((m, k) => Math.max(m, k.start + k.dur), 0), d = v ? Math.min(el.duration || 3, 600) : 3;
      clips.push(sel = { type: v ? 'video' : 'image', name: f.name.slice(0, 14), el, start: last, dur: d, max: v ? d : 600, fx: 'none', thumb: v ? null : url });
    }
    e.target.value = ''; drawTL(); tick(); syncPanel();
  };

  // colour / light sliders + filter presets
  const kern = () => { const a = adj.sh / 4; $('#edK').setAttribute('kernelMatrix', `0 ${-a} 0 ${-a} ${1 + 4 * a} ${-a} 0 ${-a} 0`); };
  const markPre = () => all('#edSheet [data-pre]').forEach(b => b.classList.toggle('on', b.dataset.pre === pre));
  function setAdj(o, id) { Object.assign(adj, BASE, o); pre = id; all('#edSheet input[data-a]').forEach(i => { i.value = adj[i.dataset.a]; i.parentNode.querySelector('b').textContent = i.value; }); kern(); markPre(); tick(); }
  all('#edSheet input[data-a]').forEach(i => i.oninput = () => { adj[i.dataset.a] = +i.value; i.parentNode.querySelector('b').textContent = i.value; pre = null; markPre(); kern(); tick(); });
  all('#edSheet [data-pre]').forEach(b => b.onclick = () => setAdj(PRESETS.find(f => f[0] === b.dataset.pre)[2], b.dataset.pre));
  $('#edRst').onclick = () => setAdj({}, 'none');
  markPre();
  C.onload = () => { drawTL(); tick(); };

  async function exportVideo() {
    if (!clips.length) throw new Error('ضيف صورة أو فيديو أو نص على التايم لاين الأول');
    if (!window.MediaRecorder) throw new Error('المتصفح ده ما بيدعمش تسجيل الفيديو');
    stop(); closeSh(); const fps = +$('#edFps').value, fm = $('#edFmt').value, a2 = new AudioContext(), dest = a2.createMediaStreamDestination(); let s = null;
    if (C.buf) { s = a2.createBufferSource(); s.buffer = C.buf; s.connect(dest); }
    const noA = !C.buf, pick = k => noA ? [MT[k][1]] : MT[k], list = fm === 'webm' ? pick('webm') : [...pick('mp4'), ...pick('webm')], mime = list.find(m => MediaRecorder.isTypeSupported(m)) || '';
    render(0); const stream = new MediaStream([...cv.captureStream(fps).getVideoTracks(), ...(noA ? [] : dest.stream.getAudioTracks())]); // no audio file => video-only (an idle audio track leaves WebM empty)
    const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: Math.round(cv.width * cv.height * fps * .1) }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const D = total(); playing = true;
    await new Promise(res => { rec.onstop = res; rec.start(); const a0 = a2.currentTime; if (s) s.start(); const iv = setInterval(() => { T = a2.currentTime - a0; tick(); C.say(`جاري التصدير... ${fmt(T)} / ${fmt(D)} (سيب الصفحة مفتوحة)`, 0, Math.min(99, T / D * 100)); if (T >= D) { clearInterval(iv); setTimeout(() => rec.stop(), 250); } }, 1000 / fps); });
    playing = false; clips.forEach(k => k.type === 'video' && k.el.pause()); a2.close(); T = 0; tick();
    const real = rec.mimeType || mime || 'video/webm';
    await C.publish(new Blob(parts, { type: real }), 'video.' + (real.includes('mp4') ? 'mp4' : 'webm'), true);
  }
  const rb = $('#tlRun'), orig = rb.onclick;
  rb.onclick = async e => {
    const m = document.querySelector('.tl-mode.active'); if (!m || m.dataset.mode !== 'image') return orig.call(rb, e);
    rb.disabled = true; try { await exportVideo(); $('#tlOut').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (err) { stop(); C.say(err.message || 'حصل خطأ', true); } rb.disabled = false;
  };
  all('.tl-mode').forEach(b => b.addEventListener('click', () => { if (b.dataset.mode === 'image') { const l = $('#tlRun span'), h = $('.tl-hint'); if (l) l.textContent = 'صدّر الفيديو'; if (h) h.textContent = 'ضيف صور أو فيديوهات أو نص من الشريط اللي تحت، رتّبهم على التايم لاين، وبعدين اضغط صدّر الفيديو. الصوت هو الملف اللي اخترته فوق.'; tick(); } }));
  syncPanel(); drawTL(); tick();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run(); })();
