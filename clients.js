/* =====================================================================
   CLIENT DIRECTORY MODULE  (frontend)  ·  module version 3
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

   VERSION 3
   One client name, a list of contacts (the first one shows on the row),
   filled one-colour platform icons (click to open), deliverables without
   dates, one Notes field. No search box, no task count, no brand kit.
   cdAll() upgrades old cached data.

   NEEDS FROM index.html  (globals that must exist)
   S, render, $, esc, icon, PATH, options, plural, toast, ask, change,
   enhance, closePops, floatPop.
   ===================================================================== */

const CD = { type: '', status: 'Active' };             // list filters
const CDF = { logo: undefined };                       // logo in the open form: undefined = unchanged, null = removed, object = new picture
const CDP = { btn: null };                             // the button the open platform list belongs to
const CD_TYPES = ['Retainer', 'Project'], CD_FREQ = ['Monthly', 'Weekly', 'One-off'];
const CD_PATH = {
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  copy: 'M9 9h11v11H9zM5 15V4h10',
  out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  user: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5',
  edit: 'M5 19h4L19 9l-4-4L5 15zM13 7l4 4',
  repeat: 'M17 2l3 3-3 3M20 5H8a4 4 0 0 0-4 4v1M7 22l-3-3 3-3M4 19h12a4 4 0 0 0 4-4v-1',
  flag: 'M4 21V3M4 4h16l-3.5 4.5L20 13H4',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  undo: 'M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3'
};
// Link platforms. Each has a one-colour icon (filled when f is set) and the web addresses it is recognised by.
const CD_PLAT = [
  { k: 'web', n: 'Website', h: [], f: 1, d: '' },
  { k: 'facebook', n: 'Facebook', h: ['facebook.com', 'fb.com', 'fb.me'], f: 1, d: 'M14 8V6.5c0-.7.3-1 1-1h2V2h-3c-3 0-4.5 1.8-4.5 4.5V8H7v3.5h2.5V22H14V11.5h2.7L17.5 8z' },
  { k: 'instagram', n: 'Instagram', h: ['instagram.com', 'instagr.am'], f: 1, d: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 9.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zM17.4 5.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z' },
  { k: 'linkedin', n: 'LinkedIn', h: ['linkedin.com', 'lnkd.in'], f: 1, d: 'M4.5 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM2.5 9h4v13h-4zM9 9h3.8v1.8c.6-1.1 2-2.1 4-2.1 4 0 4.7 2.6 4.7 6V22h-4v-6.2c0-1.5 0-3.3-2-3.3s-2.5 1.5-2.5 3.2V22H9z' },
  { k: 'tiktok', n: 'TikTok', h: ['tiktok.com'], f: 1, d: 'M16.6 2h-3.4v13.2a2.7 2.7 0 1 1-2.7-2.7c.3 0 .6 0 .8.1V9.2a6.1 6.1 0 1 0 5.3 6V8.8a7.5 7.5 0 0 0 4.4 1.4V6.8c-2.4 0-4.4-2-4.4-4.8z' },
  { k: 'drive', n: 'Drive / Files', h: ['drive.google.com', 'docs.google.com', 'dropbox.com', 'figma.com', 'canva.com', 'notion.so', 'notion.site', 'onedrive.live.com', '1drv.ms', 'sharepoint.com'], f: 1, d: 'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' },
  { k: 'other', n: 'Other', h: [], d: CD_PATH.link }
];
let cdMask = 0;
const cdGlobe = () => { const id = 'cdg' + (++cdMask); return `<svg class="fil" viewBox="0 0 24 24" aria-hidden="true"><defs><mask id="${id}"><rect width="24" height="24" fill="#fff"/><g fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round"><path d="M1 12h22"/><ellipse cx="12" cy="12" rx="5" ry="11"/></g></mask></defs><circle cx="12" cy="12" r="10.5" mask="url(#${id})"/></svg>`; };
const cdIco = p => p.k === 'web' ? cdGlobe() : p.f ? `<svg class="fil" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${p.d}"/></svg>` : icon(p.d);

// ---------- logos ----------
// The list draws from a tiny preview that travels with each client, so it appears at once.
// The full-quality picture then loads in the background, once, and is kept on this device.
const CDLU = {}, CDLQ = [], CDLP = {}, CDLX = {}; let CDLB = 0;   // ready urls, waiting, in flight, failed, busy
const cdIni = n => String(n || '?').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';
function cdAv(c, cls = '') {
  const l = c.logo;
  return l ? `<span class="cdav ${cls}"><img data-cd-logo="${esc(l.id)}" data-cd-cid="${esc(c.id)}" src="${esc(CDLU[l.id] || l.thumb)}" alt="" decoding="async"></span>` : `<span class="cdav ${cls}">${esc(cdIni(c.displayName))}</span>`;
}
function cdHydrate() {
  document.querySelectorAll('img[data-cd-logo]').forEach(img => {
    const id = img.dataset.cdLogo;
    if (CDLU[id]) { if (img.getAttribute('src') !== CDLU[id]) img.src = CDLU[id]; return; }
    if (CDLP[id] || CDLX[id] || id.startsWith('tmp-')) return;
    CDLP[id] = 1; CDLQ.push({ id, cid: img.dataset.cdCid }); cdPump();
  });
}
function cdPump() {
  while (CDLB < 2 && CDLQ.length) {
    const j = CDLQ.shift(); CDLB++;
    (async () => {
      try {
        let b = await idbGet('cdl-' + j.id);
        if (!b) {
          const f = await api('clientfile', { clientId: j.cid });
          b = await (await fetch('data:' + (f.type || 'image/png') + ';base64,' + f.data)).blob();
          idbSet('cdl-' + f.id, b); j.id = f.id;
        }
        CDLU[j.id] = URL.createObjectURL(b);
        document.querySelectorAll('img[data-cd-logo="' + CSS.escape(j.id) + '"]').forEach(i => { i.src = CDLU[j.id]; });
      } catch (e) { CDLX[j.id] = 1; } finally { delete CDLP[j.id]; CDLB--; cdPump(); }
    })();
  }
}
// Square, centred, full quality (up to 384 px) for the picture, plus a tiny preview (80 px) for the list
async function cdMakeLogo(file) {
  let bmp; try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('That picture could not be read.'); }
  const sq = Math.min(bmp.width, bmp.height), sx = (bmp.width - sq) / 2, sy = (bmp.height - sq) / 2;
  const webp = document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');
  const draw = (size, bg) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
    if (bg) { x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); }
    x.drawImage(bmp, sx, sy, sq, sq, 0, 0, size, size); return cv;
  };
  const type = webp ? 'image/webp' : 'image/png';
  const blob = await new Promise(r => draw(Math.min(384, sq)).toBlob(r, type, .92));
  const thumb = webp ? draw(Math.min(80, sq)).toDataURL('image/webp', .78) : draw(Math.min(80, sq), true).toDataURL('image/jpeg', .8);
  const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
  if (bmp.close) bmp.close();
  return { thumb, data, type, blob, url: URL.createObjectURL(blob) };
}

// ---------- small helpers ----------
const cdAdmin = () => S.me.role === 'Admin';
const cdHost = u => String(u).replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0];
const cdSafe = u => (/^https?:\/\//i.test(u) ? u : '');
const cdTel = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
const cdPlat = k => CD_PLAT.find(p => p.k === k) || CD_PLAT[CD_PLAT.length - 1];
const cdWeb = s => /^https?:\/\//i.test(s.trim()) ? s.trim() : 'https://' + s.trim();
const cdByHost = url => { const h = cdHost(url).toLowerCase(); return CD_PLAT.find(p => p.h.some(x => h === x || h.endsWith('.' + x))); };
// A link's platform: by web address first, then by its label, else a plain website
const cdPlatOf = l => cdByHost(l.url) || CD_PLAT.find(p => p.n.toLowerCase() === String(l.label || '').toLowerCase()) || cdPlat('web');
// Old cached data (older versions) gets the new shape here, so the page never breaks while the server catches up
function cdNorm(c) {
  if (Array.isArray(c.contacts) && typeof c.notes === 'string' && c.links && c.deliverables) return c;
  c.displayName = c.displayName || c.legalName || ''; c.legalName = c.displayName;
  if (!Array.isArray(c.contacts)) c.contacts = [c.main, c.second].filter(p => p && p.name);
  c.links = c.links || []; c.deliverables = (c.deliverables || []).map(d => ({ name: d.name + (d.note ? ' (' + d.note + ')' : ''), freq: d.freq || 'One-off' }));
  if (typeof c.notes !== 'string') { const b = c.brand || {}; c.notes = [b.tone, b.dos && 'Do:\n' + b.dos, b.donts && 'Don’t:\n' + b.donts].filter(Boolean).join('\n\n'); }
  return c;
}
const cdAll = () => { const a = S.clientDir || (S.clientDir = []); a.forEach(cdNorm); return a; };
const cdById = id => cdAll().find(c => c.id === id);
const cdNewId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const cdSyncNames = () => { S.clients = cdAll().filter(c => c.status !== 'Past').map(c => c.displayName); };
const cdBlank = () => ({ id: cdNewId(), legalName: '', displayName: '', type: 'Retainer', status: 'Active',
  contacts: [{ name: '', role: '', phone: '', email: '' }], links: [], deliverables: [], notes: '' });

function cdChips(c) {
  const type = c.type ? `<span class="htag cdt ${c.type === 'Retainer' ? 'ret' : 'prj'}">${esc(c.type)}</span>` : '<span class="htag skip">Type not set</span>';
  const status = c.status === 'Paused' ? '<span class="htag warn">Paused</span>' : c.status === 'Past' ? '<span class="htag skip">Past</span>' : '';
  return type + status;
}
const cdStatus = c => c.status === 'Paused' ? '<span class="htag warn">Paused</span>' : c.status === 'Past' ? '<span class="htag skip">Past</span>' : '';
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
const cdActive = () => !!(CD.type || CD.status !== 'Active');
const cdFiltered = () => cdAll().filter(c => (CD.status === 'All' || c.status === CD.status) && (!CD.type || c.type === CD.type))
  .sort((a, b) => a.displayName.localeCompare(b.displayName));
// One client = one row: name, main contact, deliverables, quick buttons, platform icons
function cdCard(c) {
  const m = c.contacts[0], admin = cdAdmin(), more = c.contacts.length - 1;
  const dn = c.deliverables.map(d => d.name), dels = dn.slice(0, 2).join(', ') + (dn.length > 2 ? ' +' + (dn.length - 2) + ' more' : '');
  const links = c.links.map(l => ({ l, u: cdSafe(l.url) })).filter(x => x.u);
  const lk = links.slice(0, 6).map(({ l, u }) => { const p = cdPlatOf(l); return `<a class="cdb cdlnk" data-cd-act href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(l.label || p.n)}" aria-label="${esc(l.label || p.n)}">${cdIco(p)}</a>`; }).join('')
    + (links.length > 6 ? `<span class="cdmore">+${links.length - 6}</span>` : '');
  return `<article class="cdc${c.status === 'Past' ? ' past' : ''}" data-cd-open="${esc(c.id)}" role="button" tabindex="0" aria-label="Open ${esc(c.displayName)}">
    ${cdAv(c)}
    <div class="cdm">
      <div class="hline"><b>${esc(c.displayName)}</b>${cdStatus(c)}</div>
      ${m ? `<span class="cdct">${icon(CD_PATH.user)}<span>${esc(m.name)}${m.role ? ' · ' + esc(m.role) : ''}${more > 0 ? ' · +' + more + ' more' : ''}</span></span>` : ''}
      ${dels ? `<span class="cdct">${icon(CD_PATH.list)}<span>${esc(dels)}</span></span>` : ''}
    </div>
    <div class="cdqa">${cdQuick(m)}</div>
    <div class="cdlks">${lk}</div>
    ${admin ? `<div class="cdside"><button type="button" class="cdb" data-cd-edit="${esc(c.id)}" title="Edit" aria-label="Edit ${esc(c.displayName)}">${icon(CD_PATH.edit)}</button></div>` : ''}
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
    + `<select data-cdf="type" class="${CD.type ? 'act' : ''}" aria-label="Type"><option value="">All types</option>${options(CD_TYPES, CD.type)}</select>`
    + `<select data-cdf="status" class="${CD.status !== 'Active' ? 'act' : ''}" aria-label="Status">${options(['Active', 'Paused', 'Past', 'All'], CD.status, x => x === 'All' ? 'All statuses' : x)}</select>`
    + `<button type="button" class="clear" data-cd-clear ${cdActive() ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button></div>`;
  setTimeout(cdHydrate, 0);
  return head + bar + `<div id="cdlist" class="cdlist">${cdListHtml()}</div>`;
}

// ---------- the dialog (detail view and form share it) ----------
const cdlg = document.createElement('dialog');
cdlg.id = 'cdlg'; cdlg.setAttribute('aria-label', 'Client'); cdlg.className = 'cdlg';
document.body.append(cdlg);
addEventListener('hashchange', () => cdlg.close());
let cdDown = false; // tapping the dim area outside the dialog closes it, like the task form
cdlg.addEventListener('pointerdown', e => { cdDown = e.target === cdlg; });
cdlg.addEventListener('click', e => { if (cdDown && e.target === cdlg) cdlg.close(); cdDown = false; });

const cdX = `<button class="icon" type="button" data-cd-x aria-label="Close" title="Close">${icon(PATH.x)}</button>`;

function cdDetailHtml(c) {
  const admin = cdAdmin();
  const person = p => `<div class="cdp"><div class="cdpb">
      <div class="hline"><b>${esc(p.name)}</b></div>${p.role ? `<small>${esc(p.role)}</small>` : ''}
      ${p.phone ? `<div class="cdrw">${icon(CD_PATH.phone)}<a data-cd-act href="${esc(cdTel(p.phone))}">${esc(p.phone)}</a><button type="button" class="cdb" data-cd-copy="${esc(p.phone)}" title="Copy phone number" aria-label="Copy phone number">${icon(CD_PATH.copy)}</button></div>` : ''}
      ${p.email ? `<div class="cdrw">${icon(CD_PATH.mail)}<a data-cd-act href="mailto:${esc(p.email)}">${esc(p.email)}</a><button type="button" class="cdb" data-cd-copy="${esc(p.email)}" title="Copy email address" aria-label="Copy email address">${icon(CD_PATH.copy)}</button></div>` : ''}
    </div></div>`;
  const contacts = c.contacts.map(person).join('');
  const links = c.links.map(l => { const u = cdSafe(l.url), p = cdPlatOf(l); return u ? `<a class="cdlk" data-cd-act href="${esc(u)}" target="_blank" rel="noopener noreferrer">${cdIco(p)}<span>${esc(l.label || p.n)}</span><small>${esc(cdHost(u))}</small>${icon(CD_PATH.out)}</a>` : ''; }).join('');
  const dels = c.deliverables.map(d => `<div class="cddl"><div class="hline"><b>${esc(d.name)}</b><span class="htag">${esc(d.freq)}</span></div></div>`).join('');
  const sec = (t, body) => `<h3 class="mgrp">${t}</h3>${body}`;
  return `<div class="dh"><div class="cdhd">${cdAv(c, 'sm')}<h2>${esc(c.displayName)}</h2></div>${cdX}</div>
  <div class="db cdview">
    <div class="hline">${cdChips(c)}</div>
    ${sec('Contacts', contacts || '<p class="small">No contacts added yet.</p>')}
    ${links ? sec('Links', `<div class="cdlinks">${links}</div>`) : ''}
    ${dels ? sec('Deliverables', `<div class="cddls">${dels}</div>`) : ''}
    ${c.notes ? sec('Notes', `<p class="cdnotes">${esc(c.notes)}</p>`) : ''}
  </div>
  <div class="df"><button type="button" data-cd-x>Close</button>
    ${admin ? (c.status === 'Past' ? `<button type="button" data-cd-reopen>${icon(CD_PATH.undo)}Reactivate</button>` : `<button type="button" data-cd-past>Mark as Past</button>`) + `<button type="button" class="pdel" data-cd-del>Delete</button><button type="button" class="main" data-cd-edit="${esc(c.id)}">${icon(CD_PATH.edit)}Edit</button>` : ''}
  </div>`;
}
function cdShow(id) {
  const c = cdById(id); if (!c) return;
  Object.assign(cdlg.dataset, { mode: 'view', id, isNew: '0' });
  cdlg.innerHTML = cdDetailHtml(c);
  if (!cdlg.open) cdlg.showModal();
  cdlg.tabIndex = -1; cdlg.style.outline = 'none'; cdlg.focus(); // open with nothing highlighted
  cdHydrate();
}

// ---------- form rows ----------
const cdRm = t => `<button type="button" class="cdb" data-cd-rm aria-label="Remove ${t}" title="Remove">${icon(PATH.x)}</button>`;
const cdFld = (label, k, v, ph, type = 'text') => `<div class="fld"><label>${label}</label><input data-cdk="${k}" type="${type}" value="${esc(v || '')}" placeholder="${esc(ph)}" autocomplete="off"></div>`;
const cdContactRow = p => `<div class="cdctr"><div class="cdctt">${cdRm('contact')}</div>
  <div class="cdg2">${cdFld('Name', 'name', p.name, 'Full name')}${cdFld('Role', 'role', p.role, 'e.g. Marketing head')}${cdFld('Phone', 'phone', p.phone, '+977 98…', 'tel')}${cdFld('Email', 'email', p.email, 'name@company.com', 'email')}</div></div>`;
function cdLinkRow(l) {
  const p = l.url || l.label ? cdPlatOf(l) : cdPlat('web');
  return `<div class="cdr cdlr" data-label="${esc(l.label || '')}"><button type="button" class="cdpl" data-cd-plat="${p.k}" title="${esc(p.n)}" aria-label="Platform: ${esc(p.n)}">${cdIco(p)}</button><input data-cdk="url" value="${esc(l.url || '')}" placeholder="Paste the link" inputmode="url" aria-label="Link address" autocomplete="off">${cdRm('link')}</div>`;
}
const cdDelRow = d => `<div class="cdr cddr"><input data-cdk="name" value="${esc(d.name || '')}" placeholder="e.g. Social posts, 12 per month" aria-label="Deliverable" autocomplete="off"><select data-cdk="freq" aria-label="How often">${options(CD_FREQ, d.freq || 'Monthly')}</select>${cdRm('deliverable')}</div>`;

// ---------- the add / edit form ----------
function cdFormHtml(c, isNew) {
  const fld = (label, id, control) => `<div class="fld"><label for="${id}">${label}</label>${control}</div>`;
  const seg = `<div class="seg" role="group" aria-label="Client type">${[['Retainer', CD_PATH.repeat], ['Project', CD_PATH.flag]].map(([t, d]) => `<button type="button" data-cd-type="${t}" class="${c.type === t ? 'on' : ''}" aria-pressed="${c.type === t}">${icon(d)}${t}</button>`).join('')}</div>`;
  return `<div class="dh"><h2>${isNew ? 'Add client' : 'Edit client'}</h2>${cdX}</div>
  <div class="db cdform">
    <div class="fld"><label>Logo</label><div class="cdlf"><span id="cd-lp"></span><div class="cdlb"><button type="button" class="cdadd" data-cd-logo-pick>${icon(PATH.plus)}<span id="cd-lpl">Upload logo</span></button><button type="button" class="cdlrm" data-cd-logo-rm hidden>Remove</button></div><input type="file" id="cd-lfile" accept="image/png,image/jpeg" hidden></div></div>
    ${fld('Client name', 'cf-name', `<input id="cf-name" type="text" value="${esc(c.displayName)}" placeholder="e.g. Acme Trading" autocomplete="off">`)}
    <div class="cdg2 cdtop"><div class="fld"><label>Type</label>${seg}<input type="hidden" id="cf-type" value="${esc(c.type)}"></div>
      ${fld('Status', 'cf-status', `<select id="cf-status">${options(['Active', 'Paused', 'Past'], c.status)}</select>`)}</div>

    <h3 class="mgrp">Contacts</h3>
    <div id="cd-contacts">${c.contacts.map(cdContactRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-addcontact>${icon(PATH.plus)}Add contact</button>

    <h3 class="mgrp">Links</h3>
    <div id="cd-links">${c.links.map(cdLinkRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-addlink>${icon(PATH.plus)}Add link</button>

    <h3 class="mgrp">Deliverables</h3>
    <div id="cd-dels">${c.deliverables.map(cdDelRow).join('')}</div>
    <button type="button" class="cdadd" data-cd-adddel>${icon(PATH.plus)}Add deliverable</button>

    <h3 class="mgrp">Notes</h3>
    <textarea id="cf-notes" rows="4" placeholder="Anything the team should know about this client">${esc(c.notes)}</textarea>
    <div id="cdpop" class="datepop cdpop" popover="manual" hidden></div>
  </div>
  <div class="df"><button type="button" data-cd-cancel>Cancel</button><button type="button" class="main" data-cd-save>Save</button></div>`;
}
// The picture in the form: the new one if chosen, else the saved one, else the initials
function cdPaintLogo() {
  const box = cdlg.querySelector('#cd-lp'); if (!box) return;
  const c = cdById(cdlg.dataset.id) || {}, name = (cdlg.querySelector('#cf-name') || {}).value || c.displayName || '';
  const has = CDF.logo ? true : CDF.logo === null ? false : !!c.logo;
  box.innerHTML = CDF.logo ? `<span class="cdav xl"><img src="${esc(CDF.logo.url)}" alt=""></span>` : CDF.logo === null || !c.logo ? `<span class="cdav xl">${esc(cdIni(name))}</span>` : cdAv(c, 'xl');
  cdlg.querySelector('#cd-lpl').textContent = has ? 'Change logo' : 'Upload logo';
  cdlg.querySelector('[data-cd-logo-rm]').hidden = !has;
  cdHydrate();
}
function cdOpenForm(c, isNew) {
  if (CDF.logo) URL.revokeObjectURL(CDF.logo.url);
  CDF.logo = undefined;
  if (!c.contacts.length) c.contacts = [{ name: '', role: '', phone: '', email: '' }];
  Object.assign(cdlg.dataset, { mode: 'edit', id: c.id, isNew: isNew ? '1' : '0' });
  cdlg.innerHTML = cdFormHtml(c, isNew);
  enhance(cdlg);
  cdPaintLogo();
  if (!cdlg.open) cdlg.showModal();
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

// ---------- platform list, in the style of the app's popovers ----------
function cdPopOpen(btn) {
  const pop = cdlg.querySelector('#cdpop'); if (!pop) return;
  if (!pop.hidden && CDP.btn === btn) { pop.hidden = true; return; }
  closePops();
  CDP.btn = btn;
  pop.innerHTML = CD_PLAT.map(p => `<button type="button" class="cdpo${btn.dataset.cdPlat === p.k ? ' on' : ''}" data-cd-platpick="${p.k}">${cdIco(p)}<span>${esc(p.n)}</span></button>`).join('');
  pop.hidden = false;
  if (pop.showPopover && !pop.matches(':popover-open')) pop.showPopover();
  floatPop(btn, pop);
}
function cdSetPlat(btn, k, manual) {
  const p = cdPlat(k); btn.dataset.cdPlat = k; btn.title = p.n; btn.setAttribute('aria-label', 'Platform: ' + p.n); btn.innerHTML = cdIco(p);
  if (manual) btn.closest('.cdlr').dataset.manual = '1';
}

// Reads the form and checks it with the same rules as the server
function cdCollect() {
  const v = id => (cdlg.querySelector('#' + id) || {}).value || '';
  const f = (row, k) => (row.querySelector(`[data-cdk="${k}"]`) || {}).value || '';
  const each = (sel, fn) => [...cdlg.querySelectorAll(sel)].map(fn);
  const one = s => String(s).replace(/\s+/g, ' ').trim();
  const name = one(v('cf-name'));
  const c = {
    id: cdlg.dataset.id, legalName: name, displayName: name, type: v('cf-type'), status: v('cf-status') || 'Active',
    contacts: each('.cdctr', r => ({ name: one(f(r, 'name')), role: one(f(r, 'role')), phone: one(f(r, 'phone')), email: one(f(r, 'email')).toLowerCase() })).filter(p => p.name || p.role || p.phone || p.email),
    links: each('.cdlr', r => {
      const raw = one(f(r, 'url')), url = raw ? cdWeb(raw) : '', k = r.querySelector('[data-cd-plat]').dataset.cdPlat, p = cdPlat(k);
      return { label: k === 'other' || k === 'web' ? (r.dataset.label || cdHost(url)) : p.n, url };
    }).filter(l => l.url),
    deliverables: each('.cddr', r => ({ name: one(f(r, 'name')), freq: f(r, 'freq') || 'Monthly' })).filter(d => d.name),
    notes: v('cf-notes').trim()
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
  for (const l of c.links) if (!/^https?:\/\/[^\s/?#]+\.[^\s/?#]{2,}(\S*)$/i.test(l.url)) return { error: (l.label || 'A link') + ' is not a valid web address.' };
  return { c };
}
function cdSave() {
  const r = cdCollect(); if (r.error) return toast(r.error);
  const c = r.c, isNew = cdlg.dataset.isNew === '1', old = cdById(c.id), payload = JSON.parse(JSON.stringify(c));
  const lg = CDF.logo, hadLogo = !!(old && old.logo), tmp = lg ? 'tmp-' + cdNewId() : '';
  CDF.logo = undefined;
  if (lg) CDLU[tmp] = lg.url;
  if (old) {
    const was = old.displayName;
    Object.assign(old, c);
    if (lg) old.logo = { id: tmp, thumb: lg.thumb }; else if (lg === null) old.logo = null;
    if (was !== c.displayName) S.tasks.forEach(t => { if (t.client === was) t.client = c.displayName; });
  } else { c.logo = lg ? { id: tmp, thumb: lg.thumb } : null; cdAll().push(c); }
  cdSyncNames();
  cdlg.close(); toast(isNew ? 'Client added' : 'Client saved');
  change('clientdir', { op: 'save', c: payload });
  if (lg) queue('clientdir', { op: 'logo', id: c.id, data: lg.data, type: lg.type, thumb: lg.thumb }, r => {
    const x = cdById(c.id); if (x && r.logo) x.logo = r.logo;
    if (r.logo) { CDLU[r.logo.id] = lg.url; idbSet('cdl-' + r.logo.id, lg.blob); }
    keep(); if (!cdlg.open && page === 'clients') render();
  });
  else if (lg === null && hadLogo) queue('clientdir', { op: 'unlogo', id: c.id });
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
  if (t.closest('[data-cd-clear]')) { Object.assign(CD, { type: '', status: 'Active' }); render(); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-cd-open]') && e.target === document.activeElement) { e.preventDefault(); cdShow(e.target.dataset.cdOpen); }
});
// keep the app's "n" and "/" shortcuts quiet while this dialog is open
addEventListener('keydown', e => { if (cdlg.open && (e.key === 'n' || e.key === '/') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) e.stopPropagation(); }, true);
document.addEventListener('change', e => {
  const s = S && e.target.closest && e.target.closest('[data-cdf]'); if (!s) return;
  CD[s.dataset.cdf] = s.value; render();
});

cdlg.addEventListener('input', e => { // the platform follows the address, until it is picked by hand
  const url = e.target.closest('.cdlr [data-cdk="url"]'); if (!url) return;
  const row = url.closest('.cdlr'); if (row.dataset.manual) return;
  const v = url.value.trim(), p = v ? cdByHost(cdWeb(v)) || cdPlat('web') : cdPlat('web');
  cdSetPlat(row.querySelector('[data-cd-plat]'), p.k);
});
cdlg.addEventListener('change', e => {
  if (e.target.id !== 'cd-lfile') return;
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/^image\/(png|jpeg)$/.test(f.type)) return toast('Choose a PNG or JPG picture.');
  if (f.size > 15e6) return toast('That picture is too large.');
  cdMakeLogo(f).then(l => { if (CDF.logo) URL.revokeObjectURL(CDF.logo.url); CDF.logo = l; cdPaintLogo(); }).catch(err => toast(err.message));
});
cdlg.addEventListener('input', e => { if (e.target.id === 'cf-name' && !(CDF.logo || (cdById(cdlg.dataset.id) || {}).logo)) cdPaintLogo(); });
cdlg.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-cd-copy]') || t.closest('[data-cd-act]')) return; // handled by the page-level listener or the browser
  if (t.closest('.cdpop')) e.stopPropagation(); // clicks inside the list must not close it
  const b = t.closest('button'); if (!b) return;
  const d = b.dataset, c = cdById(cdlg.dataset.id), pop = cdlg.querySelector('#cdpop');
  if ('cdPlat' in d) { e.stopPropagation(); return cdPopOpen(b); }
  if ('cdPlatpick' in d) { cdSetPlat(CDP.btn, d.cdPlatpick, true); pop.hidden = true; return; }
  if ('cdX' in d) return cdlg.close();
  if ('cdCancel' in d) return cdlg.dataset.isNew === '1' ? cdlg.close() : cdShow(cdlg.dataset.id);
  if ('cdSave' in d) return cdSave();
  if ('cdEdit' in d) return cdEdit(d.cdEdit);
  if (d.cdType) return cdSetType(d.cdType);
  if ('cdLogoPick' in d) return cdlg.querySelector('#cd-lfile').click();
  if ('cdLogoRm' in d) { if (CDF.logo) URL.revokeObjectURL(CDF.logo.url); CDF.logo = null; return cdPaintLogo(); }
  if ('cdDel' in d && c) return ask('Delete this client?', `${c.displayName} is removed from the directory for good. Tasks that mention it keep the name. To keep the history, use Mark as Past instead.`, 'Delete').then(ok => {
    if (!ok) return; S.clientDir = cdAll().filter(x => x.id !== c.id); cdSyncNames(); cdlg.close(); toast('Client deleted'); change('clientdir', { op: 'delete', id: c.id });
  });
  if ('cdRm' in d) { if (pop) pop.hidden = true; return b.closest('.cdr,.cdctr').remove(); }
  if ('cdAddcontact' in d) return cdAddRow('cd-contacts', cdContactRow({}));
  if ('cdAddlink' in d) return cdAddRow('cd-links', cdLinkRow({}));
  if ('cdAdddel' in d) return cdAddRow('cd-dels', cdDelRow({}));
  if ('cdPast' in d && c) return ask('Mark this client as Past?', `${c.displayName} leaves the task list, and its tasks keep the name. You can reactivate it any time.`, 'Mark as Past').then(ok => {
    if (!ok) return; c.status = 'Past'; cdSyncNames(); cdlg.close(); toast('Marked as Past'); change('clientdir', { op: 'remove', id: c.id });
  });
  if ('cdReopen' in d && c) { c.status = 'Active'; cdSyncNames(); cdlg.close(); toast('Client reactivated'); change('clientdir', { op: 'reopen', id: c.id }); }
});
