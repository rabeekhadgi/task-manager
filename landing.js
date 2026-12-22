/* Sign-in page interactions. Decorative only: nothing here touches app data. */
(() => {
  const box = document.querySelector('#welcome .lp');
  if (!box) return;
  const row = document.querySelector('.lp-x');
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

  // Feature columns. To add or remove a feature, edit this list only: [name, short line, icon path]
  const FEATURES = [
    ['Tasks', 'From to-do to done.', 'M9 11l3 3 8-8M20 12v7H4V5h11'],
    ['Leave and holidays', 'Plan your time off.', 'M4 6.5h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4'],
    ['Client Directory', 'Every contact, close at hand.', 'M5 20.5V3.5h9v17M14 8.5h5v12M3 20.5h18M8 7.5h2M8 11.5h2'],
    ['Policies', 'How we work, in writing.', 'M12 3l8 3v5.5c0 4.5-3.2 7.8-8 9.5-4.8-1.7-8-5-8-9.5V6zM9 12l2 2 4-4']
  ];
  row.innerHTML = FEATURES.map(([name, line, d], i) => `<div class="lp-f" style="--i:${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${d}"/></svg><b>${name}</b><span>${line}</span></div>`).join('');

  // a tap on a phone does what hovering does with a mouse
  row.addEventListener('click', e => {
    const f = e.target.closest('.lp-f');
    [...row.children].forEach(x => x.classList.toggle('on', x === f && !x.classList.contains('on')));
  });

  if (!calm && 'IntersectionObserver' in window) {
    row.classList.add('wait');
    const seen = new IntersectionObserver(list => {
      if (list[0].isIntersecting) { row.classList.remove('wait'); seen.disconnect(); }
    }, { threshold: .3 });
    seen.observe(row);
  }
})();
