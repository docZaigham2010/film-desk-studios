'use strict';
/* ============ Roles: what every person on set does, what each role may open, daily duty checklists, readiness ============ */
/* when: prep = before the shoot starts, before = every shoot day before roll, during = while shooting, after = at wrap each day */
const DUTY_WHEN = [['prep', 'Before the shoot'], ['before', 'Each shoot day, before roll'], ['during', 'While shooting'], ['after', 'At wrap, every day']];
const ROLE_KITS = {
  'Director': { pages: 'all', duties: [
    ['prep', 'Lock the shooting script and circulate it'], ['prep', 'Approve the shot list and storyboard with the DOP'], ['prep', 'Approve cast, locations, looks and the moodboard'], ['prep', 'Rehearse key scenes with the actors'], ['prep', 'Do the technical recce with DOP, AD and gaffer'],
    ['before', 'Walk the blocking with the DOP and 1st AD'], ['before', 'Check today\'s scenes against the script and sides'], ['during', 'Brief actors before each setup'], ['during', 'Call the circled takes to the script supervisor'], ['after', 'Review dailies or selects with the DOP'], ['after', 'Agree tomorrow\'s first setup with the 1st AD']] },
  'Writer / Screenwriter': { pages: { script: 'edit', beats: 'edit', cards: 'edit', characters: 'edit', moodboard: 'view', sides: 'view' }, duties: [
    ['prep', 'Deliver the locked draft and revision pages'], ['prep', 'Mark every revision with the right colour'], ['during', 'Be on call for line changes'], ['after', 'Log any dialogue changed on set']] },
  'Producer': { pages: 'all', duties: [
    ['prep', 'Approve the budget and cash flow'], ['prep', 'Sign deal memos with cast and crew'], ['prep', 'Get production insurance in place'], ['prep', 'Get every location agreement and permit signed'], ['prep', 'Collect talent and location releases'], ['prep', 'Book unit transport, rooms and catering'], ['prep', 'Approve the shooting schedule'],
    ['before', 'Check the call sheet went out to everyone'], ['before', 'Check petty cash floats for the day'], ['during', 'Watch the day\'s progress against the schedule'], ['after', 'Approve the daily production report'], ['after', 'Check the day\'s spend against the budget']] },
  'Executive Producer': { pages: 'all', duties: [['prep', 'Sign off on financing and the final budget'], ['after', 'Read the daily production report']] },
  'Co-Producer': { pages: 'all', duties: [['prep', 'Own the deals and contracts you are assigned'], ['after', 'Read the daily production report']] },
  '1st Assistant Director': { dept: 'ad', duties: [
    ['prep', 'Break down the script and build the stripboard'], ['prep', 'Make the shooting schedule and Day Out of Days'], ['prep', 'Write risk assessments for every scene'], ['prep', 'Run the production meeting'],
    ['before', 'Publish and send the call sheet the night before'], ['before', 'Give the safety briefing at call'], ['before', 'Confirm cast pickup and makeup times'], ['during', 'Call roll, cut, reset and back to one'], ['during', 'Keep the day on schedule and warn of delays'], ['during', 'Call lunch and keep the 6 hour meal rule'], ['after', 'Agree the next day with director and producer'], ['after', 'Sign off the daily report']] },
  'Production Manager / Line Producer': { dept: 'pm', duties: [
    ['prep', 'Turn the budget into a cash flow'], ['prep', 'Book equipment rentals and get quotes'], ['prep', 'Issue deal memos and collect crew documents'], ['prep', 'Book transport, rooms and catering'], ['prep', 'Get permits and insurance certificates'],
    ['before', 'Issue petty cash floats'], ['before', 'Confirm catering numbers and dietary needs'], ['during', 'Approve purchase orders'], ['after', 'Enter receipts and the day\'s costs'], ['after', 'Collect timesheets and check overtime and turnaround']] },
  'Script Supervisor': { dept: 'scr', duties: [
    ['prep', 'Time the script and give an estimated runtime'], ['prep', 'Make the continuity breakdown: story days, wardrobe changes'], ['before', 'Set up today\'s scenes in the script supervisor log'],
    ['during', 'Log every take with roll, card and timecode'], ['during', 'Mark circled, NG and print takes'], ['during', 'Take continuity photos and notes'], ['during', 'Track lines changed or dropped'], ['after', 'File the editor\'s log and lined script notes'], ['after', 'Report pages, setups and minutes shot']] },
  'Production Assistant': { dept: 'pa', duties: [['before', 'Set up unit base, signage and walkies'], ['before', 'Charge and hand out walkies'], ['during', 'Lock up the set for takes'], ['during', 'Run errands for the AD team'], ['after', 'Collect walkies and clean the location']] },
  'Location Manager': { dept: 'loc', duties: [
    ['prep', 'Scout and photograph every option'], ['prep', 'Get location agreements and permits signed'], ['prep', 'Note power, parking, toilets and the nearest hospital'], ['prep', 'Tell neighbours and local police'], ['before', 'Open the location and check parking'], ['during', 'Look after the owner and keep the location safe'], ['after', 'Restore the location and photograph it after']] },
  'Casting Director': { dept: 'cast', duties: [['prep', 'Run auditions and record self tapes'], ['prep', 'Shortlist with the director and arrange callbacks'], ['prep', 'Book cast and confirm availability on the DOOD'], ['prep', 'Book background artists for each day'], ['before', 'Confirm background numbers and wardrobe']] },
  'Director of Photography': { dept: 'cam', duties: [
    ['prep', 'Make the shot list and storyboard with the director'], ['prep', 'Build the camera, lens and lighting package'], ['prep', 'Run camera tests: lenses, LUT, skin tones'], ['prep', 'Make lighting plots for each set'],
    ['before', 'Check sun times and weather for exterior scenes'], ['before', 'Brief the gaffer, key grip and 1st AC on the first setup'], ['during', 'Check exposure and white balance every setup'], ['during', 'Approve each frame before rolling'], ['after', 'Review footage with the DIT']] },
  '1st AC / Focus Puller': { dept: 'cam', duties: [
    ['prep', 'Prep and test the camera package at the rental house'], ['prep', 'Check every lens for back focus and collimation'], ['before', 'Build the camera and check the sensor is clean'], ['before', 'Check all camera batteries are charged'], ['before', 'Format cards only after the DIT has verified backups'],
    ['during', 'Measure and mark focus for every setup'], ['during', 'Keep the lens and filter log'], ['after', 'Clean and pack the camera, lenses and filters'], ['after', 'Put all batteries on charge']] },
  '2nd AC / Clapper Loader': { dept: 'cam', duties: [
    ['before', 'Charge batteries and label them'], ['before', 'Prepare the slate with roll, scene, shot and take'], ['before', 'Label and number every card'], ['during', 'Slate every take and call the take number'], ['during', 'Fill the camera report'], ['during', 'Hand full cards to the DIT, sealed and labelled'], ['after', 'Pack the camera truck and count every case']] },
  'DIT / Data Wrangler': { dept: 'cam', duties: [
    ['prep', 'Set up the folder structure, LUTs and checksum software'], ['before', 'Check backup drives have enough space'], ['during', 'Offload every card with checksum verification'], ['during', 'Make two backups on separate drives'], ['during', 'Tell the 1st AC which cards are safe to format'], ['after', 'Log every card and file the data report'], ['after', 'Send drives to post and keep one copy apart']] },
  'Camera Operator': { dept: 'cam', duties: [['before', 'Balance the head and check the rig'], ['during', 'Rehearse every move with the actors'], ['after', 'Tell the DOP about any take with an operating problem']] },
  'Gimbal / Steadicam Operator': { dept: 'cam', duties: [['before', 'Balance the gimbal for the camera build of the day'], ['before', 'Charge gimbal and monitor batteries'], ['after', 'Charge everything for tomorrow']] },
  'Drone Operator': { dept: 'cam', duties: [['prep', 'Get flight permission for every location'], ['before', 'Check weather and wind for flying'], ['before', 'Charge drone batteries and controller'], ['during', 'Keep a spotter and a clear landing zone'], ['after', 'Log every flight']] },
  'BTS / Stills Photographer': { dept: 'bts', duties: [['prep', 'Agree with the producer what the publicity needs'], ['during', 'Shoot stills of each key scene without disturbing takes'], ['during', 'Film behind the scenes'], ['after', 'Back up and caption the day\'s photos']] },
  'Gaffer': { dept: 'light', duties: [
    ['prep', 'Make the lighting package and power plan'], ['prep', 'Check generator or mains power on the recce'], ['before', 'Test every light and cable'], ['before', 'Check gels, diffusion and dimmers are packed'], ['during', 'Light each setup to the DOP\'s plan'], ['during', 'Keep cable runs safe and taped'], ['after', 'Strike, count and pack every light']] },
  'Key Grip': { dept: 'grip', duties: [['prep', 'Plan dolly, track, slider and rigging'], ['before', 'Check sandbags, stands and rigging are packed'], ['during', 'Sandbag every stand and secure the rig'], ['after', 'Strike and count grip kit']] },
  'Best Boy / Lighting Assistant': { dept: 'light', duties: [['before', 'Load lights and cables'], ['during', 'Run power and swap lamps'], ['after', 'Charge battery lights for tomorrow']] },
  'Production Sound Mixer': { dept: 'sound', duties: [
    ['prep', 'Build the sound package and frequency plan'], ['prep', 'Check every location for noise'], ['before', 'Charge or replace all transmitter and recorder batteries'], ['before', 'Jam timecode to camera'], ['during', 'Fill the sound report for each take'], ['during', 'Record room tone at each location'], ['during', 'Flag takes with sound problems'], ['after', 'Back up sound files and hand them to the DIT']] },
  'Boom Operator': { dept: 'sound', duties: [['before', 'Check the boom, cables and windshields'], ['during', 'Mic every actor and watch for boom shadows'], ['after', 'Collect all radio mics from actors']] },
  'Production Designer': { dept: 'art', duties: [['prep', 'Design every set to the moodboard'], ['prep', 'Agree the art budget with the producer'], ['before', 'Check each set is dressed before the camera arrives'], ['during', 'Watch continuity of set dressing'], ['after', 'Plan tomorrow\'s sets']] },
  'Art Director / Set Dresser': { dept: 'art', duties: [['prep', 'Source set dressing for each scene'], ['before', 'Dress the set and photograph it'], ['during', 'Reset the set between takes'], ['after', 'Strike and log what came back']] },
  'Props Master': { dept: 'art', duties: [['prep', 'Source every prop on the breakdown'], ['prep', 'Make doubles of props that get broken or eaten'], ['before', 'Check every prop for today\'s scenes is ready'], ['during', 'Hand props to actors and track continuity'], ['after', 'Count props back and note damage']] },
  'Costume Designer / Wardrobe': { dept: 'wardrobe', duties: [['prep', 'Make the costume change plot for each character'], ['prep', 'Do fittings and photograph each look'], ['before', 'Hang each actor\'s costume for today'], ['during', 'Check costume continuity before each take'], ['after', 'Wash, repair and hang costumes for tomorrow']] },
  'Hair & Makeup Artist': { dept: 'hmu', duties: [['prep', 'Do makeup and hair tests for each look'], ['before', 'Set up the makeup room and kit'], ['before', 'Follow the makeup call times on the call sheet'], ['during', 'Do touch ups and continuity photos'], ['after', 'Clean brushes and restock']] },
  'SFX Makeup Artist': { dept: 'hmu', duties: [['prep', 'Make prosthetics, wounds and blood to the breakdown'], ['before', 'Prepare SFX looks for today'], ['during', 'Track wound and blood continuity']] },
  'Editor': { dept: 'post', duties: [['prep', 'Agree the workflow and codec with the DIT'], ['during', 'Assemble scenes as dailies arrive'], ['after', 'Flag missing coverage to the director']] },
  'Colourist': { dept: 'post', duties: [['prep', 'Build the show LUT with the DOP']] },
  'Sound Designer / Re-recording Mixer': { dept: 'post', duties: [['prep', 'Read the script and list sound effects to record on set'], ['after', 'Collect wild tracks and room tones']] },
  'Composer': { dept: 'post', duties: [['prep', 'Write any music played on camera before the shoot']] },
  'VFX / Compositor': { dept: 'post', duties: [['prep', 'List every VFX shot'], ['during', 'Collect plates, HDRIs and measurements on set']] },
  'Title / Poster Designer': { dept: 'post', duties: [['prep', 'Design title cards and the poster']] },
  'Catering / Craft Services': { dept: 'food', duties: [['before', 'Confirm numbers and dietary needs from the call sheet'], ['before', 'Breakfast ready before crew call'], ['during', 'Keep water, tea and snacks on set'], ['during', 'Serve lunch on time'], ['after', 'Clean the catering area']] },
  'Driver / Transport': { dept: 'transport', duties: [['before', 'Check fuel, tyres and the pickup list'], ['before', 'Pick up cast and crew on time'], ['after', 'Drop everyone and log mileage']] },
  'Unit Medic / First Aid': { dept: 'safety', duties: [['prep', 'Find the nearest hospital for every location'], ['before', 'Check the first aid kit'], ['during', 'Stay on set during stunts and risky scenes'], ['during', 'Log every incident'], ['after', 'Restock the kit']] },
  'Festival / Distribution Coordinator': { dept: 'fest', duties: [['prep', 'Make the festival strategy and list'], ['after', 'Track deadlines and submissions']] },
  'Publicist / Social Media': { dept: 'bts', duties: [['prep', 'Plan the social calendar'], ['during', 'Collect BTS and stills'], ['after', 'Post only what the producer has approved']] },
};
/* pages each department can change; everything else they can only see, money pages are hidden */
const DEPT_PAGES = {
  ad: 'scenes breakdown shots stripboard schedule dood callsheets sides today dpr safety tasks scriptsup travel',
  pm: 'budget expenses hours travel locations equipment crew cast people casting tasks safety callsheets schedule dpr props',
  scr: 'scriptsup dpr camreports',
  pa: 'today duties',
  loc: 'locations scout safety travel',
  cast: 'casting cast characters looks',
  cam: 'shots storyboard plots equipment camreports moodboard',
  bts: 'wrap',
  light: 'equipment plots',
  grip: 'equipment plots',
  sound: 'camreports equipment',
  art: 'props breakdown moodboard looks locations',
  wardrobe: 'looks props',
  hmu: 'looks props',
  post: 'wrap camreports',
  food: 'travel',
  transport: 'travel',
  safety: 'safety',
  fest: 'festivals wrap',
};
const MONEY_PAGES = ['budget', 'expenses', 'hours'];
function rolePerms(roleName) {
  const kit = ROLE_KITS[roleName];
  if (!kit || kit.pages === 'all') return null; // null = full access
  if (kit.pages) return { ...kit.pages };
  const edit = (DEPT_PAGES[kit.dept] || '').split(' ').filter(Boolean), out = {};
  PHASES_NAV.flatMap(g => g[2]).forEach(k => { out[k] = edit.includes(k) ? 'edit' : MONEY_PAGES.includes(k) || k === 'access' || k === 'archive' ? 'none' : 'view'; });
  return out;
}
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

SEEDS.push(s => { s.dutyLog = {}; s.dutyCustom = []; });
PATCHES.push(s => { s.dutyLog = s.dutyLog || {}; s.dutyCustom = s.dutyCustom || []; });
TYPE.dutyCustom = 'Duty';

/* every duty with a stable id; role null = all roles that are filled, or all roles */
function dutiesFor(role) {
  const roles = role ? [role] : Object.keys(ROLE_KITS);
  const out = [];
  roles.forEach(r => {
    (ROLE_KITS[r] ? ROLE_KITS[r].duties : []).forEach(([when, text], i) => out.push({ id: `${slug(r)}:${i}`, role: r, when, text }));
    S.dutyCustom.filter(d => d.role === r).forEach(d => out.push({ id: 'c:' + d.id, role: r, when: d.when, text: d.text, custom: d.id }));
  });
  return out;
}
const filledRoleNames = () => [...new Set(allRoles().filter(r => r.people.length).map(r => r.name.trim()))].filter(r => ROLE_KITS[r]);
const deptOfRole = r => { const d = S.depts.find(d => d.roles.some(x => x.name.trim() === r)); return d ? d.name : 'Other'; };
const myRoles = () => ACCESS.role ? ACCESS.role.split('|').filter(Boolean) : [];
function dutyDay() {
  const t0 = isoDay(0), id = S.opts.dutyDay;
  if (id === 'prep') return 'prep';
  if (id && S.days.some(d => d.id === id)) return id;
  const d = S.days.find(d => d.date === t0) || S.days.filter(d => d.date && d.date > t0).sort((a, b) => a.date.localeCompare(b.date))[0];
  return d ? d.id : 'prep';
}
const dutyLogFor = key => (S.dutyLog[key] = S.dutyLog[key] || {});
const whoAmI = () => ACCESS.name || (typeof Sync !== 'undefined' && Sync.cfg && Sync.cfg.who) || 'Me';

V.duties = {
  title: 'My duties', icon: 'list',
  badge() { const mine = myRoles(); if (!mine.length) return ''; const key = dutyDay(), log = S.dutyLog[key] || {}; const open = mine.flatMap(r => dutiesFor(r)).filter(d => (key === 'prep' ? d.when === 'prep' : d.when !== 'prep') && !log[d.id]).length; return open || ''; },
  render() {
    const key = dutyDay(), log = dutyLogFor(key), day = S.days.find(d => d.id === key);
    const mine = myRoles(), filled = filledRoleNames();
    const scope = S.opts.dutyScope || (mine.length ? 'mine' : 'all');
    const roles = scope === 'mine' && mine.length ? mine : scope === 'all' ? (filled.length ? filled : Object.keys(ROLE_KITS)) : [scope];
    const list = roles.flatMap(r => dutiesFor(r)).filter(d => key === 'prep' ? d.when === 'prep' : d.when !== 'prep');
    const done = list.filter(d => log[d.id]).length;
    const dayOpts = [['prep', 'Before the shoot (prep)'], ...S.days.map((d, i) => [d.id, `Day ${i + 1}${d.date ? ' · ' + fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }) : ''}`])];
    const byRole = roles.map(r => {
      const ds = list.filter(d => d.role === r); if (!ds.length) return '';
      const people = allRoles().filter(x => x.name.trim() === r).flatMap(x => x.people.map(person).filter(Boolean)).map(p => p.name).join(', ');
      const groups = DUTY_WHEN.filter(([w]) => ds.some(d => d.when === w)).map(([w, lab]) => `<div class="dt-when">${lab}</div>` + ds.filter(d => d.when === w).map(d => {
        const l = log[d.id];
        return `<div class="dt ${l ? 'ok' : ''}"><button class="dt-ck press" data-act="duty-tick" data-ro="ok" data-d="${esc(d.id)}" aria-pressed="${!!l}">${icon('check')}</button><span class="b">${esc(d.text)}</span>${l ? `<span class="hint">${esc(l.by)} · ${new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>` : ''}${d.custom && ACCESS.admin ? `<button class="ib sm danger press" data-act="duty-x" data-id="${d.custom}" title="Remove">${icon('x')}</button>` : ''}</div>`;
      }).join('')).join('');
      const dd = ds.filter(d => log[d.id]).length;
      return `<div class="card dt-card"><div class="card-head"><span class="ttl">${esc(r)}</span><span class="hint">${esc(people || deptOfRole(r))}</span><span class="pill ${dd === ds.length ? 'ok' : ''}" style="margin-left:auto">${dd}/${ds.length}</span></div>${prog(dd / ds.length * 100, 'ok')}${groups}
        ${ACCESS.admin ? `<form class="dt-add" data-form="duty-add" data-role="${esc(r)}"><input name="t" placeholder="Add a duty for ${esc(r)}" autocomplete="off"><select name="w">${DUTY_WHEN.map(([w, l]) => `<option value="${w}" ${(key === 'prep') === (w === 'prep') && (w === 'prep' || w === 'before') ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="ib press" title="Add">${icon('plus')}</button></form>` : ''}</div>`;
    }).join('');
    return `${hero(day ? `Duties · ${fmtDate(day.date, { weekday: 'long', day: 'numeric', month: 'long' }) || 'Shoot day'}` : 'Duties · prep', `${done} of ${list.length} done.`, `Every role's job, as a checklist. Tick yours, and the producer sees what is ready.`)}
    <div class="toolbar" style="margin-bottom:12px">
      <select class="sel" data-opt="dutyDay" data-ro="ok" aria-label="Day">${dayOpts.map(([v, l]) => `<option value="${v}" ${v === key ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
      <select class="sel" data-opt="dutyScope" data-ro="ok" aria-label="Whose duties">${mine.length ? `<option value="mine" ${scope === 'mine' ? 'selected' : ''}>My roles</option>` : ''}<option value="all" ${scope === 'all' ? 'selected' : ''}>Everyone on this film</option>${Object.keys(ROLE_KITS).map(r => `<option ${scope === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
    </div>
    ${!filled.length && scope === 'all' ? `<div class="card hint" style="padding:14px 18px">No crew names yet, so this shows every role. Fill the crew page and only the roles you have will show.</div>` : ''}
    <div class="dt-grid">${byRole || empty('No duties here', 'Pick another day or role.')}</div>`;
  },
};
A['duty-tick'] = b => { const key = dutyDay(), log = dutyLogFor(key), id = b.dataset.d; if (log[id]) delete log[id]; else log[id] = { by: whoAmI(), at: Date.now() }; };
A['duty-x'] = b => { S.dutyCustom = S.dutyCustom.filter(d => d.id !== b.dataset.id); };
FORMS['duty-add'] = f => { const t = f.t.value.trim(); if (!t) return false; S.dutyCustom.push({ id: uid(), role: f.dataset.role, when: f.w.value, text: t }); };

/* ---------- producer readiness: next shoot day, department by department ---------- */
function readinessCard() {
  const t0 = isoDay(0);
  const day = S.days.find(d => d.date === t0) || S.days.filter(d => d.date && d.date > t0).sort((a, b) => a.date.localeCompare(b.date))[0];
  const key = day ? day.id : 'prep', log = S.dutyLog[key] || {};
  const roles = filledRoleNames(); if (!roles.length && !S.equipment.length) return '';
  const depts = {};
  roles.forEach(r => {
    const d = deptOfRole(r), ds = dutiesFor(r).filter(x => key === 'prep' ? x.when === 'prep' : x.when === 'before');
    const o = depts[d] = depts[d] || { n: 0, done: 0, open: [] };
    o.n += ds.length; ds.forEach(x => { if (log[x.id]) o.done++; else o.open.push(`${r}: ${x.text}`); });
  });
  const eq = S.equipment.length ? { n: S.equipment.length, done: S.equipment.filter(e => e.packed).length } : null;
  const rows = Object.entries(depts).map(([d, o]) => { const p = o.n ? Math.round(o.done / o.n * 100) : 100; return `<a class="rd-r press" href="#/duties" title="${esc(o.open.slice(0, 6).join('\n'))}"><span class="b">${esc(d)}</span>${prog(p, p === 100 ? 'ok' : '')}<span class="rd-p ${p === 100 ? 'ok' : ''}">${p}%</span></a>`; }).join('');
  const all = Object.values(depts).reduce((a, o) => [a[0] + o.done, a[1] + o.n], [0, 0]);
  const tot = all[1] ? Math.round(all[0] / all[1] * 100) : 0;
  return `<div class="card ready"><div class="card-head"><span class="ttl">Ready to shoot?</span><span class="hint">${day ? `Day ${S.days.indexOf(day) + 1}${day.date ? ', ' + fmtDate(day.date, { weekday: 'short', day: 'numeric', month: 'short' }) : ''}` : 'Prep'}, duties before roll</span><span class="rd-big ${tot === 100 ? 'ok' : ''}">${tot}%</span></div>
    <div class="rd-grid">${rows}${eq ? `<a class="rd-r press" href="#/equipment"><span class="b">Equipment packed</span>${prog(eq.done / eq.n * 100, eq.done === eq.n ? 'ok' : '')}<span class="rd-p ${eq.done === eq.n ? 'ok' : ''}">${eq.done}/${eq.n}</span></a>` : ''}</div></div>`;
}
REMINDER_RULES.push((add, { next, t1 }) => {
  if (!next || next.date > t1) return;
  const log = S.dutyLog[next.id] || {};
  const open = filledRoleNames().flatMap(r => dutiesFor(r)).filter(d => d.when === 'before' && !log[d.id]);
  if (open.length) add('mid', `${plural(open.length, 'pre-shoot duty', 'pre-shoot duties')} still open for ${next.date === isoDay(0) ? 'today' : 'tomorrow'}`, 'duties', [...new Set(open.map(d => d.role))].slice(0, 3).join(', '));
});
