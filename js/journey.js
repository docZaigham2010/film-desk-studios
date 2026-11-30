'use strict';
/* ============ Journey: phase menu, home guide, next step, reminders, Ctrl+K search, access rules ============ */
/* The menu follows the order a film is made in: Write, Plan, Team and places, Shoot, Wrap, plus a Toolkit. */
const PHASES_NAV = [
  ['home', '', ['overview']],
  ['write', 'Write', ['brief', 'content', 'script', 'beats', 'cards', 'characters', 'moodboard']],
  ['plan', 'Plan', ['breakdown', 'scenes', 'shots', 'storyboard', 'ai', 'interviews', 'plots', 'stripboard', 'schedule', 'dood', 'budget', 'tasks']],
  ['team', 'Team & places', ['crew', 'cast', 'casting', 'people', 'locations', 'scout', 'props', 'looks', 'equipment', 'travel']],
  ['shoot', 'Shoot', ['today', 'duties', 'callsheets', 'sides', 'scriptsup', 'camreports', 'dpr', 'hours', 'expenses', 'safety']],
  ['wrap', 'Wrap & release', ['wrap', 'festivals', 'reports', 'docs']],
  ['kit', 'Toolkit', ['tools', 'walkie']],
  ['more', '', ['access', 'print', 'archive']],
];
NAV.length = 0;
PHASES_NAV.forEach(([, lab, items]) => NAV.push([lab, items]));
const PHASE_NO = { write: 1, plan: 2, team: 3, shoot: 4, wrap: 5 };
let pageOn = () => true; // which pages this project type shows (studio.js)
const groupOf = k => (PHASES_NAV.find(g => g[2].includes(k)) || [])[0];

/* ---------- access: who may see / edit which page (filled in by accounts.js) ---------- */
const ACCESS = { signedIn: false, admin: true, role: '', dept: '', perms: null, email: '', name: '' };
const SELF_EDIT = ['duties', 'tools', 'walkie', 'festivals'];
const ALWAYS_VIEW = ['overview', 'today', 'callsheets', 'sides', ...SELF_EDIT];
function permOf(k) {
  if (ACCESS.admin || !ACCESS.perms) return 'edit';
  if (ACCESS.perms[k]) return ACCESS.perms[k];
  return ALWAYS_VIEW.includes(k) ? (SELF_EDIT.includes(k) ? 'edit' : 'view') : 'none';
}
const canView = k => permOf(k) !== 'none';
const canEdit = k => permOf(k) === 'edit';
const RO_OK = new Set(['go', 'print-doc', 'tab', 'seg', 'close-dlg', 'cmdk', 'nav-group', 'photo', 'jump', 'tool-tab', 'sp-goto-block', 'sp-open-scene', 'next-go', 'signout', 'proj-open', 'proj-switch']);
function blockAct(b) {
  if (canEdit(route) || !$('#view').contains(b)) return false;
  if (RO_OK.has(b.dataset.act) || b.dataset.ro === 'ok') return false;
  toast('Your role can view this page, not change it'); return true;
}
function applyReadOnly() {
  const ro = !canEdit(route), v = $('#view');
  v.classList.toggle('ro', ro);
  if (!ro) return;
  $$('input,textarea,select', v).forEach(el => { if (!el.closest('[data-ro="ok"]') && el.dataset.opt === undefined && el.dataset.search === undefined) el.disabled = true; });
  $$('[contenteditable="true"]', v).forEach(el => el.setAttribute('contenteditable', 'false'));
}

/* ---------- phase menu ---------- */
function buildNav() {
  if (!S.opts.navOpen) S.opts.navOpen = {};
  const cur = groupOf(route);
  $('#nav').innerHTML = `<button class="cmdk-btn press" data-act="cmdk">${icon('search')}<span>Search everything</span><kbd>Ctrl K</kbd></button>` + PHASES_NAV.map(([g, lab, items]) => {
    const list = items.filter(k => V[k] && canView(k) && pageOn(k));
    if (!list.length) return '';
    const links = list.map(k => `<a class="nl press" href="#/${k}" data-nav="${k}">${icon(V[k].icon)}<span>${V[k].title}</span><span class="badge" data-badge="${k}"></span></a>`).join('');
    if (!lab) return `<div style="height:6px"></div>${links}`;
    const open = S.opts.navOpen[g] ?? (g === cur || g === 'kit'), no = PHASE_NO[g], p = no ? phaseProgress(g) : null;
    return `<div class="ngrp ${open ? 'open' : ''}" data-g="${g}">
      <button class="ng ngb press" data-act="nav-group" data-g="${g}" aria-expanded="${open}">${no ? `<span class="pno">${no}</span>` : `<span class="pno kit">${icon('focus')}</span>`}<span class="nlab">${lab}</span>${p !== null ? `<span class="pp" title="${p}% done"><i style="width:${p}%"></i></span>` : ''}${icon('down')}</button>
      <div class="ngl">${links}</div></div>`;
  }).join('');
}
A['nav-group'] = b => { const g = b.dataset.g, el = b.closest('.ngrp'), open = !el.classList.contains('open'); S.opts.navOpen[g] = open; el.classList.toggle('open', open); b.setAttribute('aria-expanded', open); save(); return false; };
const _navState = navState;
navState = function () {
  const g = groupOf(route), el = g && $(`.ngrp[data-g="${g}"]`);
  if (el && !el.classList.contains('open')) el.classList.add('open');
  $$('.ngrp').forEach(x => { const p = phaseProgress(x.dataset.g), i = $('.pp i', x); if (i) i.style.width = p + '%'; });
  _navState();
};

/* ---------- the journey: steps, auto-detected from the data ---------- */
const filledRoles = () => { const r = allRoles(); return [r.filter(x => x.people.length).length, r.length]; };
const JOURNEY = [
  ['write', 'Write or import the screenplay', 'script', () => S.sp && S.sp.blocks && S.sp.blocks.filter(b => plain(b.x).trim()).length > 8, 'Type it here or import Fountain, Final Draft or PDF. Scenes and characters fill themselves in.'],
  ['write', 'Shape the story', 'beats', () => (S.beats || []).some(b => b.text), 'Fill the beat sheet, logline and treatment.'],
  ['write', 'Name your characters', 'characters', () => S.cast.some(c => c.character), 'They come from the script. Add looks, notes and arcs.'],
  ['write', 'Collect the look', 'moodboard', () => (S.refs || []).length > 2, 'Drop reference frames for look, light, colour and wardrobe.'],
  ['plan', 'Break down every scene', 'breakdown', () => (S.elements || []).length > 2, 'Tag props, wardrobe, vehicles, extras and VFX in the script.'],
  ['plan', 'Make the shot list', 'shots', () => S.shots.length > 0, 'Every setup with size, movement and lens.'],
  ['plan', 'Board the key shots', 'storyboard', () => S.shots.some(s => s.photo), 'Sketch or upload frames for each shot.'],
  ['plan', 'Set the budget', 'budget', () => S.budget.length > 2, 'Estimate each line; spending is tracked against it.'],
  ['plan', 'Schedule the shoot days', 'stripboard', () => S.days.length > 0 && S.days.some(d => d.sceneIds.length), 'Drag scenes into days on the stripboard.'],
  ['team', 'Fill the crew', 'crew', () => { const [a, b] = filledRoles(); return b && a / b >= 0.4; }, 'Put a name against every key position.'],
  ['team', 'Cast every role', 'casting', () => S.cast.filter(c => c.character).length && S.cast.filter(c => c.character).every(c => c.people.length), 'Run auditions, shortlist and book.'],
  ['team', 'Lock the locations', 'locations', () => S.locations.some(l => l.status === 'Confirmed'), 'Scout, get permission, note power, parking and the nearest hospital.'],
  ['team', 'Get the kit ready', 'equipment', () => S.equipment.length > 0 && S.equipment.every(e => e.packed), 'Every item checked, charged and packed.'],
  ['team', 'Give the crew access', 'access', () => (S.teamCount || 0) > 1, 'Invite people by email and pick what each role can do.'],
  ['shoot', 'Send the first call sheet', 'callsheets', () => S.days.some(d => d.sentAt), 'Times, weather, sun, hospital and who is called when.'],
  ['shoot', 'Shoot and log takes', 'scriptsup', () => S.shots.some(s => (s.takes || []).length), 'Script supervisor logs takes, circles and continuity.'],
  ['shoot', 'File the daily report', 'dpr', () => S.days.some(d => d.dprDone), 'What was shot, times, delays and notes, made for you.'],
  ['wrap', 'Hand over to post', 'wrap', () => !!(S.wrap && S.wrap.handedOver), 'Circled takes, VFX, ADR and the wrap book.'],
  ['wrap', 'Plan your festivals', 'festivals', () => (S.subs || []).length > 0, 'Find festivals you are eligible for and track every deadline.'],
];
function safe(f) { try { return !!f(); } catch { return false; } }
function phaseProgress(g) { const st = JOURNEY.filter(j => j[0] === g && V[j[2]] && pageOn(j[2])); return st.length ? Math.round(st.filter(j => safe(j[3])).length / st.length * 100) : 0; }
function nextStep() { return JOURNEY.find(j => V[j[2]] && pageOn(j[2]) && canView(j[2]) && !safe(j[3])); }

/* ---------- reminders: things people forget, worked out from the data ---------- */
const isoDay = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().slice(0, 10); };
const REMINDER_RULES = []; // later modules push fn(add, ctx)
function reminders() {
  const out = [], t0 = isoDay(0), t1 = isoDay(1), soon = isoDay(3), wk = isoDay(7);
  const add = (lvl, text, to, who = '') => out.push({ lvl, text, to, who });
  const next = S.days.filter(d => d.date && d.date >= t0).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (next) {
    const when = next.date === t0 ? 'today' : next.date === t1 ? 'tomorrow' : 'on ' + fmtDate(next.date, { day: 'numeric', month: 'short' });
    if (!next.sentAt && next.date <= soon) add('hi', `Call sheet for the shoot ${when} has not been sent`, 'callsheets', 'Producer, 1st AD');
    if (!next.sceneIds.length) add('hi', `No scenes are scheduled for the shoot ${when}`, 'stripboard', '1st AD');
    if (!next.locationId) add('mid', `No location set for the shoot ${when}`, 'schedule', 'Location manager');
    const loc = S.locations.find(l => l.id === next.locationId);
    if (loc && loc.status !== 'Confirmed' && next.date <= wk) add('hi', `${loc.name || 'Location'} is not confirmed and you shoot there ${when}`, 'locations', 'Location manager');
    if (loc && !loc.hospital && !next.hospital) add('mid', `Nearest hospital missing for the shoot ${when}`, 'locations', 'Unit medic');
    if (next.date <= t1) {
      const unpacked = S.equipment.filter(e => !e.packed).length;
      if (unpacked) add('hi', `${plural(unpacked, 'equipment item')} not checked and packed for the shoot ${when}`, 'equipment', 'Camera, Lighting, Sound');
    }
    const castIds = new Set(next.sceneIds.map(sceneById).filter(Boolean).flatMap(s => s.castIds || []));
    const chars = [...castIds].map(id => S.cast.find(c => c.id === id)).filter(Boolean);
    const noActor = chars.filter(c => !c.people.length);
    if (noActor.length) add('hi', `${noActor.map(c => c.character).join(', ')} not cast yet, needed ${when}`, 'casting', 'Casting director');
    const noRel = chars.filter(c => c.people.length && !(S.releases || []).some(r => r.kind === 'Talent' && r.signed && c.people.includes(r.personId)));
    if (noRel.length && next.date <= wk) add('mid', `Talent releases unsigned for ${noRel.map(c => c.character).join(', ')}`, 'safety', 'Producer');
    const props = S.props.filter(p => p.status === 'Needed' || p.status === 'Sourcing').length;
    if (props && next.date <= wk) add('mid', `${plural(props, 'prop or costume', 'props and costumes')} still being sourced`, 'props', 'Art department');
    if (next.sceneIds.length && next.date <= wk && !(S.risks || []).some(r => next.sceneIds.includes(r.sceneId))) add('lo', `No risk assessment for the scenes ${when}`, 'safety', '1st AD');
  }
  S.days.filter(d => d.date && d.date < t0 && !d.dprDone).slice(-3).forEach(d => add('mid', `Daily report for ${fmtDate(d.date, { day: 'numeric', month: 'short' })} not filed`, 'dpr', 'Script supervisor, AD'));
  const late = S.tasks.filter(t => !t.done && t.due && t.due < t0).length;
  if (late) add('mid', `${plural(late, 'task')} overdue`, 'tasks', 'Producer');
  const bt = budgetTotals();
  if (bt.est && bt.actual > bt.est) add('hi', `Spending is over budget by ${money(bt.actual - bt.est)}`, 'budget', 'Producer');
  REMINDER_RULES.forEach(f => { try { f(add, { t0, t1, soon, wk, next }); } catch (e) { console.error(e); } });
  const order = { hi: 0, mid: 1, lo: 2 };
  return out.filter(r => !V[r.to] || canView(r.to)).sort((a, b) => order[a.lvl] - order[b.lvl]);
}
V.overview.badge = () => reminders().filter(x => x.lvl === 'hi').length || '';

/* ---------- home: the guide on top of the overview ---------- */
const _ovRender = V.overview.render;
V.overview.title = 'Home';
V.overview.render = function () {
  const base = _ovRender.call(this), i = base.indexOf('</section>') + 10;
  const nx = nextStep(), rem = reminders();
  const phases = Object.keys(PHASE_NO).map(g => {
    const st = JOURNEY.filter(j => j[0] === g && V[j[2]] && pageOn(j[2])), done = st.filter(j => safe(j[3])).length, lab = PHASES_NAV.find(x => x[0] === g)[1];
    return `<div class="jp ${st.length && done === st.length ? 'done' : ''} ${nx && nx[0] === g ? 'on' : ''}"><div class="jp-h"><span class="pno">${PHASE_NO[g]}</span><b>${lab}</b><span class="jp-c">${done}/${st.length}</span></div>
      ${st.map(j => `<a class="js press ${safe(j[3]) ? 'ok' : ''} ${nx === j ? 'now' : ''}" href="#/${j[2]}"><span class="jd">${safe(j[3]) ? icon('check') : ''}</span><span>${j[1]}</span></a>`).join('')}</div>`;
  }).join('');
  const dash = typeof readinessCard === 'function' ? readinessCard() : '';
  const guide = `
  ${nx ? `<a class="next press" href="#/${nx[2]}"><span class="nx-l"><span class="eyebrow"><i></i>Next step · ${PHASES_NAV.find(x => x[0] === nx[0])[1]}</span><b>${nx[1]}</b><span class="mut">${nx[4]}</span></span><span class="nx-go">${icon('right')}</span></a>`
    : `<div class="next done"><span class="nx-l"><span class="eyebrow"><i></i>All steps done</span><b>The film is through every phase.</b><span class="mut">Keep tracking festivals and deliveries.</span></span></div>`}
  ${rem.length ? `<div class="card rem"><div class="card-head"><span class="ttl">Don't forget</span><span class="hint">${plural(rem.length, 'reminder')}</span></div>
    ${rem.slice(0, 10).map(r => `<a class="rem-r press ${r.lvl}" href="#/${r.to}"><span class="rd"></span><span class="b">${esc(r.text)}</span><span class="hint">${esc(r.who)}</span>${icon('right')}</a>`).join('')}</div>` : ''}
  ${dash}
  <div class="card-head" style="padding:10px 2px 8px"><span class="ttl">Your film, start to finish</span><span class="hint">Ticks fill in by themselves as you work</span></div>
  <div class="journey">${phases}</div>`;
  return base.slice(0, i) + guide + base.slice(i);
};

/* ---------- Ctrl+K: search pages, records and tools ---------- */
const CMDK_SRC = []; // later modules push fn(items)
function cmdkItems() {
  const items = [];
  PHASES_NAV.forEach(([g, lab, ks]) => ks.filter(k => V[k] && canView(k)).forEach(k => items.push({ t: V[k].title, s: lab || 'Page', ic: V[k].icon, to: k })));
  S.scenes.forEach(s => items.push({ t: `${s.no ? s.no + '. ' : ''}${s.heading || `${s.ie} ${s.set} - ${s.tod}`}`, s: 'Scene', ic: 'scenes', to: s.fromScript ? 'script' : 'scenes', jump: s.id }));
  S.cast.filter(c => c.character).forEach(c => items.push({ t: c.character, s: 'Character' + (c.people.length ? ' · ' + c.people.map(person).filter(Boolean).map(p => p.name).join(', ') : ''), ic: 'star', to: 'characters' }));
  Object.values(S.people).filter(p => p.name).forEach(p => items.push({ t: p.name, s: 'Person', ic: 'user', to: 'people', person: p.id }));
  S.locations.filter(l => l.name).forEach(l => items.push({ t: l.name, s: 'Location · ' + l.status, ic: 'pin', to: 'locations' }));
  S.props.filter(p => p.name).forEach(p => items.push({ t: p.name, s: p.kind, ic: 'shirt', to: 'props' }));
  S.equipment.filter(e => e.name).forEach(e => items.push({ t: e.name, s: 'Equipment', ic: 'box', to: 'equipment' }));
  S.shots.forEach(s => { const sc = sceneById(s.sceneId); items.push({ t: `Shot ${sc ? sc.no : ''}${s.no || ''} ${s.desc || ''}`.trim(), s: 'Shot', ic: 'camera', to: 'shots' }); });
  CMDK_SRC.forEach(f => { try { f(items); } catch (e) { console.error(e); } });
  return items.filter(x => !V[x.to] || canView(x.to));
}
let cmdkSel = 0, cmdkList = [];
A.cmdk = () => { openCmdk(); return false; };
function openCmdk() {
  openDlg(`<div class="cmdk"><div class="cmdk-in">${icon('search')}<input id="cmdkQ" placeholder="Search pages, scenes, people, kit, festivals, tools" autocomplete="off"></div><div class="cmdk-res" id="cmdkRes"></div><div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>`);
  $('#dlg').classList.add('cmdk-dlg');
  const q = $('#cmdkQ'); q.focus(); cmdkSel = 0; cmdkPaint('');
  q.addEventListener('input', () => { cmdkSel = 0; cmdkPaint(q.value); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cmdkSel = (cmdkSel + (e.key === 'ArrowDown' ? 1 : -1) + cmdkList.length) % Math.max(1, cmdkList.length); cmdkPaint(q.value, true); }
    if (e.key === 'Enter') { e.preventDefault(); cmdkGo(cmdkList[cmdkSel]); }
  });
}
function cmdkPaint(q, keep) {
  q = q.trim().toLowerCase();
  const all = cmdkItems();
  cmdkList = !q ? all.filter(x => ['Scene', 'Shot', 'Person', 'Festival'].indexOf(x.s.split(' ·')[0]) < 0).slice(0, 60)
    : all.map(x => { const t = x.t.toLowerCase(), h = (x.t + ' ' + x.s).toLowerCase(); const sc = t.startsWith(q) ? 0 : t.includes(q) ? 1 : h.includes(q) ? 2 : q.split(/\s+/).every(w => h.includes(w)) ? 3 : 9; return [sc, x]; }).filter(a => a[0] < 9).sort((a, b) => a[0] - b[0]).map(a => a[1]).slice(0, 60);
  $('#cmdkRes').innerHTML = cmdkList.length ? cmdkList.map((x, i) => `<button class="cmdk-r press ${i === cmdkSel ? 'on' : ''}" data-i="${i}">${icon(x.ic || 'right')}<span class="b">${esc(x.t)}</span><span class="hint">${esc(x.s)}</span></button>`).join('') : `<div class="hint" style="padding:18px">Nothing matches "${esc(q)}"</div>`;
  $$('.cmdk-r').forEach(b => b.onclick = () => cmdkGo(cmdkList[+b.dataset.i]));
  if (keep) { const on = $('.cmdk-r.on'); on && on.scrollIntoView({ block: 'nearest' }); }
}
function cmdkGo(x) {
  if (!x) return;
  closeDlg();
  if (x.opt) S.opts[x.opt[0]] = x.opt[1];
  if (x.jump) { const sc = sceneById(x.jump); if (sc && sc.fromScript && S.sp) { const b = S.sp.blocks.find(b => b.sceneId === sc.id); if (b) S.opts.spJump = b.id; } }
  if (x.fest) S.opts.festOpen = x.fest;
  setTimeout(() => { go(x.to); if (x.person) setTimeout(() => personDlg(x.person), 60); }, 0);
}
$('#dlg').addEventListener('close', () => $('#dlg').classList.remove('cmdk-dlg'));
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmdk(); }
});
