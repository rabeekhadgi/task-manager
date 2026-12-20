/* =====================================================================
   CLIENT DIRECTORY MODULE  (frontend)  ·  module version 2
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
   names, every client that is not Past). Tasks still store a client's
   name as plain text, so nothing about tasks changed.

   VERSION 2
   One client name, a list of contacts, platform icon links (one colour,
   click to open), deliverables without dates, one Notes field, and a
   colour picker that matches the app. cdAll() upgrades old cached data.

   NEEDS FROM index.html  (globals that must exist)
   S, page, F, render, draw helpers: $, esc, icon, PATH, options, plural,
   today, toast, ask, change, queue, keep, api, enhance, closePops,
   floatPop, isLate (optional),
   file helpers: prep, tile, isImg, blobs, locals, idbGet, idbSet, LB, lbShow.
   ===================================================================== */

const CD = { q: '', type: '', status: 'Active' };      // list filters
const CDF = { pending: [] };                           // files waiting for a brand-new client to be saved
const CDP = { btn: null, kind: '', hsv: [0, 1, 1] };   // the open picker popover
const CD_TYPES = ['Retainer', 'Project'], CD_FREQ = ['Weekly', 'Monthly', 'One-off'];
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
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  undo: 'M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3'
};
// Link platforms. Each has a one-colour outline icon (same style as the app's icons) and the web addresses it is recognised by.
const CD_PLAT = [
  { k: 'web', n: 'Website', h: [], d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9S14.4 18.5 12 21c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3z' },
  { k: 'facebook', n: 'Facebook', h: ['facebook.com', 'fb.com', 'fb.me'], d: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z' },
  { k: 'instagram', n: 'Instagram', h: ['instagram.com', 'instagr.am'], d: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM16 11.4A4 4 0 1 1 12.6 8 4 4 0 0 1 16 11.4zM17.5 6.5h.01' },
  { k: 'linkedin', n: 'LinkedIn', h: ['linkedin.com', 'lnkd.in'], d: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' },
  { k: 'tiktok', n: 'TikTok', h: ['tiktok.com'], d: 'M21 7.9v4a9.9 9.9 0 0 1-5-2v4.5a6.5 6.5 0 1 1-8-6.3v4.3a2.5 2.5 0 1 0 4 2V3h4.1A6 6 0 0 0 21 7.9z' },
  { k: 'youtube', n: 'YouTube', h: ['youtube.com', 'youtu.be'], d: 'M2.5 17a24.1 24.1 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.1 24.1 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17zM10 15l5-3-5-3z' },
  { k: 'x', n: 'X (Twitter)', h: ['x.com', 'twitter.com'], d: 'M4 4l11.7 16H20L8.3 4H4zM4.5 20l6.2-6.6M13.3 10.2L19.5 4' },
  { k: 'whatsapp', n: 'WhatsApp', h: ['wa.me', 'whatsapp.com'], d: 'M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9l-5.05.9zM9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1' },
  { k: 'drive', n: 'Drive / Files', h: ['drive.google.com', 'docs.google.com', 'dropbox.com', 'figma.com', 'canva.com', 'notion.so', 'notion.site', 'onedrive.live.com', '1drv.ms', 'sharepoint.com'], d: 'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' },
  { k: 'other', n: 'Other', h: [], d: CD_PATH.link }
];
const CD_PRESETS = ['#b82507', '#c27c0e', '#2b805a', '#0f7f8c', '#5968b0', '#7a4fa8', '#d6457a', '#18181b', '#6b6d78', '#e4e4e9', '#ffffff', '#f2b84b'];

// ---------- small helpers ----------
const cdAdmin = () => S.me.role === 'Admin';
const cdHost = u => String(u).replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0];
const cdSafe = u => (/^https?:\/\//i.test(u) ? u : '');
const cdTel = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
const cdHexOk = h => /^#[0-9a-f]{6}$/i.test(h);
const cdPlat = k => CD_PLAT.find(p => p.k === k) || CD_PLAT[CD_PLAT.length - 1];
const cdPlatByHost = url => {
  const h = cdHost(url).toLowerCase();
  return CD_PLAT.find(p => p.h.some(x => h === x || h.endsWith('.' + x))) || (h ? cdPlat('web') : cdPlat('other'));
};
const cdPlatOf = l => {
  const byHost = CD_PLAT.find(p => p.h.some(x => { const h = cdHost(l.url).toLowerCase(); return h === x || h.endsWith('.' + x); }));
  if (byHost) return byHost;
  const byName = CD_PLAT.find(p => p.n.toLowerCase() === String(l.label || '').toLowerCase());
  return byName || cdPlat('web');
};
// Old cached data (version 1) gets the new shape here, so the page never breaks while the server catches up
function cdNorm(c) {
  if (Array.isArray(c.contacts) && typeof c.notes === 'string' && c.brand && c.links && c.deliverables) return c;
  c.displayName = c.displayName || c.legalName || ''; c.legalName = c.displayName;
  if (!Array.isArray(c.contacts)) c.contacts = [c.main, c.second].filter(p => p && p.name);
  c.links = c.links || []; c.deliverables = (c.deliverables || []).map(d => ({ name: d.name + (d.note ? ' (' + d.note + ')' : ''), freq: d.freq || 'One-off' }));
  c.brand = Object.assign({ colors: [], headingFont: '', bodyFont: '', files: [] }, c.brand || {});
  if (typeof c.notes !== 'string') { const b = c.brand; c.notes = [b.tone, b.dos && 'Do:\n' + b.dos, b.donts && 'Don’t:\n' + b.donts].filter(Boolean).join('\n\n'); }
  return c;
}
const cdAll = () => { const a = S.clientDir || (S.clientDir = []); a.forEach(cdNorm); return a; };
const cdById = id => cdAll().find(c => c.id === id);
const cdNewId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const cdSyncNames = () => { S.clients = cdAll().filter(c => c.status !== 'Past').map(c => c.displayName); };
const cdBlank = () => ({ id: cdNewId(), legalName: '', displayName: '', type: 'Retainer', status: 'Active',
  contacts: [{ name: '', role: '', phone: '', email: '' }], links: [], deliverables: [], notes: '', brand: { colors: [], headingFont: '', bodyFont: '', files: [] } });

// Open tasks for this client (tasks keep the name as text)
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
  if (!p) return '';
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
    && (!q || [c.displayName].concat(c.contacts.map(p => [p.name, p.email, p.phone].join(' '))).join(' ').toLowerCase().includes(q)))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}
// One client = one row: name, main contact, deliverables, quick buttons, platform icons
function cdCard(c) {
  const tk = cdTasks(c), m = c.contacts[0], admin = cdAdmin(), more = c.contacts.length - 1;
  const dn = c.deliverables.map(d => d.name), dels = dn.slice(0, 2).join(', ') + (dn.length > 2 ? ' +' + (dn.length - 2) + ' more' : '');
  const links = c.links.map(l => ({ l, u: cdSafe(l.url) })).filter(x => x.u);
  const lk = links.slice(0, 6).map(({ l, u }) => { const p = cdPlatOf(l); return `<a class="cdb cdlnk" data-cd-act href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(l.label || p.n)}" aria-label="${esc(l.label || p.n)}">${icon(p.d)}</a>`; }).join('')
    + (links.length > 6 ? `<span class="cdmore">+${links.length - 6}</span>` : '');
  return `<article class="cdc${c.status === 'Past' ? ' past' : ''}" data-cd-open="${esc(c.id)}" role="button" tabindex="0" aria-label="Open ${esc(c.displayName)}">
    <div class="cdm">
      <div class="hline"><b>${esc(c.displayName)}</b>${cdChips(c)}</div>
      ${m ? `<span class="cdct">${icon(CD_PATH.user)}<span>${esc(m.name)}${m.role ? ' · ' + esc(m.role) : ''}${more > 0 ? ' · +' + more + ' more' : ''}</span></span>` : ''}
      ${dels ? `<span class="cdct">${icon(CD_PATH.list)}<span>${esc(dels)}</span></span>` : ''}
    </div>
    <div class="cdqa">${cdQuick(m)}</div>
    <div class="cdlks">${lk}</div>
    <div class="cdside">
      ${tk.open ? `<span class="cdtk${tk.late ? ' cdlate' : ''}" title="${plural(tk.open, 'open task')}${tk.late ? ', ' + tk.late + ' overdue' : ''}">${icon(CD_PATH.tasks)}${tk.open}</span>` : ''}
      ${admin ? `<button type="button" class="cdb" data-cd-edit="${esc(c.id)}" title="Edit" aria-label="Edit ${esc(c.displayName)}">${icon(CD_PATH.edit)}</button>` : ''}
    </div>
  </article>`;
}
function cdListHtml() {
  const list = cdFiltered();
  if (list.length) return list.map(cdCard).join('');
  if (!cdAll().length) return `<p class="empty cdempty">No clients added yet.${cdAdmin() ? ' Use “Add Client” to add the first one.' : ''}</p>`;
  return '<p class="empty cdempty">No clients match these filters.</p>';
}
function clientsPage() {
  const admin = cdAdmin();
  const head = `<div class="head"><div><h2 class="title">Client Directory</h2></div>${admin ? `<div class="actions"><button type="button" class="main" data-cd-add>${icon(PATH.plus)}Add Client</button></div>` : ''}</div>`;
  const bar = `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span>`
    + `<label class="cdq">${icon(CD_PATH.search)}<input id="cdq" type="text" value="${esc(CD.q)}" placeholder="Search clients" autocomplete="off" aria-label="Search clients"></label>`
    + `<select data-cdf="type" class="${CD.type ? 'act' : ''}" aria-label="Type"><option value="">All types</option>${options(CD_TYPES, CD.type)}</select>`
    + `<select data-cdf="status" class="${CD.status !== 'Active' ? 'act' : ''}" aria-label="Status">${options(['Active', 'Paused', 'Past', 'All'], CD.status, x => x === 'All' ? 'All statuses' : x)}</select>`
    + `<button type="button" class="clear" data-cd-clear ${cdActive() ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button></div>`;
  return head + bar + `<div id="cdlist" class="cdlist">${cdListHtml()}</div>`;
}

// ---------- the dialog (detail view and form share it) ----------
const cdlg = document.createElement('dialog');
cdlg.id = 'cdlg'; cdlg.setAttribute('aria-label', 'Client'); cdlg.className = 'cdlg';
document.body.append(cdlg);
cdlg.addEventListener('close', () => { CDF.pending.forEach(p => URL.revokeObjectURL(p.url)); CDF.pending = []; });
cdlg.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); // dragging a colour must not swipe the page
addEventListener('hashchange', () => cdlg.close());

const cdX = `<button class="icon" type="button" data-cd-x aria-label="Close" title="Close">${icon(PATH.x)}</button>`;

function cdFilesHtml(files, canRm) { return files.map(f => tile(f, canRm && !f.uploading)).join('') || '<small class="small">No files yet.</small>'; }

function cdDetailHtml(c) {
  const admin = cdAdmin(), tk = cdTasks(c), b = c.brand;
  const kv = (k, v) => v ? `<div class="cdkv"><span>${k}</span><b>${v}</b></div>` : '';
  const person = (p, i) => `<div class="cdp"><div class="cdpb">
      <div class="hline"><b>${esc(p.name)}</b>${i === 0 ? '<span class="htag skip">Main</span>' : ''}</div>${p.role ? `<small>${esc(p.role)}</small>` : ''}
      ${p.phone ? `<div class="cdrw">${icon(CD_PATH.phone)}<a data-cd-act href="${esc(cdTel(p.phone))}">${esc(p.phone)}</a><button type="button" class="cdb" data-cd-copy="${esc(p.phone)}" title="Copy phone number" aria-label="Copy phone number">${icon(CD_PATH.copy)}</button></div>` : ''}
      ${p.email ? `<div class="cdrw">${icon(CD_PATH.mail)}<a data-cd-act href="mailto:${esc(p.email)}">${esc(p.email)}</a><button type="button" class="cdb" data-cd-copy="${esc(p.email)}" title="Copy email address" aria-label="Copy email address">${icon(CD_PATH.copy)}</button></div>` : ''}
    </div></div>`;
  const contacts = c.contacts.map(person).join('');
  const links = c.links.map(l => { const u = cdSafe(l.url); return u ? `<a class="cdlk" data-cd-act href="${esc(u)}" target="_blank" rel="noopener noreferrer">${icon(cdPlatOf(l).d)}<span>${esc(l.label || cdPlatOf(l).n)}</span><small>${esc(cdHost(u))}</small>${icon(CD_PATH.out)}</a>` : ''; }).join('');
  const dels = c.deliverables.map(d => `<div class="cddl"><div class="hline"><b>${esc(d.name)}</b><span class="htag">${esc(d.freq)}</span></div></div>`).join('');
  const colors = b.colors.filter(k => cdHexOk(k.hex)).map(k => `<button type="button" class="cdsw" data-cd-copy="${esc(k.hex.toUpperCase())}" title="Copy ${esc(k.hex.toUpperCase())}"><i style="background:${esc(k.hex)}"></i><span><b>${esc(k.name || k.hex.toUpperCase())}</b><small>${esc(k.hex.toUpperCase())}</small></span></button>`).join('');
  const fonts = b.headingFont || b.bodyFont ? `<div class="cdfonts">${b.headingFont ? kv('Heading font', esc(b.headingFont)) : ''}${b.bodyFont ? kv('Body font', esc(b.bodyFont)) : ''}</div>` : '';
  const hasBrand = colors || fonts || b.files.length;
  const sec = (t, body) => `<h3 class="mgrp">${t}</h3>${body}`;
  return `<div class="dh"><h2>${esc(c.displayName)}</h2>${cdX}</div>
  <div class="db cdview">
    <div class="hline">${cdChips(c)}</div>
    ${sec('Contacts', contacts || '<p class="small">No contacts added yet.</p>')}
    ${links ? sec('Links', `<div class="cdlinks">${links}</div>`) : ''}
    ${dels ? sec('Deliverables', `<div class="cddls">${dels}</div>`) : ''}
    ${sec('Tasks', `<div class="cdtasks"><span>${tk.open ? `<b>${plural(tk.open, 'open task')}</b>${tk.late ? ` · <em>${tk.late} overdue</em>` : ''}` : 'No open tasks'}</span><button type="button" data-cd-tasks>${icon(CD_PATH.tasks)}View tasks</button></div>`)}
    ${c.notes ? sec('Notes', `<p class="cdnotes">${esc(c.notes)}</p>`) : ''}
    ${hasBrand ? sec('Brand kit', `${colors ? `<div class="cdsws">${colors}</div>` : ''}${fonts}${b.files.length ? `<div class="cdfiles" id="cd-files">${cdFilesHtml(b.files, false)}</div>` : ''}`) : ''}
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

// ---------- form rows ----------
const cdRm = t => `<button type="button" class="cdb" data-cd-rm aria-label="Remove ${t}" title="Remove">${icon(PATH.x)}</button>`;
const cdInp = (k, v, ph, label, type = 'text') => `<input data-cdk="${k}" type="${type}" value="${esc(v || '')}" placeholder="${esc(ph)}" aria-label="${esc(label)}" autocomplete="off">`;
const cdContactRow = p => `<div class="cdctr"><div class="cdctt"><span class="htag skip cdmain">Main</span><span class="cdsub">Contact</span>${cdRm('contact')}</div>
  <div class="cdg2">${cdInp('name', p.name, 'Full name', 'Contact name')}${cdInp('role', p.role, 'Role, e.g. Marketing head', 'Contact role')}${cdInp('phone', p.phone, 'Phone', 'Contact phone', 'tel')}${cdInp('email', p.email, 'Email', 'Contact email', 'email')}</div></div>`;
function cdLinkRow(l) {
  const p = l.url || l.label ? cdPlatOf(l) : cdPlat('web');
  return `<div class="cdr cdlr" data-label="${esc(l.label || '')}"><button type="button" class="cdpl" data-cd-plat="${p.k}" title="${esc(p.n)}" aria-label="Platform: ${esc(p.n)}">${icon(p.d)}</button>${cdInp('url', l.url, 'Paste the link', 'Link address', 'text').replace('<input ', '<input inputmode="url" ')}${cdRm('link')}</div>`;
}
const cdDelRow = (d, dflt) => `<div class="cdr cddr">${cdInp('name', d.name, 'e.g. Social posts, 12 per month', 'Deliverable')}<select data-cdk="freq" aria-label="How often">${options(CD_FREQ, d.freq || dflt)}</select>${cdRm('deliverable')}</div>`;
const cdColorRow = k => `<div class="cdr cdcr"><button type="button" class="cdsb" data-cd-pickc style="background:${cdHexOk(k.hex) ? esc(k.hex) : 'transparent'}" aria-label="Pick colour" title="Pick colour"></button>${cdInp('hex', k.hex, '#B82507', 'Colour code').replace('<input ', '<input maxlength="7" ')}${cdInp('name', k.name, 'Name, e.g. Primary', 'Colour name')}${cdRm('colour')}</div>`;

// ---------- the add / edit form ----------
function cdFormHtml(c, isNew) {
  const fld = (label, id, control, cls = '') => `<div class="fld ${cls}"><label for="${id}">${label}</label>${control}</div>`;
  const seg = `<div class="seg" role="group" aria-label="Client type">${[['Retainer', CD_PATH.repeat], ['Project', CD_PATH.flag]].map(([t, d]) => `<button type="button" data-cd-type="${t}" class="${c.type === t ? 'on' : ''}" aria-pressed="${c.type === t}">${icon(d)}${t}</button>`).join('')}</div>`;
  const b = c.brand, dflt = c.type === 'Project' ? 'One-off' : 'Monthly';
  return `<div class="dh"><h2>${isNew ? 'Add client' : 'Edit client'}</h2>${cdX}</div>
  <div class="db cdform">
    ${fld('Client name', 'cf-name', `<input id="cf-name" type="text" value="${esc(c.displayName)}" placeholder="e.g. Acme Trading" autocomplete="off">`)}
    <div class="cdg2"><div class="fld"><label>Type</label>${seg}<input type="hidden" id="cf-type" value="${esc(c.type)}"></div>
      ${fld('Status', 'cf-status', `<select id="cf-status">${options(['Active', 'Paused', 'Past'], c.status)}</select>`)}</div>

    <h3 class="mgrp">Contacts</h3>
    <div id="cd-contacts">${c.contacts.map(cdContactRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-addcontact>${icon(PATH.plus)}Add contact</button>

    <h3 class="mgrp">Links</h3>
    <div id="cd-links">${c.links.map(cdLinkRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-addlink>${icon(PATH.plus)}Add link</button>

    <h3 class="mgrp">Deliverables</h3>
    <div id="cd-dels">${c.deliverables.map(d => cdDelRow(d, dflt)).join('')}</div>
    <button type="button" class="cdadd" data-cd-adddel>${icon(PATH.plus)}Add deliverable</button>

    <h3 class="mgrp">Notes</h3>
    <textarea id="cf-notes" rows="4" placeholder="Anything the team should know about this client">${esc(c.notes)}</textarea>

    <h3 class="mgrp">Brand kit</h3>
    <label class="cdlab">Colours</label>
    <div id="cd-colors">${b.colors.map(cdColorRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-addcolor>${icon(PATH.plus)}Add colour</button>
    <div class="cdg2 cdtight">${fld('Heading font', 'cf-hfont', `<input id="cf-hfont" type="text" value="${esc(b.headingFont)}" placeholder="e.g. Sora" autocomplete="off">`)}${fld('Body font', 'cf-bfont', `<input id="cf-bfont" type="text" value="${esc(b.bodyFont)}" placeholder="e.g. Figtree" autocomplete="off">`)}</div>
    <label class="cdlab">Logos and files</label>
    <div class="cdfiles" id="cd-files"></div>
    <div class="cdfilebar"><button type="button" data-cd-pick>${icon(PATH.plus)}Add files</button><small class="small">Up to 5 MB each.${isNew ? ' They upload when you save.' : ''}</small><input type="file" id="cd-pick" multiple hidden></div>
    <div id="cdpop" class="datepop cdpop" popover="manual" hidden></div>
  </div>
  <div class="df"><button type="button" data-cd-cancel>Cancel</button><button type="button" class="main" data-cd-save>Save</button></div>`;
}
function cdOpenForm(c, isNew) {
  CDF.pending.forEach(p => URL.revokeObjectURL(p.url)); CDF.pending = [];
  if (!c.contacts.length) c.contacts = [{ name: '', role: '', phone: '', email: '' }];
  Object.assign(cdlg.dataset, { mode: 'edit', id: c.id, isNew: isNew ? '1' : '0' });
  cdlg.innerHTML = cdFormHtml(c, isNew);
  enhance(cdlg);
  if (!cdlg.open) cdlg.showModal();
  cdPaintFiles();
  (cdlg.querySelector('#cf-name') || cdlg).focus();
}
const cdNew = () => cdOpenForm(cdBlank(), true);
function cdEdit(id) { const c = cdById(id); if (c) cdOpenForm(JSON.parse(JSON.stringify(c)), false); }

function cdSetType(t) {
  cdlg.querySelector('#cf-type').value = t;
  cdlg.querySelectorAll('[data-cd-type]').forEach(b => { const on = b.dataset.cdType === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function cdAddRow(boxId, html) {
  const box = cdlg.querySelector('#' + boxId); box.insertAdjacentHTML('beforeend', html);
  const row = box.lastElementChild; enhance(row); const first = row.querySelector('input:not([hidden])'); if (first) first.focus();
}

// ---------- pickers: link platform and colour, styled like the app ----------
const cdHsv2Hex = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return '#' + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
function cdHex2Hsv(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? d / mx : 0, mx];
}
function cdPopOpen(btn, kind) {
  const pop = cdlg.querySelector('#cdpop'); if (!pop) return;
  if (!pop.hidden && CDP.btn === btn) { pop.hidden = true; return; }
  closePops();
  CDP.btn = btn; CDP.kind = kind;
  pop.className = 'datepop cdpop ' + kind;
  if (kind === 'plat') {
    pop.innerHTML = CD_PLAT.map(p => `<button type="button" class="cdpo${btn.dataset.cdPlat === p.k ? ' on' : ''}" data-cd-platpick="${p.k}">${icon(p.d)}<span>${esc(p.n)}</span></button>`).join('');
  } else {
    const row = btn.closest('.cdcr'), hex = row.querySelector('[data-cdk="hex"]').value;
    CDP.hsv = cdHexOk(hex) ? cdHex2Hsv(hex) : cdHex2Hsv('#b82507');
    pop.innerHTML = `<div class="cdsv" data-cd-sv><i></i></div><div class="cdhue" data-cd-hue><i></i></div><div class="cdpre">${CD_PRESETS.map(x => `<button type="button" style="background:${x}" data-cd-preset="${x}" aria-label="${x}" title="${x}"></button>`).join('')}</div>`;
  }
  pop.hidden = false;
  if (pop.showPopover && !pop.matches(':popover-open')) pop.showPopover();
  if (kind === 'col') cdPaintCol(false);
  floatPop(btn, pop);
}
// moves the knobs, and (when asked) writes the colour into the row
function cdPaintCol(write) {
  const pop = cdlg.querySelector('#cdpop'), [h, s, v] = CDP.hsv;
  pop.querySelector('.cdsv').style.backgroundColor = `hsl(${h},100%,50%)`;
  Object.assign(pop.querySelector('.cdsv i').style, { left: s * 100 + '%', top: (1 - v) * 100 + '%' });
  pop.querySelector('.cdhue i').style.left = h / 360 * 100 + '%';
  if (write) cdSetCol(cdHsv2Hex(h, s, v));
}
function cdSetCol(hex) {
  const row = CDP.btn.closest('.cdcr'); row.querySelector('[data-cd-pickc]').style.background = hex;
  row.querySelector('[data-cdk="hex"]').value = hex.toUpperCase();
}
function cdSetPlat(btn, k, manual) {
  const p = cdPlat(k); btn.dataset.cdPlat = k; btn.title = p.n; btn.setAttribute('aria-label', 'Platform: ' + p.n); btn.innerHTML = icon(p.d);
  if (manual) btn.closest('.cdlr').dataset.manual = '1';
}
let cdDrag = null;
function cdDragTo(e) {
  const r = cdDrag.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  if (cdDrag.dataset.cdSv !== undefined) { CDP.hsv[1] = x; CDP.hsv[2] = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); }
  else CDP.hsv[0] = Math.min(359.9, x * 360);
  cdPaintCol(true);
}
cdlg.addEventListener('pointerdown', e => {
  const t = e.target.closest('[data-cd-sv],[data-cd-hue]'); if (!t) return;
  e.preventDefault(); e.stopPropagation(); cdDrag = t; t.setPointerCapture(e.pointerId); cdDragTo(e);
});
cdlg.addEventListener('pointermove', e => { if (cdDrag) cdDragTo(e); });
cdlg.addEventListener('pointerup', () => { cdDrag = null; });
cdlg.addEventListener('pointercancel', () => { cdDrag = null; });

// Reads the form and checks it with the same rules as the server
function cdCollect() {
  const v = id => (cdlg.querySelector('#' + id) || {}).value || '';
  const f = (row, k) => (row.querySelector(`[data-cdk="${k}"]`) || {}).value || '';
  const each = (sel, fn) => [...cdlg.querySelectorAll(sel)].map(fn);
  const old = cdById(cdlg.dataset.id);
  const one = s => String(s).replace(/\s+/g, ' ').trim();
  const web = s => { s = one(s); return !s || /^https?:\/\//i.test(s) ? s : 'https://' + s; };
  const name = one(v('cf-name'));
  const c = {
    id: cdlg.dataset.id, legalName: name, displayName: name, type: v('cf-type'), status: v('cf-status') || 'Active',
    contacts: each('.cdctr', r => ({ name: one(f(r, 'name')), role: one(f(r, 'role')), phone: one(f(r, 'phone')), email: one(f(r, 'email')).toLowerCase() })).filter(p => p.name || p.role || p.phone || p.email),
    links: each('.cdlr', r => {
      const url = web(f(r, 'url')), k = r.querySelector('[data-cd-plat]').dataset.cdPlat, p = cdPlat(k);
      return { label: k === 'other' || k === 'web' ? (r.dataset.label || cdHost(url)) : p.n, url };
    }).filter(l => l.url),
    deliverables: each('.cddr', r => ({ name: one(f(r, 'name')), freq: f(r, 'freq') || 'One-off' })).filter(d => d.name),
    notes: v('cf-notes').trim(),
    brand: { colors: each('.cdcr', r => ({ name: one(f(r, 'name')), hex: one(f(r, 'hex')).toLowerCase() })).filter(k => k.name || k.hex),
      headingFont: one(v('cf-hfont')), bodyFont: one(v('cf-bfont')), files: old ? old.brand.files : [] }
  };
  if (!c.displayName) return { error: 'Client name is required.' };
  if (!CD_TYPES.includes(c.type)) return { error: 'Choose Retainer or Project.' };
  if (cdAll().some(x => x.id !== c.id && x.displayName.toLowerCase() === c.displayName.toLowerCase())) return { error: `A client called “${c.displayName}” already exists. Use a different name.` };
  for (const [i, p] of c.contacts.entries()) {
    const label = 'Contact ' + (i + 1);
    if (!p.name) return { error: label + ' needs a name.' };
    if (p.phone && !/^\+?[\d\s().-]{5,30}$/.test(p.phone)) return { error: label + ': phone numbers can use digits, spaces, + ( ) . and -.' };
    if (p.email && !/^\S+@\S+\.\S+$/.test(p.email)) return { error: label + ': that email address is not valid.' };
  }
  const goodUrl = u => /^https?:\/\/[^\s/?#]+\.[^\s/?#]{2,}(\S*)$/i.test(u);
  for (const l of c.links) if (!goodUrl(l.url)) return { error: (l.label || 'A link') + ' is not a valid web address.' };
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

cdlg.addEventListener('input', e => {
  const hex = e.target.closest('[data-cdk="hex"]');
  if (hex) { const sw = hex.closest('.cdcr').querySelector('[data-cd-pickc]'); sw.style.background = cdHexOk(hex.value) ? hex.value : 'transparent'; return; }
  const url = e.target.closest('.cdlr [data-cdk="url"]'); // the platform follows the address, until it is picked by hand
  if (url) { const row = url.closest('.cdlr'); if (!row.dataset.manual) cdSetPlat(row.querySelector('[data-cd-plat]'), url.value.trim() ? cdPlatByHost(web2(url.value)).k : 'web'); }
});
const web2 = s => /^https?:\/\//i.test(s.trim()) ? s.trim() : 'https://' + s.trim();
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
  if (t.closest('.cdpop')) e.stopPropagation(); // clicks inside the picker must not close it
  const b = t.closest('button'); if (!b) return;
  const d = b.dataset, c = cdById(cdlg.dataset.id);
  const pop = cdlg.querySelector('#cdpop');
  if ('cdPlat' in d) { e.stopPropagation(); return cdPopOpen(b, 'plat'); }
  if ('cdPickc' in d) { e.stopPropagation(); return cdPopOpen(b, 'col'); }
  if ('cdPlatpick' in d) { e.stopPropagation(); cdSetPlat(CDP.btn, d.cdPlatpick, true); pop.hidden = true; return; }
  if ('cdPreset' in d) { e.stopPropagation(); CDP.hsv = cdHex2Hsv(d.cdPreset); cdPaintCol(false); return cdSetCol(d.cdPreset); }
  if ('cdX' in d) return cdlg.close();
  if ('cdCancel' in d) return cdlg.dataset.isNew === '1' ? cdlg.close() : cdShow(cdlg.dataset.id);
  if ('cdSave' in d) return cdSave();
  if ('cdEdit' in d) return cdEdit(d.cdEdit);
  if (d.cdType) return cdSetType(d.cdType);
  if ('cdPick' in d) return cdlg.querySelector('#cd-pick').click();
  if ('cdRm' in d) { if (pop) pop.hidden = true; return b.closest('.cdr,.cdctr').remove(); }
  if ('cdAddcontact' in d) return cdAddRow('cd-contacts', cdContactRow({}));
  if ('cdAddlink' in d) return cdAddRow('cd-links', cdLinkRow({}));
  if ('cdAdddel' in d) return cdAddRow('cd-dels', cdDelRow({}, cdlg.querySelector('#cf-type').value === 'Project' ? 'One-off' : 'Monthly'));
  if ('cdAddcolor' in d) return cdAddRow('cd-colors', cdColorRow({ name: '', hex: '' }));
  if ('cdTasks' in d && c) { Object.assign(F, { who: '', priority: '', client: c.displayName, late: false }); cdlg.close(); page = 'team'; return render(); }
  if ('cdPast' in d && c) return ask('Mark this client as Past?', `${c.displayName} leaves the task list, and its tasks keep the name. You can reactivate it any time.`, 'Mark as Past').then(ok => {
    if (!ok) return; c.status = 'Past'; cdSyncNames(); cdlg.close(); toast('Marked as Past'); change('clientdir', { op: 'remove', id: c.id });
  });
  if ('cdReopen' in d && c) { c.status = 'Active'; cdSyncNames(); cdlg.close(); toast('Client reactivated'); change('clientdir', { op: 'reopen', id: c.id }); }
});
