/* =====================================================================
   CLIENT DIRECTORY MODULE  (frontend)  ·  module version 1
   =====================================================================
   WHAT THIS FILE IS
   A self-contained feature, loaded by index.html with
   <script defer src="clients.js">. It draws the Client Directory page
   (#clients), its detail view and its add/edit form. It adds NO global
   behaviour to other pages.

   HOOKS IN index.html  (search index.html for "[CLIENT-DIR]" to find all)
   1. <link> to clients.css and <script defer> for this file.
   2. pageFromHash(): '#clients' -> 'clients'.
   3. slide(): 'clients' added to the page order list.
   4. moreTiles(): the "Client Directory" tile gets go = 'clients'.
   5. draw(): page === 'clients' -> clientsPage(); the Back row also shows.
   6. settings(): the old "Clients" panel is gone (clients live here now),
      together with its saveClient / clientTaken / clientHint code.

   DATA
   The server sends S.clientDir (array of client objects, see
   ClientDirectory.gs cdShape) next to the existing S.clients (array of
   display names, every client that is not Past). Tasks still store a
   client's display name as plain text, so nothing about tasks changed.

   NEEDS FROM index.html  (globals that must exist)
   S, page, F, render, draw helpers: $, esc, icon, PATH, options, plural,
   today, toast, ask, change, queue, keep, api, enhance, isLate (optional),
   file helpers: prep, tile, isImg, blobs, locals, idbGet, idbSet, LB, lbShow.
   ===================================================================== */

const CD = { q: '', type: '', status: 'Active' };      // list filters
const CDF = { pending: [] };                           // files waiting for a brand-new client to be saved
const CD_TYPES = ['Retainer', 'Project'], CD_FREQ = ['Weekly', 'Monthly', 'One-off'];
const CD_LINKS = ['Website', 'Facebook', 'Instagram', 'LinkedIn', 'TikTok', 'YouTube', 'X (Twitter)'];
const CD_PATH = {
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  copy: 'M9 9h11v11H9zM5 15V4h10',
  out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  user: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  tasks: 'M9 11l3 3 8-8M20 12v7H4V5h11',
  edit: 'M5 19h4L19 9l-4-4L5 15zM13 7l4 4',
  repeat: 'M17 2l3 3-3 3M20 5H8a4 4 0 0 0-4 4v1M7 22l-3-3 3-3M4 19h12a4 4 0 0 0 4-4v-1',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  ok: 'M5 12l4 4 10-10',
  no: 'M6 6l12 12M18 6L6 18',
  undo: 'M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3'
};

// ---------- small helpers ----------
const cdAdmin = () => S.me.role === 'Admin';
const cdAll = () => S.clientDir || (S.clientDir = []);
const cdById = id => cdAll().find(c => c.id === id);
const cdNewId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const cdIni = n => String(n || '?').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';
const cdDays = d => Math.round((new Date(d + 'T00:00Z') - new Date(today() + 'T00:00Z')) / 864e5);
const cdDate = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const cdHost = u => String(u).replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0];
const cdSafe = u => (/^https?:\/\//i.test(u) ? u : '');
const cdTel = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
const cdHexOk = h => /^#[0-9a-f]{6}$/i.test(h);
const cdSyncNames = () => { S.clients = cdAll().filter(c => c.status !== 'Past').map(c => c.displayName); };
const cdBlank = () => ({ id: cdNewId(), legalName: '', displayName: '', type: '', status: 'Active', startDate: '', renewOn: '', projectName: '', deadline: '',
  main: { name: '', role: '', phone: '', email: '' }, second: { name: '', role: '', phone: '', email: '' }, links: [], deliverables: [],
  brand: { colors: [], headingFont: '', bodyFont: '', tone: '', dos: '', donts: '', folder: '', files: [] } });

// Renewal date (retainer) or deadline (project): the date, days away and the words for it
function cdWhen(c) {
  const retainer = c.type === 'Retainer', date = retainer ? c.renewOn : c.type === 'Project' ? c.deadline : '';
  if (!date) return null;
  const n = cdDays(date), w = retainer ? 'Renews' : 'Due';
  const text = n < 0 ? (retainer ? 'Renewal overdue by ' : 'Overdue by ') + plural(-n, 'day') : n === 0 ? w + ' today' : n === 1 ? w + ' tomorrow' : n <= 30 ? w + ' in ' + n + ' days' : w + ' on ' + cdDate(date);
  return { date, days: n, text, cls: n < 0 ? '' : n <= 30 ? 'warn' : 'skip' };
}
// Open tasks for this client (tasks keep the display name as text)
function cdTasks(c) {
  const open = S.tasks.filter(t => t.client === c.displayName && t.status !== 'Done');
  return { open: open.length, late: typeof isLate === 'function' ? open.filter(isLate).length : 0 };
}
function cdChips(c) {
  const type = c.type ? `<span class="htag cdt ${c.type === 'Retainer' ? 'ret' : 'prj'}">${esc(c.type)}</span>` : '<span class="htag skip">Type not set</span>';
  const status = c.status === 'Paused' ? '<span class="htag warn">Paused</span>' : c.status === 'Past' ? '<span class="htag skip">Past</span>' : '';
  return type + status;
}
// Call, email and copy buttons for one contact
function cdQuick(p) {
  const a = (href, d, t) => `<a class="cdb" data-cd-act href="${esc(href)}" title="${esc(t)}" aria-label="${esc(t)}">${icon(d)}</a>`;
  const b = (v, t) => `<button type="button" class="cdb" data-cd-copy="${esc(v)}" title="${esc(t)}" aria-label="${esc(t)}">${icon(CD_PATH.copy)}</button>`;
  return (p.phone ? a(cdTel(p.phone), CD_PATH.phone, 'Call ' + p.phone) + b(p.phone, 'Copy phone number') : '')
    + (p.email ? a('mailto:' + p.email, CD_PATH.mail, 'Email ' + p.email) + b(p.email, 'Copy email address') : '');
}
async function cdCopy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    try { document.execCommand('copy'); } catch (x) { return toast('Could not copy.'); } t.remove();
  }
  toast('Copied');
}

// ---------- the page ----------
const cdActive = () => !!(CD.q || CD.type || CD.status !== 'Active');
function cdFiltered() {
  const q = CD.q.trim().toLowerCase();
  return cdAll().filter(c => (CD.status === 'All' || c.status === CD.status) && (!CD.type || c.type === CD.type)
    && (!q || [c.displayName, c.legalName, c.projectName, c.main.name, c.main.email, c.main.phone, c.second.name, c.second.email, c.second.phone].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}
function cdCard(c) {
  const tk = cdTasks(c), m = c.main, admin = cdAdmin();
  return `<article class="cdc${c.status === 'Past' ? ' past' : ''}" data-cd-open="${esc(c.id)}" role="button" tabindex="0" aria-label="Open ${esc(c.displayName)}">
    <span class="cdav">${esc(cdIni(c.displayName))}</span>
    <div class="cdm">
      <div class="hline"><b>${esc(c.displayName)}</b>${cdChips(c)}</div>
      ${c.legalName && c.legalName !== c.displayName ? `<small>${esc(c.legalName)}</small>` : ''}
      ${m.name ? `<span class="cdct">${icon(CD_PATH.user)}<span>${esc(m.name)}${m.role ? ' · ' + esc(m.role) : ''}</span></span>` : ''}
      <div class="cdqa">${cdQuick(m)}</div>
    </div>
    <div class="cdside">
      ${admin ? `<button type="button" class="cdb" data-cd-edit="${esc(c.id)}" title="Edit" aria-label="Edit ${esc(c.displayName)}">${icon(CD_PATH.edit)}</button>` : ''}
      ${tk.open ? `<span class="cdtk${tk.late ? ' cdlate' : ''}" title="${plural(tk.open, 'open task')}${tk.late ? ', ' + tk.late + ' overdue' : ''}">${icon(CD_PATH.tasks)}${tk.open}</span>` : ''}
    </div>
  </article>`;
}
function cdListHtml() {
  const list = cdFiltered();
  if (list.length) return list.map(cdCard).join('');
  if (!cdAll().length) return `<p class="empty cdempty">No clients added yet.${cdAdmin() ? ' Use “Add Client” to add the first one.' : ''}</p>`;
  return '<p class="empty cdempty">No clients match these filters.</p>';
}
// The renewal or deadline that is closest, shown like the "Next holiday" card
function cdHighlight() {
  const soon = cdAll().filter(c => c.status === 'Active').map(c => ({ c, w: cdWhen(c) })).filter(x => x.w && x.w.days <= 30 && x.w.days >= -14).sort((a, b) => a.w.days - b.w.days);
  if (!soon.length) return '';
  const { c, w } = soon[0], more = soon.length - 1;
  return `<div class="hnext cdhl" role="button" tabindex="0" data-cd-open="${esc(c.id)}"><span class="hico">${icon(c.type === 'Project' ? CD_PATH.flag : CD_PATH.repeat)}</span><div class="hbody"><small>${c.type === 'Project' ? 'Deadline coming up' : 'Renewing soon'}</small><b>${esc(c.displayName)}</b><div class="when"><span>${esc(w.text)} · ${esc(cdDate(w.date))}</span>${more ? `<span>+${more} more</span>` : ''}</div></div></div>`;
}
function clientsPage() {
  const admin = cdAdmin();
  const head = `<div class="head"><div><h2 class="title">Client Directory</h2></div>${admin ? `<div class="actions"><button type="button" class="main" data-cd-add>${icon(PATH.plus)}Add Client</button></div>` : ''}</div>`;
  const bar = `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span>`
    + `<label class="cdq">${icon(CD_PATH.search)}<input id="cdq" type="text" value="${esc(CD.q)}" placeholder="Search clients" autocomplete="off" aria-label="Search clients"></label>`
    + `<select data-cdf="type" class="${CD.type ? 'act' : ''}" aria-label="Type"><option value="">All types</option>${options(CD_TYPES, CD.type)}</select>`
    + `<select data-cdf="status" class="${CD.status !== 'Active' ? 'act' : ''}" aria-label="Status">${options(['Active', 'Paused', 'Past', 'All'], CD.status, x => x === 'All' ? 'All statuses' : x)}</select>`
    + `<button type="button" class="clear" data-cd-clear ${cdActive() ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button></div>`;
  return head + cdHighlight() + bar + `<div id="cdlist" class="cdlist">${cdListHtml()}</div>`;
}

// ---------- the dialog (detail view and form share it) ----------
const cdlg = document.createElement('dialog');
cdlg.id = 'cdlg'; cdlg.setAttribute('aria-label', 'Client'); cdlg.className = 'cdlg';
document.body.append(cdlg);
cdlg.addEventListener('close', () => { CDF.pending.forEach(p => URL.revokeObjectURL(p.url)); CDF.pending = []; });
addEventListener('hashchange', () => cdlg.close());

const cdX = `<button class="icon" type="button" data-cd-x aria-label="Close" title="Close">${icon(PATH.x)}</button>`;

function cdFilesHtml(files, canRm) { return files.map(f => tile(f, canRm && !f.uploading)).join('') || '<small class="small">No files yet.</small>'; }

function cdDetailHtml(c) {
  const admin = cdAdmin(), w = cdWhen(c), tk = cdTasks(c), b = c.brand;
  const kv = (k, v) => v ? `<div class="cdkv"><span>${k}</span><b>${v}</b></div>` : '';
  const dates = c.type === 'Retainer' ? kv('Started', c.startDate && esc(cdDate(c.startDate))) + kv('Renews on', c.renewOn && esc(cdDate(c.renewOn)))
    : c.type === 'Project' ? kv('Project', esc(c.projectName)) + kv('Deadline', c.deadline && esc(cdDate(c.deadline))) : '';
  const person = (p, tag) => !p.name ? '' : `<div class="cdp"><span class="cdav sm">${esc(cdIni(p.name))}</span><div class="cdpb">
      <div class="hline"><b>${esc(p.name)}</b><span class="htag skip">${tag}</span></div>${p.role ? `<small>${esc(p.role)}</small>` : ''}
      ${p.phone ? `<div class="cdrw">${icon(CD_PATH.phone)}<a data-cd-act href="${esc(cdTel(p.phone))}">${esc(p.phone)}</a><button type="button" class="cdb" data-cd-copy="${esc(p.phone)}" title="Copy phone number" aria-label="Copy phone number">${icon(CD_PATH.copy)}</button></div>` : ''}
      ${p.email ? `<div class="cdrw">${icon(CD_PATH.mail)}<a data-cd-act href="mailto:${esc(p.email)}">${esc(p.email)}</a><button type="button" class="cdb" data-cd-copy="${esc(p.email)}" title="Copy email address" aria-label="Copy email address">${icon(CD_PATH.copy)}</button></div>` : ''}
    </div></div>`;
  const contacts = person(c.main, 'Main') + person(c.second, 'Second');
  const links = c.links.map(l => { const u = cdSafe(l.url); return u ? `<a class="cdlk" data-cd-act href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span>${esc(l.label)}</span><small>${esc(cdHost(u))}</small>${icon(CD_PATH.out)}</a>` : ''; }).join('');
  const dels = c.deliverables.map(d => `<div class="cddl"><div class="hline"><b>${esc(d.name)}</b><span class="htag">${esc(d.freq)}</span>${d.due ? `<span class="htag skip">Due ${esc(cdDate(d.due))}</span>` : ''}</div>${d.note ? `<small>${esc(d.note)}</small>` : ''}</div>`).join('');
  const colors = b.colors.filter(k => cdHexOk(k.hex)).map(k => `<button type="button" class="cdsw" data-cd-copy="${esc(k.hex.toUpperCase())}" title="Copy ${esc(k.hex.toUpperCase())}"><i style="background:${esc(k.hex)}"></i><span><b>${esc(k.name || k.hex.toUpperCase())}</b><small>${esc(k.hex.toUpperCase())}</small></span></button>`).join('');
  const list = t => String(t).split('\n').map(x => x.trim()).filter(Boolean);
  const dl = (items, d, cls) => items.length ? `<div class="cddd ${cls}"><h4>${cls === 'yes' ? 'Do' : 'Don’t'}</h4><ul>${items.map(x => `<li>${icon(d)}<span>${esc(x)}</span></li>`).join('')}</ul></div>` : '';
  const dos = dl(list(b.dos), CD_PATH.ok, 'yes'), donts = dl(list(b.donts), CD_PATH.no, 'no');
  const fonts = b.headingFont || b.bodyFont ? `<div class="cdfonts">${b.headingFont ? kv('Heading font', esc(b.headingFont)) : ''}${b.bodyFont ? kv('Body font', esc(b.bodyFont)) : ''}</div>` : '';
  const folder = cdSafe(b.folder) ? `<a class="cdlk" data-cd-act href="${esc(cdSafe(b.folder))}" target="_blank" rel="noopener noreferrer"><span>Brand folder</span><small>${esc(cdHost(b.folder))}</small>${icon(CD_PATH.out)}</a>` : '';
  const hasBrand = colors || fonts || b.tone || dos || donts || folder || b.files.length;
  const sec = (t, body) => `<h3 class="mgrp">${t}</h3>${body}`;
  return `<div class="dh"><h2>${esc(c.displayName)}</h2>${cdX}</div>
  <div class="db cdview">
    <div class="cdtop"><span class="cdav lg">${esc(cdIni(c.displayName))}</span><div class="cdtopb">
      <div class="hline">${cdChips(c)}${w ? `<span class="htag ${w.cls}">${esc(w.text)}</span>` : ''}</div>
      ${c.legalName !== c.displayName ? `<small>${esc(c.legalName)}</small>` : ''}
    </div></div>
    ${dates ? `<div class="cdkvs">${dates}</div>` : ''}
    ${sec('Contacts', contacts || '<p class="small">No contacts added yet.</p>')}
    ${links ? sec('Links', `<div class="cdlinks">${links}</div>`) : ''}
    ${dels ? sec('Deliverables', `<div class="cddls">${dels}</div>`) : ''}
    ${sec('Tasks', `<div class="cdtasks"><span>${tk.open ? `<b>${plural(tk.open, 'open task')}</b>${tk.late ? ` · <em>${tk.late} overdue</em>` : ''}` : 'No open tasks'}</span><button type="button" data-cd-tasks>${icon(CD_PATH.tasks)}View tasks</button></div>`)}
    ${hasBrand ? sec('Brand kit', `${colors ? `<div class="cdsws">${colors}</div>` : ''}${fonts}${b.tone ? `<div class="cdtone"><span>Tone of voice</span><p>${esc(b.tone)}</p></div>` : ''}${dos || donts ? `<div class="cddds">${dos}${donts}</div>` : ''}${folder ? `<div class="cdlinks">${folder}</div>` : ''}${b.files.length ? `<div class="cdfiles" id="cd-files">${cdFilesHtml(b.files, false)}</div>` : ''}`) : ''}
  </div>
  <div class="df"><button type="button" data-cd-x>Close</button>
    ${admin ? (c.status === 'Past' ? `<button type="button" data-cd-reopen>${icon(CD_PATH.undo)}Reactivate</button>` : `<button type="button" data-cd-past>Mark as Past</button>`) + `<button type="button" class="main" data-cd-edit="${esc(c.id)}">${icon(CD_PATH.edit)}Edit</button>` : ''}
  </div>`;
}
function cdShow(id) {
  const c = cdById(id); if (!c) return;
  Object.assign(cdlg.dataset, { mode: 'view', id, isNew: '0' });
  cdlg.innerHTML = cdDetailHtml(c);
  if (!cdlg.open) cdlg.showModal();
  cdThumbs(c.id, c.brand.files);
}

// ---------- brand files ----------
function cdGetFile(clientId, fileId) {
  if (!blobs.has(fileId)) blobs.set(fileId, (async () => {
    let b = await idbGet(fileId);
    if (!b) {
      const f = await api('clientfile', { clientId, fileId });
      b = await (await fetch('data:' + (f.type || 'application/octet-stream') + ';base64,' + f.data)).blob();
      idbSet(fileId, b);
    }
    return { url: URL.createObjectURL(b), type: b.type };
  })().catch(e => { blobs.delete(fileId); throw e; }));
  return blobs.get(fileId);
}
function cdThumbs(cid, files) {
  files.forEach(f => {
    if (!isImg(f.name) || f.uploading) return;
    const put = b => { const el = cdlg.querySelector(`[data-fid="${CSS.escape(f.id)}"] .th`); if (el) el.style.backgroundImage = `url("${b.url}")`; };
    const src = f.url ? { url: f.url } : locals[f.id];
    if (src) put(src); else cdGetFile(cid, f.id).then(put).catch(() => {});
  });
}
const cdFileList = () => cdlg.dataset.isNew === '1' ? CDF.pending : (cdById(cdlg.dataset.id) || { brand: { files: [] } }).brand.files;
function cdPaintFiles(cid) {
  const box = cdlg.querySelector('#cd-files');
  if (!cdlg.open || !box || (cid && cdlg.dataset.id !== cid)) return;
  const files = cdFileList();
  box.innerHTML = cdFilesHtml(files, cdlg.dataset.mode === 'edit');
  cdThumbs(cdlg.dataset.id, files);
}
function cdUploaded(cid, tmp, f, r) {
  const c = cdById(cid); if (!c) return;
  c.brand.files = r.files.concat(c.brand.files.filter(x => x.uploading && x.id !== tmp)); keep();
  const last = r.files[r.files.length - 1];
  if (last) { blobs.set(last.id, Promise.resolve({ url: f.url, type: f.type })); idbSet(last.id, f.blob); }
  cdPaintFiles(cid);
}
function cdRemoveFile(cid, fileId) {
  if (cdlg.dataset.isNew === '1') { CDF.pending = CDF.pending.filter(f => f.id !== fileId); return cdPaintFiles(); }
  const c = cdById(cid); if (!c) return;
  c.brand.files = c.brand.files.filter(f => f.id !== fileId); keep(); blobs.delete(fileId);
  queue('clientdir', { op: 'unattach', id: cid, fileId }, r => { const x = cdById(cid); if (x) { x.brand.files = r.files.concat(x.brand.files.filter(f => f.uploading)); keep(); } cdPaintFiles(cid); });
  cdPaintFiles(cid);
}
async function cdAddFile(f) {
  const p = await prep(f);
  if (p.data.length > 7e6) return toast(`${f.name} is over 5 MB.`);
  const id = crypto.randomUUID(), item = { id, name: p.name, type: p.type, data: p.data, blob: p.blob, url: URL.createObjectURL(p.blob) };
  if (cdlg.dataset.isNew === '1') CDF.pending.push(item);
  else {
    const cid = cdlg.dataset.id, c = cdById(cid); if (!c) return;
    locals['tmp-' + id] = { url: item.url, type: p.type };
    c.brand.files = c.brand.files.concat({ id: 'tmp-' + id, name: p.name, uploading: true }); keep();
    queue('clientdir', { op: 'upload', id: cid, name: p.name, type: p.type, data: p.data }, r => cdUploaded(cid, 'tmp-' + id, item, r));
  }
  cdPaintFiles();
}
function cdOpenFile(fid) {
  const cid = cdlg.dataset.id, edit = cdlg.dataset.mode === 'edit', list = cdFileList().filter(f => !f.uploading), at = list.findIndex(f => f.id === fid);
  if (at < 0) return;
  Object.assign(LB, { files: list, can: () => edit && cdAdmin(), rm: id => cdRemoveFile(cid, id),
    src: x => x.url ? Promise.resolve({ url: x.url, type: x.type }) : locals[x.id] ? Promise.resolve(locals[x.id]) : cdGetFile(cid, x.id) });
  lbShow(at);
}

// ---------- the add / edit form ----------
function cdFormHtml(c, isNew) {
  const fld = (label, id, control, cls = '') => `<div class="fld ${cls}"><label for="${id}">${label}</label>${control}</div>`;
  const inp = (id, v, ph, type = 'text') => `<input id="${id}" type="${type}" value="${esc(v)}" placeholder="${esc(ph || '')}" autocomplete="off">`;
  const contact = (k, p) => `<div class="cdg2">${fld('Name', `cf-${k}-name`, inp(`cf-${k}-name`, p.name, 'Full name'))}${fld('Role', `cf-${k}-role`, inp(`cf-${k}-role`, p.role, 'e.g. Marketing head'))}`
    + `${fld('Phone', `cf-${k}-phone`, inp(`cf-${k}-phone`, p.phone, '+977 98…', 'tel'))}${fld('Email', `cf-${k}-email`, inp(`cf-${k}-email`, p.email, 'name@company.com', 'email'))}</div>`;
  const rm = t => `<button type="button" class="cdb" data-cd-rm aria-label="Remove ${t}" title="Remove">${icon(PATH.x)}</button>`;
  const dflt = c.type === 'Project' ? 'One-off' : 'Monthly';
  const linkRow = l => `<div class="cdr cdlr"><input data-cdk="label" list="cd-linknames" value="${esc(l.label)}" placeholder="Label, e.g. Instagram" aria-label="Link label" autocomplete="off"><input data-cdk="url" value="${esc(l.url)}" placeholder="https://…" inputmode="url" aria-label="Link address" autocomplete="off">${rm('link')}</div>`;
  const delRow = d => `<div class="cdr cddr"><div class="cdn"><input data-cdk="name" value="${esc(d.name)}" placeholder="e.g. Social posts, 12 per month" aria-label="Deliverable" autocomplete="off"></div>`
    + `<div class="cdfq"><select data-cdk="freq" aria-label="How often">${options(CD_FREQ, d.freq || dflt)}</select></div><div class="cdd"><input type="date" data-hol data-cdk="due" value="${esc(d.due || '')}" aria-label="Due date"></div>`
    + `<div class="cdnt"><input data-cdk="note" value="${esc(d.note || '')}" placeholder="Note (optional)" aria-label="Note" autocomplete="off"></div>${rm('deliverable')}</div>`;
  const colorRow = k => `<div class="cdr cdcr"><input type="color" data-cdk="pick" value="${cdHexOk(k.hex) ? esc(k.hex) : '#b82507'}" aria-label="Pick colour"><input data-cdk="hex" value="${esc(k.hex)}" placeholder="#B82507" maxlength="7" aria-label="Colour code" autocomplete="off"><input data-cdk="name" value="${esc(k.name)}" placeholder="Name, e.g. Primary" aria-label="Colour name" autocomplete="off">${rm('colour')}</div>`;
  const seg = `<div class="seg" role="group" aria-label="Client type">${[['Retainer', CD_PATH.repeat], ['Project', CD_PATH.flag]].map(([t, d]) => `<button type="button" data-cd-type="${t}" class="${c.type === t ? 'on' : ''}" aria-pressed="${c.type === t}">${icon(d)}${t}</button>`).join('')}</div>`;
  const b = c.brand;
  return `<div class="dh"><h2>${isNew ? 'Add client' : 'Edit client'}</h2>${cdX}</div>
  <div class="db cdform">
    ${fld('Client legal name', 'cf-legal', inp('cf-legal', c.legalName, 'e.g. Acme Trading Pvt. Ltd.'))}
    ${fld('Display name', 'cf-display', inp('cf-display', c.displayName === c.legalName ? '' : c.displayName, 'Short name used on tasks'))}<p class="small cdhint">Tasks show this name. Leave it empty to use the legal name. Renaming it updates the client’s tasks.</p>
    <div class="cdg2"><div class="fld"><label>Type</label>${seg}<input type="hidden" id="cf-type" value="${esc(c.type)}"></div>
      ${fld('Status', 'cf-status', `<select id="cf-status">${options(['Active', 'Paused', 'Past'], c.status)}</select>`)}</div>
    <p class="small cdhint" id="cf-thint" ${c.type ? 'hidden' : ''}>Choose Retainer for ongoing monthly work, or Project for work with an end date.</p>
    <div class="cdg2" data-for="Retainer" ${c.type === 'Retainer' ? '' : 'hidden'}>${fld('Start date', 'cf-start', `<input type="date" data-hol id="cf-start" value="${esc(c.startDate)}">`)}${fld('Renews on', 'cf-renew', `<input type="date" data-hol id="cf-renew" value="${esc(c.renewOn)}">`)}</div>
    <div class="cdg2" data-for="Project" ${c.type === 'Project' ? '' : 'hidden'}>${fld('Project name', 'cf-pname', inp('cf-pname', c.projectName, 'e.g. Website redesign'))}${fld('Deadline', 'cf-deadline', `<input type="date" data-hol id="cf-deadline" value="${esc(c.deadline)}">`)}</div>

    <h3 class="mgrp">Main contact</h3>${contact('main', c.main)}
    <h3 class="mgrp">Second contact <span class="cdopt">optional</span></h3>${contact('second', c.second)}

    <h3 class="mgrp">Links</h3>
    <datalist id="cd-linknames">${CD_LINKS.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <div id="cd-links">${c.links.map(linkRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-addlink>${icon(PATH.plus)}Add link</button>

    <h3 class="mgrp">Deliverables</h3>
    <div id="cd-dels">${c.deliverables.map(delRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-adddel>${icon(PATH.plus)}Add deliverable</button>

    <h3 class="mgrp">Brand kit</h3>
    <label class="cdlab">Colours</label>
    <div id="cd-colors">${b.colors.map(colorRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-addcolor>${icon(PATH.plus)}Add colour</button>
    <div class="cdg2 cdtight">${fld('Heading font', 'cf-hfont', inp('cf-hfont', b.headingFont, 'e.g. Sora'))}${fld('Body font', 'cf-bfont', inp('cf-bfont', b.bodyFont, 'e.g. Figtree'))}</div>
    ${fld('Tone of voice', 'cf-tone', `<textarea id="cf-tone" rows="3" placeholder="How the brand speaks, in a few words">${esc(b.tone)}</textarea>`)}
    <div class="cdg2">${fld('Do', 'cf-dos', `<textarea id="cf-dos" rows="4" placeholder="One per line">${esc(b.dos)}</textarea>`)}${fld('Don’t', 'cf-donts', `<textarea id="cf-donts" rows="4" placeholder="One per line">${esc(b.donts)}</textarea>`)}</div>
    ${fld('Brand folder link', 'cf-folder', inp('cf-folder', b.folder, 'Drive folder or guideline PDF link', 'url'))}
    <label class="cdlab">Logos and files</label>
    <div class="cdfiles" id="cd-files"></div>
    <div class="cdfilebar"><button type="button" data-cd-pick>${icon(PATH.plus)}Add files</button><small class="small">Up to 5 MB each.${isNew ? ' They upload when you save.' : ''}</small><input type="file" id="cd-pick" multiple hidden></div>
  </div>
  <div class="df"><button type="button" data-cd-cancel>Cancel</button><button type="button" class="main" data-cd-save>Save</button></div>`;
}
function cdOpenForm(c, isNew) {
  CDF.pending.forEach(p => URL.revokeObjectURL(p.url)); CDF.pending = [];
  Object.assign(cdlg.dataset, { mode: 'edit', id: c.id, isNew: isNew ? '1' : '0' });
  cdlg.innerHTML = cdFormHtml(c, isNew);
  enhance(cdlg);
  if (!cdlg.open) cdlg.showModal();
  cdPaintFiles();
  (cdlg.querySelector('#cf-legal') || cdlg).focus();
}
const cdNew = () => cdOpenForm(cdBlank(), true);
function cdEdit(id) { const c = cdById(id); if (c) cdOpenForm(JSON.parse(JSON.stringify(c)), false); }

function cdSetType(t) {
  cdlg.querySelector('#cf-type').value = t;
  cdlg.querySelectorAll('[data-cd-type]').forEach(b => { const on = b.dataset.cdType === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  cdlg.querySelectorAll('[data-for]').forEach(x => { x.hidden = x.dataset.for !== t; });
  cdlg.querySelector('#cf-thint').hidden = !!t;
}
function cdAddRow(boxId, html) {
  const box = cdlg.querySelector('#' + boxId); box.insertAdjacentHTML('beforeend', html);
  const row = box.lastElementChild; enhance(row); const first = row.querySelector('input:not([hidden])'); if (first) first.focus();
}

// Reads the form and checks it with the same rules as the server
function cdCollect() {
  const v = id => (cdlg.querySelector('#' + id) || {}).value || '';
  const f = (row, k) => (row.querySelector(`[data-cdk="${k}"]`) || {}).value || '';
  const each = (sel, fn) => [...cdlg.querySelectorAll(sel)].map(fn);
  const old = cdById(cdlg.dataset.id);
  const one = s => String(s).replace(/\s+/g, ' ').trim();
  const person = k => ({ name: one(v(`cf-${k}-name`)), role: one(v(`cf-${k}-role`)), phone: one(v(`cf-${k}-phone`)), email: one(v(`cf-${k}-email`)).toLowerCase() });
  const web = s => { s = one(s); return !s || /^https?:\/\//i.test(s) ? s : 'https://' + s; };
  const c = {
    id: cdlg.dataset.id, legalName: one(v('cf-legal')), displayName: one(v('cf-display')), type: v('cf-type'), status: v('cf-status') || 'Active',
    startDate: v('cf-start'), renewOn: v('cf-renew'), projectName: one(v('cf-pname')), deadline: v('cf-deadline'), main: person('main'), second: person('second'),
    links: each('.cdlr', r => ({ label: one(f(r, 'label')), url: web(f(r, 'url')) })).filter(l => l.label || l.url),
    deliverables: each('.cddr', r => ({ name: one(f(r, 'name')), freq: f(r, 'freq') || 'One-off', due: f(r, 'due'), note: one(f(r, 'note')) })).filter(d => d.name || d.note || d.due),
    brand: { colors: each('.cdcr', r => ({ name: one(f(r, 'name')), hex: one(f(r, 'hex')).toLowerCase() })).filter(k => k.name || k.hex),
      headingFont: one(v('cf-hfont')), bodyFont: one(v('cf-bfont')), tone: v('cf-tone').trim(), dos: v('cf-dos').trim(), donts: v('cf-donts').trim(), folder: web(v('cf-folder')),
      files: old ? old.brand.files : [] }
  };
  if (!c.legalName) return { error: 'Client legal name is required.' };
  if (!c.displayName) c.displayName = c.legalName.slice(0, 60);
  if (!CD_TYPES.includes(c.type)) return { error: 'Choose Retainer or Project.' };
  if (cdAll().some(x => x.id !== c.id && x.displayName.toLowerCase() === c.displayName.toLowerCase())) return { error: `A client called “${c.displayName}” already exists. Use a different display name.` };
  for (const [k, label] of [['main', 'Main contact'], ['second', 'Second contact']]) {
    const p = c[k];
    if (!p.name && (p.role || p.phone || p.email)) return { error: label + ' needs a name.' };
    if (p.phone && !/^\+?[\d\s().-]{5,30}$/.test(p.phone)) return { error: label + ': phone numbers can use digits, spaces, + ( ) . and -.' };
    if (p.email && !/^\S+@\S+\.\S+$/.test(p.email)) return { error: label + ': that email address is not valid.' };
  }
  const goodUrl = u => /^https?:\/\/[^\s/?#]+\.[^\s/?#]{2,}(\S*)$/i.test(u);
  for (const l of c.links) { if (!l.url) return { error: (l.label || 'A link') + ' needs a web address.' }; if (!goodUrl(l.url)) return { error: (l.label || 'A link') + ' is not a valid web address.' }; }
  if (c.brand.folder && !goodUrl(c.brand.folder)) return { error: 'The brand folder link is not a valid web address.' };
  if (c.deliverables.some(d => !d.name)) return { error: 'Every deliverable needs a name.' };
  if (c.brand.colors.some(k => !cdHexOk(k.hex))) return { error: 'Colour codes look like #B82507.' };
  return { c };
}
function cdSave() {
  const r = cdCollect(); if (r.error) return toast(r.error);
  const c = r.c, isNew = cdlg.dataset.isNew === '1', old = cdById(c.id), payload = JSON.parse(JSON.stringify(c)), pending = CDF.pending.slice();
  CDF.pending = []; // the files below are uploaded after the client is saved
  if (old) {
    const was = old.displayName;
    Object.assign(old, c);
    if (was !== c.displayName) S.tasks.forEach(t => { if (t.client === was) t.client = c.displayName; });
  } else {
    pending.forEach(p => { locals['tmp-' + p.id] = { url: p.url, type: p.type }; });
    c.brand.files = pending.map(p => ({ id: 'tmp-' + p.id, name: p.name, uploading: true }));
    cdAll().push(c);
  }
  cdSyncNames();
  cdlg.close(); toast(isNew ? 'Client added' : 'Client saved');
  change('clientdir', { op: 'save', c: payload });
  pending.forEach(p => queue('clientdir', { op: 'upload', id: c.id, name: p.name, type: p.type, data: p.data }, r => cdUploaded(c.id, 'tmp-' + p.id, p, r)));
}

// ---------- events ----------
document.addEventListener('click', e => {
  if (!S) return;
  const t = e.target, copy = t.closest('[data-cd-copy]');
  if (copy) { e.preventDefault(); return cdCopy(copy.dataset.cdCopy); }
  if (t.closest('[data-cd-act]') || t.closest('#cdlg')) return;
  const ed = t.closest('[data-cd-edit]'); if (ed) return cdEdit(ed.dataset.cdEdit);
  const op = t.closest('[data-cd-open]'); if (op) return cdShow(op.dataset.cdOpen);
  if (t.closest('[data-cd-add]')) return cdNew();
  if (t.closest('[data-cd-clear]')) { Object.assign(CD, { q: '', type: '', status: 'Active' }); render(); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-cd-open]') && e.target === document.activeElement) { e.preventDefault(); cdShow(e.target.dataset.cdOpen); }
});
// keep the app's "n" and "/" shortcuts quiet while this dialog is open
addEventListener('keydown', e => { if (cdlg.open && (e.key === 'n' || e.key === '/') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) e.stopPropagation(); }, true);
document.addEventListener('input', e => {
  if (!S || e.target.id !== 'cdq') return;
  CD.q = e.target.value; $('cdlist').innerHTML = cdListHtml();
  const clr = document.querySelector('[data-cd-clear]'); if (clr) clr.hidden = !cdActive();
});
document.addEventListener('change', e => {
  const s = S && e.target.closest && e.target.closest('[data-cdf]'); if (!s) return;
  CD[s.dataset.cdf] = s.value; render();
});

cdlg.addEventListener('input', e => { // colour picker and colour code stay in step
  const row = e.target.closest('.cdcr'); if (!row) return;
  const pick = row.querySelector('[data-cdk="pick"]'), hex = row.querySelector('[data-cdk="hex"]');
  if (e.target === pick) hex.value = pick.value.toUpperCase();
  else if (e.target === hex && cdHexOk(hex.value)) pick.value = hex.value.toLowerCase();
});
cdlg.addEventListener('change', e => {
  if (e.target.id === 'cd-pick') { const list = [...e.target.files]; e.target.value = ''; (async () => { for (const f of list) await cdAddFile(f); })(); }
});
cdlg.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-cd-copy]') || t.closest('[data-cd-act]')) return; // handled by the page-level listener or the browser
  const ft = t.closest('.ft');
  if (ft && cdlg.contains(ft)) {
    const askBox = ft.querySelector('.ask');
    if (t.closest('[data-rm]')) { askBox.hidden = false; return; }
    if (t.closest('[data-no]')) { askBox.hidden = true; return; }
    if (t.closest('[data-yes]')) return cdRemoveFile(cdlg.dataset.id, ft.dataset.fid);
    if (ft.dataset.view) cdOpenFile(ft.dataset.view);
    return;
  }
  const b = t.closest('button'); if (!b) return;
  const d = b.dataset, c = cdById(cdlg.dataset.id);
  if ('cdX' in d) return cdlg.close();
  if ('cdCancel' in d) return cdlg.dataset.isNew === '1' ? cdlg.close() : cdShow(cdlg.dataset.id);
  if ('cdSave' in d) return cdSave();
  if ('cdEdit' in d) return cdEdit(d.cdEdit);
  if (d.cdType) return cdSetType(d.cdType);
  if ('cdPick' in d) return cdlg.querySelector('#cd-pick').click();
  if ('cdRm' in d) return b.closest('.cdr').remove();
  if ('cdAddlink' in d) return cdAddRow('cd-links', `<div class="cdr cdlr"><input data-cdk="label" list="cd-linknames" placeholder="Label, e.g. Instagram" aria-label="Link label" autocomplete="off"><input data-cdk="url" placeholder="https://…" inputmode="url" aria-label="Link address" autocomplete="off"><button type="button" class="cdb" data-cd-rm aria-label="Remove link" title="Remove">${icon(PATH.x)}</button></div>`);
  if ('cdAdddel' in d) {
    const dflt = cdlg.querySelector('#cf-type').value === 'Project' ? 'One-off' : 'Monthly';
    return cdAddRow('cd-dels', `<div class="cdr cddr"><div class="cdn"><input data-cdk="name" placeholder="e.g. Social posts, 12 per month" aria-label="Deliverable" autocomplete="off"></div><div class="cdfq"><select data-cdk="freq" aria-label="How often">${options(CD_FREQ, dflt)}</select></div><div class="cdd"><input type="date" data-hol data-cdk="due" aria-label="Due date"></div><div class="cdnt"><input data-cdk="note" placeholder="Note (optional)" aria-label="Note" autocomplete="off"></div><button type="button" class="cdb" data-cd-rm aria-label="Remove deliverable" title="Remove">${icon(PATH.x)}</button></div>`);
  }
  if ('cdAddcolor' in d) return cdAddRow('cd-colors', `<div class="cdr cdcr"><input type="color" data-cdk="pick" value="#b82507" aria-label="Pick colour"><input data-cdk="hex" placeholder="#B82507" maxlength="7" aria-label="Colour code" autocomplete="off"><input data-cdk="name" placeholder="Name, e.g. Primary" aria-label="Colour name" autocomplete="off"><button type="button" class="cdb" data-cd-rm aria-label="Remove colour" title="Remove">${icon(PATH.x)}</button></div>`);
  if ('cdTasks' in d && c) { Object.assign(F, { who: '', priority: '', client: c.displayName, late: false }); cdlg.close(); page = 'team'; return render(); }
  if ('cdPast' in d && c) return ask('Mark this client as Past?', `${c.displayName} leaves the task list, and its tasks keep the name. You can reactivate it any time.`, 'Mark as Past').then(ok => {
    if (!ok) return; c.status = 'Past'; cdSyncNames(); cdlg.close(); toast('Marked as Past'); change('clientdir', { op: 'remove', id: c.id });
  });
  if ('cdReopen' in d && c) { c.status = 'Active'; cdSyncNames(); cdlg.close(); toast('Client reactivated'); change('clientdir', { op: 'reopen', id: c.id }); }
});
