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

  // Feature panels. To add or remove a feature, edit this list only: [name, sentence, tags, icon path]
  const FEATURES = [
    ['Tasks', 'Assign work, send it for review and track it to done.', ['To Do', 'In Progress', 'In Review', 'Done'], 'M9 11l3 3 8-8M20 12v7H4V5h11'],
    ['Leave', 'Request time off and follow its approval.', ['Casual', 'Sick', 'Balance'], 'M4 6.5h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4M9 15.5l2 2 4-4'],
    ['Holidays', 'See the next holiday and the full calendar.', ['Next holiday', 'Calendar'], 'M12 4v3M7 10L5.3 8.3M17 10l1.7-1.7M7 15a5 5 0 0 1 10 0M3 15h18M6 19h12'],
    ['Client Directory', 'Find a client’s people and links in seconds.', ['Contacts', 'Links', 'Deliverables'], 'M5 20.5V3.5h9v17M14 8.5h5v12M3 20.5h18M8 7.5h2M8 11.5h2'],
    ['Policies', 'Read and search the company rules.', ['Conduct', 'Leave', 'Pay and benefits'], 'M12 3l8 3v5.5c0 4.5-3.2 7.8-8 9.5-4.8-1.7-8-5-8-9.5V6zM9 12l2 2 4-4']
  ];
  row.innerHTML = FEATURES.map(([name, text, tags, d]) => `<button type="button" class="lp-p" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span><b>${name}</b><span class="lp-more"><span>${text}</span><span class="lp-tags">${tags.map((t, i) => `<i style="--d:${.25 + i * .07}s">${t}</i>`).join('')}</span></span></span></button>`).join('');
  const panels = [...row.children];
  let at = 0, auto = !calm;
  const open = i => {
    at = i;
    panels.forEach((p, n) => {
      p.classList.toggle('on', n === i);
      p.classList.toggle('auto', auto && n === i);
      p.setAttribute('aria-expanded', n === i);
    });
  };
  // they take turns until the visitor picks one
  const pick = e => { const p = e.target.closest('.lp-p'); if (p) { auto = false; open(panels.indexOf(p)); } };
  row.addEventListener('click', pick);
  row.addEventListener('focusin', pick);
  row.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') pick(e); });
  row.addEventListener('animationend', e => { if (auto && e.target.classList.contains('lp-p') && shown()) open((at + 1) % panels.length); });
  open(0);

  if (!calm && 'IntersectionObserver' in window) {
    row.classList.add('wait');
    const seen = new IntersectionObserver(list => {
      if (list[0].isIntersecting) { row.classList.remove('wait'); seen.disconnect(); open(at); }
    }, { threshold: .2 });
    seen.observe(row);
  }
})();
