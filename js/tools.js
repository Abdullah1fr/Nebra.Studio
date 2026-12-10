/* Audio tools suite */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id), E = NabraEngines;
  let buf = null, mode = 'cut', outUrl = null, srcUrl = null, cur = null;
  const fmt = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
  const bar = p => { let b = $('tlBar'); if (!b) { b = document.createElement('div'); b.id = 'tlBar'; b.className = 'tl-bar'; b.innerHTML = '<i></i>'; $('tlMsg').after(b); } b.hidden = p == null; if (p != null) b.firstChild.style.width = p + '%'; };
  const say = (t, err, pct) => { const a = $('tlMsg'); a.textContent = t; a.style.color = err ? 'var(--status-error-text)' : 'var(--text-secondary)'; bar(pct); };
  const tick = () => new Promise(r => setTimeout(r, 0));
  const show = () => document.querySelectorAll('[data-m]').forEach(el => el.classList.toggle('hidden', !el.dataset.m.split(' ').includes(mode)));
  document.querySelector('.tl-modes').addEventListener('click', e => {
    const b = e.target.closest('.tl-mode'); if (!b) return;
    mode = b.dataset.mode; document.querySelectorAll('.tl-mode').forEach(x => x.classList.toggle('active', x === b)); show();
  });
  show();

  const player = url => {
    const w = document.createElement('div'); w.className = 'cp'; const a = new Audio(url);
    w.innerHTML = '<button type="button" class="cp-b" aria-label="تشغيل / إيقاف">▶</button><input class="cp-r" type="range" min="0" max="1000" value="0"><span class="cp-t">0:00</span>';
    const [b, r, t] = w.children;
    a.ontimeupdate = () => { r.value = a.duration ? a.currentTime / a.duration * 1000 : 0; t.textContent = fmt(a.currentTime) + ' / ' + fmt(a.duration); };
    a.onplay = () => b.textContent = '❚❚'; a.onpause = a.onended = () => b.textContent = '▶';
    b.onclick = () => { if (a.paused) { if (cur && cur !== a) cur.pause(); cur = a; a.play(); } else a.pause(); };
    r.oninput = () => { a.currentTime = r.value / 1000 * (a.duration || 0); };
    return w;
  };

  $('tlFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    say('جاري قراءة الملف...', 0, null);
    if (srcUrl) URL.revokeObjectURL(srcUrl); srcUrl = URL.createObjectURL(f);
    let pv = $('tlPrev'); if (!pv) { pv = document.createElement('div'); pv.id = 'tlPrev'; e.target.closest('label').after(pv); }
    pv.innerHTML = ''; pv.append(player(srcUrl));
    try {
      buf = await E.decodeToAudioBuffer(f);
      $('tlEnd').value = buf.duration.toFixed(1); $('tlStart').value = 0;
      say(`جاهز: ${f.name} (${fmt(buf.duration)})`);
      if (window.NabraCtx.onload) window.NabraCtx.onload(buf);
    } catch (err) { buf = null; say('تعذّر قراءة الملف. جرّب MP3 أو WAV أو MP4.', true); }
  };
  $('tlSt').oninput = () => $('tlStVal').textContent = ($('tlSt').value > 0 ? '+' : '') + $('tlSt').value;
  document.querySelectorAll('.tl-preset').forEach(b => b.onclick = () => { $('tlSt').value = b.dataset.st; $('tlSt').oninput(); });

  const toWav = b => E.encodeWAV(E.processAudioBuffer(b, {}));
  const mk = (chs, sr) => { const o = new AudioBuffer({ length: chs[0].length, numberOfChannels: chs.length, sampleRate: sr }); chs.forEach((c, i) => o.copyToChannel(c, i)); return o; };

  async function publish(blob, name, isVideo) {
    const f = $('tlOutFmt') ? $('tlOutFmt').value : 'wav';
    if (!isVideo && blob.type === 'audio/wav' && f !== 'wav') {
      say('جاري التحويل إلى ' + f.toUpperCase() + (f === 'mp3' ? '...' : ' (بيتسجل في الوقت الحقيقي)...'), 0, 60);
      const ac = new AudioContext(), ab = await ac.decodeAudioData(await blob.arrayBuffer()); ac.close();
      const p = { channels: [...Array(ab.numberOfChannels).keys()].map(i => ab.getChannelData(i)), sampleRate: ab.sampleRate, numberOfChannels: ab.numberOfChannels };
      const kb = +($('tlKbps') ? $('tlKbps').value : 192);
      const r = f === 'mp3' ? { blob: await E.encodeMP3(p, kb), ext: 'mp3' } : await E.encodeStreamContainer(p, f === 'm4a' ? 'mp4' : 'ogg', kb);
      blob = r.blob; name = name.replace(/\.\w+$/, '') + '.' + r.ext;
    }
    if (outUrl) URL.revokeObjectURL(outUrl); outUrl = URL.createObjectURL(blob);
    const el = $('tlOut'); el.innerHTML = '';
    let m; if (isVideo) { m = document.createElement('video'); m.controls = true; m.src = outUrl; m.style.width = '100%'; } else m = player(outUrl);
    const a = Object.assign(document.createElement('a'), { href: outUrl, download: name, className: 'track-download-btn', textContent: 'تحميل ' + name.split('.').pop().toUpperCase() + ' • ' + (blob.size / 1048576).toFixed(1) + ' ميجا' });
    el.append(m, a); el.classList.remove('hidden'); say('تم ✓', 0, null);
  }

  async function cut() {
    const s = +$('tlStart').value, en = +$('tlEnd').value;
    if (!(en > s)) throw new Error('نقطة النهاية لازم تكون بعد البداية');
    await publish(E.encodeWAV(E.processAudioBuffer(buf, { trimStartSec: s, trimEndSec: en })), 'cut.wav');
  }

  // WSOLA time-stretch: tempo > 1 = faster/shorter, pitch unchanged
  const stretch = (x, T) => {
    const N = 2048, Hs = 1024, tol = 400, Ha = Hs * T, L = Math.floor(x.length / T);
    const y = new Float32Array(L + N), w = new Float32Array(L + N), win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
    let prev = -1;
    for (let k = 0, o = 0; o < L; k++, o += Hs) {
      let p = Math.round(k * Ha); if (p + N > x.length) break;
      if (prev >= 0 && prev + Hs + N <= x.length) {
        let best = p, bc = -Infinity; const t = prev + Hs;
        for (let d = -tol; d <= tol; d += 8) { const c = p + d; if (c < 0 || c + N > x.length) continue; let s = 0; for (let i = 0; i < N; i += 16) s += x[c + i] * x[t + i]; if (s > bc) { bc = s; best = c; } }
        p = best;
      }
      for (let i = 0; i < N; i++) { y[o + i] += x[p + i] * win[i]; w[o + i] += win[i]; }
      prev = p;
    }
    for (let i = 0; i < L; i++) y[i] = w[i] > 1e-3 ? y[i] / w[i] : 0;
    return y.subarray(0, L);
  };

  async function pitch() {
    const st = +$('tlSt').value, sp = +($('tlSpeed') ? $('tlSpeed').value : 1), r = Math.pow(2, st / 12), T = sp / r;
    if (!st && sp === 1) throw new Error('حرّك النبرة أو اختار شخصية أو غيّر السرعة الأول');
    say('جاري المعالجة (الملفات الطويلة بتاخد وقت)...', 0, 30);
    const chs = [];
    for (let c = 0; c < buf.numberOfChannels; c++) { chs.push(Math.abs(T - 1) < .001 ? buf.getChannelData(c) : stretch(buf.getChannelData(c), T)); await tick(); }
    let out = mk(chs, buf.sampleRate);
    if (st) { const off = new OfflineAudioContext(out.numberOfChannels, Math.ceil(out.length / r), out.sampleRate); const s = off.createBufferSource(); s.buffer = out; s.playbackRate.value = r; s.connect(off.destination); s.start(); out = await off.startRendering(); }
    await publish(await toWav(out), 'pitch.wav');
  }

  async function denoise() {
    const lv = +($('tlNr') ? $('tlNr').value : 2), sr = buf.sampleRate, w = Math.round(sr * .02), chs = [];
    say('جاري تنقية الصوت...', 0, 30);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const x = buf.getChannelData(c), n = Math.floor(x.length / w), r = new Float32Array(n);
      for (let i = 0; i < n; i++) { let s = 0; for (let k = i * w; k < i * w + w; k++) s += x[k] * x[k]; r[i] = Math.sqrt(s / w); }
      const fl = [...r].sort((a, b) => a - b)[Math.floor(n * .1)] || 1e-5, th = fl * (1 + lv * 1.5), g = new Float32Array(n); let p = 0;
      for (let i = 0; i < n; i++) { const t = Math.max(.04, Math.min(1, (r[i] / th) ** 2)); p += (t - p) * (t > p ? .7 : .12); g[i] = p; }
      for (let i = n - 2; i >= 0; i--) g[i] = Math.max(g[i], g[i + 1] * .7);
      const o = new Float32Array(x.length);
      for (let k = 0; k < x.length; k++) { const q = k / w - .5, i0 = Math.floor(q), f = q - i0, a = g[Math.min(n - 1, Math.max(0, i0))], b = g[Math.min(n - 1, Math.max(0, i0 + 1))]; o[k] = x[k] * (a + (b - a) * f); }
      chs.push(o); await tick();
    }
    const off = new OfflineAudioContext(chs.length, chs[0].length, sr), s = off.createBufferSource(), hp = off.createBiquadFilter();
    s.buffer = mk(chs, sr); hp.type = 'highpass'; hp.frequency.value = 80; s.connect(hp); hp.connect(off.destination); s.start();
    await publish(await toWav(await off.startRendering()), 'denoised.wav');
  }

  async function silence() {
    const sr = buf.sampleRate, w = Math.round(sr * .02), n = Math.floor(buf.length / w), nc = buf.numberOfChannels, d0 = buf.getChannelData(0), r = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; for (let k = i * w; k < i * w + w; k++) m = Math.max(m, Math.abs(d0[k])); r[i] = m; }
    const fl = [...r].sort((a, b) => a - b)[Math.floor(n * .1)] || 1e-4, f = [2.5, 4, 6][$('tlThr').selectedIndex] || 4, th = Math.max(fl * f, .006), keep = new Uint8Array(n), pad = 8;
    r.forEach((v, i) => { if (v > th) for (let k = Math.max(0, i - pad); k <= Math.min(n - 1, i + pad); k++) keep[k] = 1; });
    const idx = []; keep.forEach((k, i) => k && idx.push(i));
    if (!idx.length) throw new Error('الصوت كله اتعتبر صمت. جرّب حساسية أهدأ');
    const out = new AudioBuffer({ length: idx.length * w, numberOfChannels: nc, sampleRate: sr });
    for (let c = 0; c < nc; c++) { const d = buf.getChannelData(c), o = out.getChannelData(c); idx.forEach((q, j) => o.set(d.subarray(q * w, q * w + w), j * w)); }
    const saved = Math.round((1 - out.duration / buf.duration) * 100);
    await publish(await toWav(out), 'no-silence.wav');
    say(`تم ✓ اتشال ${saved}% من الملف (صمت)، والمدة بقت ${fmt(out.duration)}`);
  }

  async function imageVideo() {
    const L = (window.NabraCtx.imgs || []).filter(i => i.file).map(i => ({ f: i.file, s: Math.max(0, +i.start || 0) })).sort((a, b) => a.s - b.s);
    if (!L.length) throw new Error('ضيف صورة واحدة على الأقل');
    if (!window.MediaRecorder) throw new Error('المتصفح ده ما بيدعمش تسجيل الفيديو');
    for (const l of L) l.b = await createImageBitmap(l.f);
    const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }), c = cv.getContext('2d');
    const draw = t => { let q = L[0]; for (const l of L) if (l.s <= t) q = l; const b = q.b, k = Math.min(1280 / b.width, 720 / b.height), w = b.width * k, h = b.height * k; c.fillStyle = '#111'; c.fillRect(0, 0, 1280, 720); c.drawImage(b, (1280 - w) / 2, (720 - h) / 2, w, h); };
    draw(0);
    const ac = new AudioContext(), dest = ac.createMediaStreamDestination(), src = ac.createBufferSource(); src.buffer = buf; src.connect(dest);
    const stream = new MediaStream([...cv.captureStream(15).getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const mime = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {}), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
    let t0 = 0; const timer = setInterval(() => { const t = ac.currentTime - t0; draw(t); say(`جاري التسجيل... ${fmt(t)} / ${fmt(buf.duration)} (سيب الصفحة مفتوحة)`, 0, Math.min(99, t / buf.duration * 100)); }, 66);
    await new Promise(res => { rec.onstop = res; rec.start(); t0 = ac.currentTime; src.start(); src.onended = () => setTimeout(() => rec.stop(), 300); });
    clearInterval(timer); ac.close();
    await publish(new Blob(parts, { type: mime || 'video/webm' }), 'audio-video.' + (mime.includes('mp4') ? 'mp4' : 'webm'), true);
  }

  window.NabraCtx = { get buf() { return buf; }, say, bar, publish, fmt, show, player, imgs: [] };
  $('tlRun').onclick = async () => {
    if (!buf) return say('اختار ملف صوت أو فيديو الأول', true);
    $('tlRun').disabled = true; say('جاري المعالجة...', 0, null);
    try { await ({ ...(window.NabraExtra || {}), cut, pitch, denoise, silence, image: imageVideo })[mode](); $('tlOut').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    catch (err) { say(err.message || 'حصل خطأ في المعالجة', true); }
    $('tlRun').disabled = false;
  };

  // AdSense slots stay hidden until config.js has a client id
  const ads = window.NABRA_ADS || {};
  if (ads.client) {
    const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ads.client; document.head.appendChild(s);
    document.querySelectorAll('.ad-slot').forEach(el => {
      el.innerHTML = `<ins class="adsbygoogle" style="display:block" data-ad-client="${ads.client}" data-ad-slot="${ads.slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
      el.classList.remove('hidden'); (adsbygoogle = window.adsbygoogle || []).push({});
    });
  }
});
