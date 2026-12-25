/* Sign-in page interactions. Decorative only: nothing here touches app data. */
(() => {
  const box = document.querySelector('#welcome .lp');
  if (!box) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shown = () => document.body.classList.contains('out') && !document.hidden;

  box.querySelectorAll('.lp-week span')[new Date().getDay()].classList.add('now');

  // the light eases after the mouse; the cards themselves never move
  const cards = [...box.querySelectorAll('.lp-c')];
  let aim = null, pos = null, running = false;
  const glide = () => {
    pos.x += (aim.x - pos.x) * .12;
    pos.y += (aim.y - pos.y) * .12;
    cards.forEach(c => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (pos.x - r.left).toFixed(1) + 'px');
      c.style.setProperty('--my', (pos.y - r.top).toFixed(1) + 'px');
    });
    running = Math.abs(aim.x - pos.x) + Math.abs(aim.y - pos.y) > .5;
    if (running) requestAnimationFrame(glide);
  };
  box.addEventListener('pointermove', e => {
    if (calm || e.pointerType !== 'mouse') return;
    aim = { x: e.clientX, y: e.clientY };
    if (!box.classList.contains('lit')) { pos = { ...aim }; box.classList.add('lit'); } // start under the mouse, not from the last spot
    if (!running) { running = true; requestAnimationFrame(glide); }
  });
  box.addEventListener('pointerleave', () => box.classList.remove('lit'));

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
})();
