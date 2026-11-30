'use strict';
/* ============ Script & files, Scenes, Shot list, Schedule, Call sheets ============ */
const IE = ['INT', 'EXT', 'INT/EXT'];
const TOD = ['DAY', 'NIGHT', 'MORNING', 'EVENING', 'DAWN', 'DUSK', 'CONTINUOUS'];
const SIZES = ['WS', 'EWS', 'FS', 'MS', 'MCU', 'CU', 'ECU', 'OTS', 'POV', 'Two-shot', 'Insert', 'Aerial'];
const MOVES = ['Static', 'Pan', 'Tilt', 'Push in', 'Pull out', 'Dolly', 'Tracking', 'Slider', 'Handheld', 'Gimbal', 'Crane / Jib', 'Drone', 'Zoom'];

SEEDS.push(s => { s.scenes = []; s.shots = []; s.days = []; });
Object.assign(TYPE, { files: 'File', scenes: 'Scene', shots: 'Shot', takes: 'Take', days: 'Shoot day' });
GROUP.shots = 'sceneId';

/* pages in eighths: "1 3/8" -> 11 */
function eighths(str) {
  str = String(str || '').trim(); if (!str) return 0;
  const m = str.match(/^(\d+(?:\.\d+)?)?\s*(?:(\d+)\s*\/\s*8)?$/);
  if (!m) return Math.round(n(str) * 8);
  return Math.round(n(m[1]) * 8) + n(m[2]);
}
function fmtPages(e) { if (!e) return '0'; const w = Math.floor(e / 8), r = e % 8; return `${w || ''}${w && r ? ' ' : ''}${r ? r + '/8' : ''}`; }
const sceneById = id => S.scenes.find(s => s.id === id);
const sceneSlug = s => s ? `${s.ie}. ${(s.set || 'Untitled set').toUpperCase()} – ${s.tod}` : 'Scene removed';
const sceneTag = s => s ? `Sc. ${s.no || '?'}` : '';
const castNames = s => (s.castIds || []).map(id => S.cast.find(c => c.id === id)).filter(Boolean).map(c => c.character || 'Unnamed');
const fmtMin = m => !m ? '0m' : m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? ' ' + (m % 60) + 'm' : ''}`;
const sceneShots = id => S.shots.filter(x => x.sceneId === id);

/* ---------- Script & documents ---------- */
let uploadKind = 'script';
A.upload = b => { uploadKind = b.dataset.kind; const f = $('#fileIn'); f.accept = uploadKind === 'script' ? 'application/pdf,.pdf' : ''; f.click(); return false; };
async function addFiles(list, kind) {
  for (const file of list) {
    if (kind === 'script' && !/pdf/i.test(file.type) && !/\.pdf$/i.test(file.name)) { toast('The script needs to be a PDF'); continue; }
    const id = 'file_' + uid();
    try { await idb.put(id, file); } catch { toast('Could not store that file'); continue; }
    S.files.push({ id, name: file.name, size: file.size, type: file.type, added: new Date().toISOString().slice(0, 10), kind });
    if (kind === 'script') S.opts.scriptId = id;
  }
  save(true); render(); toast(kind === 'script' ? 'Script uploaded' : 'File added');
}
$('#fileIn').addEventListener('change', e => { const l = [...e.target.files]; e.target.value = ''; if (l.length) addFiles(l, uploadKind); });
A['open-file'] = async b => { const u = await blobURL(b.closest('[data-id]').dataset.id); if (u) window.open(u, '_blank'); else toast('File missing on this device. Open a backup that has it.'); return false; };
A['use-script'] = b => { S.opts.scriptId = b.closest('[data-id]').dataset.id; };
const fsize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

V.docs = {
  title: 'Documents', icon: 'clip',
  badge: () => S.files.filter(f => f.kind === 'script').length || '',
  render() {
    const scripts = S.files.filter(f => f.kind === 'script'), docs = S.files.filter(f => f.kind !== 'script');
    const active = scripts.find(f => f.id === S.opts.scriptId) || scripts[scripts.length - 1];
    const fileRow = (f, isScript) => `<div class="file-row ${active && f.id === active.id ? 'on' : ''}" data-c="files" data-id="${f.id}">
      <span class="fi">${icon(isScript ? 'script' : 'clip')}</span>
      <span class="fn"><b>${esc(f.name)}</b><span>${fsize(f.size)} · added ${fmtDate(f.added, { day: 'numeric', month: 'short', year: 'numeric' })}</span></span>
      ${isScript && !(active && f.id === active.id) ? `<button class="btn ghost press" data-act="use-script" style="height:34px">Show</button>` : ''}
      <button class="ib sm press" data-act="open-file" title="Open in new tab">${icon('open')}</button>
      <button class="ib sm danger press" data-act="del" title="Move to archive">${icon('trash')}</button></div>`;
    return `${hero('Documents', active ? esc(active.name.replace(/\.pdf$/i, '')) + '.' : 'Your script.', active ? `${plural(scripts.length, 'draft')} on file. Break it into scenes, then plan shots for each.` : 'Upload the screenplay as a PDF. Every draft stays here, so you can go back to an older one.',
      `${btn('Upload draft', 'upload', 'data-kind="script"', 'upload')}${active ? gbtn('Open full screen', 'open-file', `data-id="${active.id}"`, 'open') : ''}`)}
    ${active ? `<iframe class="viewer" id="viewer" title="Script"></iframe>` : `<div class="drop" data-drop="script"><b>Drop the script PDF here</b>or choose it from your device<div>${btn('Choose PDF', 'upload', 'data-kind="script"', 'upload')}</div></div>`}
    <div class="grid2 c2" style="align-items:start">
      <section class="card"><div class="card-head"><span class="ttl">Drafts</span><a class="link" href="#/scenes">Scene breakdown</a></div>
        ${scripts.length ? scripts.slice().reverse().map(f => fileRow(f, true)).join('') : '<div class="hint" style="padding:8px 0 12px">No drafts yet.</div>'}</section>
      <section class="card" data-drop="doc"><div class="card-head"><span class="ttl">Documents</span><button class="link press" data-act="upload" data-kind="doc">Add file</button></div>
        <div class="hint" style="margin:-4px 0 6px">Storyboards, treatment, release forms, permits, contracts, references.</div>
        ${docs.length ? docs.map(f => fileRow(f, false)).join('') : ''}</section>
    </div>`;
  },
  async after() {
    const v = $('#viewer'); if (v) { const scripts = S.files.filter(f => f.kind === 'script'); const a = scripts.find(f => f.id === S.opts.scriptId) || scripts[scripts.length - 1]; const u = await blobURL(a.id); if (u) v.src = u + '#view=FitH'; else v.outerHTML = `<div class="drop"><b>This draft is not stored on this device</b>Open a backup that includes it, or upload it again.</div>`; }
    $$('[data-drop]').forEach(z => {
      z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('over'); addFiles([...e.dataTransfer.files], z.dataset.drop); });
    });
  },
};

/* ---------- Scenes ---------- */
NEW.scenes = () => { const no = S.scenes.reduce((m, s) => Math.max(m, parseInt(s.no) || 0), 0) + 1; return { id: uid(), no: String(no), ie: 'INT', set: '', tod: 'DAY', pages: '', synopsis: '', castIds: [], locationId: '', notes: '' }; };
BEFORE_DEL.scenes = s => {
  const shots = S.shots.filter(x => x.sceneId === s.id); S.shots = S.shots.filter(x => x.sceneId !== s.id);
  const days = S.days.filter(d => d.sceneIds.includes(s.id)).map(d => d.id); S.days.forEach(d => d.sceneIds = d.sceneIds.filter(x => x !== s.id));
  return { shots, days };
};
RESTORE.scenes = d => {
  S.scenes.splice(Math.min(d.idx, S.scenes.length), 0, d.rec);
  S.shots.push(...(d.shots || []));
  S.days.forEach(x => (d.days || []).includes(x.id) && !x.sceneIds.includes(d.rec.id) && x.sceneIds.push(d.rec.id));
};
A['scene-cast'] = b => { const s = rec('scenes', b.closest('[data-id]').dataset.id), id = b.dataset.cast; s.castIds = s.castIds.includes(id) ? s.castIds.filter(x => x !== id) : [...s.castIds, id]; };

V.scenes = {
  title: 'Scenes', icon: 'scenes',
  badge: () => S.scenes.length || '',
  render() {
    const pages = S.scenes.reduce((a, s) => a + eighths(s.pages), 0);
    const chars = S.cast.filter(c => c.character.trim());
    const locs = [['', 'Shooting location']].concat(S.locations.map(l => [l.id, l.name || 'Unnamed location']));
    return `${hero('Breakdown', 'Scene breakdown.', `${plural(S.scenes.length, 'scene')}, ${fmtPages(pages)} ${pages > 0 && pages <= 8 ? 'page' : 'pages'}. Each scene feeds the shot list, the schedule and the call sheets.`, `${S.scenes.length ? gbtn('Print', 'print-doc', 'data-doc="scenes"', 'print') : ''}${btn('Add scene', 'add', 'data-c="scenes"')}`)}
    ${S.scenes.length ? '' : `<div class="card">${empty('No scenes yet', 'Write the script and every scene heading lands here on its own, with its cast and page count. You can also add scenes by hand.', btn('Open the script', 'go', 'data-to="script"', 'script'))}</div>`}
    ${S.scenes.map(s => {
      const sh = sceneShots(s.id), dn = sh.filter(x => x.done).length;
      return `<section class="card" data-c="scenes" data-id="${s.id}">
        ${s.fromScript && !s.orphan ? `<div class="r sc-linked" style="--cols:56px 1fr auto auto;border-top:0;padding-top:0">
          <b class="sc-no">${esc(s.no)}</b><b class="sc-slug">${esc(s.heading || sceneSlug(s))}</b><span class="hint">${esc(s.pages || '0')} pg</span>
          <button class="btn ghost press" data-act="sp-open-scene" data-scene="${s.id}" style="height:34px">${icon('pen')}Edit in script</button></div>` : `${s.orphan ? '<div class="cmp">This scene was deleted from the script. Keep it, or move it to the archive.</div>' : ''}
        <div class="r" style="--cols:70px 110px 1fr 130px 90px auto;border-top:0;padding-top:0">
          ${inp('no', s.no, 'Sc.', 'b', 'style="color:var(--accent)"')}
          ${sel('ie', s.ie, IE, 'w-auto', 'Interior or exterior')}
          ${inp('set', s.set, 'Set, e.g. Kitchen', 'b w-full')}
          ${sel('tod', s.tod, !s.tod || TOD.includes(s.tod) ? TOD : [...TOD, s.tod], 'w-auto', 'Time of day')}
          ${inp('pages', s.pages, 'Pages 1 3/8', 'w-auto')}
          ${acts(S.scenes, s)}
        </div>`}
        <div class="r" style="--cols:1fr 220px">
          ${area('synopsis', s.synopsis, 'What happens in this scene')}
          ${sel('locationId', s.locationId, locs, '', 'Shooting location')}
        </div>
        <div class="r" style="--cols:auto 1fr auto">
          <span class="hint">Cast</span>
          <div class="tags">${chars.length ? chars.map(c => `<button class="tag press ${s.castIds.includes(c.id) ? 'on' : ''}" data-act="scene-cast" data-cast="${c.id}">${esc(c.character)}</button>`).join('') : '<a class="hint" href="#/cast">Add characters in Cast first</a>'}</div>
          <a class="pill ${sh.length && dn === sh.length ? 'ok' : ''}" href="#/shots" data-act="scene-shots" data-scene="${s.id}">${dn}/${sh.length} shots</a>
        </div>
        <div class="r" style="--cols:1fr">${inp('notes', s.notes, 'Props, wardrobe, SFX, vehicles, animals, special notes')}</div>
      </section>`;
    }).join('')}
    ${S.scenes.length ? `<button class="add-block press" data-act="add" data-c="scenes">${icon('plus')} Add scene</button>` : ''}`;
  },
  doc: () => DOCS.scenes(),
};
A['scene-shots'] = b => { S.opts.shotScene = b.dataset.scene; go('shots'); return false; };

/* ---------- Shot list ---------- */
NEW.shots = b => {
  const sid = b.dataset.scene, ex = sceneShots(sid);
  const no = String.fromCharCode(65 + (ex.length % 26)) + (ex.length >= 26 ? Math.floor(ex.length / 26) : '');
  return { id: uid(), sceneId: sid, no, size: 'MS', move: 'Static', lens: '', desc: '', est: '', done: false, takes: [] };
};
A['shot-filter'] = b => { S.opts.shotFilter = b.dataset.f; };
V.shots = {
  title: 'Shot list', icon: 'camera',
  badge: () => S.shots.length ? `${S.shots.filter(s => s.done).length}/${S.shots.length}` : '',
  render() {
    const f = S.opts.shotFilter || 'all', scF = S.opts.shotScene || '';
    const all = S.shots, done = all.filter(s => s.done).length;
    const est = all.filter(s => !s.done).reduce((a, s) => a + n(s.est), 0);
    const scenes = S.scenes.filter(s => !scF || s.id === scF);
    const cols = '--cols:28px 52px 104px 118px 92px 1fr 62px auto auto';
    const show = s => f === 'all' || (f === 'left' ? !s.done : s.done);
    return `${hero('Shot list', `${done} of ${all.length} shots done.`, all.length ? `${all.length - done} left, about ${fmtMin(est)} of set time by your estimates. Tick shots off as you get them.` : 'Plan the coverage for each scene, then tick shots off on the day.', all.length ? gbtn('Print', 'print-doc', 'data-doc="shotlist"', 'print') : '')}
    ${all.length ? prog(done / all.length * 100, 'ok') + '<div style="height:16px"></div>' : ''}
    ${S.scenes.length ? `<div class="toolbar"><div class="fchips">
        ${fchip(f === 'all', 'All', 'shot-filter', 'data-f="all"', all.length)}${fchip(f === 'left', 'Remaining', 'shot-filter', 'data-f="left"', all.length - done)}${fchip(f === 'done', 'Done', 'shot-filter', 'data-f="done"', done)}</div>
        <select class="sel" data-opt="shotScene" aria-label="Scene"><option value="">All scenes</option>${S.scenes.map(s => `<option value="${s.id}" ${s.id === scF ? 'selected' : ''}>${esc(sceneTag(s) + ' · ' + (s.set || 'Untitled'))}</option>`).join('')}</select></div>` : ''}
    ${S.scenes.length ? '' : `<div class="card">${empty('Add scenes first', 'Shots are planned per scene. Break down the script, then come back here.', `<a class="btn press" href="#/scenes">Go to scenes <span class="dot">${icon('right')}</span></a>`)}</div>`}
    ${scenes.map(s => {
      const sh = sceneShots(s.id), dn = sh.filter(x => x.done).length, vis = sh.filter(show);
      if (f !== 'all' && !vis.length) return '';
      return `<section class="card">
        <div class="card-head"><span class="num">${esc(s.no || '?')}</span><span class="ttl">${esc(sceneSlug(s))}</span><span class="pill ${sh.length && dn === sh.length ? 'ok' : ''}">${dn}/${sh.length}</span></div>
        ${vis.length ? `<div class="r head" style="${cols}"><span></span><span>Shot</span><span>Size</span><span>Movement</span><span>Lens</span><span>Description</span><span>Min</span><span>Takes</span><span></span></div>` : ''}
        ${vis.map(x => `<div class="r ${x.done ? 'done' : ''}" style="${cols}" data-c="shots" data-id="${x.id}">
          ${ck('done', x.done, 'Shot done', 'ok')}
          ${inp('no', x.no, '#', 'b w-auto strike', 'style="width:52px"')}
          ${sel('size', x.size, SIZES, 'w-auto', 'Shot size')}
          ${sel('move', x.move, MOVES, 'w-auto', 'Movement')}
          ${inp('lens', x.lens, 'Lens', 'w-auto', 'style="width:84px"')}
          ${inp('desc', x.desc, 'What we see', 'w-full strike')}
          ${inp('est', x.est, 'Min', 'numr w-auto', 'inputmode="numeric" style="width:58px"')}
          <button class="pill press ${(x.takes || []).some(t => t.good) ? 'acc' : ''}" data-act="takes" style="border:0">${(x.takes || []).length} ${(x.takes || []).length === 1 ? 'take' : 'takes'}</button>
          ${acts(sh, x)}
        </div>`).join('')}
        <button class="add-row press" data-act="add" data-c="shots" data-scene="${s.id}">${icon('plus')} Add shot</button>
      </section>`;
    }).join('')}`;
  },
  doc: () => DOCS.shotlist(),
};

/* takes (script supervisor log) */
BEFORE_DEL.takes = t => ({ shotId: S.shots.find(s => (s.takes || []).includes(t)).id });
RESTORE.takes = d => { const s = S.shots.find(x => x.id === d.shotId); if (s) s.takes.splice(Math.min(d.idx, s.takes.length), 0, d.rec); };
A.takes = b => { takesDlg(b.closest('[data-id]').dataset.id); return false; };
A['add-take'] = b => { const s = rec('shots', b.dataset.shot); s.takes = s.takes || []; const t = { id: uid(), n: String(s.takes.length + 1), clip: '', good: false, note: '' }; s.takes.push(t); setTimeout(() => $(`#dlg [data-id="${t.id}"] [data-k="clip"]`)?.focus(), 30); };
function takesDlg(sid) {
  const draw = () => {
    const s = rec('shots', sid); if (!s) return closeDlg();
    const sc = sceneById(s.sceneId), cols = '--cols:52px 1fr 28px 1.4fr auto';
    openDlg(`<h3>${esc(sceneTag(sc))} · Shot ${esc(s.no)}</h3><div class="sub">${esc(s.size)} · ${esc(s.move)}${s.desc ? ' · ' + esc(s.desc) : ''}</div>
      <div class="r head" style="${cols}"><span>Take</span><span>Clip / file</span><span title="Circle take">OK</span><span>Note</span><span></span></div>
      ${(s.takes || []).map(t => `<div class="r" style="${cols}" data-c="takes" data-id="${t.id}">${inp('n', t.n, '#', 'b w-auto', 'style="width:48px"')}${inp('clip', t.clip, 'A001_C003')}${ck('good', t.good, 'Circle take')}${inp('note', t.note, 'Focus buzz, great performance…', 'w-full')}<div class="row-acts"><button class="ib sm danger press" data-act="del" title="Move to archive">${icon('trash')}</button></div></div>`).join('') || '<div class="hint" style="padding:10px 0">No takes logged yet.</div>'}
      <button class="add-row press" data-act="add-take" data-shot="${s.id}">${icon('plus')} Log a take</button>
      <div class="dlg-foot"><label class="sw" data-c="shots" data-id="${s.id}"><input type="checkbox" data-k="done" ${s.done ? 'checked' : ''}><span class="t"></span>Shot is done</label><button class="btn plain press" data-act="close-dlg">Done</button></div>`,
      { wide: true, rerender: draw });
  };
  draw();
}

/* ---------- Schedule ---------- */
NEW.days = () => {
  const last = S.days[S.days.length - 1]; let date = '';
  if (last && last.date) { const d = new Date(last.date + 'T00:00'); d.setDate(d.getDate() + 1); date = d.toISOString().slice(0, 10); }
  return { id: uid(), date, call: last ? last.call : '07:00', shootCall: last ? last.shootCall : '08:00', wrap: last ? last.wrap : '19:00', locationId: '', sceneIds: [], notes: '', weather: '', sunrise: '', sunset: '', hospital: '', parking: '', castCalls: {} };
};
function dayStats(d) {
  const sc = d.sceneIds.map(sceneById).filter(Boolean);
  const shots = sc.flatMap(s => sceneShots(s.id));
  return { sc, pages: sc.reduce((a, s) => a + eighths(s.pages), 0), shots: shots.length, est: shots.reduce((a, x) => a + n(x.est), 0) };
}
const scheduledIds = () => new Set(S.days.flatMap(d => d.sceneIds));
A['day-scene-x'] = b => { const d = rec('days', b.closest('[data-day]').dataset.day); d.sceneIds = d.sceneIds.filter(x => x !== b.dataset.scene); };
A['day-scene-mv'] = b => { const d = rec('days', b.closest('[data-day]').dataset.day), a = d.sceneIds, i = a.indexOf(b.dataset.scene), j = i + n(b.dataset.dir); if (j < 0 || j >= a.length) return false; [a[i], a[j]] = [a[j], a[i]]; };
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.addscene !== undefined && t.value) { const d = rec('days', t.dataset.addscene); if (!d.sceneIds.includes(t.value)) d.sceneIds.push(t.value); save(true); render(); }
});

V.schedule = {
  title: 'Schedule', icon: 'cal',
  badge: () => S.days.length || '',
  render() {
    const sched = scheduledIds(), unsched = S.scenes.filter(s => !sched.has(s.id));
    const locs = [['', 'Location']].concat(S.locations.map(l => [l.id, l.name || 'Unnamed location']));
    return `${hero('Shooting schedule', S.days.length ? `${plural(S.days.length, 'shoot day')}.` : 'Shooting schedule.', S.scenes.length ? `${S.scenes.length - unsched.length} of ${S.scenes.length} scenes scheduled. Group scenes by location to save company moves.` : 'Add scenes first, then build the days.', `${S.days.length ? gbtn('Print', 'print-doc', 'data-doc="schedule"', 'print') : ''}${btn('Add shoot day', 'add', 'data-c="days"')}`)}
    ${S.days.length ? '' : `<div class="card">${empty('No shoot days yet', 'Add a day, set the call time and location, then drop scenes into it.', btn('Add day 1', 'add', 'data-c="days"'))}</div>`}
    ${S.days.map((d, i) => {
      const st = dayStats(d);
      return `<section class="card" data-c="days" data-id="${d.id}" data-day="${d.id}">
        <div class="card-head"><span class="num">D${i + 1}</span><span class="ttl">Day ${i + 1}${d.date ? ` · ${fmtDate(d.date)}` : ''}</span>
          <span class="pill">${fmtPages(st.pages)} pg</span><span class="pill">${plural(st.shots, 'shot')}</span><span class="pill ${st.est > 600 ? 'acc' : ''}" title="Estimated set time from the shot list">${fmtMin(st.est)}</span>
          ${acts(S.days, d)}</div>
        <div class="grid2" style="margin-bottom:8px">
          ${mf('date', 'Date', d.date, '', 'date')}
          ${mf('call', 'Crew call', d.call, '', 'time')}
          ${mf('wrap', 'Est. wrap', d.wrap, '', 'time')}
          <div class="mf"><label>Location</label><select data-k="locationId">${locs.map(([v, l]) => `<option value="${v}" ${v === d.locationId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        </div>
        ${st.sc.map((s, j) => `<div class="r" style="--cols:58px 1fr auto auto auto">
          <span class="num" style="font-size:13px">${esc(sceneTag(s))}</span>
          <span class="w-full"><b style="font-weight:600">${esc(sceneSlug(s))}</b><span class="hint">${castNames(s).length ? ' · ' + esc(castNames(s).join(', ')) : ''}</span></span>
          <span class="pill">${fmtPages(eighths(s.pages))} pg</span><span class="pill">${sceneShots(s.id).length} shots</span>
          <div class="row-acts"><button class="ib sm press" data-act="day-scene-mv" data-scene="${s.id}" data-dir="-1" ${j ? '' : 'disabled'} title="Earlier">${icon('up')}</button><button class="ib sm press" data-act="day-scene-mv" data-scene="${s.id}" data-dir="1" ${j < st.sc.length - 1 ? '' : 'disabled'} title="Later">${icon('down')}</button><button class="ib sm danger press" data-act="day-scene-x" data-scene="${s.id}" title="Take off this day">${icon('x')}</button></div>
        </div>`).join('')}
        <div class="r" style="--cols:auto 1fr">
          <select class="sel" data-addscene="${d.id}" aria-label="Add scene to day"><option value="">Add scene…</option>${S.scenes.filter(s => !d.sceneIds.includes(s.id)).map(s => `<option value="${s.id}">${esc(sceneTag(s) + ' · ' + (s.set || 'Untitled'))}${sched.has(s.id) ? ' (on another day)' : ''}</option>`).join('')}</select>
          ${inp('notes', d.notes, 'Notes for the day: company moves, special equipment, meal break')}
        </div>
        <a class="add-row press" href="#/callsheets" data-act="open-call" data-day="${d.id}" style="text-decoration:none">${icon('megaphone')} Call sheet for day ${i + 1}</a>
      </section>`;
    }).join('')}
    ${unsched.length && S.days.length ? `<section class="card"><div class="card-head"><span class="ttl">Not scheduled yet</span><span class="pill acc">${unsched.length}</span></div>
      ${unsched.map(s => `<div class="r" style="--cols:58px 1fr auto"><span class="num" style="font-size:13px">${esc(sceneTag(s))}</span><span>${esc(sceneSlug(s))}</span><span class="pill">${fmtPages(eighths(s.pages))} pg</span></div>`).join('')}</section>` : ''}`;
  },
  doc: () => DOCS.schedule(),
};
A['open-call'] = b => { S.opts.callDay = b.dataset.day; go('callsheets'); return false; };

/* ---------- Call sheets ---------- */
A['call-day'] = b => { S.opts.callDay = b.dataset.day; };
document.addEventListener('input', e => {
  const t = e.target; if (t.dataset.castcall === undefined) return;
  const d = rec('days', t.closest('[data-id]').dataset.id); d.castCalls = d.castCalls || {}; d.castCalls[t.dataset.castcall] = t.value; save();
});
const curCallDay = () => S.days.find(d => d.id === S.opts.callDay) || S.days[0];
V.callsheets = {
  title: 'Call sheets', icon: 'megaphone',
  render() {
    if (!S.days.length) return `${hero('Call sheets', 'Call sheets.', 'They build themselves from the schedule. Add shoot days first.')}<div class="card">${empty('No shoot days yet', 'Plan the days in the schedule, then print a call sheet for each.', `<a class="btn press" href="#/schedule">Go to schedule <span class="dot">${icon('right')}</span></a>`)}</div>`;
    const d = curCallDay(), i = S.days.indexOf(d), st = dayStats(d), loc = S.locations.find(l => l.id === d.locationId);
    const castIds = [...new Set(st.sc.flatMap(s => s.castIds || []))].map(id => S.cast.find(c => c.id === id)).filter(Boolean);
    return `${hero('Call sheets', `Day ${i + 1} of ${S.days.length}.`, `${d.date ? fmtDate(d.date) + '. ' : ''}${plural(st.sc.length, 'scene')}, crew call ${d.call || 'not set'}. Fill the details, then print and send it the night before.`, `${gbtn('Print all days', 'print-doc', 'data-doc="callsheetsAll"', 'print')}${btn('Print this day', 'print-doc', `data-doc="callsheet" data-arg="${d.id}"`, 'print')}`)}
    <div class="fchips" style="margin-bottom:14px">${S.days.map((x, j) => fchip(x.id === d.id, `Day ${j + 1}${x.date ? ' · ' + fmtDate(x.date, { day: 'numeric', month: 'short' }) : ''}`, 'call-day', `data-day="${x.id}"`)).join('')}</div>
    <section class="card" data-c="days" data-id="${d.id}" style="padding:16px">
      <div class="grid2">
        ${mf('call', 'Crew call', d.call, '', 'time')}${mf('shootCall', 'Shooting call', d.shootCall, '', 'time')}${mf('wrap', 'Est. wrap', d.wrap, '', 'time')}${mf('weather', 'Weather', d.weather, 'Sunny, 18°C')}
        ${mf('sunrise', 'Sunrise', d.sunrise, '06:52', 'time')}${mf('sunset', 'Sunset', d.sunset, '17:31', 'time')}${mf('hospital', 'Nearest hospital', d.hospital, loc ? loc.hospital : 'Name, address, phone', 'text', 'data-k', 'span2')}
        ${mf('parking', 'Parking / base camp', d.parking, loc ? loc.parking : 'Where crew parks', 'text', 'data-k', 'span2')}
        ${mfArea('notes', 'Notes for everyone', d.notes, 'Safety, special equipment, meal times, dress code', 'data-k', 'span2')}
      </div>
      ${castIds.length ? `<div class="card-head" style="margin-top:14px"><span class="ttl" style="font-size:15px">Cast call times</span></div>
        <div class="grid2">${castIds.map(c => `<div class="mf"><label>${esc(c.character || 'Unnamed')}${c.people.length ? ' · ' + esc(c.people.map(person).filter(Boolean).map(p => p.name).join(', ')) : ''}</label><input type="time" data-castcall="${c.id}" value="${esc((d.castCalls || {})[c.id] || '')}"></div>`).join('')}</div>` : '<p class="hint" style="margin:12px 0 4px">Tag cast on each scene in the breakdown to add cast call times here.</p>'}
    </section>
    <div class="paper-wrap"><div class="paper">${DOCS.callsheet(d.id)}</div></div>`;
  },
  live(t) { if (t.closest('[data-c="days"]')) { const p = $('.paper'); if (p) p.innerHTML = DOCS.callsheet(curCallDay().id); } },
  doc: () => S.days.length ? DOCS.callsheet(curCallDay().id) : '',
};
