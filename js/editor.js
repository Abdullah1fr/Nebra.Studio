/* Video editor (timeline, clips, effects, color, export) */
(() => { const run = () => {
  const $ = s => document.querySelector(s), C = window.NabraCtx, E = NabraEngines, row = $('.tl-row[data-m=image]');
  if (!C || !row) return;
  const st = document.createElement('style'); st.textContent = `.ed{display:flex;flex-direction:column;gap:10px;flex:1 1 100%}.ed-set{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}#edCv{width:100%;max-height:44vh;object-fit:contain;background:#000;border-radius:12px}.ed-bar{display:flex;align-items:center;gap:10px}.ed-bar button{width:48px;height:48px;border-radius:50%;border:0;background:var(--accent);color:#fff;font-size:1rem;flex:none}.ed-bar input{flex:1}.ed-tl{direction:ltr;overflow-x:auto;background:var(--surface-subtle);border:1px solid var(--border-color);border-radius:12px;padding:8px 0}.ed-in{position:relative;min-width:100%}.ed-lane{position:relative;height:56px;margin:4px 0}.ed-au{height:44px;background:var(--surface-elevated);border-radius:6px}.ed-au canvas{height:100%;display:block}.ed-c{position:absolute;top:0;height:100%;border-radius:8px;background:var(--accent) center/cover;border:2px solid rgba(255,255,255,.5);overflow:hidden;color:#fff;font-size:.7rem;touch-action:none;cursor:grab;box-sizing:border-box}.ed-c.video{background-color:#3b6ea5}.ed-c.text{background-color:#7b4ab8}.ed-c.on{border-color:#fff;box-shadow:0 0 0 2px var(--accent)}.ed-c span{position:absolute;left:4px;right:20px;bottom:2px;text-shadow:0 1px 2px #000;white-space:nowrap;overflow:hidden}.ed-c i{position:absolute;right:0;top:0;bottom:0;width:18px;background:rgba(255,255,255,.6);cursor:ew-resize}.ed-ph{position:absolute;top:0;bottom:0;width:2px;background:#ff3b30;z-index:5;pointer-events:none}.ed-tools{display:flex;flex-wrap:wrap;gap:8px}.ed-tools .outline-btn,.ed-tools select{flex:1 1 130px}.ed-adj{background:var(--surface-elevated);border:1px solid var(--border-color);border-radius:12px;padding:10px 14px}.ed-adj summary{font-weight:700;cursor:pointer;min-height:36px}.ed-adj label{display:block;font-size:.8rem;margin-top:8px}.ed-adj input{width:100%;accent-color:var(--accent)}.ed-hd{font-weight:700;font-size:.85rem;color:var(--text-secondary)}`;
  document.head.append(st);
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><filter id="edSh"><feConvolveMatrix id="edK" order="3" kernelMatrix="0 0 0 0 1 0 0 0 0" preserveAlpha="true"/></filter></svg>');
  const op = (a, d) => a.map(x => `<option value="${x[0]}"${x[0] == d ? ' selected' : ''}>${x[1]}</option>`).join('');
  // Export containers: only offer what this browser's MediaRecorder can really write (no fake MOV).
  const MT = { mp4: ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'], webm: ['video/webm;codecs=vp9,opus', 'video/webm'] };
  const can = k => !!window.MediaRecorder && MT[k].some(m => MediaRecorder.isTypeSupported(m));
  const FM = [['mp4', 'MP4'], ['webm', 'WebM']].filter(x => can(x[0]));
  if (!FM.length) FM.push(['webm', 'WebM']);
  const SL = [['b', 'السطوع', 0, 200, 100], ['c', 'التباين', 0, 200, 100], ['s', 'تشبّع الألوان', 0, 300, 100], ['h', 'درجة اللون', -180, 180, 0], ['sh', 'الحدة', 0, 10, 0], ['bl', 'التمويه', 0, 10, 0]];
  row.innerHTML = `<div class="ed"><div class="ed-set"><div class="control-field"><label>أبعاد الفيديو</label><select class="select-input" id="edAr">${op([['16:9', 'أفقي 16:9'], ['9:16', 'طولي 9:16 (ريلز)'], ['1:1', 'مربع 1:1'], ['4:5', 'بورتريه 4:5']], '16:9')}</select></div><div class="control-field"><label>الدقة</label><select class="select-input" id="edRes">${op([[640, 'منخفضة (أسرع)'], [1280, 'HD 720'], [1920, 'Full HD 1080']], 1280)}</select></div><div class="control-field"><label>الإطارات/ثانية</label><select class="select-input" id="edFps">${op([[24, '24'], [30, '30']], 30)}</select></div><div class="control-field"><label>صيغة التصدير</label><select class="select-input" id="edFmt">${op(FM, FM[0][0])}</select></div></div><canvas id="edCv"></canvas><div class="ed-bar"><button type="button" id="edPlay" aria-label="تشغيل">▶</button><span id="edT">0:00 / 0:00</span><input type="range" id="edZ" min="15" max="120" value="40" title="تكبير التايم لاين"></div><div class="ed-tl" id="edTl"><div class="ed-in" id="edIn"><div class="ed-ph" id="edPh"></div><div class="ed-lane" id="edLane"></div><div class="ed-lane ed-au"><canvas id="edWf" height="44"></canvas></div></div></div><div class="ed-hd">الصوت تحت • اسحب الكليب لتحريكه، واسحب الطرف الأبيض لتطويله</div><div class="ed-tools"><label class="dz-btn" style="flex:1 1 100%;text-align:center;cursor:pointer">+ صور / فيديوهات<input type="file" id="edAdd" accept="image/*,video/*" multiple></label><button type="button" class="outline-btn" id="edTxt">+ نص</button><button type="button" class="outline-btn" id="edSplit">✂ قص عند المؤشر</button><button type="button" class="outline-btn" id="edDel">🗑 حذف</button><select class="select-input" id="edFx" title="مؤثر الكليب المحدد">${op([['none', 'بدون مؤثر'], ['zin', 'تكبير بطيء'], ['zout', 'تصغير بطيء'], ['fade', 'تلاشي'], ['pan', 'حركة جانبية']], 'none')}</select><select class="select-input" id="edPos" title="مكان النص">${op([['bottom', 'النص تحت'], ['top', 'النص فوق']], 'bottom')}</select></div><details class="ed-adj"><summary>🎨 ضبط الألوان والإضاءة</summary>${SL.map(s => `<label>${s[1]}<input type="range" data-a="${s[0]}" min="${s[2]}" max="${s[3]}" value="${s[4]}"></label>`).join('')}<button type="button" class="outline-btn" id="edRst" style="margin-top:10px">إعادة ضبط</button></details></div>`;
  const clips = [], adj = { b: 100, c: 100, s: 100, h: 0, sh: 0, bl: 0 }, fmt = C.fmt;
  let sel = null, T = 0, playing = false, pps = 40, ac = null, srcN = null, t0 = 0, from = 0, raf = 0;
  const cv = $('#edCv'), cx = cv.getContext('2d'), ph = $('#edPh'), lane = $('#edLane');
  const dims = () => { const [a, b] = $('#edAr').value.split(':').map(Number), L = +$('#edRes').value; let w, h; if (a >= b) { w = L; h = Math.round(L * b / a); } else { h = L; w = Math.round(L * a / b); } return [w & ~1, h & ~1]; };
  const total = () => Math.max(C.buf ? C.buf.duration : 0, ...clips.map(k => k.start + k.dur), 1);
  const flt = () => `brightness(${adj.b}%) contrast(${adj.c}%) saturate(${adj.s}%) hue-rotate(${adj.h}deg) blur(${adj.bl}px)` + (adj.sh ? ' url(#edSh)' : '');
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
    wave();
  }
  const syncPanel = () => { if (sel) { $('#edFx').value = sel.fx || 'none'; $('#edPos').value = sel.pos || 'bottom'; } };
  $('#edIn').onpointerdown = e => { const sk = ev => { const r = $('#edIn').getBoundingClientRect(); if (playing) stop(); T = Math.max(0, Math.min(total(), (ev.clientX - r.left) / pps)); tick(); }; sel = null; sk(e); addEventListener('pointermove', sk); addEventListener('pointerup', () => { removeEventListener('pointermove', sk); drawTL(); }, { once: true }); };
  $('#edPlay').onclick = play;
  $('#edZ').oninput = e => { pps = +e.target.value; drawTL(); tick(); };
  ['edAr', 'edRes'].forEach(i => $('#' + i).onchange = tick);
  $('#edFx').onchange = e => { if (sel) sel.fx = e.target.value; tick(); };
  $('#edPos').onchange = e => { if (sel && sel.type === 'text') sel.pos = e.target.value; tick(); };
  $('#edDel').onclick = () => { if (sel) { clips.splice(clips.indexOf(sel), 1); sel = null; drawTL(); tick(); } };
  $('#edTxt').onclick = () => { const s = prompt('اكتب النص'); if (!s) return; clips.push(sel = { type: 'text', name: s.slice(0, 14), text: s, pos: $('#edPos').value, start: T, dur: 3, max: 60, fx: 'none' }); drawTL(); tick(); };
  $('#edSplit').onclick = () => { const k = sel; if (!k || T <= k.start + .2 || T >= k.start + k.dur - .2) return C.say('حدد كليب وحرّك المؤشر لنصه الأول', true); const n = { ...k, start: T, dur: k.start + k.dur - T, trim: (k.trim || 0) + T - k.start }; k.dur = T - k.start; clips.splice(clips.indexOf(k) + 1, 0, n); sel = n; drawTL(); tick(); };
  $('#edAdd').onchange = async e => {
    for (const f of e.target.files) {
      const url = URL.createObjectURL(f), v = f.type.startsWith('video'); let el;
      if (v) { el = document.createElement('video'); el.src = url; el.muted = true; el.playsInline = true; el.preload = 'auto'; await new Promise(r => { el.onloadedmetadata = r; el.onerror = r; }); } else { el = new Image(); el.src = url; await el.decode().catch(() => {}); }
      const last = clips.reduce((m, k) => Math.max(m, k.start + k.dur), 0), d = v ? Math.min(el.duration || 3, 600) : 3;
      clips.push(sel = { type: v ? 'video' : 'image', name: f.name.slice(0, 14), el, start: last, dur: d, max: v ? d : 600, fx: 'none', thumb: v ? null : url });
    }
    e.target.value = ''; drawTL(); tick();
  };
  document.querySelectorAll('.ed-adj input[data-a]').forEach(i => i.oninput = () => { adj[i.dataset.a] = +i.value; const a = adj.sh / 4; $('#edK').setAttribute('kernelMatrix', `0 ${-a} 0 ${-a} ${1 + 4 * a} ${-a} 0 ${-a} 0`); tick(); });
  $('#edRst').onclick = () => document.querySelectorAll('.ed-adj input[data-a]').forEach((i, n) => { i.value = SL[n][4]; i.oninput(); });
  C.onload = () => { drawTL(); tick(); };

  async function exportVideo() {
    if (!clips.length) throw new Error('ضيف صورة أو فيديو أو نص على التايم لاين الأول');
    if (!window.MediaRecorder) throw new Error('المتصفح ده ما بيدعمش تسجيل الفيديو');
    stop(); const fps = +$('#edFps').value, fm = $('#edFmt').value, a2 = new AudioContext(), dest = a2.createMediaStreamDestination(); let s = null;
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
  document.querySelectorAll('.tl-mode').forEach(b => b.addEventListener('click', () => { if (b.dataset.mode === 'image') { const l = $('#tlRun span'), h = $('.tl-hint'); if (l) l.textContent = 'صدّر الفيديو'; if (h) h.textContent = 'ضيف صور أو فيديوهات أو نص، اسحبهم على التايم لاين ومدّ أطرافهم، واختار المؤثر. الصوت هو الملف اللي اختارته فوق.'; tick(); } }));
  tick();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run(); })();
