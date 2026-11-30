'use strict';
/* ============ Team sync: one shared copy in Supabase (fd_ RPCs), passcode protected ============ */
const SB_URL = 'https://hqatexqeufohkisimqvq.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhxYXRleHFldWZvaGtpc2ltcXZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk3MTIwNDYsImV4cCI6MjEwNTI4ODA0Nn0.Lj9cqjZ6g2I4GfFTdIxjoHyaR5Tuq22jsX488141i5w';
const SKEY = KEY + '.sync';

const Sync = {
  cfg: JSON.parse(localStorage.getItem(SKEY) || 'null'), // {code, pass, who, version, base, at, by}
  status: 'off', busy: false, again: false, timer: null, err: '',
  get on() { return !!(this.cfg && this.cfg.code); },
  store() { localStorage.setItem(SKEY, JSON.stringify(this.cfg)); },
};

async function rpc(fn, args) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) { let m = t; try { m = JSON.parse(t).message || t; } catch {} throw new Error(m); }
  const j = t ? JSON.parse(t) : null;
  if (j && typeof j === 'object' && j.fd_error) throw new Error(j.fd_error);
  return j;
}
const shared = s => { const o = { ...s }; delete o.opts; return o; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- three-way merge: base (last synced), local, remote ---------- */
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const isRecArr = a => Array.isArray(a) && a.every(x => isObj(x) && 'id' in x);
function mergeVal(b, l, r) {
  if (same(l, r) || same(b, l)) return r;
  if (same(b, r)) return l;
  if (isRecArr(l) && isRecArr(r)) return mergeArr(isRecArr(b) ? b : [], l, r);
  if (isObj(l) && isObj(r)) {
    const out = {}, bb = isObj(b) ? b : {};
    new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => {
      if (!(k in l)) { if (!(k in bb) || !same(bb[k], r[k])) out[k] = r[k]; return; }
      if (!(k in r)) { if (!(k in bb) || !same(bb[k], l[k])) out[k] = l[k]; return; }
      out[k] = mergeVal(bb[k], l[k], r[k]);
    });
    return out;
  }
  return l; // both changed the same value: this device's edit wins
}
function mergeArr(b, l, r) {
  const bm = new Map(b.map(x => [x.id, x])), lm = new Map(l.map(x => [x.id, x])), rm = new Map(r.map(x => [x.id, x]));
  const out = [];
  r.forEach(rv => {
    const lv = lm.get(rv.id), bv = bm.get(rv.id);
    if (!lv) { if (bv && same(bv, rv)) return; out.push(rv); return; } // deleted here, untouched there
    out.push(mergeVal(bv, lv, rv));
  });
  l.forEach((lv, i) => {
    if (rm.has(lv.id)) return;
    const bv = bm.get(lv.id);
    if (bv && same(bv, lv)) return; // deleted there, untouched here
    const prev = i ? l[i - 1].id : null, at = prev ? out.findIndex(x => x.id === prev) : -1;
    out.splice(at + 1, 0, lv);
  });
  return out;
}

/* ---------- push / pull ---------- */
function setStatus(s, err = '') { Sync.status = s; Sync.err = err; paintSync(); }
function applyRemote(state) { const opts = S.opts; S = migrate({ ...state, opts }); PATCHES.forEach(f => f(S)); localStorage.setItem(KEY, JSON.stringify(S)); }
async function syncNow() {
  if (!Sync.on) return;
  FLUSH.forEach(f => { try { f(); } catch {} });
  if (Sync.busy) { Sync.again = true; return; }
  Sync.busy = true; setStatus('busy');
  try {
    const c = Sync.cfg;
    for (let round = 0; round < 3; round++) {
      const local = shared(S), base = c.base ? JSON.parse(c.base) : null;
      const head = await rpc('fd_head', { p_code: c.code, p_pass: c.pass });
      if (head.version !== c.version) {
        const remote = await rpc('fd_pull', { p_code: c.code, p_pass: c.pass });
        const merged = base && !same(base, local) ? mergeVal(base, local, remote.state) : remote.state;
        applyRemote(merged);
        Object.assign(c, { version: remote.version, base: JSON.stringify(remote.state), at: remote.updated_at, by: remote.updated_by });
        Sync.store(); render();
        if (same(merged, remote.state)) break;
        continue;
      }
      if (base && same(base, local)) break;
      const res = await rpc('fd_push', { p_code: c.code, p_pass: c.pass, p_state: local, p_base: c.version, p_who: c.who || '' });
      if (res.ok) { Object.assign(c, { version: res.version, base: JSON.stringify(local), at: new Date().toISOString(), by: c.who }); Sync.store(); break; }
    }
    await uploadBlobs();
    setStatus('ok');
  } catch (e) {
    if (/bad_login/.test(e.message)) setStatus('error', 'The code or passcode no longer works. Join again.'); else if (/locked_try_later/.test(e.message)) setStatus('error', 'Too many wrong passcodes. Sync pauses for 15 minutes.');
    else setStatus('error', navigator.onLine ? e.message : 'Offline. Changes are saved here and will sync when you are back online.');
  } finally {
    Sync.busy = false;
    if (Sync.again) { Sync.again = false; setTimeout(syncNow, 300); }
  }
}
function schedulePush() { if (!Sync.on) return; clearTimeout(Sync.timer); Sync.timer = setTimeout(syncNow, 1500); }
const _save = save;
save = function (now) { _save(now); schedulePush(); };
setInterval(() => { if (Sync.on && document.visibilityState === 'visible' && !Sync.busy) syncNow(); }, 10000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
window.addEventListener('online', syncNow);

/* ---------- files and photos ---------- */
const upKey = () => `${SKEY}.up.${Sync.cfg.code}`;
const toDataURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function uploadBlobs() {
  const done = new Set(JSON.parse(localStorage.getItem(upKey()) || '[]'));
  for (const k of blobKeys(S)) {
    if (done.has(k)) continue;
    const b = await idb.get(k).catch(() => null); if (!b) continue;
    if (b.size > 20 * 1048576) { toast('A file over 20 MB stays on this device only'); done.add(k); continue; }
    await rpc('fd_blob_put', { p_code: Sync.cfg.code, p_pass: Sync.cfg.pass, p_key: k, p_mime: b.type || '', p_data: await toDataURL(b) });
    done.add(k); localStorage.setItem(upKey(), JSON.stringify([...done]));
  }
}
const _blobURL = blobURL;
const fetching = {};
blobURL = async function (key) {
  const u = await _blobURL(key); if (u || !Sync.on) return u;
  if (!fetching[key]) fetching[key] = rpc('fd_blob_get', { p_code: Sync.cfg.code, p_pass: Sync.cfg.pass, p_key: key }).then(async r => {
    if (!r) return null;
    const b = await (await fetch(r.data)).blob(); await idb.put(key, b);
    const done = new Set(JSON.parse(localStorage.getItem(upKey()) || '[]')); done.add(key); localStorage.setItem(upKey(), JSON.stringify([...done]));
    return (urlCache[key] = URL.createObjectURL(b));
  }).catch(() => null);
  return fetching[key];
};

/* ---------- UI ---------- */
function paintSync() {
  const b = $('#syncBtn'); if (!b) return;
  b.querySelector('.lbl').textContent = Sync.on ? ({ busy: 'Syncing…', ok: 'Synced with team', error: 'Sync paused', off: 'Team sync' })[Sync.status] : 'Team sync';
  b.dataset.state = Sync.on ? Sync.status : 'off';
}
TOP.sync = () => syncDlg();
function syncDlg(prefill = '') {
  const draw = () => {
    if (Sync.on) {
      const c = Sync.cfg, link = `${location.origin}/app#join=${c.code}`;
      openDlg(`<h3>Team sync is on</h3><div class="sub">Everyone who joins with this code and passcode works on the same live copy. Changes sync within a few seconds.</div>
        <div class="code-box"><div><div class="tl">Team code</div><div class="code">${esc(c.code)}</div></div><button class="btn ghost press" data-act="sync-copy" data-copy="${esc(link)}">${icon('paste')}Copy invite link</button></div>
        <p class="hint">Send the link to your team and tell them the passcode separately. The link does not contain the passcode.</p>
        <label class="fl">Your name, shown on changes you make</label><input class="field" id="syWho" value="${esc(c.who || '')}" autocomplete="name">
        <p class="hint" style="margin-top:12px">${Sync.status === 'error' ? `<span style="color:var(--accent)">${esc(Sync.err)}</span>` : c.at ? `Last change ${ago(new Date(c.at).getTime())}${c.by ? ' by ' + esc(c.by) : ''} · version ${c.version}` : ''}</p>
        <div class="dlg-foot"><button class="link press" data-act="sync-leave">Stop syncing on this device</button><div style="display:flex;gap:8px"><button class="btn ghost press" data-act="sync-now">${icon('upload')}Sync now</button><button class="btn plain press" data-act="close-dlg">Done</button></div></div>`, { rerender: draw });
      $('#syWho').addEventListener('input', e => { Sync.cfg.who = e.target.value; Sync.store(); });
      return;
    }
    openDlg(`<h3>Work on this film together</h3><div class="sub">Create a team space from what is on this device, or join one your producer already made with its team code and passcode.</div>
      <div class="grid2 c2" style="align-items:start">
        <form class="sy-card" data-form="sync-join"><b>Join a team</b>
          <label class="fl">Team code</label><input class="field" name="code" value="${esc(prefill)}" placeholder="FD-XXXXXX" autocomplete="off" style="text-transform:uppercase" required>
          <label class="fl">Passcode</label><input class="field" name="pass" type="password" autocomplete="current-password" required>
          <label class="fl">Your name</label><input class="field" name="who" autocomplete="name" placeholder="So the team sees who changed what">
          <p class="hint">This device switches to the team copy. Save a backup first if you want to keep what is here now.</p>
          <button class="btn press">Join <span class="dot">${icon('right')}</span></button></form>
        <form class="sy-card" data-form="sync-create"><b>Create a team space</b>
          <label class="fl">Film</label><input class="field" name="name" value="${esc(S.meta.title)}" placeholder="Film title">
          <label class="fl">Passcode, at least 6 characters</label><input class="field" name="pass" type="password" minlength="6" autocomplete="new-password" required>
          <label class="fl">Your name</label><input class="field" name="who" autocomplete="name">
          <p class="hint">Uploads everything on this device, including the script, files and photos.</p>
          <button class="btn press">Create <span class="dot">${icon('plus')}</span></button></form>
      </div>`, { wide: true, rerender: draw });
  };
  draw();
}
A['sync-copy'] = b => { navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Invite link copied'), () => toast(b.dataset.copy)); return false; };
A['sync-now'] = () => { syncNow().then(() => { if ($('#dlg').open && renderDlg) renderDlg(); toast(Sync.status === 'ok' ? 'Up to date' : 'Could not sync yet'); }); return false; };
A['sync-leave'] = () => {
  openDlg(`<h3>Stop syncing on this device?</h3><div class="sub">Your copy stays on this device but no longer updates with the team. The team copy is not affected.</div>
    <div class="dlg-foot"><button class="btn ghost press" data-act="close-dlg">Keep syncing</button><button class="btn danger press" data-act="sync-leave-yes">Stop syncing</button></div>`);
  return false;
};
A['sync-leave-yes'] = () => { Sync.cfg = null; localStorage.removeItem(SKEY); setStatus('off'); closeDlg(); toast('Sync stopped on this device'); return false; };
FORMS['sync-create'] = f => {
  const d = Object.fromEntries(new FormData(f));
  if (d.pass.length < 6) { toast('Use a passcode of at least 6 characters'); return false; }
  if (d.name && !S.meta.title) S.meta.title = d.name;
  const b = f.querySelector('button'); b.disabled = true;
  rpc('fd_create', { p_name: d.name || S.meta.title || '', p_pass: d.pass, p_state: shared(S), p_who: d.who || '' }).then(async r => {
    Sync.cfg = { code: r.code, pass: d.pass, who: d.who || '', version: r.version, base: JSON.stringify(shared(S)), at: new Date().toISOString(), by: d.who };
    Sync.store(); localStorage.setItem(upKey(), '[]');
    setStatus('busy'); syncDlg(); toast(`Team space ${r.code} created`);
    await uploadBlobs().catch(() => {}); setStatus('ok');
  }).catch(e => { b.disabled = false; toast(/short/.test(e.message) ? 'Use a passcode of at least 6 characters' : 'Could not create the team space. Check your connection.'); });
  return false;
};
FORMS['sync-join'] = f => {
  const d = Object.fromEntries(new FormData(f)), code = d.code.trim().toUpperCase();
  const b = f.querySelector('button'); b.disabled = true;
  rpc('fd_pull', { p_code: code, p_pass: d.pass }).then(async r => {
    snapshot();
    const keys = await rpc('fd_blob_keys', { p_code: code, p_pass: d.pass }).catch(() => []);
    Sync.cfg = { code, pass: d.pass, who: d.who || '', version: r.version, base: JSON.stringify(r.state), at: r.updated_at, by: r.updated_by };
    Sync.store(); localStorage.setItem(upKey(), JSON.stringify(keys || []));
    applyRemote(r.state); setStatus('ok'); closeDlg(); go('overview');
    toast(`Joined ${r.name || code}`, () => { S = JSON.parse(snap); Sync.cfg = null; localStorage.removeItem(SKEY); save(true); setStatus('off'); render(); });
  }).catch(e => { b.disabled = false; toast(/bad_login/.test(e.message) ? 'That code and passcode do not match' : /locked_try_later/.test(e.message) ? 'Too many wrong passcodes. Wait 15 minutes and try again.' : 'Could not reach the team space. Check your connection.'); });
  return false;
};

/* ---------- start ---------- */
const joinCode = (location.hash.match(/^#join=([A-Za-z0-9-]+)/) || [])[1];
if (joinCode) history.replaceState(null, '', location.pathname + '#/overview');
boot();
paintSync();
if (Sync.on) syncNow();
if (joinCode && !Sync.on) syncDlg(joinCode.toUpperCase());
else if (joinCode && Sync.cfg && Sync.cfg.code !== joinCode.toUpperCase()) toast('This device is already synced with another team space');
