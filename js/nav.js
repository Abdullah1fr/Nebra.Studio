(() => { const run = () => {
  const g = document.querySelector('.tab-btn[data-tab=guide]'), c = document.querySelector('.nav-controls');
  if (!g || !c) return;
  g.classList.remove('tab-btn'); g.classList.add('icon-action-btn', 'help-btn');
  g.innerHTML = '<span aria-hidden="true">؟</span>'; g.title = 'دليل الاستخدام'; g.setAttribute('aria-label', 'دليل الاستخدام');
  c.prepend(g);
  const f = document.querySelector('.footer');
  if (f) { const a = document.createElement('a'); a.href = '#'; a.textContent = 'دليل الاستخدام'; a.onclick = e => { e.preventDefault(); g.click(); scrollTo({ top: 0, behavior: 'smooth' }); }; f.prepend(a); }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run(); })();
