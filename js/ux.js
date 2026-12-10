(()=>{const run=()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
document.body.classList.add('app');
const vp=$('meta[name=viewport]');if(vp)vp.content='width=device-width, initial-scale=1, viewport-fit=cover';
const SH={studio:'الاستوديو',tools:'الأدوات',batch:'الدفعات',player:'المشغل',guide:'الدليل'};
$$('.tab-btn').forEach(b=>{const l=[...b.querySelectorAll('span')].find(s=>!s.classList.contains('tab-badge'));if(!l)return;const t=l.textContent;l.innerHTML='<span class="lbl-l">'+t+'</span><span class="lbl-s">'+SH[b.dataset.tab]+'</span>';b.title=t;b.setAttribute('aria-label',t);b.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}))});
$$('.icon-action-btn').forEach(b=>b.setAttribute('aria-label',b.title));
const p=$('.pill-tag span');if(p)p.textContent='معالجة محلية 100% • بدون رفع ملفات';
const T=['ملفاتك تفضل على جهازك','يشتغل بدون إنترنت','5 صيغ صوت'];
$$('.trust-item').forEach((e,i)=>{if(T[i]&&e.lastChild)e.lastChild.textContent=T[i]});
$$('label.dropzone').forEach(d=>{if(d.querySelector('.dz-btn'))return;const b=document.createElement('span');b.className='dz-btn';b.textContent=d.id==='dropzone'?'اختيار فيديو':'اختيار ملف';d.appendChild(b)});
if(matchMedia('(pointer:coarse)').matches){const t=$('#dropzone .dropzone-title');if(t)t.textContent='اختار فيديو من جهازك'}
const H={cut:['حدد من أي ثانية لأي ثانية، وهنقصلك الجزء ده بس.','قص الجزء المحدد'],pitch:['السلايدر لفوق = صوت أرفع، ولتحت = صوت أتخن. السرعة بتتغير مع النبرة.','غيّر النبرة'],image:['اختار صورة + ملف صوت ويطلعلك فيديو. التسجيل في الوقت الحقيقي، فسيب الصفحة مفتوحة.','اصنع الفيديو'],text:['بيحوّل الكلام لنص مكتوب وملف ترجمة SRT. أول مرة بينزّل نموذج حوالي 80 ميجا.','ابدأ التفريغ'],silence:['بيشيل الفراغات الطويلة من المحاضرات والبودكاست.','احذف الصمت'],fade:['ارفع مستوى الصوت وضيف دخول وخروج تدريجي.','طبّق وحمّل']};
const row=$('.tl-row');if(row){const h=document.createElement('div');h.className='tl-hint';h.setAttribute('role','note');row.before(h);const run=$('#tlRun span');
const set=m=>{if(!H[m])return;h.textContent=H[m][0];if(run)run.textContent=H[m][1]};
$$('.tl-mode').forEach(b=>b.addEventListener('click',()=>set(b.dataset.mode)));
set(($('.tl-mode.active')||{dataset:{mode:'cut'}}).dataset.mode);
const f=$('#tlFile');if(f)f.addEventListener('change',()=>{const t=f.closest('label').querySelector('.dropzone-title');if(f.files[0]&&t)t.textContent='✓ '+f.files[0].name})}
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run()})();
