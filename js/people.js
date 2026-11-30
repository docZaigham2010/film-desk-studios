'use strict';
/* ============ Overview, Crew, Cast, People ============ */
const CREW_TEMPLATE = [
  ['Above the line', ['Director', 'Writer / Screenwriter', 'Producer', 'Executive Producer', 'Co-Producer']],
  ['Production', ['1st Assistant Director', 'Production Manager / Line Producer', 'Script Supervisor', 'Production Assistant', 'Location Manager', 'Casting Director']],
  ['Camera', ['Director of Photography', '1st AC / Focus Puller', '2nd AC / Clapper Loader', 'DIT / Data Wrangler', 'Camera Operator', 'Gimbal / Steadicam Operator', 'Drone Operator', 'BTS / Stills Photographer']],
  ['Lighting & Grip', ['Gaffer', 'Key Grip', 'Best Boy / Lighting Assistant']],
  ['Sound', ['Production Sound Mixer', 'Boom Operator']],
  ['Art Department', ['Production Designer', 'Art Director / Set Dresser', 'Props Master']],
  ['Costume, Hair & Makeup', ['Costume Designer / Wardrobe', 'Hair & Makeup Artist', 'SFX Makeup Artist']],
  ['Post-Production', ['Editor', 'Colourist', 'Sound Designer / Re-recording Mixer', 'Composer', 'VFX / Compositor', 'Title / Poster Designer']],
  ['Support', ['Catering / Craft Services', 'Driver / Transport', 'Unit Medic / First Aid', 'Festival / Distribution Coordinator', 'Publicist / Social Media']],
];
const BILLING = ['Lead', 'Supporting', 'Featured', 'Cameo', 'Day player', 'Background', 'Stand-in / Double'];

SEEDS.push(s => {
  s.depts = CREW_TEMPLATE.map(([name, roles]) => ({ id: uid(), name, roles: roles.map(r => ({ id: uid(), name: r, people: [] })) }));
  s.cast = [['', 'Lead'], ['', 'Lead'], ['', 'Supporting'], ['', 'Supporting']].map(([character, billing]) => ({ id: uid(), character, billing, people: [] }));
  s.people = {};
});
Object.assign(TYPE, { depts: 'Department', roles: 'Position', cast: 'Character', people: 'Person' });
NEW.cast = () => ({ id: uid(), character: '', billing: 'Supporting', people: [] });
NEW.depts = () => ({ id: uid(), name: '', roles: [{ id: uid(), name: '', people: [] }] });

/* archive hooks */
BEFORE_DEL.roles = r => ({ deptId: S.depts.find(d => d.roles.includes(r)).id });
RESTORE.roles = d => {
  let dept = S.depts.find(x => x.id === d.deptId);
  if (!dept) { dept = { id: uid(), name: 'Restored positions', roles: [] }; S.depts.push(dept); }
  dept.roles.splice(Math.min(d.idx, dept.roles.length), 0, d.rec);
};
BEFORE_DEL.people = p => {
  const roles = allRoles().filter(r => r.people.includes(p.id)).map(r => r.id);
  const cast = S.cast.filter(c => c.people.includes(p.id)).map(c => c.id);
  allRoles().forEach(r => r.people = r.people.filter(x => x !== p.id));
  S.cast.forEach(c => c.people = c.people.filter(x => x !== p.id));
  return { roles, cast };
};
RESTORE.people = d => {
  S.people[d.rec.id] = d.rec;
  allRoles().forEach(r => d.roles.includes(r.id) && !r.people.includes(d.rec.id) && r.people.push(d.rec.id));
  S.cast.forEach(c => d.cast.includes(c.id) && !c.people.includes(d.rec.id) && c.people.push(d.rec.id));
};

/* helpers */
function findByName(nm) { nm = nm.trim().toLowerCase(); return Object.values(S.people).find(p => p.name.trim().toLowerCase() === nm); }
function createPerson(nm) { const p = { id: uid(), name: nm.trim(), phone: '', email: '', notes: '', rate: '' }; S.people[p.id] = p; return p; }
function holderOf(el) {
  const row = el.closest('[data-id]'); if (!row) return null;
  return rec(row.dataset.c, row.dataset.id);
}
function listedAs(pid) {
  const out = [];
  S.depts.forEach(d => d.roles.forEach(r => r.people.includes(pid) && out.push({ t: r.name || 'Untitled position', cast: false })));
  S.cast.forEach(c => c.people.includes(pid) && out.push({ t: c.character || 'Unnamed character', cast: true }));
  return out;
}
function namesFor(re) { return allRoles().filter(r => re.test(r.name.trim())).flatMap(r => r.people.map(person).filter(Boolean).map(p => p.name)).join(', '); }
function peopleFor(re) { return allRoles().filter(r => re.test(r.name.trim())).flatMap(r => r.people.map(person).filter(Boolean)); }

FORMS.assign = f => {
  const inp = f.querySelector('input'), nm = inp.value.trim();
  if (!nm) { inp.focus(); return false; }
  const h = holderOf(f);
  const p = findByName(nm) || createPerson(nm);
  if (h.people.includes(p.id)) { toast(`${p.name} is already listed here`); inp.select(); return false; }
  h.people.push(p.id);
  pendingFocus = { sel: `[data-addfor="${h.id}"]` };
};
A.unassign = b => { const h = holderOf(b); h.people = h.people.filter(x => x !== b.dataset.pid); };
A['edit-person'] = b => { personDlg(b.dataset.pid); return false; };

function personDlg(pid) {
  const draw = () => {
    const p = person(pid); if (!p) return closeDlg();
    const l = listedAs(pid);
    openDlg(`<div data-c="people" data-id="${p.id}">
      <h3>${esc(p.name || 'Person')}</h3><div class="sub">Details are shared everywhere this person is listed.</div>
      <label class="fl">Full name</label><input class="field" data-k="name" value="${esc(p.name)}" autocomplete="off">
      <div class="grid2 c2"><div><label class="fl">Phone</label><input class="field" data-k="phone" value="${esc(p.phone)}" inputmode="tel" autocomplete="off"></div>
      <div><label class="fl">Email</label><input class="field" data-k="email" value="${esc(p.email)}" inputmode="email" autocomplete="off"></div></div>
      <div class="grid2 c2"><div><label class="fl">Day rate / fee</label><input class="field" data-k="rate" value="${esc(p.rate)}" placeholder="${cur()}0" autocomplete="off"></div>
      <div><label class="fl">Notes</label><input class="field" data-k="notes" value="${esc(p.notes)}" placeholder="Agent, availability, dietary…" autocomplete="off"></div></div>
      <label class="fl">Listed as</label><div class="tags">${l.length ? l.map(x => `<span class="tag ${x.cast ? 'acc' : ''}">${esc(x.t)}</span>`).join('') : '<span class="tag none">Not assigned</span>'}</div>
      <div class="dlg-foot"><button class="link press" data-act="del">Move person to archive</button><button class="btn plain press" data-act="close-dlg">Done</button></div>
    </div>`, { rerender: () => { if (!person(pid)) closeDlg(); else draw(); } });
  };
  draw();
}

/* ---------- Overview ---------- */
V.overview = {
  title: 'Overview', icon: 'home',
  render() {
    const m = S.meta, roles = allRoles(), filled = roles.filter(r => r.people.length).length;
    const shots = S.shots, done = shots.filter(s => s.done).length;
    const eq = equipTotals(), packed = S.equipment.filter(e => e.packed).length;
    const bud = budgetTotals(), tasksOpen = S.tasks.filter(t => !t.done).length;
    const upcoming = S.days.filter(d => d.date && d.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date))[0];
    const pages = S.scenes.reduce((a, s) => a + eighths(s.pages), 0);
    const stat = (to, ic, l, v, s, p, cls) => `<a class="stat press" href="#/${to}"><span class="sl">${icon(ic)}${l}</span><span class="sv">${v}</span><span class="ss">${s}</span>${p !== undefined ? prog(p, cls) : ''}</a>`;
    const nextTasks = S.tasks.filter(t => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).slice(0, 6);
    return `
    <section class="hero">
      <div class="eyebrow"><i></i>${esc(m.format || 'Film')}${m.runtime ? ` · ${esc(m.runtime)}` : ''}</div>
      <input class="bare title-in" data-meta="title" value="${esc(m.title)}" placeholder="Untitled film" aria-label="Film title" autocomplete="off">
      <textarea class="bare lede" data-meta="logline" rows="1" placeholder="Write the logline: who wants what, and what stands in the way." aria-label="Logline" style="color:var(--muted)">${esc(m.logline)}</textarea>
    </section>
    <div class="stats">
      ${stat('shots', 'camera', 'Shot list', `${done}/${shots.length}`, shots.length ? `${Math.round(done / shots.length * 100)}% shot` : 'No shots yet', shots.length ? done / shots.length * 100 : 0)}
      ${stat('schedule', 'cal', 'Schedule', plural(S.days.length, 'day'), upcoming ? `Next: ${fmtDate(upcoming.date, { day: 'numeric', month: 'short' })}` : 'No upcoming day')}
      ${stat('scenes', 'scenes', 'Scenes', S.scenes.length, `${fmtPages(pages)} pages`)}
      ${stat('crew', 'users', 'Crew', `${filled}/${roles.length}`, 'positions filled', roles.length ? filled / roles.length * 100 : 0)}
      ${stat('equipment', 'box', 'Equipment', money(eq.total), `${packed}/${S.equipment.length} packed, incl. GST`, S.equipment.length ? packed / S.equipment.length * 100 : 0, 'ok')}
      ${stat('budget', 'wallet', 'Budget', money(bud.est), `${money(bud.actual)} spent`, bud.est ? bud.actual / bud.est * 100 : 0)}
      ${stat('cast', 'star', 'Cast', S.cast.filter(c => c.people.length).length + '/' + S.cast.length, 'characters cast')}
      ${stat('tasks', 'list', 'Tasks', tasksOpen, `${S.tasks.length - tasksOpen} done`, S.tasks.length ? (S.tasks.length - tasksOpen) / S.tasks.length * 100 : 0, 'ok')}
    </div>
    <div class="card" data-c="meta" data-id="meta" style="padding:16px">
      <div class="grid2">
        ${mf('company', 'Production company', m.company, 'Company name', 'text', 'data-meta')}
        ${mf('format', 'Format', m.format, 'Feature, short, music video', 'text', 'data-meta')}
        ${mf('runtime', 'Runtime', m.runtime, 'e.g. 95 min', 'text', 'data-meta')}
        ${mf('version', 'Version', m.version, 'Draft 1', 'text', 'data-meta')}
        ${mf('dates', 'Shoot dates', m.dates, 'e.g. 4 to 20 Jan 2027', 'text', 'data-meta')}
        ${mf('location', 'Base location', m.location, 'City', 'text', 'data-meta')}
        <div class="mf"><label>Currency</label><select data-meta="currency">${['₹', '$', '€', '£', 'AED ', 'Rs '].map(c => `<option ${c === m.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        ${mf('notes', 'Footer on printouts', m.notes, 'Confidential', 'text', 'data-meta')}
      </div>
    </div>
    <div class="card">
      <div class="card-head"><span class="ttl">Up next</span><a class="link" href="#/tasks">All tasks</a></div>
      ${nextTasks.length ? nextTasks.map(t => `<div class="r" style="--cols:28px 1fr auto" data-c="tasks" data-id="${t.id}">${ck('done', t.done, 'Done')}<span class="b">${esc(t.title || 'Untitled task')}<span class="hint"> · ${esc(t.phase)}</span></span><span class="pill">${t.due ? fmtDate(t.due, { day: 'numeric', month: 'short' }) : 'No date'}</span></div>`).join('') : empty('All clear', 'No open tasks.')}
    </div>`;
  },
};

/* ---------- Crew ---------- */
V.crew = {
  title: 'Crew', icon: 'users',
  badge: () => { const r = allRoles(); return `${r.filter(x => x.people.length).length}/${r.length}`; },
  render() {
    const roles = allRoles(), filled = roles.filter(r => r.people.length).length;
    const ids = new Set(roles.flatMap(r => r.people));
    return `${hero('Crew', 'Crew list.', `${filled} of ${roles.length} positions filled, ${plural(ids.size, 'person', 'people')} across ${S.depts.length} departments. Type a name and press Enter; add as many people to a position as you need.`, gbtn('Print crew & cast', 'print-doc', 'data-doc="crewlist"', 'print'))}
    ${S.depts.map((d, i) => {
      const f = d.roles.filter(r => r.people.length).length;
      return `<section class="card" data-c="depts" data-id="${d.id}">
        <div class="card-head">
          <span class="num">${pad(i + 1)}</span>
          ${inp('name', d.name, 'Department name', 'ttl')}
          <span class="pill ${f && f === d.roles.length ? 'acc' : ''}">${f}/${d.roles.length}</span>
          ${acts(S.depts, d)}
        </div>
        ${d.roles.map(r => `<div class="r" style="--cols:minmax(170px,270px) 1fr auto" data-c="roles" data-id="${r.id}">
          ${inp('name', r.name, 'Position title', 'b w-full')}
          <div class="w-full">${chips(r)}</div>
          ${acts(d.roles, r)}
        </div>`).join('')}
        <button class="add-row press" data-act="add-role">${icon('plus')} Add position</button>
      </section>`;
    }).join('')}
    <button class="add-block press" data-act="add" data-c="depts">${icon('plus')} Add department</button>`;
  },
  doc: () => DOCS.crewlist(),
};
A['add-role'] = b => { const d = rec('depts', b.closest('[data-id]').dataset.id); const r = { id: uid(), name: '', people: [] }; d.roles.push(r); focusNew(r.id, 'name'); };

/* ---------- Cast ---------- */
V.cast = {
  title: 'Cast', icon: 'star',
  badge: () => S.cast.length,
  render() {
    const ids = new Set(S.cast.flatMap(c => c.people));
    return `${hero('Cast', 'Cast list.', `${plural(S.cast.length, 'character')}, ${ids.size} cast so far. Add a double or stand-in to the same character if you need one.`, gbtn('Print crew & cast', 'print-doc', 'data-doc="crewlist"', 'print'))}
    <section class="card">
      <div class="r head" style="--cols:24px minmax(150px,230px) 150px 1fr auto"><span></span><span>Character</span><span>Billing</span><span>Actor</span><span></span></div>
      ${S.cast.length ? '' : empty('No characters yet', 'Add the characters from your script.')}
      ${S.cast.map((c, i) => `<div class="r" style="--cols:24px minmax(150px,230px) 150px 1fr auto" data-c="cast" data-id="${c.id}">
        <span class="num">${pad(i + 1)}</span>
        ${inp('character', c.character, 'Character name', 'b')}
        ${sel('billing', c.billing, BILLING, 'w-auto', 'Billing')}
        <div class="w-full">${chips(c)}</div>
        ${acts(S.cast, c)}
      </div>`).join('')}
      <button class="add-row press" data-act="add" data-c="cast">${icon('plus')} Add character</button>
    </section>`;
  },
  doc: () => DOCS.crewlist(),
};

/* ---------- People directory ---------- */
V.people = {
  title: 'People', icon: 'book',
  badge: () => Object.keys(S.people).length,
  render() {
    const ppl = Object.values(S.people).sort((a, b) => a.name.localeCompare(b.name));
    const crew = new Set(allRoles().flatMap(r => r.people)), cast = new Set(S.cast.flatMap(c => c.people));
    const cols = '--cols:1.2fr 1fr 1.3fr 1.1fr 1.4fr auto';
    return `${hero('Directory', 'Everyone on the film.', `${plural(ppl.length, 'person', 'people')}, ${crew.size} on crew and ${cast.size} in cast. Edits here update every list they appear in.`)}
    <div class="toolbar">
      <form data-form="new-person" style="display:flex;gap:8px;flex:1;min-width:250px"><input class="field" placeholder="Full name" aria-label="New person" autocomplete="off"><button class="btn press">Add <span class="dot">${icon('plus')}</span></button></form>
      <div class="search">${icon('search')}<input class="field" data-search placeholder="Search people or positions" aria-label="Search"></div>
    </div>
    <div class="card">
      <div class="r head" style="${cols}"><span>Name</span><span>Phone</span><span>Email</span><span>Rate / notes</span><span>Listed as</span><span></span></div>
      ${ppl.length ? '' : empty('No one yet', 'Add people here, or type names straight into the Crew and Cast lists.')}
      ${ppl.map(p => {
        const l = listedAs(p.id);
        return `<div class="r" style="${cols}" data-c="people" data-id="${p.id}" data-hay="${esc((p.name + ' ' + l.map(x => x.t).join(' ')).toLowerCase())}">
          ${inp('name', p.name, 'Name', 'b w-full')}
          ${inp('phone', p.phone, 'Phone', '', 'inputmode="tel"')}
          ${inp('email', p.email, 'Email', '', 'inputmode="email"')}
          ${inp('notes', p.notes, 'Notes', 'w-full')}
          <div class="tags w-full">${l.length ? l.map(x => `<span class="tag ${x.cast ? 'acc' : ''}">${esc(x.t)}</span>`).join('') : '<span class="tag none">Not assigned</span>'}</div>
          <div class="row-acts"><button class="ib sm press" data-act="edit-person" data-pid="${p.id}" title="Open">${icon('open')}</button><button class="ib sm danger press" data-act="del" title="Move to archive">${icon('trash')}</button></div>
        </div>`;
      }).join('')}
    </div>`;
  },
  doc: () => DOCS.crewlist(),
};
FORMS['new-person'] = f => {
  const inp = f.querySelector('input'), nm = inp.value.trim();
  if (!nm) { inp.focus(); return false; }
  if (findByName(nm)) { toast(`${nm} is already in the directory`); return false; }
  createPerson(nm); toast(`${nm} added`);
  pendingFocus = { sel: '[data-form="new-person"] input' };
};
