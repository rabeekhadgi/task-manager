/* Sign-in page interactions. Decorative only: nothing here touches app data. */
(() => {
  const box = document.querySelector('#welcome .lp');
  if (!box) return;
  const hero = box.closest('.wl-hero'), row = document.querySelector('.lp-x');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shown = () => document.body.classList.contains('out') && !document.hidden;

  box.querySelectorAll('.lp-week span')[new Date().getDay()].classList.add('now');

  // the preview tilts gently toward the mouse
  const tilt = (x, y) => { box.style.setProperty('--x', x); box.style.setProperty('--y', y); };
  hero.addEventListener('pointermove', e => {
    if (calm || e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    tilt((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1);
  });
  hero.addEventListener('pointerleave', () => tilt(0, 0));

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
