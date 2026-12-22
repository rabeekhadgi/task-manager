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

  // Feature names. To add or remove a feature, edit this list only: [name, sentence]
  const FEATURES = [
    ['Tasks', 'Assign work, send it for review and track it to done.'],
    ['Leave', 'Request time off and follow its approval.'],
    ['Holidays', 'See what is coming up across the whole year.'],
    ['Client Directory', 'Find a client’s people and links in seconds.'],
    ['Policies', 'Read and search the company rules.']
  ];
  row.innerHTML = `<div class="lp-names">${FEATURES.map(([name]) => `<button type="button" class="lp-n">${name}</button>`).join('')}</div><p class="lp-say"></p>`;
  const names = [...row.querySelectorAll('.lp-n')], say = row.querySelector('.lp-say');
  let at = 0, auto = !calm;
  const open = i => {
    at = i;
    names.forEach((n, k) => {
      n.classList.toggle('on', k === i);
      n.classList.toggle('auto', auto && k === i);
      n.setAttribute('aria-pressed', k === i);
    });
    say.innerHTML = `<span>${FEATURES[i][1]}</span>`; // a new element, so it animates in again
  };
  // they take turns until the visitor picks one
  const pick = e => {
    const n = e.target.closest('.lp-n');
    if (!n) return;
    const i = names.indexOf(n);
    auto = false;
    if (i !== at) open(i); else n.classList.remove('auto');
  };
  row.addEventListener('click', pick);
  row.addEventListener('focusin', pick);
  row.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') pick(e); });
  row.addEventListener('animationend', e => { if (auto && e.target.classList.contains('lp-n') && shown()) open((at + 1) % names.length); });
  open(0);

  if (!calm && 'IntersectionObserver' in window) {
    row.classList.add('wait');
    const seen = new IntersectionObserver(list => {
      if (list[0].isIntersecting) { row.classList.remove('wait'); seen.disconnect(); open(at); }
    }, { threshold: .2 });
    seen.observe(row);
  }
})();
