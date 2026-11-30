'use strict';
/* ============ Film Desk core: state, storage, archive, router, shared UI ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
const pad = n => String(n).padStart(2, '0');
const n = x => { const v = parseFloat(String(x ?? '').replace(/[^0-9.\-]/g, '')); return isFinite(v) ? v : 0; };
const plural = (k, one, many) => `${k} ${k === 1 ? one : (many || one + 's')}`;
const KEY = (window.FD_PROJECT && window.FD_PROJECT.key) || 'filmdesk.v2'; // each project keeps its own saved copy (projects.js)

const V = {};        // views: { title, icon, render(), after?(), badge?(), doc?(), live?() }
const A = {};        // click actions: fn(el, event) -> false to skip re-render
const FORMS = {};    // submit handlers
const NEW = {};      // record factories per collection
const SEEDS = [];
const PATCHES = []; // fn(state) run on every boot after load; each must be idempotent
const FLUSH = [];   // fn() writes live editor DOM back into S before a re-render or sync
const BEFORE_DEL = {}; // collection -> fn(rec) => extra data kept in the archive (and detach references)
const RESTORE = {};  // collection -> fn(data) puts a record back
const TYPE = {};     // collection -> human name
const GROUP = {};    // collection -> field that groups rows (move up/down stays inside the group)
const TOP = {};      // header / sidebar buttons
const PHOTO_COLS = ['equipment', 'locations', 'props'];

const NAV = [
  ['', ['overview']],
  ['Pre-production', ['script', 'cards', 'scenes', 'breakdown', 'characters', 'shots', 'storyboard', 'moodboard', 'schedule', 'callsheets', 'sides', 'reports']],
  ['People', ['crew', 'cast', 'people']],
  ['Logistics', ['locations', 'props', 'equipment', 'budget', 'tasks', 'docs']],
  ['', ['print', 'archive']],
];

let S, route = 'overview', lastRoute = null, pendingFocus = null, snap = null, renderDlg = null;

/* ---------- state ---------- */
function freshState() {
  const s = {
    v: 2,
    meta: { title: '', company: '', logline: '', format: 'Feature film', runtime: '', dates: '', location: '', version: 'Draft 1', currency: '₹', notes: 'Confidential. Not for distribution.' },
    opts: { contacts: true, hideEmpty: true },
    files: [], trash: [],
  };
  SEEDS.forEach(f => f(s));
  return s;
}
function migrate(s) {
  const f = freshState();
  for (const k in f) if (!(k in s)) s[k] = f[k];
  s.meta = Object.assign({}, f.meta, s.meta);
  s.opts = Object.assign({}, f.opts, s.opts);
  return s;
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 2 ? migrate(s) : null; } catch { return null; }
}
let saveT;
function save(now) {
  clearTimeout(saveT);
  const w = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Browser storage is full. Save a backup and empty the archive.'); } };
  now ? w() : (saveT = setTimeout(w, 250));
}
const snapshot = () => (snap = JSON.stringify(S));
const cur = () => S.meta.currency || '₹';
const money = v => (v < 0 ? '-' : '') + cur() + Math.round(Math.abs(v)).toLocaleString('en-IN');

/* ---------- files + photos (IndexedDB) ---------- */
const idb = (() => {
  let p;
  const open = () => p || (p = new Promise((res, rej) => {
    const r = indexedDB.open('filmdesk', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = (mode, fn) => open().then(db => new Promise((res, rej) => {
    const t = db.transaction('files', mode); const q = fn(t.objectStore('files'));
    t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error);
  }));
  return { put: (k, v) => tx('readwrite', s => s.put(v, k)), get: k => tx('readonly', s => s.get(k)), del: k => tx('readwrite', s => s.delete(k)) };
})();
const urlCache = {};
async function blobURL(key) {
  if (urlCache[key]) return urlCache[key];
  const b = await idb.get(key).catch(() => null);
  return b ? (urlCache[key] = URL.createObjectURL(b)) : null;
}
/* shrink a photo to max 900px JPEG so storage stays small */
function shrinkImage(file, max = 900) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); c.toBlob(b => b ? res(b) : rej(), 'image/jpeg', .84);
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(); };
    img.src = u;
  });
}
function hydrateImgs(root = document) {
  $$('img[data-img]', root).forEach(async im => { const u = await blobURL(im.dataset.img); if (u) { im.src = u; im.closest('.thumb')?.classList.add('has'); } });
}
/* photo picker: clicking a .thumb with data-act="photo" inside a [data-id] row */
let photoTarget = null;
A.photo = b => {
  const row = b.closest('[data-id]'); photoTarget = { c: row.dataset.c, id: row.dataset.id };
  const r = rec(photoTarget.c, photoTarget.id);
  if (r && (r.photo || r.img)) { openPhoto(photoTarget.c, photoTarget.id); return false; }
  $('#photoIn').click(); return false;
};
$('#photoIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !photoTarget) return;
  try {
    const b = await shrinkImage(f), key = 'img_' + uid();
    await idb.put(key, b);
    const r = rec(photoTarget.c, photoTarget.id); if (!r) return;
    r.photo = key; save(true);
    if ($('#dlg').open && renderDlg) renderDlg(); else render();
    toast('Photo added');
  } catch { toast('That file could not be read as a photo'); }
});
async function openPhoto(c, id) {
  const r = rec(c, id); if (!r) return;
  const u = r.photo ? await blobURL(r.photo) : r.img || null;
  photoTarget = { c, id };
  openDlg(`<h3>${esc(label(c, r))}</h3><div class="sub">${esc(TYPE[c] || '')} photo</div>
    ${u ? `<img class="big-photo" src="${u}" alt="">` : ''}
    ${!r.photo && r.img ? `<div class="hint" style="margin-top:8px">Product photo${r.imgSrc ? ` from <a href="${esc(r.imgSrc)}" target="_blank" rel="noopener">${esc(new URL(r.imgSrc).hostname.replace('www.', ''))}</a>` : ''}. Replace it with a photo of your own unit any time.</div>` : ''}
    <div class="dlg-foot"><button class="link press" data-act="photo-remove">Remove photo</button>
    <div style="display:flex;gap:8px"><button class="btn ghost press" data-act="photo-replace">${icon('upload')}Replace</button><button class="btn plain press" data-act="close-dlg">Done</button></div></div>`);
}
A['photo-replace'] = () => { $('#photoIn').click(); closeDlg(); return false; };
A['photo-remove'] = () => { const r = photoTarget && rec(photoTarget.c, photoTarget.id); if (r) { if (r.photo) r.photo = ''; else r.img = ''; } closeDlg(); toast('Photo removed'); };
A['close-dlg'] = () => { closeDlg(); return false; };
const thumb = (r, cls = '') => `<button class="thumb press ${cls} ${!r.photo && r.img ? 'has' : ''}" data-act="photo" title="${r.photo || r.img ? 'View photo' : 'Add photo'}">${r.photo ? `<img data-img="${r.photo}" alt="">` : r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : icon('camera')}</button>`;

/* ---------- lookups ---------- */
const person = id => S.people[id];
const allRoles = () => S.depts.flatMap(d => d.roles);
function arrOf(c, id) {
  if (c === 'roles') return (S.depts.find(d => d.roles.some(r => r.id === id)) || {}).roles;
  if (c === 'takes') return (S.shots.find(s => (s.takes || []).some(t => t.id === id)) || {}).takes;
  return S[c];
}
function rec(c, id) {
  if (c === 'people') return S.people[id];
  if (c === 'meta') return S.meta;
  const a = arrOf(c, id); return a && a.find(x => x.id === id);
}
function label(c, r) { return r.name || r.title || r.character || r.item || r.desc || (r.no ? `${TYPE[c] || ''} ${r.no}` : '') || TYPE[c] || 'Item'; }

/* ---------- archive ---------- */
function removeRec(c, id) {
  let entry;
  if (c === 'people') {
    const p = S.people[id]; if (!p) return;
    const extra = BEFORE_DEL.people(p);
    delete S.people[id];
    entry = { id: uid(), c, at: Date.now(), label: p.name || 'Person', data: { rec: p, ...extra } };
  } else {
    const a = arrOf(c, id); if (!a) return;
    const idx = a.findIndex(x => x.id === id); if (idx < 0) return;
    const r = a[idx];
    const extra = BEFORE_DEL[c] ? BEFORE_DEL[c](r) : {};
    a.splice(a.indexOf(r), 1);
    entry = { id: uid(), c, at: Date.now(), label: label(c, r), data: { rec: r, idx, ...extra } };
  }
  S.trash.unshift(entry);
  toast(`${TYPE[c] || 'Item'} moved to archive`, () => restoreTrash(entry.id));
}
function defaultRestore(data, c) { const a = S[c]; a.splice(Math.min(data.idx ?? a.length, a.length), 0, data.rec); }
function restoreTrash(tid) {
  const i = S.trash.findIndex(t => t.id === tid); if (i < 0) return;
  const t = S.trash[i];
  (RESTORE[t.c] || defaultRestore)(t.data, t.c);
  S.trash.splice(i, 1);
  save(true); render(); toast(`${t.label} restored`);
}
function purgeTrash(tid) {
  const i = S.trash.findIndex(t => t.id === tid); if (i < 0) return;
  const t = S.trash[i], d = t.data;
  if (t.c === 'files') idb.del(d.rec.id);
  [d.rec, ...(d.items || [])].forEach(x => x && x.photo && idb.del(x.photo));
  S.trash.splice(i, 1);
}
function moveRec(c, id, dir) {
  const a = arrOf(c, id); if (!a) return;
  const i = a.findIndex(x => x.id === id), g = GROUP[c];
  let j = i + dir;
  if (g) while (j >= 0 && j < a.length && a[j][g] !== a[i][g]) j += dir;
  if (j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]];
}
const canMove = (list, r, dir) => { const i = list.indexOf(r); return i + dir >= 0 && i + dir < list.length; };

/* ---------- shared UI pieces ---------- */
const hero = (eyebrow, lead, mut, right = '') =>
  `<section class="hero"><div class="hero-top"><div class="eyebrow"><i></i>${eyebrow}</div>${right ? `<div class="hero-acts">${right}</div>` : ''}</div><p class="lede">${lead} <span class="mut">${mut}</span></p></section>`;
const inp = (k, v, ph = '', cls = '', extra = '') => `<input class="bare ${cls}" data-k="${k}" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(ph || k)}" autocomplete="off" ${extra}>`;
const area = (k, v, ph = '', cls = '') => `<textarea class="bare ${cls}" data-k="${k}" placeholder="${esc(ph)}" aria-label="${esc(ph || k)}" rows="1">${esc(v)}</textarea>`;
const sel = (k, v, opts, cls = '', aria = '') => `<select class="sel ${cls}" data-k="${k}" aria-label="${esc(aria || k)}">${opts.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v ?? '') ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select>`;
const ck = (k, v, title = '', cls = '') => `<label class="ck ${cls}" title="${esc(title)}"><input type="checkbox" data-k="${k}" ${v ? 'checked' : ''} aria-label="${esc(title || k)}"><span>${icon('check')}</span></label>`;
const mf = (k, lab, v, ph = '', type = 'text', attr = 'data-k', cls = '') => `<div class="mf ${cls}"><label>${lab}</label><input type="${type}" ${attr}="${k}" value="${esc(v)}" placeholder="${esc(ph)}" autocomplete="off"></div>`;
const mfArea = (k, lab, v, ph = '', attr = 'data-k', cls = '') => `<div class="mf ${cls}"><label>${lab}</label><textarea ${attr}="${k}" placeholder="${esc(ph)}" rows="2">${esc(v)}</textarea></div>`;
const btn = (lab, act, attrs = '', ic = 'plus') => `<button class="btn press" data-act="${act}" ${attrs}>${lab} <span class="dot">${icon(ic)}</span></button>`;
const gbtn = (lab, act, attrs = '', ic = 'plus') => `<button class="btn ghost press" data-act="${act}" ${attrs}>${icon(ic)}${lab}</button>`;
const prog = (p, cls = '') => `<div class="prog ${cls}"><i style="width:${Math.max(0, Math.min(100, p || 0))}%"></i></div>`;
const empty = (t, s, b = '') => `<div class="empty"><b>${t}</b>${s}${b ? `<div>${b}</div>` : ''}</div>`;
function acts(list, r, extra = '') {
  return `<div class="row-acts">${extra}
    <button class="ib sm press" data-act="up" title="Move up" ${canMove(list, r, -1) ? '' : 'disabled'}>${icon('up')}</button>
    <button class="ib sm press" data-act="down" title="Move down" ${canMove(list, r, 1) ? '' : 'disabled'}>${icon('down')}</button>
    <button class="ib sm danger press" data-act="del" title="Move to archive">${icon('trash')}</button></div>`;
}
const fchip = (on, lab, act, attrs = '', count) => `<button class="fchip press ${on ? 'on' : ''}" data-act="${act}" ${attrs}>${lab}${count !== undefined ? `<span class="c">${count}</span>` : ''}</button>`;
function initials(nm) { const w = (nm || '?').trim().split(/\s+/); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); }
function fmtDate(d, opt = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!d) return ''; const t = new Date(d + 'T00:00'); return isNaN(t) ? d : t.toLocaleDateString('en-GB', opt);
}
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/* people chips (crew roles, cast, anything with a people[] list) */
function chips(h) {
  const c = h.people.map(person).filter(Boolean).map(p => `<span class="chip"><span class="av">${esc(initials(p.name))}</span><button class="chip-name press" data-act="edit-person" data-pid="${p.id}" title="Contact details">${esc(p.name || 'Unnamed')}</button><button class="chip-x press" data-act="unassign" data-pid="${p.id}" aria-label="Remove ${esc(p.name)}">${icon('x')}</button></span>`).join('');
  return `<div class="people">${c}<form class="add-form" data-form="assign"><input class="add-in" list="peopleList" placeholder="${h.people.length ? 'Add another' : 'Add name'}" data-addfor="${h.id}" autocomplete="off" enterkeyhint="done" aria-label="Add a person"><button class="add-go press" aria-label="Add person">${icon('plus')}</button></form></div>`;
}

/* ---------- toast & dialog ---------- */
let toastT;
function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button class="press">Undo</button>' : ''}`;
  t.classList.toggle('nobtn', !undo);
  if (undo) t.querySelector('button').onclick = () => { t.classList.remove('show'); undo(); };
  t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), undo ? 5500 : 2000);
}
let dlgClose = null;
function openDlg(html, { wide = false, onClose = null, rerender = null } = {}) {
  const d = $('#dlg'); $('#dlgBody').innerHTML = html; d.classList.toggle('wide', wide);
  dlgClose = onClose; renderDlg = rerender;
  if (!d.open) d.showModal();
  hydrateImgs($('#dlgBody'));
}
function closeDlg() { const d = $('#dlg'); if (d.open) d.close(); }
$('#dlg').addEventListener('close', () => { const f = dlgClose; dlgClose = null; renderDlg = null; f && f(); save(true); render(); });
$('#dlg').addEventListener('click', e => { if (e.target === $('#dlg')) closeDlg(); });
const inDlg = el => $('#dlg').contains(el);

/* ---------- router & render ---------- */
function buildNav() {
  $('#nav').innerHTML = NAV.map(([g, items]) => `${g ? `<div class="ng">${g}</div>` : '<div style="height:6px"></div>'}${items.filter(k => V[k]).map(k => `<a class="nl press" href="#/${k}" data-nav="${k}">${icon(V[k].icon)}<span>${V[k].title}</span><span class="badge" data-badge="${k}"></span></a>`).join('')}`).join('');
}
function navState() {
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === route));
  $$('[data-badge]').forEach(b => { const v = V[b.dataset.badge]; b.textContent = v.badge ? v.badge() : ''; });
}
function refreshList() {
  $('#peopleList').innerHTML = Object.values(S.people).map(p => p.name).filter(Boolean).sort().map(x => `<option value="${esc(x)}">`).join('');
}
function focusKey() {
  const a = document.activeElement; if (!a || !$('#view').contains(a)) return null;
  const row = a.closest('[data-id]');
  let s = null;
  if (a.dataset.k && row) s = `[data-id="${row.dataset.id}"] [data-k="${a.dataset.k}"]`;
  else if (a.dataset.meta) s = `[data-meta="${a.dataset.meta}"]`;
  else if (a.dataset.addfor) s = `[data-addfor="${a.dataset.addfor}"]`;
  else if (a.dataset.search !== undefined) s = '[data-search]';
  return s && { sel: s, s: a.selectionStart, e: a.selectionEnd };
}
function render() {
  const v = V[route] || V.overview;
  FLUSH.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  const fk = focusKey(), same = lastRoute === route, y = scrollY;
  if (same && v.patch && v.patch()) return;
  $('#view').innerHTML = v.render();
  lastRoute = route;
  v.after && v.after();
  typeof applyReadOnly === 'function' && applyReadOnly();
  hydrateImgs($('#view'));
  $$('#view textarea').forEach(t => { if (t.scrollHeight > t.clientHeight) t.style.height = t.scrollHeight + 'px'; });
  navState(); refreshList();
  $('#mtitle').textContent = v.title;
  document.title = `${v.title} · ${S.meta.title || 'Film Desk Studios'}`;
  scrollTo(0, same ? y : 0);
  if (pendingFocus) {
    const el = $(pendingFocus.sel, $('#view'));
    if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    pendingFocus = null;
  } else if (fk) {
    const el = $(fk.sel, $('#view'));
    if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(fk.s, fk.e); } catch {} }
  }
  document.body.classList.remove('menu-open');
}
function go(r) { if (location.hash === '#/' + r) render(); else location.hash = '#/' + r; }
window.addEventListener('hashchange', () => { route = location.hash.slice(2) || 'overview'; if (!V[route] || (typeof canView === 'function' && !canView(route))) route = 'overview'; render(); });
const focusNew = (id, k) => (pendingFocus = { sel: `[data-id="${id}"] ${k ? `[data-k="${k}"]` : '[data-k]:not([type=checkbox]):not(select)'}` });

/* ---------- generic events ---------- */
document.addEventListener('pointerdown', e => { if (e.target.closest('button,.ck,.sw,.nl') && navigator.vibrate) navigator.vibrate(6); });

document.addEventListener('click', e => {
  const t = e.target.closest('[data-top]');
  if (t) { e.preventDefault(); TOP[t.dataset.top] && TOP[t.dataset.top](t, e); return; }
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const fn = A[b.dataset.act]; if (!fn) return;
  e.preventDefault();
  if (typeof blockAct === 'function' && blockAct(b)) return;
  const res = fn(b, e);
  if (res !== false) { save(true); if (inDlg(b) && renderDlg) renderDlg(); else render(); }
});

document.addEventListener('submit', e => {
  const f = e.target; if (!f.dataset.form) return;
  e.preventDefault();
  const fn = FORMS[f.dataset.form]; if (!fn) return;
  if (fn(f) !== false) { save(true); if (inDlg(f) && renderDlg) renderDlg(); else render(); }
});

const rowOf = el => el.closest('[data-id]');
function bound(el) { const row = rowOf(el); return row && rec(row.dataset.c, row.dataset.id); }

document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches('textarea')) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  if (t.dataset.meta !== undefined) { S.meta[t.dataset.meta] = t.value; save(); V[route].live && V[route].live(t); return; }
  if (t.dataset.search !== undefined) { const q = t.value.trim().toLowerCase(); $$('[data-hay]', $('#view')).forEach(r => r.style.display = !q || r.dataset.hay.includes(q) ? '' : 'none'); return; }
  const k = t.dataset.k; if (!k || t.type === 'checkbox' || t.tagName === 'SELECT') return;
  const r = bound(t); if (!r) return;
  r[k] = t.value; save();
  if (rowOf(t).dataset.c === 'people' && k === 'name') refreshList();
  V[route].live && V[route].live(t);
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.opt !== undefined) { S.opts[t.dataset.opt] = t.type === 'checkbox' ? t.checked : t.value; save(true); render(); return; }
  if (t.dataset.meta !== undefined && t.tagName === 'SELECT') { S.meta[t.dataset.meta] = t.value; save(true); render(); return; }
  const k = t.dataset.k; if (!k) return;
  if (!(t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'date' || t.type === 'time')) return;
  const r = bound(t); if (!r) return;
  r[k] = t.type === 'checkbox' ? t.checked : t.value;
  save(true);
  if (inDlg(t)) { renderDlg && renderDlg(); } else render();
});

/* generic row actions */
A.add = b => { const c = b.dataset.c, r = NEW[c](b); S[c].push(r); focusNew(r.id); };
A.del = b => { const row = rowOf(b); removeRec(row.dataset.c, row.dataset.id); };
A.up = b => { const row = rowOf(b); moveRec(row.dataset.c, row.dataset.id, -1); };
A.down = b => { const row = rowOf(b); moveRec(row.dataset.c, row.dataset.id, 1); };
A.go = b => { go(b.dataset.to); return false; };

/* ---------- top buttons ---------- */
TOP.menu = () => document.body.classList.toggle('menu-open');
TOP.theme = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
TOP.print = () => { const v = V[route]; if (v.doc) printHTML(v.doc()); else go('print'); };
TOP.import = () => $('#importFile').click();
function blobKeys(s) {
  const keys = s.files.map(f => f.id);
  PHOTO_COLS.forEach(c => (s[c] || []).forEach(r => r.photo && keys.push(r.photo)));
  s.trash.forEach(t => [t.data.rec, ...(t.data.items || [])].forEach(r => r && r.photo && keys.push(r.photo)));
  s.trash.filter(t => t.c === 'files').forEach(t => keys.push(t.data.rec.id));
  return [...new Set(keys)];
}
TOP.export = async () => {
  toast('Preparing backup');
  const out = JSON.parse(JSON.stringify(S)); out.blobs = {};
  for (const k of blobKeys(S)) {
    const b = await idb.get(k).catch(() => null);
    if (b) out.blobs[k] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  }
  const nm = (S.meta.title || 'film').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'film';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
  a.download = `${nm}-filmdesk-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('Backup saved, with script, files and photos');
};
$('#importFile').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(async txt => {
    const s = JSON.parse(txt);
    if (!s || s.v !== 2 || !s.meta) throw 0;
    const blobs = s.blobs || {}; delete s.blobs;
    for (const id in blobs) { const b = await (await fetch(blobs[id])).blob(); await idb.put(id, b); }
    snapshot(); S = migrate(s); save(true); render();
    toast('Backup opened', () => { S = JSON.parse(snap); save(true); render(); });
  }).catch(() => toast('That file is not a Film Desk Studios backup')).finally(() => (e.target.value = ''));
});
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem('fd.theme', t);
  $('#themeIcon').innerHTML = `<use href="#i-${t === 'dark' ? 'sun' : 'moon'}"/>`;
  $('#themeLabel').textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
  $('meta[name=theme-color]').content = t === 'dark' ? '#101211' : '#F2F0EB';
}

/* ---------- print ---------- */
async function printHTML(html) {
  const root = $('#printRoot'); root.innerHTML = html;
  const imgs = $$('img[data-img]', root);
  await Promise.all(imgs.map(async im => { const u = await blobURL(im.dataset.img); if (u) im.src = u; }));
  await Promise.all($$('img', root).map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
  window.print();
}
window.addEventListener('beforeprint', () => {
  const root = $('#printRoot');
  if (!root.innerHTML) { const v = V[route]; root.innerHTML = v.doc ? v.doc() : V.print.doc(); $$('img[data-img]', root).forEach(im => { if (urlCache[im.dataset.img]) im.src = urlCache[im.dataset.img]; }); }
});
window.addEventListener('afterprint', () => { $('#printRoot').innerHTML = ''; });

/* ---------- boot (called by the last script) ---------- */
function boot() {
  S = load() || freshState();
  PATCHES.forEach(f => f(S));
  buildNav();
  setTheme(localStorage.getItem('fd.theme') || localStorage.getItem(KEY + '.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  route = location.hash.slice(2) || 'overview'; if (!V[route]) route = 'overview';
  render();
}
