/* Audio tools suite: cut / pitch / image+audio video. Uses NabraEngines from audio-engines.js */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id), E = NabraEngines;
  let buf = null, mode = 'cut', outUrl = null;
  const say = (t, err) => { const a = $('tlMsg'); a.textContent = t; a.style.color = err ? 'var(--status-error-text)' : 'var(--text-secondary)'; };
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const show = () => document.querySelectorAll('[data-m]').forEach(el => el.classList.toggle('hidden', !el.dataset.m.split(' ').includes(mode)));
  document.querySelectorAll('.tl-mode').forEach(b => b.onclick = () => {
    mode = b.dataset.mode; document.querySelectorAll('.tl-mode').forEach(x => x.classList.toggle('active', x === b)); show();
  });
  show();

  $('tlFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    say('جاري قراءة الملف...');
    try {
      buf = await E.decodeToAudioBuffer(f);
      $('tlEnd').value = buf.duration.toFixed(1); $('tlStart').value = 0;
      say(`جاهز: ${f.name} (${fmt(buf.duration)})`);
    } catch (err) { buf = null; say('تعذّر قراءة الملف. جرّب MP3 أو WAV أو MP4.', true); }
  };
  $('tlSt').oninput = () => $('tlStVal').textContent = ($('tlSt').value > 0 ? '+' : '') + $('tlSt').value;
  document.querySelectorAll('.tl-preset').forEach(b => b.onclick = () => { $('tlSt').value = b.dataset.st; $('tlSt').oninput(); });

  const toWav = async b => { const p = E.processAudioBuffer(b, {}); return E.encodeWAV(p); };
  const publish = (blob, name, isVideo) => {
    if (outUrl) URL.revokeObjectURL(outUrl);
    outUrl = URL.createObjectURL(blob);
    const el = $('tlOut'); el.innerHTML = '';
    const m = Object.assign(document.createElement(isVideo ? 'video' : 'audio'), { controls: true, src: outUrl });
    m.style.width = '100%';
    const a = Object.assign(document.createElement('a'), { href: outUrl, download: name, className: 'track-download-btn', textContent: 'تحميل ' + name });
    el.append(m, a); el.classList.remove('hidden'); say('تم ✓');
  };

  async function cut() {
    const s = +$('tlStart').value, en = +$('tlEnd').value;
    if (!(en > s)) throw new Error('نقطة النهاية لازم تكون بعد البداية');
    const p = E.processAudioBuffer(buf, { trimStartSec: s, trimEndSec: en });
    const blob = $('tlFmt').value === 'mp3' ? await E.encodeMP3(p, 192) : await E.encodeWAV(p);
    publish(blob, 'cut.' + $('tlFmt').value);
  }
  async function pitch() {
    const rate = Math.pow(2, +$('tlSt').value / 12);
    const off = new OfflineAudioContext(buf.numberOfChannels, Math.ceil(buf.length / rate), buf.sampleRate);
    const src = off.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    src.connect(off.destination); src.start();
    publish(await toWav(await off.startRendering()), 'pitch.wav');
  }
  async function imageVideo() {
    const img = $('tlImg').files[0]; if (!img) throw new Error('اختار صورة الأول');
    if (!window.MediaRecorder) throw new Error('المتصفح ده ما بيدعمش تسجيل الفيديو');
    const bmp = await createImageBitmap(img);
    const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }), c = cv.getContext('2d');
    const sticker = $('tlSticker').value.trim();
    const draw = () => {
      c.fillStyle = '#111'; c.fillRect(0, 0, 1280, 720);
      const k = Math.min(1280 / bmp.width, 720 / bmp.height), w = bmp.width * k, h = bmp.height * k;
      c.drawImage(bmp, (1280 - w) / 2, (720 - h) / 2, w, h);
      if (sticker) { c.font = '120px sans-serif'; c.textAlign = 'center'; c.fillText(sticker, 1100, 640); }
    };
    draw();
    const ac = new AudioContext(), dest = ac.createMediaStreamDestination(), src = ac.createBufferSource();
    src.buffer = buf; src.connect(dest);
    const stream = new MediaStream([...cv.captureStream(10).getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const mime = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {}), parts = [];
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const timer = setInterval(draw, 100);
    await new Promise(res => { rec.onstop = res; rec.start(); src.start(); src.onended = () => setTimeout(() => rec.stop(), 300); say(`جاري التسجيل... المدة ${fmt(buf.duration)} (لازم تسيب الصفحة مفتوحة)`); });
    clearInterval(timer); ac.close();
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    publish(new Blob(parts, { type: mime || 'video/webm' }), 'audio-video.' + ext, true);
  }

  window.NabraCtx = { get buf() { return buf; }, say, publish, fmt };
  $('tlRun').onclick = async () => {
    if (!buf) return say('اختار ملف صوت أو فيديو الأول', true);
    $('tlRun').disabled = true; say('جاري المعالجة...');
    try { await ({ cut, pitch, image: imageVideo, ...(window.NabraExtra || {}) })[mode](); }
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
