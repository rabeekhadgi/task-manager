/* Sign-in page interactions. Decorative only: nothing here touches app data. */
(() => {
  const box = document.querySelector('#welcome .lp');
  if (!box) return;
  const hero = box.closest('.wl-hero'), row = document.querySelector('.lp-row');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shown = () => document.body.classList.contains('out') && !document.hidden;

  box.querySelectorAll('.lp-week span')[new Date().getDay()].classList.add('now');

  // cards lean toward the mouse, with a soft light under it
  hero.addEventListener('pointermove', e => {
    if (calm || e.pointerType !== 'mouse') return;
    const r = box.getBoundingClientRect(), clamp = v => Math.max(-1, Math.min(1, v));
    box.style.setProperty('--x', clamp((e.clientX - r.left) / r.width * 2 - 1));
    box.style.setProperty('--y', clamp((e.clientY - r.top) / r.height * 2 - 1));
    const c = e.target.closest('.lp-c');
    if (!c) return;
    const b = c.getBoundingClientRect();
    c.style.setProperty('--mx', e.clientX - b.left + 'px');
    c.style.setProperty('--my', e.clientY - b.top + 'px');
  });
  hero.addEventListener('pointerleave', () => { box.style.setProperty('--x', 0); box.style.setProperty('--y', 0); });

  // tasks tick themselves until the visitor taps one
  const tasks = [...box.querySelectorAll('.lp-t')];
  let touched = false, step = 0;
  box.addEventListener('click', e => { const t = e.target.closest('.lp-t'); if (t) { touched = true; t.classList.toggle('done'); } });
  if (!calm) setInterval(() => {
    if (touched || !shown()) return;
    step = (step + 1) % 3;
    tasks[0].classList.toggle('done', step > 0);
    tasks[1].classList.toggle('done', step > 1);
  }, 2400);

  // the row below rises into view
  if (!calm && 'IntersectionObserver' in window) {
    row.classList.add('wait');
    const seen = new IntersectionObserver(list => {
      if (list[0].isIntersecting) { row.classList.remove('wait'); seen.disconnect(); }
    }, { threshold: .2 });
    seen.observe(row);
  }
})();
