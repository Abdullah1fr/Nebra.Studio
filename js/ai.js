/* Extra tools: speech-to-text (Whisper in the browser) + fade */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id), C = window.NabraCtx;
  const ts = (s, comma) => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = (s % 60).toFixed(3); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${x.padStart(6, '0')}`.replace('.', comma ? ',' : '.'); };
  let asr = null, asrId = '';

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
    const id = $('tlModel') ? $('tlModel').value : 'Xenova/whisper-small';
    if (!asr || asrId !== id) {
      C.say('جاري تحميل نموذج التفريغ (أول مرة بس)...', 0, 1);
      const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2/+esm');
      const fl = {}; let last = 1;
      asr = await pipeline('automatic-speech-recognition', id, {
        dtype: 'q8',
        progress_callback: p => {
          if (p.status !== 'progress' || !p.total) return;
          fl[p.file] = [p.loaded, p.total]; let l = 0, t = 0; for (const k in fl) { l += fl[k][0]; t += fl[k][1]; }
          last = Math.max(last, Math.min(99, Math.floor(l / t * 100)));
          C.say('تحميل نموذج التفريغ (أول مرة بس) ' + last + '%', 0, last);
        }
      });
      asrId = id;
    }
    C.say('جاري تفريغ الكلام... ممكن ياخد وقت على الملفات الطويلة', 0, null);
    const lang = $('tlLang').value || null;
    const r = await asr(await toMono16k(C.buf), { language: lang, task: 'transcribe', chunk_length_s: 30, stride_length_s: 5, return_timestamps: true });
    showText(r.text, r.chunks || [{ timestamp: [0, C.buf.duration], text: r.text }]);
    C.say('تم التفريغ ✓ راجع النص قبل الاستخدام، الدقة بتتأثر بوضوح الصوت');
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
    await C.publish(await NabraEngines.encodeWAV(NabraEngines.processAudioBuffer(out, {})), 'volume-fade.wav');
  }
  window.NabraExtra = { text, fade };
  const want = (location.hash.match(/t=(\w+)/) || [])[1];
  if (want) { document.querySelector('[data-tab="tools"]').click(); const b = document.querySelector(`.tl-mode[data-mode="${want}"]`); if (b) b.click(); }
});
