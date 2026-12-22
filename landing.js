/* Sign-in page interactions. Decorative only: nothing here touches app data. */
(() => {
  const box = document.querySelector('#welcome .lp');
  if (!box) return;
  const hero = box.closest('.wl-hero'), row = document.querySelector('.lp-x');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shown = () => document.body.classList.contains('out') && !document.hidden;

  // a pill marks today, glides to the day you point at, then returns
  const week = box.querySelector('.lp-week'), days = [...week.querySelectorAll('span')], today = new Date().getDay();
  week.insertAdjacentHTML('beforeend', '<i class="lp-pill"></i>');
  const mark = i => { week.style.setProperty('--d', i); days.forEach((d, n) => d.classList.toggle('sel', n === i)); };
  days.forEach((d, i) => { d.addEventListener('pointerenter', () => mark(i)); d.addEventListener('click', () => mark(i)); });
  week.addEventListener('pointerleave', () => mark(today));
  mark(today);

  // a soft highlight follows you down the task list
  const list = box.querySelector('.lp-tasks');
  list.insertAdjacentHTML('beforeend', '<i class="lp-row-hi"></i>');
  const hi = list.lastElementChild;
  list.addEventListener('pointerover', e => {
    const t = e.target.closest('.lp-t');
    if (!t || e.pointerType !== 'mouse') return;
    Object.assign(hi.style, { top: t.offsetTop + 'px', height: t.offsetHeight + 'px', opacity: 1 });
  });
  list.addEventListener('pointerleave', () => { hi.style.opacity = 0; });

  // the leave balance counts up again, and its bar refills
  const leave = box.children[2], num = leave.querySelector('strong').firstChild, bar = leave.querySelector('.lp-bar i');
  let counting = false;
  const count = () => {
    if (calm || counting) return;
    counting = true;
    bar.style.transition = 'none'; bar.style.width = '0'; bar.offsetWidth;
    bar.style.transition = ''; bar.style.width = '';
    const from = performance.now();
    const tick = now => {
      const t = Math.max(0, Math.min(1, (now - from) / 900));
      num.nodeValue = Math.round(11 * (1 - Math.pow(1 - t, 3))) + ' ';
      if (t < 1) requestAnimationFrame(tick); else counting = false;
    };
    requestAnimationFrame(tick);
  };
  leave.addEventListener('pointerenter', count);

  // the holiday card swaps its date for a countdown while you are on it
  const holiday = box.children[3], date = holiday.lastElementChild, written = date.textContent;
  const left = Math.ceil((new Date(2027, 0, 15) - new Date()) / 864e5);
  if (left > 0) {
    holiday.addEventListener('pointerenter', () => { date.textContent = left === 1 ? 'Tomorrow' : `In ${left} days`; date.classList.add('lp-when'); });
    holiday.addEventListener('pointerleave', () => { date.textContent = written; date.classList.remove('lp-when'); });
  }

  // the layers ease toward the mouse like a light spring
  const aim = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, speed = { x: 0, y: 0 };
  let running = false;
  const step3d = () => {
    let moving = false;
    for (const k of ['x', 'y']) {
      speed[k] = (speed[k] + (aim[k] - pos[k]) * .02) * .84;
      pos[k] += speed[k];
      box.style.setProperty('--' + k, pos[k].toFixed(4));
      if (Math.abs(speed[k]) > .0005 || Math.abs(aim[k] - pos[k]) > .002) moving = true;
    }
    if (moving) requestAnimationFrame(step3d); else running = false;
  };
  const tilt = (x, y) => { aim.x = x; aim.y = y; if (!running) { running = true; requestAnimationFrame(step3d); } };
  hero.addEventListener('pointermove', e => {
    if (calm || e.pointerType !== 'mouse') return;
    const r = box.getBoundingClientRect(), near = v => Math.max(-1, Math.min(1, v));
    tilt(near((e.clientX - r.left - r.width / 2) / r.width), near((e.clientY - r.top - r.height / 2) / r.height));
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
