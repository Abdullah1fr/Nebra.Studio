/* Extra tools: speech-to-text (Whisper in the browser) + silence remover */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id), C = window.NabraCtx;
  const ts = (s, comma) => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = (s % 60).toFixed(3); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${x.padStart(6, '0')}`.replace('.', comma ? ',' : '.'); };
  let asr = null;

  async function toMono16k(buf) {
    const off = new OfflineAudioContext(1, Math.ceil(buf.duration * 16000), 16000);
    const s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start();
    return (await off.startRendering()).getChannelData(0);
  }
  function showText(text, chunks) {
    const srt = chunks.map((c, i) => `${i + 1}\n${ts(c.timestamp[0], 1)} --> ${ts(c.timestamp[1] ?? c.timestamp[0] + 2, 1)}\n${c.text.trim()}\n`).join('\n');
    const el = $('tlOut'); el.innerHTML = '';
    const box = Object.assign(document.createElement('textarea'), { value: text.trim(), rows: 10, className: 'select-input', dir: 'auto' });
    const link = (data, name, label) => Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff' + data], { type: 'text/plain;charset=utf-8' })), download: name, className: 'track-download-btn', textContent: label });
    const copy = Object.assign(document.createElement('button'), { type: 'button', className: 'outline-btn', textContent: 'نسخ النص', onclick: () => navigator.clipboard.writeText(box.value).then(() => C.say('اتنسخ ✓')) });
    el.append(box, link(box.value, 'transcript.txt', 'تحميل TXT'), link(srt, 'subtitles.srt', 'تحميل ترجمة SRT'), copy);
    el.classList.remove('hidden');
  }

  async function text() {
    C.say('جاري تحميل نموذج التفريغ (أول مرة بس، حوالي 80 ميجا)...');
    if (!asr) {
      const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2/+esm');
      asr = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base', {
        progress_callback: p => p.status === 'progress' && C.say(`تحميل النموذج ${Math.round(p.progress)}%`)
      });
    }
    C.say('جاري تفريغ الكلام... ممكن ياخد وقت على الملفات الطويلة');
    const lang = $('tlLang').value || null;
    const r = await asr(await toMono16k(C.buf), { language: lang, task: 'transcribe', chunk_length_s: 30, stride_length_s: 5, return_timestamps: true });
    showText(r.text, r.chunks || [{ timestamp: [0, C.buf.duration], text: r.text }]);
    C.say('تم التفريغ ✓ راجع النص قبل الاستخدام، الدقة بتتأثر بوضوح الصوت');
  }

  async function silence() {
    const b = C.buf, sr = b.sampleRate, win = Math.floor(sr * 0.02), thr = Math.pow(10, +$('tlThr').value / 20);
    const ch = [...Array(b.numberOfChannels).keys()].map(i => b.getChannelData(i));
    const loud = [];
    for (let i = 0; i + win <= b.length; i += win) { let m = 0; for (let k = i; k < i + win; k++) m = Math.max(m, Math.abs(ch[0][k])); loud.push(m > thr); }
    const pad = 5, minGap = 20; // 0.1s padding, 0.4s min silence
    const keep = loud.map(() => false);
    loud.forEach((l, i) => { if (l) for (let k = Math.max(0, i - pad); k <= Math.min(loud.length - 1, i + pad); k++) keep[k] = true; });
    let gap = 0; const idx = [];
    keep.forEach((k, i) => { if (!k) gap++; else { if (gap > 0 && gap < minGap) for (let g = i - gap; g < i; g++) idx.push(g); gap = 0; idx.push(i); } });
    if (!idx.length) throw new Error('الصوت كله اتعتبر صمت. جرّب حد أقل حساسية');
    const out = new AudioBuffer({ length: idx.length * win, numberOfChannels: b.numberOfChannels, sampleRate: sr });
    ch.forEach((d, c) => { const o = out.getChannelData(c); idx.forEach((w, j) => o.set(d.subarray(w * win, w * win + win), j * win)); });
    const saved = Math.round((1 - out.duration / b.duration) * 100);
    C.publish(await NabraEngines.encodeWAV(NabraEngines.processAudioBuffer(out, {})), 'no-silence.wav');
    C.say(`تم ✓ اتشالت ${saved}% من الملف (صمت)`);
  }
  async function fade() {
    const b = C.buf, g = +$('tlGain').value / 100, fi = +$('tlFadeIn').value, fo = +$('tlFadeOut').value, sr = b.sampleRate;
    const out = new AudioBuffer({ length: b.length, numberOfChannels: b.numberOfChannels, sampleRate: sr });
    for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c), o = out.getChannelData(c);
      for (let i = 0; i < d.length; i++) {
        const t = i / sr; let k = g;
        if (fi > 0 && t < fi) k *= t / fi;
        if (fo > 0 && b.duration - t < fo) k *= (b.duration - t) / fo;
        o[i] = Math.max(-1, Math.min(1, d[i] * k));
      }
    }
    C.publish(await NabraEngines.encodeWAV(NabraEngines.processAudioBuffer(out, {})), 'volume-fade.wav');
  }
  window.NabraExtra = { text, silence, fade };
  const want = (location.hash.match(/t=(\w+)/) || [])[1];
  if (want) { document.querySelector('[data-tab="tools"]').click(); const b = document.querySelector(`.tl-mode[data-mode="${want}"]`); if (b) b.click(); }
});
