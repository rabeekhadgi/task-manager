/* =====================================================================
   LEAVE MODULE  (frontend)  ·  module version 1
   =====================================================================
   WHAT THIS FILE IS
   A self-contained feature, loaded by index.html with
   <script defer src="leave.js">. It draws the Leave page (#leave), the
   request form, the request detail view, and the leave items inside
   Notifications > Requests. It adds NO global behaviour to other pages.

   HOOKS IN index.html  (search index.html for "[LEAVE]" to find all)
   1. <link> to leave.css and <script defer> for this file.
   2. pageFromHash(): '#leave' -> 'leave'.
   3. slide(): 'leave' added to the page order list.
   4. moreTiles(): the "Leave" tile gets go = 'leave'.
   5. draw(): page === 'leave' -> leavePage(); the Back row also shows.
   6. badge(): the Alerts number also counts unread leave items (lvUnread).
   7. notes(): the Requests tab count and list come from lvUnread / lvNotesHtml.

   DATA
   The server sends S.leave = { fy, fys, approver, approvers, requests }
   (see LeaveModule.gs lvForList). Holidays come from the existing S.holidays.

   NEEDS FROM index.html  (globals that must exist)
   S, page, N, render, $, esc, icon, PATH, options, plural, today, stamp, toast,
   ask, queue, keep, enhance, calendar, floatPop, closePops, addDays, avatar, name,
   fmtAt, readSet, isUnread, markOne, itemKey, WARN.
   ===================================================================== */

const LVT = {
  Casual:    { limit: 12, d: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', hint: '12 days every fiscal year.' },
  Sick:      { limit: 12, d: 'M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0zM12 9v7', hint: '12 days every fiscal year.' },
  Maternity: { cap: 98, d: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z', hint: 'Up to 98 days, 60 of them paid.' },
  Paternity: { cap: 15, d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 13.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01', hint: 'Up to 15 paid days.' },
  Mourning:  { cap: 13, d: 'M12 2c1.8 2 2.8 3.4 2.8 4.8a2.8 2.8 0 0 1-5.6 0C9.2 5.4 10.200 4 12 2zM8 12h8v9H8z', hint: 'Up to 13 days.' }
};
const LV_PATH = { dots: 'M5 12h.01M12 12h.01M19 12h.01', out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', ok: 'M5 12l4 4 10-10', info: 'M12 8h.01M11 12h1v5h1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M17 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c2.2.6 4 2.3 4 5.2' };
const LVF = { type: '', status: '', year: '' };   // history filters; year '' means the current fiscal year
const LF = { type: '', from: '', to: '' };         // the request form

// ---------- small helpers ----------
const lvD = () => (S && S.leave) || null;
const lvReqs = () => (lvD() ? lvD().requests : []);
const lvIsApprover = () => !!(lvD() && lvD().approver);
const lvById = id => lvReqs().find(r => r.id === id);
const lvFyOf = d => ((lvD() || {}).fys || []).find(f => d >= f.start && d <= f.end) || null;
const lvTag = s => s === 'Pending' ? 'warn' : s === 'Approved' ? 'new' : s === 'Cancelled' ? 'skip' : '';
const lvLabel = t => t + ' leave';
const lvDay = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', d.slice(0, 4) === today().slice(0, 4) ? { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' } : { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lvSpan = r => r.from === r.to ? lvDay(r.from) : lvDay(r.from) + ' – ' + lvDay(r.to);
const lvSpanOf = (a, b) => a === b ? lvDay(a) : lvDay(a) + ' – ' + lvDay(b);
const lvShortDay = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const lvFyText = f => `${new Date(f.start + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })} to ${new Date(f.end + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}`;

// Saturdays and holidays that apply to everyone are not counted (same rule as the server)
const lvHolSet = () => { const m = {}; (S.holidays || []).forEach(h => { if ((h.applies_to || 'Everyone') === 'Everyone' && h.ad_date) m[h.ad_date] = h.name; }); return m; };
const lvOffWhy = (d, hol) => new Date(d + 'T00:00Z').getUTCDay() === 6 ? 'Saturday' : hol[d] || '';
function lvCount(from, to) {
  const hol = lvHolSet(), out = { days: 0, sat: 0, hols: [] };
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const why = lvOffWhy(d, hol);
    if (!why) out.days++; else if (why === 'Saturday') out.sat++; else if (!out.hols.includes(why)) out.hols.push(why);
  }
  return out;
}
// Used, pending and unpaid days for one person in one fiscal year
function lvBal(email, label) {
  const o = {}; Object.keys(LVT).forEach(t => { o[t] = { used: 0, pending: 0, unpaid: 0 }; });
  lvReqs().forEach(r => {
    if (r.requester !== email || r.fy !== label || !o[r.type]) return;
    if (r.status === 'Approved') { o[r.type].used += r.days; o[r.type].unpaid += r.unpaid; } else if (r.status === 'Pending') o[r.type].pending += r.days;
  });
  return o;
}
const lvLeft = (b, t) => Math.max(0, LVT[t].limit - b[t].used - b[t].pending);
// Other people off during these dates (Approved or Pending)
const lvAlso = r => lvReqs().filter(x => x.id !== r.id && x.requester !== r.requester && (x.status === 'Approved' || x.status === 'Pending') && x.from <= r.to && x.to >= r.from);
const lvApproverNames = () => ((lvD() || {}).approvers || []).map(a => a.name).join(' or ') || 'the approver';
const lvNewId = () => (crypto.randomUUID ? crypto.randomUUID() : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

// ---------- the page ----------
function lvBalanceCard(t, b) {
  const lim = LVT[t].limit, u = b[t].used, p = b[t].pending, left = lvLeft(b, t), pct = Math.min(100, Math.round((u + p) / lim * 100));
  return `<div class="lvc"><small>${esc(lvLabel(t))}</small><b class="lvbig">${left}<span> left</span></b><div class="track"><i style="width:${pct}%"></i></div>`
    + `<small>${u} of ${lim} used${p ? ' · ' + p + ' pending' : ''}${b[t].unpaid ? ` · <em>${b[t].unpaid} unpaid</em>` : ''}</small></div>`;
}
function lvOtherRow(t, b) {
  const x = LVT[t];
  return `<div class="lvo"><span class="lvti">${icon(x.d)}</span><div><b>${esc(t)}</b><small>${esc(x.hint)}</small></div>${b[t].used ? `<span class="lvuse">${plural(b[t].used, 'day')} taken</span>` : ''}</div>`;
}
function lvRow(r) {
  const x = LVT[r.type] || { d: PATH.cal };
  return `<article class="hrow lvrow" data-lv-open="${esc(r.id)}" role="button" tabindex="0" aria-label="Open leave request">`
    + `<span class="lvti">${icon(x.d)}</span><div class="lvrb"><div class="hline"><b>${esc(lvSpan(r))}</b></div>`
    + `<small>${esc(lvLabel(r.type))} · ${plural(r.days, 'day')}${r.unpaid ? ` · <em>${r.unpaid} unpaid</em>` : ''}</small>`
    + (r.status === 'Rejected' && r.note ? `<small class="lvnote">“${esc(r.note)}”</small>` : '') + `</div><span class="htag ${lvTag(r.status)}">${esc(r.status)}</span></article>`;
}
function lvQueueCard(r) {
  const also = lvAlso(r), b = lvD().fy ? lvBal(r.requester, r.fy) : null;
  return `<article class="lvq" data-lv-open="${esc(r.id)}" role="button" tabindex="0" aria-label="Review request from ${esc(name(r.requester))}">${avatar(r.requester)}`
    + `<div class="lvqb"><div class="hline"><b>${esc(name(r.requester))}</b><span class="htag">${esc(r.type)}</span></div><small>${esc(lvSpan(r))} · ${plural(r.days, 'day')}</small>`
    + `<p>${esc(r.reason)}</p><div class="lvchips">${r.unpaid ? `<span class="htag warn">${plural(r.unpaid, 'unpaid day')}</span>` : ''}`
    + (also.length ? `<span class="htag skip">Also off: ${esc(also.slice(0, 2).map(x => name(x.requester).split(' ')[0]).join(', '))}${also.length > 2 ? ' +' + (also.length - 2) : ''}</span>` : '') + `</div></div>`
    + `<div class="lvqa"><button type="button" data-lv-reject="${esc(r.id)}">${icon(PATH.x)}Reject</button><button type="button" class="main" data-lv-approve="${esc(r.id)}">${icon(LV_PATH.ok)}Approve</button></div></article>`;
}
function lvTeamHtml(fy) {
  const rows = S.members.map(m => {
    const b = lvBal(m.email, fy.label), un = Object.keys(LVT).reduce((s, t) => s + b[t].unpaid, 0);
    return `<div class="lvtr">${avatar(m.email)}<b>${esc(m.name)}</b><span>${lvLeft(b, 'Casual')}<small>Casual left</small></span><span>${lvLeft(b, 'Sick')}<small>Sick left</small></span><span class="${un ? 'lvbad' : ''}">${un}<small>Unpaid</small></span></div>`;
  }).join('');
  return `<h3 class="mgrp">Team balances</h3><div class="lvteam">${rows}</div>`;
}
function leavePage() {
  const L = lvD();
  const title = fy => `<div class="head"><div><h2 class="title">Leave</h2>${fy ? `<small class="lvfy">FY ${esc(fy.label)} · ${esc(lvFyText(fy))}</small>` : ''}</div>${fy ? `<div class="actions"><button type="button" class="main" data-lv-new>${icon(PATH.plus)}Request Leave</button></div>` : ''}</div>`;
  if (!L) return title(null) + '<p class="empty">Leave is not ready yet. Deploy the new Code.gs and LeaveModule.gs as a new version.</p>';
  const fy = L.fy;
  if (!fy) return title(null) + `<p class="empty">The leave year is not set up yet.${S.me.role === 'Admin' || L.approver ? ' Add this fiscal year in the LeaveSettings tab of your sheet.' : ' Ask the admin to set it up.'}</p>`;
  const me = S.me.email, b = lvBal(me, fy.label), approver = L.approver;
  const queue = approver ? lvReqs().filter(r => r.status === 'Pending' && r.requester !== me).sort((a, c) => a.requestedAt.localeCompare(c.requestedAt)) : [];
  const unpaid = lvReqs().filter(r => r.requester === me && r.fy === fy.label && r.status === 'Approved' && r.unpaid);
  const unpaidDays = unpaid.reduce((s, r) => s + r.unpaid, 0);
  const yr = LVF.year || fy.label, q = LVF;
  const mine = lvReqs().filter(r => r.requester === me && (yr === 'all' || r.fy === yr) && (!q.type || r.type === q.type) && (!q.status || r.status === q.status));
  const filtering = !!(q.type || q.status || (q.year && q.year !== fy.label));
  const bar = `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span>`
    + `<select data-lvf="type" class="${q.type ? 'act' : ''}" aria-label="Type of leave"><option value="">All types</option>${options(Object.keys(LVT), q.type, lvLabel)}</select>`
    + `<select data-lvf="status" class="${q.status ? 'act' : ''}" aria-label="Status"><option value="">All statuses</option>${options(['Pending', 'Approved', 'Rejected', 'Cancelled'], q.status)}</select>`
    + (L.fys.length > 1 ? `<select data-lvf="year" class="${filtering && q.year && q.year !== fy.label ? 'act' : ''}" aria-label="Fiscal year">${options(L.fys.map(f => f.label).concat('all'), yr, x => x === 'all' ? 'All years' : 'FY ' + x)}</select>` : '')
    + `<button type="button" class="clear" data-lv-clear ${filtering ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button></div>`;
  return title(fy)
    + (queue.length ? `<h3 class="mgrp">Waiting for your decision <span class="htag warn">${queue.length}</span></h3><div class="lvqs">${queue.map(lvQueueCard).join('')}</div>` : '')
    + (unpaidDays ? `<div class="hbox lvdeduct">${icon(WARN)}<div><b>${plural(unpaidDays, 'day')} beyond your balance this year.</b> These unpaid days are deducted from your salary: ${esc(unpaid.map(r => lvShortDay(r.from) + (r.unpaid > 1 ? ' (' + r.unpaid + ')' : '')).join(', '))}.</div></div>` : '')
    + `<h3 class="mgrp">Your balance</h3><div class="lvbal">${lvBalanceCard('Casual', b)}${lvBalanceCard('Sick', b)}</div>`
    + (approver ? lvTeamHtml(fy) : '')
    + `<h3 class="mgrp">Your requests</h3>${bar}<div class="hlist" id="lvlist">${mine.map(lvRow).join('') || `<p class="empty">${filtering ? 'No requests match these filters.' : 'No leave requests yet. Use “Request Leave” when you need time off.'}</p>`}</div>`
    + `<h3 class="mgrp">Other leave</h3><div class="lvoth">${['Maternity', 'Paternity', 'Mourning'].map(t => lvOtherRow(t, b)).join('')}</div>`
    + `<p class="lvrules"><button type="button" data-lv-policy>${icon(LV_PATH.out)}Read the leave rules in Policies</button></p>`;
}

// ---------- the dialog (detail view and form share it) ----------
const lvdlg = document.createElement('dialog');
lvdlg.id = 'lvdlg'; lvdlg.setAttribute('aria-label', 'Leave'); lvdlg.className = 'lvdlg';
document.body.append(lvdlg);
addEventListener('hashchange', () => lvdlg.close());
let lvDown = false; // tapping the dim area outside the dialog closes it, like the task form
lvdlg.addEventListener('pointerdown', e => { lvDown = e.target === lvdlg; });
lvdlg.addEventListener('click', e => { if (lvDown && e.target === lvdlg) lvdlg.close(); lvDown = false; });
const lvX = `<button class="icon" type="button" data-lv-x aria-label="Close" title="Close">${icon(PATH.x)}</button>`;

function lvDetailHtml(r) {
  const me = S.me.email, mine = r.requester === me, pending = r.status === 'Pending', decide = pending && lvIsApprover() && !mine;
  const kv = (k, v, cls = '') => v ? `<div class="lvkv ${cls}"><span>${k}</span><b>${v}</b></div>` : '';
  const also = lvAlso(r), b = decide ? lvBal(r.requester, r.fy) : null;
  const decided = r.status === 'Pending' ? '' : `${esc(name(r.decidedBy))}${r.decidedAt ? ' · ' + esc(fmtAt(r.decidedAt)) : ''}`;
  return `<div class="dh"><h2>${esc(lvLabel(r.type))}</h2>${lvX}</div>
  <div class="db lvview">
    <div class="lvtop">${avatar(r.requester)}<div><b>${esc(mine ? 'You' : name(r.requester))}</b><small>Requested ${esc(fmtAt(r.requestedAt))}</small></div><span class="htag ${lvTag(r.status)}">${esc(r.status)}</span></div>
    <div class="lvkvs">${kv('Dates', esc(lvSpan(r)))}${kv('Days of leave', String(r.days))}${r.unpaid ? kv('Unpaid days', r.unpaid + ' · deducted from salary', 'lvbad') : ''}</div>
    ${kv('Reason', esc(r.reason), 'lvwide')}
    ${decide && b && LVT[r.type].limit ? kv(esc(name(r.requester)) + '’s ' + r.type.toLowerCase() + ' leave', `${lvLeft(b, r.type)} left of ${LVT[r.type].limit} this year`, 'lvwide') : ''}
    ${also.length ? kv('Also off at the same time', also.map(x => esc(name(x.requester)) + ', ' + esc(lvSpan(x))).join('<br>'), 'lvwide') : ''}
    ${!pending ? kv(r.status === 'Cancelled' ? 'Cancelled' : r.status, decided, 'lvwide') : ''}${r.note ? kv('Note', esc(r.note), 'lvwide') : ''}
    ${decide ? `<div class="fld lvnotef"><label for="lv-note">Note for ${esc(name(r.requester).split(' ')[0])} <span class="lvopt">optional</span></label><textarea id="lv-note" rows="2" maxlength="300" placeholder="Shown to them with your decision"></textarea></div>` : ''}
  </div>
  <div class="df"><button type="button" data-lv-x>Close</button>
    ${decide ? `<button type="button" data-lv-d="reject" data-lv-id="${esc(r.id)}">${icon(PATH.x)}Reject</button><button type="button" class="main" data-lv-d="approve" data-lv-id="${esc(r.id)}">${icon(LV_PATH.ok)}Approve</button>` : ''}
    ${mine && pending ? `<button type="button" class="pdel" data-lv-cancel="${esc(r.id)}">Cancel request</button>` : ''}
  </div>`;
}
function lvShow(id) {
  const r = lvById(id); if (!r) return;
  lvdlg.dataset.mode = 'view'; lvdlg.dataset.id = id;
  lvdlg.innerHTML = lvDetailHtml(r);
  if (!lvdlg.open) lvdlg.showModal();
  lvdlg.tabIndex = -1; lvdlg.style.outline = 'none'; lvdlg.focus(); // open with nothing highlighted
}

// ---------- the request form ----------
const LV_RARE = ['Maternity', 'Paternity', 'Mourning'];
function lvFormHtml() {
  const main = ['Casual', 'Sick'].map(t => `<button type="button" data-lv-type="${t}" class="${LF.type === t ? 'on' : ''}" aria-pressed="${LF.type === t}">${icon(LVT[t].d)}${t}</button>`).join('');
  const more = `<button type="button" class="lvmore" data-lv-more aria-haspopup="listbox">${icon(LV_PATH.dots)}<span>Other</span>${icon(PATH.chev)}</button>`;
  return `<div class="dh"><h2>Request Leave</h2>${lvX}</div>
  <div class="db lvform">
    <div class="fld"><label>Type of leave</label><div class="seg lvseg" id="lv-types" role="group" aria-label="Type of leave">${main}${more}</div><p class="small lvhint" id="lv-thint"></p>
      <div class="datepop lvpop" id="lvpop" popover="manual" hidden>${LV_RARE.map(t => `<button type="button" class="lvpo" data-lv-type="${t}"><span class="lvti">${icon(LVT[t].d)}</span><span><b>${t}</b><small>${esc(LVT[t].hint)}</small></span></button>`).join('')}</div></div>
    <div class="fld"><label>Dates</label><div class="sel lvrange" data-x="1"><button type="button" class="selbtn" id="lv-dbtn" aria-label="Choose leave dates">${icon(PATH.cal)}<span class="ph">Select a day or a range</span></button><div class="datepop" popover="manual" hidden></div></div></div>
    <div id="lv-sum"></div>
    <div class="fld"><label for="lv-reason">Reason</label><textarea id="lv-reason" rows="3" maxlength="300" placeholder="A short reason"></textarea></div>
  </div>
  <div class="df"><button type="button" data-lv-x>Cancel</button><button type="button" class="main" data-lv-send>Send request</button></div>`;
}
function lvOpenForm() {
  Object.assign(LF, { type: '', from: '', to: '' });
  lvdlg.dataset.mode = 'form'; lvdlg.dataset.id = '';
  lvdlg.innerHTML = lvFormHtml();
  lvRangePicker(lvdlg.querySelector('.lvrange'));
  lvTypeHint(); lvSummary();
  if (!lvdlg.open) lvdlg.showModal();
  lvdlg.tabIndex = -1; lvdlg.style.outline = 'none'; lvdlg.focus(); // open with nothing highlighted
}
function lvTypeHint() {
  const el = lvdlg.querySelector('#lv-thint'); if (!el) return;
  const t = LF.type, fy = lvD() && lvD().fy;
  if (!t) { el.textContent = ''; return; }
  if (LVT[t].limit && fy) { const b = lvBal(S.me.email, fy.label); el.textContent = `${LVT[t].hint} You have ${lvLeft(b, t)} left.`; } else el.textContent = LVT[t].hint;
}
const lvShortWd = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
function lvPaintDates() {
  const sp = lvdlg.querySelector('#lv-dbtn span'); if (!sp) return;
  sp.textContent = LF.from ? lvSpanOf(LF.from, LF.to) : 'Select a day or a range';
  sp.classList.toggle('ph', !LF.from);
}
// Works out the days and every warning for what is chosen so far
function lvCalc() {
  const out = { ready: false, days: 0, unpaid: 0, notes: [], warns: [], error: '' };
  if (!LF.type || !LF.from) return out;
  const L = lvD(), fy = lvFyOf(LF.from), t = LF.type;
  if (!fy) { out.error = 'This year is not set up yet. Ask the admin to add it in the LeaveSettings tab.'; return out; }
  if (!lvFyOf(LF.to) || lvFyOf(LF.to).label !== fy.label) { out.error = 'A request cannot cross two fiscal years. Send one request for each year.'; return out; }
  const c = lvCount(LF.from, LF.to); out.days = c.days; out.ready = true;
  const skipped = [c.sat ? plural(c.sat, 'Saturday') : '', ...c.hols].filter(Boolean);
  if (skipped.length) out.notes.push('Not counted: ' + skipped.join(', '));
  if (!c.days) { out.error = 'Those days are already off. Pick working days.'; return out; }
  const clash = lvReqs().find(r => r.requester === S.me.email && (r.status === 'Pending' || r.status === 'Approved') && r.from <= LF.to && r.to >= LF.from);
  if (clash) { out.error = 'You already have leave on ' + lvSpan(clash) + '.'; return out; }
  if (LVT[t].cap && c.days > LVT[t].cap) { out.error = `${t} leave is up to ${LVT[t].cap} days.`; return out; }
  if (LVT[t].limit) {
    const b = lvBal(S.me.email, fy.label), left = lvLeft(b, t);
    out.unpaid = Math.max(0, c.days - left); out.after = Math.max(0, left - c.days);
  }
  if (t === 'Casual') {
    const lead = Math.round((new Date(LF.from + 'T00:00Z') - new Date(today() + 'T00:00Z')) / 864e5), need = c.days <= 3 ? 3 : 7;
    if (lead < need) out.warns.push(`The policy asks for ${need === 3 ? '3 days' : '1 week'} notice for ${c.days <= 3 ? '1 to 3 days' : 'more than 3 days'} of casual leave. You can still send it.`);
  }
  return out;
}
function lvSummary() {
  const box = lvdlg.querySelector('#lv-sum'); if (!box) return;
  const c = lvCalc(), t = LF.type, line = (k, v, cls = '') => `<div class="lvl"><span>${k}</span><b class="${cls}">${v}</b></div>`;
  if (!c.ready && !c.error) { box.innerHTML = `<div class="hbox lvsum"><small>Pick a type and dates to see how many days will be counted.</small></div>`; return; }
  let h = '';
  if (c.ready && c.days && !c.error) {
    h += `<div class="lvhd"><b class="lvn">${c.days}</b><div><span>${c.days === 1 ? 'day' : 'days'} of ${esc(t.toLowerCase())} leave</span>${c.notes.length ? `<small>${esc(c.notes.join(' · '))}</small>` : ''}</div></div>`;
    if (LVT[t].limit) h += line('Left after this', plural(c.after, 'day')) + line('Unpaid', c.unpaid ? plural(c.unpaid, 'day') : 'None', c.unpaid ? 'lvbad' : 'lvgood');
  } else if (c.notes.length) h += `<small class="lvskip">${esc(c.notes.join(' · '))}</small>`;
  box.innerHTML = (h ? `<div class="hbox lvsum">${h}</div>` : '') + (c.error ? `<div class="hbox lvwarn lverr">${icon(WARN)}<span>${esc(c.error)}</span></div>` : '')
    + c.warns.map(w => `<div class="hbox lvwarn">${icon(LV_PATH.info)}<span>${esc(w)}</span></div>`).join('');
}
function lvSetType(t) {
  LF.type = t;
  lvdlg.querySelectorAll('[data-lv-type]').forEach(b => { const on = b.dataset.lvType === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const more = lvdlg.querySelector('[data-lv-more]'), pop = lvdlg.querySelector('#lvpop');
  if (more) { const rare = LV_RARE.includes(t); more.classList.toggle('on', rare); more.querySelector('span').textContent = rare ? t : 'Other'; more.firstElementChild.outerHTML = icon(rare ? LVT[t].d : LV_PATH.dots); }
  if (pop) pop.hidden = true;
  lvTypeHint(); lvSummary();
}
function lvMoreOpen(btn) {
  const pop = lvdlg.querySelector('#lvpop'); if (!pop) return;
  if (!pop.hidden) { pop.hidden = true; return; }
  closePops();
  pop.hidden = false;
  if (pop.showPopover && !pop.matches(':popover-open')) pop.showPopover();
  floatPop(btn, pop);
}

// One button: tap a start day and then an end day (the same way the Archive date filter works)
function lvRangePicker(box) {
  const btn = box.querySelector('.selbtn'), pop = box.querySelector('.datepop');
  let start = '', pressed = false;
  const bounds = () => { const fy = (lvD() || {}).fy, floor = addDays(today(), -7); return { min: fy && fy.start > floor ? fy.start : floor, max: fy ? fy.end : '' }; };
  const decorate = () => { // Saturdays and holidays look different, so people see what is not counted
    const hol = lvHolSet();
    pop.querySelectorAll('[data-d]').forEach(b => { const why = lvOffWhy(b.dataset.d, hol); b.classList.toggle('lvoff', !!why); if (why) b.title = why + ' · not counted'; else b.removeAttribute('title'); });
  };
  const apply = (a, b) => { LF.from = a; LF.to = b; pop.hidden = true; lvPaintDates(); lvSummary(); };
  const dayAt = e => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-d]'); return b && pop.contains(b) && !b.disabled ? b.dataset.d : ''; };
  const preview = end => {
    const lo = end < start ? end : start, hi = end < start ? start : end;
    pop.querySelectorAll('[data-d]').forEach(b => { const d = b.dataset.d; b.classList.toggle('on', d === lo || d === hi); b.classList.toggle('mid', d > lo && d < hi); });
    pop.querySelector('.rh').textContent = '';
  };
  pop.onpointermove = e => { const d = start && dayAt(e); if (d) preview(d); };
  pop.onpointerdown = e => { const d = !start && dayAt(e); if (!d) return; start = d; pressed = true; preview(d); };
  pop.onpointerup = e => { const d = dayAt(e), first = pressed; pressed = false; if (start && d && (!first || d !== start)) apply(d < start ? d : start, d < start ? start : d); };
  pop.onpointercancel = () => { pressed = false; };
  const paint = () => {
    pop.innerHTML = `<div class="cal"></div><small class="rh">${start ? '' : 'Pick the start day'}</small>`;
    const { min, max } = bounds(), from = start || LF.from, to = start || LF.to;
    calendar(pop.querySelector('.cal'), to || from, min, max, d => {
      if (!start) { start = d; paint(); return; }
      apply(d < start ? d : start, d < start ? start : d);
    }, from ? [from, to] : null);
    const cal = pop.querySelector('.cal'), base = cal.onclick;
    cal.onclick = e => { if (e.detail && e.target.closest('[data-d]')) return e.stopPropagation(); base(e); }; // mouse and touch are handled above; this stays for the keyboard
    decorate(); floatPop(btn, pop);
  };
  pop.addEventListener('click', () => setTimeout(() => { if (!pop.hidden) { decorate(); floatPop(btn, pop); } }, 0), true); // a new month needs the same marks
  btn.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    const open = pop.hidden; closePops(); if (!open) return;
    start = ''; pop.hidden = false;
    if (pop.showPopover && !pop.matches(':popover-open')) pop.showPopover();
    paint();
  };
  pop.onclick = e => {
    e.stopPropagation(); e.preventDefault();
  };
  box.onkeydown = e => { if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); e.stopPropagation(); pop.hidden = true; } };
}

// ---------- the actions ----------
// Opens Policies and scrolls straight to the Leave section (waits for the list if it is still loading)
function lvPolicy() {
  page = 'policies'; P.q = ''; loadPolicies(); render();
  let tries = 0;
  const go = () => {
    const i = P.list ? pCats().findIndex(c => c.name === 'Leave') : -1, el = i >= 0 && document.getElementById('ps-' + i);
    if (el) return el.scrollIntoView({ block: 'start' });
    if (++tries < 40 && page === 'policies') setTimeout(go, 100);
  };
  go();
}
function lvSend() {
  const L = lvD(), reason = (lvdlg.querySelector('#lv-reason').value || '').replace(/\s+/g, ' ').trim();
  if (!LF.type) return toast('Choose a type of leave.');
  if (!LF.from) return toast('Choose the dates.');
  const c = lvCalc(); if (c.error) return toast(c.error);
  if (reason.length < 3) return toast('Add a short reason.');
  const fy = lvFyOf(LF.from), stampNow = stamp(), approver = L.approver;
  const r = { id: lvNewId(), requester: S.me.email, type: LF.type, from: LF.from, to: LF.to || LF.from, days: c.days, unpaid: c.unpaid, reason, status: approver ? 'Approved' : 'Pending',
    requestedAt: stampNow, decidedBy: approver ? S.me.email : '', decidedAt: approver ? stampNow : '', note: '', fy: fy.label, updatedAt: stampNow };
  L.requests.unshift(r); keep(); lvdlg.close(); render();
  toast(approver ? 'Leave added' : 'Request sent to ' + lvApproverNames());
  queue('leave', { op: 'request', id: r.id, type: r.type, from: r.from, to: r.to, reason }, res => lvMerge(res.req));
}
function lvMerge(req) {
  const L = lvD(); if (!L || !req) return;
  const i = L.requests.findIndex(x => x.id === req.id);
  if (i >= 0) L.requests[i] = req; else L.requests.unshift(req);
  keep(); render();
}
function lvDecide(id, decision, note) {
  const r = lvById(id); if (!r) return;
  r.status = decision === 'approve' ? 'Approved' : 'Rejected'; r.decidedBy = S.me.email; r.decidedAt = stamp(); r.note = note;
  keep(); lvdlg.close(); render();
  toast(decision === 'approve' ? 'Approved. ' + name(r.requester).split(' ')[0] + ' is notified.' : 'Rejected. ' + name(r.requester).split(' ')[0] + ' is notified.');
  queue('leave', { op: 'decide', id, decision, note }, res => lvMerge(res.req));
}
function lvCancel(id) {
  const r = lvById(id); if (!r) return;
  ask('Cancel this request?', `${lvLabel(r.type)} for ${lvSpan(r)} will be withdrawn.`, 'Cancel request').then(ok => {
    if (!ok) return;
    r.status = 'Cancelled'; r.decidedBy = S.me.email; r.decidedAt = stamp(); r.unpaid = 0;
    keep(); lvdlg.close(); render(); toast('Request cancelled');
    queue('leave', { op: 'cancel', id }, res => lvMerge(res.req));
  });
}

// ---------- notifications: the Requests tab ----------
// One item per request. Its time is the decision time once decided, so a decision shows up as new for the person who asked.
function lvNoteItems() {
  const L = lvD(); if (!L || !S) return [];
  const me = S.me.email;
  return L.requests.filter(r => r.requester === me || L.approver).map(r => {
    const done = r.status !== 'Pending';
    return { id: 'lv-' + r.id, req: r, at: (done ? r.decidedAt : r.requestedAt) || r.requestedAt, by: done ? r.decidedBy : r.requester };
  }).sort((a, b) => b.at.localeCompare(a.at));
}
function lvUnread() {
  if (!lvD() || !S) return 0;
  const read = readSet();
  return lvNoteItems().filter(c => c.by !== S.me.email && isUnread(c, read)).length;
}
function lvNoteText(c) {
  const r = c.req, me = S.me.email, mine = r.requester === me, who = `<b>${esc(name(r.requester))}</b>`, lv = esc(r.type.toLowerCase() + ' leave'), n = plural(r.days, 'day');
  if (r.status === 'Pending') return mine ? `You requested ${n} of ${lv}` : `${who} requested ${n} of ${lv}`;
  const by = r.decidedBy === me ? 'You' : `<b>${esc(name(r.decidedBy))}</b>`;
  if (r.status === 'Cancelled') return mine ? `You cancelled your ${lv} request` : `${who} cancelled a ${lv} request`;
  const verb = r.status === 'Approved' ? 'approved' : 'rejected';
  return mine ? `${by} ${verb} your ${lv}` : `${by} ${verb} ${who}’s ${lv}`;
}
function lvNotesHtml() {
  if (!lvD()) return '<p class="empty">No requests yet. Leave requests will show up here.</p>';
  const read = readSet(), want = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }[N.req];
  const all = lvNoteItems(), list = all.filter(c => !want || c.req.status === want);
  return list.map(c => {
    const r = c.req, fresh = c.by !== S.me.email && isUnread(c, read);
    return `<button type="button" class="notif${fresh ? ' new' : ''}" data-lv-note="${esc(r.id)}" data-lv-key="${esc(itemKey(c))}">${avatar(c.by)}<span class="nb"><span class="nt">${lvNoteText(c)}</span>`
      + `<small>${esc(fmtAt(c.at))} · ${esc(lvSpan(r))} · ${plural(r.days, 'day')}${r.status === 'Rejected' && r.note ? ' · “' + esc(r.note) + '”' : ''}</small></span><span class="htag ${lvTag(r.status)}">${esc(r.status)}</span>${fresh ? '<span class="dot"></span>' : ''}</button>`;
  }).join('') || `<p class="empty">${all.length ? 'No requests match this filter.' : 'No requests yet. Leave requests will show up here.'}</p>`;
}

// ---------- events ----------
document.addEventListener('click', e => {
  if (!S) return;
  const t = e.target;
  if (t.closest('#lvdlg')) return;
  const note = t.closest('[data-lv-note]');
  if (note) {
    markOne(note.dataset.lvKey); note.classList.remove('new'); const dot = note.querySelector('.dot'); if (dot) dot.remove();
    const c = $('view').querySelector('[data-ntab="requests"] .cnt'), n = lvUnread(); if (c) { if (n) c.textContent = n; else c.remove(); }
    if (typeof badge === 'function') badge();
    return lvShow(note.dataset.lvNote);
  }
  const ap = t.closest('[data-lv-approve]'); if (ap) { e.stopPropagation(); return lvDecide(ap.dataset.lvApprove, 'approve', ''); }
  const rj = t.closest('[data-lv-reject]'); if (rj) { e.stopPropagation(); lvShow(rj.dataset.lvReject); const n = lvdlg.querySelector('#lv-note'); if (n) n.focus(); return; }
  const op = t.closest('[data-lv-open]'); if (op) return lvShow(op.dataset.lvOpen);
  if (t.closest('[data-lv-new]')) return lvOpenForm();
  if (t.closest('[data-lv-policy]')) return lvPolicy();
  if (t.closest('[data-lv-clear]')) { Object.assign(LVF, { type: '', status: '', year: '' }); render(); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-lv-open]') && e.target === document.activeElement) { e.preventDefault(); lvShow(e.target.dataset.lvOpen); }
});
// keep the app's "n" and "/" shortcuts quiet while this dialog is open
addEventListener('keydown', e => { if (lvdlg.open && (e.key === 'n' || e.key === '/') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) e.stopPropagation(); }, true);
document.addEventListener('change', e => {
  const s = S && e.target.closest && e.target.closest('[data-lvf]'); if (!s) return;
  LVF[s.dataset.lvf] = s.value; render();
});
lvdlg.addEventListener('click', e => {
  if (e.target.closest('.lvpop')) e.stopPropagation(); // clicks inside the list must not close it
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if ('lvMore' in d) { e.stopPropagation(); return lvMoreOpen(b); }
  if ('lvX' in d) return lvdlg.close();
  if (d.lvType) return lvSetType(d.lvType);
  if ('lvSend' in d) return lvSend();
  if (d.lvD) { const note = ((lvdlg.querySelector('#lv-note') || {}).value || '').replace(/\s+/g, ' ').trim(); return lvDecide(d.lvId, d.lvD, note); }
  if (d.lvCancel) return lvCancel(d.lvCancel);
});

if (typeof S !== 'undefined' && S && page === 'leave') render(); // this file loads after the first paint
