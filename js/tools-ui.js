(() => { const run = () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], C = window.NabraCtx;
  if (!C || !$('#tlRun')) return;
  const mk = h => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  const sel = (id, l, o) => `<div class="control-field"><label for="${id}">${l}</label><select class="select-input" id="${id}">${o.map(x => `<option value="${x[0]}">${x[1]}</option>`).join('')}</select></div>`;
  const sb = $('.tl-mode[data-mode=silence]'); sb.textContent = 'إزالة الصمت';
  sb.before(mk('<button type="button" class="tl-mode" data-mode="denoise">إزالة الضوضاء</button>'));
  const pr = $('.tl-presets');
  [['طفل', 7], ['رجل', -4], ['سنجاب', 10], ['عميق', -9]].forEach(([n, s]) => { const b = mk(`<button type="button" class="outline-btn tl-preset" data-st="${s}">${n}</button>`); b.onclick = () => { $('#tlSt').value = s; $('#tlSt').oninput(); }; pr.append(b); });
  $('.tl-row[data-m=pitch]').append(mk(sel('tlSpeed', 'السرعة (من غير ما تتغير النبرة)', [[0.75, '0.75× أبطأ'], [1, '1× عادي'], [1.25, '1.25×'], [1.5, '1.5×'], [2, '2× أسرع']])));
  $('#tlSpeed').value = 1;
  const rb = $('#tlRun');
  rb.before(mk('<div class="tl-row" data-m="denoise">' + sel('tlNr', 'قوة التنظيف', [[1, 'خفيفة'], [2, 'متوسطة'], [3, 'قوية']]) + '</div>'));
  $('#tlNr').value = 2;
  $('.tl-row[data-m=text]').append(mk(sel('tlModel', 'دقة التفريغ', [['Xenova/whisper-small', 'دقة عالية (تحميل ~250 ميجا أول مرة)'], ['Xenova/whisper-base', 'سريع (~80 ميجا)']])));
  const old = $('#tlFmt'); if (old) old.closest('.control-field').remove();
  rb.before(mk('<div class="tl-row" data-m="cut pitch denoise silence fade">' + sel('tlOutFmt', 'صيغة الملف الناتج', [['mp3', 'MP3'], ['wav', 'WAV (جودة خام)'], ['m4a', 'M4A'], ['ogg', 'OGG / Opus']]) + sel('tlKbps', 'الجودة', [[128, '128 kbps'], [192, '192 kbps'], [256, '256 kbps'], [320, '320 kbps']]) + '</div>'));
  $('#tlKbps').value = 192;
  // multi-image timeline
  const items = C.imgs = [];
  $('.tl-row[data-m=image]').innerHTML = '<div class="control-field" style="flex:1 1 100%"><label>صور الفيديو (تقدر تضيف أكتر من صورة)</label><label class="dz-btn" style="display:block;text-align:center;cursor:pointer">+ إضافة صور<input type="file" id="tlImgs" accept="image/*" multiple></label></div><div class="img-list" id="imgList" style="flex:1 1 100%"></div>';
  const spread = () => { const D = C.buf ? C.buf.duration : 0; items.forEach((it, i) => it.start = +(D * i / items.length).toFixed(1)); };
  const draw = () => { const L = $('#imgList'); L.innerHTML = ''; items.forEach((it, i) => { const d = mk('<div class="img-it"><img alt=""><label>يظهر من ثانية<input class="select-input" type="number" min="0" step="0.5"></label><button type="button" class="outline-btn" aria-label="حذف الصورة">✕</button></div>'); d.querySelector('img').src = it.url; const n = d.querySelector('input'); n.value = it.start; n.oninput = () => it.start = +n.value; d.querySelector('button').onclick = () => { items.splice(i, 1); spread(); draw(); }; L.append(d); }); };
  $('#tlImgs').onchange = e => { [...e.target.files].forEach(f => items.push({ file: f, url: URL.createObjectURL(f), start: 0 })); e.target.value = ''; spread(); draw(); };
  C.onload = () => { spread(); draw(); };
  const HT = {
    denoise: ['بيشيل الهسهسة وصوت الخلفية من غير ما يقصّر الملف. الكلام بيفضل زي ما هو.', 'نظّف الصوت'],
    pitch: ['النبرة بتتغير من غير ما السرعة تتغير. اختار شخصية جاهزة أو حرّك السلايدر، وتقدر كمان تغيّر السرعة لوحدها.', 'طبّق التغيير'],
    silence: ['بيقص الأجزاء اللي مفيهاش كلام بذكاء، ويسيب وقفات طبيعية بين الجمل.', 'احذف الصمت'],
    image: ['ضيف صورة أو أكتر، وكل صورة تظهر من الثانية اللي تحددها (موزّعة تلقائيًا). بعدها اضغط اصنع الفيديو.', 'اصنع الفيديو'],
    text: ['بيحوّل الكلام لنص وترجمة SRT. الدقة بتزيد مع الصوت الواضح، والغنا والموسيقى بيقللوها.', 'ابدأ التفريغ']
  };
  const h = $('.tl-hint'), lb = $('#tlRun span');
  $$('.tl-mode').forEach(b => b.addEventListener('click', () => { const t = HT[b.dataset.mode]; if (t && h && lb) { h.textContent = t[0]; lb.textContent = t[1]; } }));
  C.show();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run(); })();
