'use strict';
/* ============ Share by email: the producer shares a film with people who have an account, area by area.
   The server (fd_share_* and fd_proj_* functions) checks every read and save, so limits hold on any device.
   Shared films save only the parts that changed, and pick up other people's changes every few seconds. ============ */

/* ---------- areas: what a person can be given ---------- */
const AREAS = [
  ['story', 'Script and story', 'Script, beats, cards, brief', ['brief', 'content', 'script', 'beats', 'cards', 'characters', 'moodboard']],
  ['shots', 'Shots and storyboards', 'Breakdown, scenes, shot list, boards', ['breakdown', 'scenes', 'shots', 'storyboard', 'ai', 'interviews', 'plots']],
  ['schedule', 'Schedule', 'Stripboard, shoot days, tasks', ['stripboard', 'schedule', 'dood', 'tasks']],
  ['money', 'Budget and money', 'Budget, expenses, hours', ['budget', 'expenses', 'hours']],
  ['people', 'Cast and crew', 'Crew, cast, casting, travel', ['crew', 'cast', 'casting', 'people', 'travel']],
  ['places', 'Locations and look', 'Locations, scouting, props, costume', ['locations', 'scout', 'props', 'looks']],
  ['kit', 'Equipment', 'Cameras, lights, grip, sound', ['equipment']],
  ['shoot', 'Shoot days', 'Today, call sheets, reports, safety', ['today', 'duties', 'callsheets', 'sides', 'scriptsup', 'camreports', 'dpr', 'safety']],
  ['wrap', 'Wrap and release', 'Wrap, festivals, reports, files', ['wrap', 'festivals', 'reports', 'docs']],
];
/* same lists as fd_area_keys on the server */
const AREA_KEYS = {
  story: ['sp', 'beats', 'cards', 'refs', 'deliv', 'rounds', 'posts', 'hooks', 'subs'],
  shots: ['scenes', 'shots', 'shotRefs', 'plots', 'elements', 'aiGens', 'aiModels', 'subjects', 'selects'],
  schedule: ['days', 'tasks', 'doodX'],
  money: ['budget', 'expenses', 'times', 'qitems', 'pos', 'floats'],
  people: ['people', 'cast', 'depts', 'auditions', 'travel'],
  places: ['locations', 'scoutPics', 'props', 'looks'],
  kit: ['equipment', 'equipCats'],
  shoot: ['dutyLog', 'dutyCustom', 'contNotes', 'incidents', 'risks', 'notices', 'wilds', 'slate'],
  wrap: ['wrap', 'releases', 'festEdits', 'festCustom', 'festProfile', 'files'],
};
const SHARE_PICKS = [
  ['Everything', 'Co-producer', null],
  ['Writer', 'Writer', { story: 'edit' }],
  ['Producer', 'Producer', { money: 'edit', schedule: 'edit', people: 'edit', story: 'view', shots: 'view', places: 'view', kit: 'view', shoot: 'view', wrap: 'view' }],
  ['Director of photography', 'Director of Photography', { shots: 'edit', kit: 'edit', places: 'view', story: 'view', schedule: 'view', shoot: 'view' }],
  ['Assistant director', 'First AD', { schedule: 'edit', shoot: 'edit', people: 'view', shots: 'view', places: 'view', story: 'view' }],
];
const areaLabel = k => (AREAS.find(a => a[0] === k) || [, k])[1];

/* ---------- signed-in calls ---------- */
async function arpc(fn, args) {
  const t = await token(); if (!t) throw new Error('sign_in');
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
  const x = await r.text();
  if (!r.ok) { let m = x; try { m = JSON.parse(x).message || x; } catch {} throw new Error(m); }
  return x ? JSON.parse(x) : null;
}
const shareErr = m => ({ sign_in: 'Log in first', bad_email: 'That email does not look right', self: 'That is your own email', not_owner: 'Only the person who made this film can share it', no_access: 'This film is no longer shared with you', not_found: 'This film was deleted by its owner', owner_only: 'Only the app owner can do this', bad_key_id: 'The Key ID should start with rzp_test_ or rzp_live_', bad_secret: 'The Key Secret does not look right' })[m] || m;

/* ---------- who am I in this project ---------- */
const SH = { me: null, list: null, mine: null, pay: undefined }; // me = current project's share (if it was shared with me)
(() => { const p = window.FD_PROJECT; if (p && p.shared) SH.me = p.shared; })();
function sharePerms(areas) {
  const out = {};
  PHASES_NAV.flatMap(g => g[2]).forEach(k => { out[k] = 'none'; });
  AREAS.forEach(([k, , , pages]) => { const l = areas[k]; if (l) pages.forEach(pg => { out[pg] = l; }); });
  Object.assign(out, { projects: 'edit', overview: 'view', tools: 'edit', walkie: 'edit', access: 'view', print: 'none', archive: 'none' });
  return out;
}
function applyShare() {
  if (!SH.me) return;
  if (!SH.me.areas) { ACCESS.admin = true; ACCESS.perms = null; ACCESS.role = SH.me.role || ''; return; }
  ACCESS.admin = false; ACCESS.role = SH.me.role || 'Team'; ACCESS.perms = sharePerms(SH.me.areas);
}
PATCHES.push(applyShare);
RO_OK.add('sh-tab');

/* ---------- live saving for shared films (owner and the people it is shared with) ---------- */
const LIVE = { ctx: null, base: {}, stamp: 0, busy: false, t: null, first: true };
const jsonOf = v => JSON.stringify(v === undefined ? null : v);
function liveAllowed(k) {
  if (!SH.me) return true;
  if (k === 'opts') return false;
  if (!SH.me.areas) return true;
  return Object.entries(SH.me.areas).some(([a, l]) => l === 'edit' && (AREA_KEYS[a] || []).includes(k));
}
function liveDirty() { return Object.keys(S).filter(k => liveAllowed(k) && jsonOf(S[k]) !== LIVE.base[k]); }
function typing() { const a = document.activeElement; return a && $('#view').contains(a) && (a.matches('input,textarea,select') || a.isContentEditable); }
async function livePull(force) {
  if (!LIVE.ctx || LIVE.busy) return;
  LIVE.busy = true;
  try {
    const j = await arpc('fd_proj_get', { p_owner: LIVE.ctx.owner, p_project: LIVE.ctx.project });
    const remote = j.state || {}, stamp = new Date(j.updated_at).getTime();
    if (SH.me) { SH.me.areas = j.areas; SH.me.role = j.role; storeSharedEntry(); }
    const p = prCur();
    // the owner's first look: if this device has edits newer than the account copy, they win and get sent up
    const ownerLocalNewer = !SH.me && LIVE.first && p && p.cloud && p.updated > stamp + 3000;
    let changed = false;
    Object.keys(remote).forEach(k => {
      if (k === 'opts' && SH.me) return;
      const r = jsonOf(remote[k]);
      const mineDirty = LIVE.base[k] !== undefined ? jsonOf(S[k]) !== LIVE.base[k] : (!SH.me && ownerLocalNewer);
      if (!mineDirty && jsonOf(S[k]) !== r) { S[k] = JSON.parse(r); changed = true; }
      else if (mineDirty && LIVE.first) {
        // this device wins, but never with blanks: an empty list or an empty detail takes the account copy
        const rv = remote[k], lv = S[k];
        if (Array.isArray(lv) && !lv.length && Array.isArray(rv) && rv.length) { S[k] = JSON.parse(r); changed = true; }
        else if (lv && rv && typeof lv === 'object' && typeof rv === 'object' && !Array.isArray(lv) && !Array.isArray(rv)) {
          Object.keys(rv).forEach(f => { const x = lv[f]; if ((x === undefined || x === '' || x === null || (Array.isArray(x) && !x.length)) && rv[f] !== '' && rv[f] != null) { lv[f] = rv[f]; changed = true; } });
        }
      }
      LIVE.base[k] = r;
    });
    if (changed || LIVE.first) { PATCHES.forEach(f => { try { f(S); } catch (e) { console.error(e); } }); }
    Object.keys(S).forEach(k => { if (LIVE.base[k] === undefined) LIVE.base[k] = jsonOf(S[k]); });
    LIVE.stamp = stamp; LIVE.first = false;
    if (changed) { _saveLive(true); buildNav(); if (!typing() && !$('#dlg.open')) render(); }
  } catch (e) {
    if (/no_access|not_found/.test(e.message)) { toast(shareErr(e.message.match(/no_access|not_found/)[0])); LIVE.ctx = null; }
  } finally { LIVE.busy = false; }
}
async function livePush() {
  if (!LIVE.ctx || LIVE.busy || LIVE.first) return;
  const keys = liveDirty(); if (!keys.length) return;
  LIVE.busy = true;
  const patch = {}; keys.forEach(k => { patch[k] = S[k]; });
  try {
    const at = await arpc('fd_proj_patch', { p_owner: LIVE.ctx.owner, p_project: LIVE.ctx.project, p_patch: patch });
    keys.forEach(k => { LIVE.base[k] = jsonOf(patch[k]); });
    LIVE.stamp = new Date(at).getTime(); const p = prCur(); if (p) { p.cloud = Date.now(); prStore(); }
    cloudErr = '';
  } catch (e) { cloudErr = 'Saving paused'; }
  finally { LIVE.busy = false; }
}
async function livePoll() {
  if (!LIVE.ctx || LIVE.busy || document.hidden) return;
  if (liveDirty().length) return livePush();
  try {
    const at = await arpc('fd_proj_stamp', { p_owner: LIVE.ctx.owner, p_project: LIVE.ctx.project });
    if (at && new Date(at).getTime() > LIVE.stamp + 500 && !typing()) livePull();
  } catch {}
}
function liveStart(ctx) {
  if (LIVE.ctx) return;
  LIVE.ctx = ctx; livePull(true);
  setInterval(livePoll, 12000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) livePoll(); });
}
const _saveLive = save;
save = function (now) {
  _saveLive(now);
  if (!LIVE.ctx) return;
  clearTimeout(LIVE.t); LIVE.t = setTimeout(livePush, 2500);
};
/* a film shared with me never goes into my own account copy, and a film I share saves part by part */
/* ---------- never let one device's copy wipe a newer one in the account ----------
   Before the first backup of a film in a session, look at the account copy:
   - nothing there: back up as usual
   - account copy is newer and this device has not changed the film since it last synced: take the account copy
   - both changed, or a different film already uses this id: keep both, this device's copy gets its own id */
const GUARD = {};
const hashOf = s => { const x = JSON.stringify(s || null); let h = 5381; for (let i = 0; i < x.length; i++) h = (h * 33 + x.charCodeAt(i)) | 0; return x.length + ':' + h; };
function prFork(p) {
  const old = p.id, id = 'p' + uid();
  p.id = id; p.cloud = 0; p.cloudHash = '';
  const s = old === PR.cur ? S : prPeek(p);
  if (s && s.meta) { s.meta.title = (s.meta.title || p.name || 'Untitled') + ' (this device)'; p.name = s.meta.title; if (old !== PR.cur) localStorage.setItem(p.key, JSON.stringify(s)); }
  if (PR.cur === old) { PR.cur = id; save(true); }
  prStore(); GUARD[id] = true;
  toast(`Your account already has a newer “${s && s.meta ? s.meta.title.replace(' (this device)', '') : 'film'}”. This device's copy is kept as its own project.`);
}
async function cloudGuard(p, t) {
  if (GUARD[p.id]) return true;
  const r = await fetch(`${SB_URL}/rest/v1/fd_user_projects?project_id=eq.${encodeURIComponent(p.id)}&select=updated_at,name,ptype,state`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` } }).catch(() => null);
  if (!r || !r.ok) return false;
  const row = (await r.json())[0];
  const local = p.id === PR.cur ? S : prPeek(p);
  if (!row || hashOf(row.state) === hashOf(local)) { GUARD[p.id] = true; return true; }
  const cloudAt = new Date(row.updated_at).getTime();
  const localEdited = !p.cloudHash || hashOf(local) !== p.cloudHash;
  if (p.cloud && cloudAt <= p.cloud + 5000) { GUARD[p.id] = true; return true; } // this device made the last backup
  if (p.cloud && !localEdited) {
    // someone updated it elsewhere and this device has no new work: take theirs
    if (p.id === PR.cur) { S = row.state; PATCHES.forEach(f => f(S)); save(true); buildNav(); render(); }
    else localStorage.setItem(p.key, JSON.stringify(row.state));
    p.name = row.name; p.cloud = Date.now(); p.cloudHash = hashOf(row.state); prStore();
    GUARD[p.id] = true; return false;
  }
  prFork(p); return true;
}
async function cloudUp(p, s, t) {
  const r = await fetch(`${SB_URL}/rest/v1/fd_user_projects?on_conflict=user_id,project_id`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: Auth.s.id, project_id: p.id, name: p.name, ptype: p.type, state: s, updated_at: new Date().toISOString() }) }).catch(() => null);
  if (r && r.ok) { p.cloud = Date.now(); p.cloudHash = hashOf(s); prStore(); return true; }
  return false;
}
let cloudT2;
cloudPush = function () {
  const p = prCur(); if (SH.me || (p && p.hasShares) || LIVE.ctx) return;
  clearTimeout(cloudT2);
  cloudT2 = setTimeout(async () => {
    const t = await token(), p = prCur(); if (!t || !p || !Auth.s) return;
    if (!(await cloudGuard(p, t))) return;
    cloudErr = (await cloudUp(p, S, t)) ? '' : 'Backup paused';
  }, 6000);
};
cloudPushAll = async function () {
  const t = await token(); if (!t || !Auth.s) return;
  for (const p of [...PR.list]) {
    if (p.shared || p.hasShares) continue;
    if (!(await cloudGuard(p, t))) continue;
    const s = p.id === PR.cur ? S : prPeek(p); if (!s) continue;
    await cloudUp(p, s, t);
  }
  prStore();
};
async function upsertNow() {
  const t = await token(), p = prCur(); if (!t || !p || !Auth.s) throw new Error('sign_in');
  await cloudGuard(p, t);
  const r = await fetch(`${SB_URL}/rest/v1/fd_user_projects?on_conflict=user_id,project_id`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: Auth.s.id, project_id: p.id, name: p.name, ptype: p.type, state: S, updated_at: new Date().toISOString() }) });
  if (!r.ok) throw new Error('Could not save to your account');
  p.cloud = Date.now(); p.cloudHash = hashOf(S); prStore();
}
setTimeout(async () => {
  const p = prCur(); if (!p || !Auth.s) return;
  if (SH.me) return liveStart({ owner: SH.me.owner, project: SH.me.project });
  try {
    const list = await arpc('fd_share_list', { p_project: p.id });
    SH.list = list || [];
    p.hasShares = SH.list.length > 0; prStore();
    if (p.hasShares) liveStart({ owner: Auth.s.id, project: p.id });
    if (route === 'access') render();
  } catch {}
}, 700);

/* ---------- films shared with me, on Home ---------- */
function storeSharedEntry() {
  const p = prCur(); if (!p || !p.shared || !SH.me) return;
  p.shared = { ...SH.me }; prStore();
}
const sharedId = (owner, project) => 's_' + owner.slice(0, 8) + '_' + String(project).replace(/[^A-Za-z0-9]/g, '');
async function loadSharedWithMe() {
  if (!Auth.s) return;
  try { SH.mine = await arpc('fd_shared_list'); } catch { SH.mine = []; }
  // keep names and access on films already on this device up to date
  (SH.mine || []).forEach(r => { const p = PR.list.find(x => x.id === sharedId(r.owner_id, r.project_id)); if (p) { p.name = r.name; p.shared = { ...p.shared, role: r.role, areas: r.areas, from: r.owner_email }; } });
  const live = new Set((SH.mine || []).map(r => sharedId(r.owner_id, r.project_id)));
  PR.list.forEach(p => { if (p.shared && !live.has(p.id)) p.shared.gone = true; });
  prStore();
  if (route === 'projects') render();
}
setTimeout(loadSharedWithMe, 1000);
A['sh-open'] = b => { shOpen(b); return false; };
async function shOpen(b) {
  const r = (SH.mine || []).find(x => sharedId(x.owner_id, x.project_id) === b.dataset.id); if (!r) return;
  b.disabled = true;
  try {
    const j = await arpc('fd_proj_get', { p_owner: r.owner_id, p_project: r.project_id });
    const id = sharedId(r.owner_id, r.project_id), key = 'filmdesk.s.' + r.owner_id + '.' + r.project_id;
    localStorage.setItem(key, JSON.stringify(j.state));
    const entry = { id, key, name: r.name, type: r.ptype, created: Date.now(), updated: Date.now(), shared: { owner: r.owner_id, project: r.project_id, role: j.role, areas: j.areas, from: r.owner_email } };
    PR.list = PR.list.filter(x => x.id !== id); PR.list.push(entry); window.FD_PROJECTS.list = PR.list; prStore();
    prOpen(id);
  } catch (e) { b.disabled = false; toast(shareErr(e.message)); }
}
const _projRender = V.projects.render;
V.projects.render = function () {
  let html = _projRender.call(this);
  const rows = SH.mine || [];
  if (rows.length) {
    html += `<section class="sh-with"><div class="sec-h"><h2>Shared with you</h2><p>Films other people opened up to you. Changes save to their film.</p></div>
      <div class="sh-rows">${rows.map(r => `<div class="sh-row"><span class="pj-ic sm t-${esc(r.ptype)}">${icon((PTYPES[r.ptype] || PTYPES.feature).icon)}</span>
        <div class="acc-id"><b>${esc(r.name || 'Untitled')}</b><span>From ${esc(r.owner_email)} · ${r.areas ? Object.keys(r.areas).map(areaLabel).join(', ') : 'Everything'}</span></div>
        <button class="btn press" data-act="sh-open" data-id="${sharedId(r.owner_id, r.project_id)}">Open <span class="dot">${icon('right')}</span></button></div>`).join('')}</div></section>`;
  }
  return html;
};
RO_OK.add('sh-open');

/* ---------- the Share screen, inside Team & access ---------- */
let shDraft = { email: '', role: 'Co-producer', areas: null };
function shareTab() {
  if (!Auth.s) return `<section class="card">${empty('Log in to share', 'Sharing works with email. Log in, then add the email of anyone who has a Film Desk account.', `<a class="btn press" href="/login?next=%2Fapp%23%2Faccess">Log in <span class="dot">${icon('right')}</span></a>`)}</section>`;
  const list = SH.list;
  const d = shDraft, full = !d.areas;
  const picks = SHARE_PICKS.map(([lab, role, areas]) => `<button type="button" class="fchip press ${d.role === role && jsonOf(d.areas) === jsonOf(areas) ? 'on' : ''}" data-act="sh-pick" data-i="${SHARE_PICKS.findIndex(x => x[0] === lab)}">${lab}</button>`).join('');
  const grid = AREAS.map(([k, lab, sub]) => {
    const v = full ? 'edit' : (d.areas[k] || 'none');
    return `<div class="sh-area ${v !== 'none' ? 'on' : ''}"><div class="sh-al"><b>${lab}</b><span>${sub}</span></div>
      <div class="sh-lv">${[['none', 'Off'], ['view', 'Look'], ['edit', 'Change']].map(([l, t]) => `<button type="button" class="press ${v === l ? 'on ' + l : ''}" data-act="sh-lv" data-k="${k}" data-l="${l}">${t}</button>`).join('')}</div></div>`;
  }).join('');
  const people = list === null ? `<p class="hint">Loading…</p>` : list.length ? list.map(s => `<div class="sh-person"><div class="acc-av sm">${esc(s.email[0].toUpperCase())}</div>
      <div class="acc-id"><b>${esc(s.email)}</b><span>${esc(s.role || 'Team')} · ${s.areas ? Object.entries(s.areas).map(([a, l]) => `${areaLabel(a)}${l === 'view' ? ' (look)' : ''}`).join(', ') : 'Everything'}${s.has_account ? '' : ' · <em>no account yet</em>'}</span></div>
      <span class="pj-a"><button class="ib sm press" data-act="sh-edit" data-e="${esc(s.email)}" title="Change access">${icon('pen')}</button><button class="ib sm danger press" data-act="sh-del" data-e="${esc(s.email)}" title="Stop sharing">${icon('trash')}</button></span></div>`).join('')
    : `<p class="hint">Nobody yet. Add the first person above.</p>`;
  return `<section class="card sh-card"><div class="card-head"><span class="ttl">Share this film</span><span class="hint">They need a Film Desk account with this email</span></div>
    <form class="sh-form" data-form="sh-add" data-ro="ok">
      <label class="sh-f"><span class="fl">Their email</span><input class="field" name="email" type="email" required placeholder="name@gmail.com" value="${esc(d.email)}" autocomplete="off" data-sh="email"></label>
      <label class="sh-f"><span class="fl">Their job on this film</span><input class="field" name="role" placeholder="Writer, Producer, DOP…" value="${esc(d.role)}" data-sh="role" list="sh-roles"></label>
      <datalist id="sh-roles">${Object.keys(ROLE_KITS).map(r => `<option value="${esc(r)}">`).join('')}</datalist>
      <div class="sh-f wide"><span class="fl">Quick picks</span><div class="fchips">${picks}</div></div>
      <div class="sh-f wide"><span class="fl">What they can open</span><div class="sh-grid">${grid}</div></div>
      <div class="sh-foot"><span class="hint">${full ? 'They can see and change everything, like you.' : 'Anything set to Off stays hidden from them. Money stays private unless you turn it on.'}</span><button class="btn press">Share <span class="dot">${icon('right')}</span></button></div>
    </form></section>
    <section class="card"><div class="card-head"><span class="ttl">People on this film</span><span class="hint">${list && list.length ? plural(list.length, 'person') : ''}</span></div>${people}
      ${list && list.length ? `<div class="sh-msg"><span class="hint">Tell them: log in at ${esc(location.host)} with the email you shared to. The film shows on their Home under Shared with you.</span>
      <a class="btn ghost press" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`I added you to ${S.meta.title || 'our film'} on Film Desk Studios. Log in at ${location.origin}/login with your email and open it from Shared with you.`)}">${icon('megaphone')}Send on WhatsApp</a></div>` : ''}</section>`;
}
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.sh; if (k) shDraft[k] = e.target.value; });
A['sh-pick'] = b => { const [, role, areas] = SHARE_PICKS[+b.dataset.i]; shDraft.role = role; shDraft.areas = areas ? { ...areas } : null; };
A['sh-lv'] = b => {
  const k = b.dataset.k, l = b.dataset.l;
  if (!shDraft.areas) { shDraft.areas = {}; AREAS.forEach(([a]) => { shDraft.areas[a] = 'edit'; }); }
  if (l === 'none') delete shDraft.areas[k]; else shDraft.areas[k] = l;
  if (AREAS.every(([a]) => shDraft.areas[a] === 'edit')) shDraft.areas = null;
};
A['sh-edit'] = b => { const s = (SH.list || []).find(x => x.email === b.dataset.e); if (!s) return; shDraft = { email: s.email, role: s.role, areas: s.areas ? { ...s.areas } : null }; setTimeout(() => $('[data-sh=email]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 30); };
A['sh-del'] = b => {
  const e = b.dataset.e;
  openDlg(`<h3>Stop sharing with ${esc(e)}?</h3><div class="sub">The film leaves their Home the next time they open it. Nothing they added is lost.</div>
    <div class="dlg-foot"><button class="btn ghost press" data-act="close-dlg">Keep sharing</button><button class="btn danger press" data-act="sh-del-yes" data-e="${esc(e)}">Stop sharing</button></div>`);
  return false;
};
A['sh-del-yes'] = b => { const p = prCur(); arpc('fd_share_del', { p_project: p.id, p_email: b.dataset.e }).then(() => { SH.list = SH.list.filter(x => x.email !== b.dataset.e); closeDlg(); toast('Stopped sharing'); render(); }).catch(e => toast(shareErr(e.message))); return false; };
FORMS['sh-add'] = f => {
  const fd = new FormData(f), email = String(fd.get('email') || '').trim(), role = String(fd.get('role') || '').trim();
  const p = prCur(); if (!p) { toast('Open a film first'); return false; }
  const btnEl = f.querySelector('button:not([type=button])'); btnEl.disabled = true;
  (p.hasShares ? Promise.resolve() : upsertNow())
    .then(() => arpc('fd_share_set', { p_project: p.id, p_email: email, p_role: role, p_areas: shDraft.areas }))
    .then(() => arpc('fd_share_list', { p_project: p.id }))
    .then(list => {
      SH.list = list || []; p.hasShares = true; prStore();
      liveStart({ owner: Auth.s.id, project: p.id });
      const who = SH.list.find(x => x.email === email.toLowerCase());
      toast(who && !who.has_account ? 'Shared. They need to sign up with this email to open it.' : `Shared with ${email}`);
      shDraft = { email: '', role: 'Co-producer', areas: null }; render();
    })
    .catch(e => { btnEl.disabled = false; toast(shareErr(e.message)); });
  return false;
};

/* ---------- payments setup (app owner only) ---------- */
function payTab() {
  const i = SH.pay;
  if (!i) return '';
  return `<section class="card"><div class="card-head"><span class="ttl">Razorpay</span><span class="hint">${i.set ? (i.live ? 'Live: taking real payments' : 'Test mode: no real money moves') : 'Not connected yet'}</span></div>
    ${i.set ? `<div class="pay-on"><span class="pay-dot ${i.live ? 'live' : ''}"></span><div class="acc-id"><b>${esc(i.key_id)}</b><span>Connected ${fmtDate(String(i.updated_at).slice(0, 10))}</span></div><button class="btn ghost press" data-act="pay-clear">Disconnect</button></div>` : ''}
    <form class="sh-form" data-form="pay-set" data-ro="ok">
      <label class="sh-f"><span class="fl">Key ID</span><input class="field" name="kid" required placeholder="rzp_live_…" autocomplete="off" spellcheck="false"></label>
      <label class="sh-f"><span class="fl">Key Secret</span><input class="field" name="ksec" type="password" required placeholder="Paste the secret" autocomplete="off"></label>
      <div class="sh-foot"><span class="hint">Find both in Razorpay: Account &amp; Settings, then API Keys. The secret is kept on the server and never shown again.</span><button class="btn press">${i.set ? 'Replace keys' : 'Connect Razorpay'} <span class="dot">${icon('right')}</span></button></div>
    </form></section>
    <section class="card"><div class="card-head"><span class="ttl">What people pay</span></div><div class="plans">${PLANS.map(([k, n, price, line]) => `<div class="plan"><div class="plan-h"><b>${n}</b></div><div class="plan-p">${price ? `₹${price.toLocaleString('en-IN')}<span>/month</span>` : 'Free'}</div><p>${line}</p></div>`).join('')}</div></section>`;
}
FORMS['pay-set'] = f => {
  const fd = new FormData(f);
  arpc('fd_pay_keys_set', { p_key_id: String(fd.get('kid')).trim(), p_secret: String(fd.get('ksec')).trim() })
    .then(() => arpc('fd_pay_keys_info')).then(i => { SH.pay = i; toast('Razorpay is connected'); loadPlan(); render(); })
    .catch(e => toast(shareErr(e.message)));
  return false;
};
A['pay-clear'] = () => { if (!confirm('Disconnect Razorpay? People will not be able to buy plans until you connect again.')) return false; arpc('fd_pay_keys_clear').then(() => arpc('fd_pay_keys_info')).then(i => { SH.pay = i; toast('Disconnected'); render(); }).catch(e => toast(shareErr(e.message))); return false; };
setTimeout(() => { if (Auth.s) arpc('fd_pay_keys_info').then(i => { SH.pay = i; if (route === 'access') render(); }).catch(() => {}); }, 1200);

/* ---------- Team & access, rebuilt around sharing ---------- */
function myShareTab() {
  const m = SH.me;
  const rows = m.areas ? Object.entries(m.areas).map(([a, l]) => `<div class="sh-area on"><div class="sh-al"><b>${areaLabel(a)}</b></div><span class="fchip ${l === 'edit' ? 'on' : ''}">${l === 'edit' ? 'You can change' : 'You can look'}</span></div>`).join('') : '<p>You can see and change everything in this film.</p>';
  return `<section class="card"><div class="card-head"><span class="ttl">Shared with you</span><span class="hint">by ${esc(m.from || 'the producer')}</span></div>
    <p class="hint">You are on this film as <b>${esc(m.role || 'Team')}</b>. What you change saves to their film for everyone.</p><div class="sh-grid">${rows}</div></section>`;
}
const accLegacyRender = V.access.render;
V.access.render = function () {
  if (SH.me) {
    const tab = S.opts.accTab === 'account' ? 'account' : 'me';
    return `${hero('Team & access', `You are on ${esc(S.meta.title || 'this film')} as ${esc(SH.me.role || 'Team')}.`, 'This film was shared with you. You see the parts the producer opened to you.')}
      <div data-ro="ok">${segBar('acc-tab', tab, [['me', 'My access'], ['account', 'Account']])}${tab === 'account' ? accAccount() : myShareTab()}</div>`;
  }
  if (!ACCESS.admin) return accLegacyRender.call(this);
  const tabs = [['share', 'Share'], ['account', 'Account & plan'], ['invite', 'Invite link'], ['roles', 'Role permissions'], ['members', `Joined (${S.members.length})`]];
  if (SH.pay) tabs.push(['pay', 'Payments']);
  const tab = tabs.some(t => t[0] === S.opts.accTab) ? S.opts.accTab : 'share';
  const body = { share: shareTab, account: accAccount, invite: accInvite, roles: accRoles, members: accMembers, pay: payTab }[tab]();
  return `${hero('Team & access', 'Who works on this film, and what they can open.', 'Share by email with anyone who has an account. Pick what each person can see and change.')}
    <div data-ro="ok">${segBar('acc-tab', tab, tabs)}${body}</div>`;
};
CMDK_SRC.push(items => { items.push({ t: 'Share this film', s: 'Add people by email', ic: 'users', to: 'access' }); });

/* deleting a film stops any backup or live save that is still waiting */
const _prDeleteSh = prDelete;
prDelete = function (id) { if (id === PR.cur) { clearTimeout(cloudT2); clearTimeout(LIVE.t); LIVE.ctx = null; } return _prDeleteSh(id); };

/* ---------- first login with a password someone else set: ask for a new one ---------- */
setTimeout(async () => {
  const t = await token(); if (!t) return;
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` } }).catch(() => null);
  const u = r && r.ok ? await r.json() : null;
  if (!u || !(u.user_metadata || {}).fd_must_change_password) return;
  const draw = msg => openDlg(`<h3>Choose your own password</h3><div class="sub">Your account was set up for you with a starter password. Pick a new one only you know.</div>
    <form data-form="pw-new" data-ro="ok" class="acc-form" style="max-width:none">
      <input class="field" name="p1" type="password" minlength="8" required placeholder="New password (8 or more characters)" autocomplete="new-password">
      <input class="field" name="p2" type="password" minlength="8" required placeholder="Type it again" autocomplete="new-password">
      ${msg ? `<p class="hint" style="color:var(--accent);margin:0">${esc(msg)}</p>` : ''}
      <div class="dlg-foot"><span></span><button class="btn press">Save password <span class="dot">${icon('right')}</span></button></div></form>`, { rerender: () => draw(msg) });
  FORMS['pw-new'] = f => {
    const d = Object.fromEntries(new FormData(f));
    if (d.p1 !== d.p2) { draw('The two passwords are not the same'); return false; }
    const b = f.querySelector('button'); b.disabled = true;
    token().then(tk => fetch(`${SB_URL}/auth/v1/user`, { method: 'PUT', headers: { apikey: SB_KEY, Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ password: d.p1 }) }))
      .then(async res => { if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.msg || j.message || 'Could not save it'); } return arpc('fd_password_changed'); })
      .then(() => { closeDlg(); toast('Password saved'); })
      .catch(e => { b.disabled = false; draw(/same|different/i.test(e.message) ? 'Pick a password different from the starter one' : e.message); });
    return false;
  };
  draw('');
}, 1600);
