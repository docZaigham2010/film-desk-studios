'use strict';
/* ============ Printable documents, Print centre, Archive, boot ============ */
const DOCS = {};
function head(eyebrow, right = '', meta = []) {
  const m = S.meta;
  meta = meta.filter(x => x[1]);
  return `<div class="sh-head"><div><div class="sh-eyebrow">${eyebrow}</div><h1>${esc(m.title || 'Untitled film')}</h1>${m.company ? `<div class="sh-co">${esc(m.company)}</div>` : ''}</div>
    <div class="sh-right">${right || `<b>${esc(m.version || '')}</b>${today()}`}</div></div>
    ${meta.length ? `<dl class="sh-meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}`;
}
const foot = () => `<div class="sh-foot"><span>${esc(S.meta.notes || '')}</span><span>${esc(S.meta.title || 'Untitled film')} · ${today()}</span></div>`;
const doc = (inner) => `<div class="sheet doc">${inner}${foot()}</div>`;
const colg = ws => `<colgroup>${ws.map(w => `<col style="width:${w}%">`).join('')}</colgroup>`;
const th = labels => `<thead><tr>${labels.map(l => `<th${/^(Qty|Cost|Estimate|Actual|Pages|Min|Total)/.test(l) ? ' class="r-num"' : ''}>${l}</th>`).join('')}</tr></thead>`;
const keyMeta = () => [['Director', namesFor(/^director$/i)], ['Producer', namesFor(/^producers?$/i)], ['Shoot dates', S.meta.dates], ['Location', S.meta.location]];

/* crew & cast list */
DOCS.crewlist = () => {
  const o = S.opts, cols = o.contacts ? [32, 26, 17, 25] : [42, 58];
  const cg = colg(cols), cc = p => o.contacts ? `<td class="sub">${esc(p ? p.phone : '')}</td><td class="sub">${esc(p ? p.email : '')}</td>` : '';
  const rowsFor = (lab, ids) => {
    const ppl = ids.map(person).filter(Boolean);
    if (!ppl.length) return `<tbody><tr><td class="pos">${lab}</td><td class="tbc">TBC</td>${o.contacts ? '<td></td><td></td>' : ''}</tr></tbody>`;
    return `<tbody>${ppl.map((p, i) => `<tr>${i ? '' : `<td class="pos" rowspan="${ppl.length}">${lab}</td>`}<td>${esc(p.name)}</td>${cc(p)}</tr>`).join('')}</tbody>`;
  };
  const hdr = l => `<table>${cg}${th(l.slice(0, cols.length))}</table>`;
  const crewN = new Set(allRoles().flatMap(r => r.people)).size, castN = new Set(S.cast.flatMap(c => c.people)).size;
  const depts = S.depts.map(d => { const rs = d.roles.filter(r => r.people.some(person) || !o.hideEmpty); return rs.length ? `<section class="sh-grp"><h3>${esc(d.name || 'Department')}</h3><table>${cg}${rs.map(r => rowsFor(esc(r.name || 'Position'), r.people)).join('')}</table></section>` : ''; }).join('');
  const cast = S.cast.filter(c => c.people.some(person) || (!o.hideEmpty && c.character.trim())).map(c => rowsFor(`${esc(c.character || 'Unnamed')}<span class="small">${esc(c.billing)}</span>`, c.people)).join('');
  return doc(`${head('Crew &amp; Cast List', '', keyMeta())}
    <h2 class="sh-sec">Crew <span>${plural(crewN, 'person', 'people')}</span></h2>${depts ? hdr(['Position', 'Name', 'Phone', 'Email']) + depts : '<p class="tbc">No crew listed yet.</p>'}
    <h2 class="sh-sec">Cast <span>${plural(castN, 'actor')}</span></h2>${cast ? hdr(['Character', 'Cast', 'Phone', 'Email']) + `<table>${cg}${cast}</table>` : '<p class="tbc">No cast listed yet.</p>'}`);
};

/* scene breakdown */
DOCS.scenes = () => {
  const pages = S.scenes.reduce((a, s) => a + eighths(s.pages), 0);
  return doc(`${head('Scene Breakdown', `<b>${plural(S.scenes.length, 'scene')}</b>${fmtPages(pages)} pages`)}
    <table style="margin-top:14px">${colg([7, 7, 20, 9, 7, 18, 32])}${th(['Sc.', 'I/E', 'Set', 'Time', 'Pages', 'Cast', 'Synopsis'])}
    ${S.scenes.map(s => `<tbody><tr><td class="pos">${esc(s.no)}</td><td>${esc(s.ie)}</td><td class="pos">${esc(s.set)}${s.locationId ? `<span class="small">${esc((S.locations.find(l => l.id === s.locationId) || {}).name || '')}</span>` : ''}</td><td>${esc(s.tod)}</td><td class="r-num">${fmtPages(eighths(s.pages))}</td><td class="sub">${esc(castNames(s).join(', '))}</td><td class="sub">${esc(s.synopsis)}${s.notes ? `<span class="small">${esc(s.notes)}</span>` : ''}</td></tr></tbody>`).join('')}</table>`);
};

/* shot list */
DOCS.shotlist = () => {
  const done = S.shots.filter(s => s.done).length;
  return doc(`${head('Shot List', `<b>${done}/${S.shots.length} shots done</b>${today()}`)}
    ${S.scenes.map(s => { const sh = sceneShots(s.id); if (!sh.length) return ''; return `<section class="sh-grp"><h3><span>Sc. ${esc(s.no)} · ${esc(sceneSlug(s))}</span><span>${sh.filter(x => x.done).length}/${sh.length}</span></h3>
      <table>${colg([5, 7, 10, 13, 10, 47, 8])}${th(['', 'Shot', 'Size', 'Movement', 'Lens', 'Description', 'Min'])}
      ${sh.map(x => `<tbody><tr class="${x.done ? 'done' : ''}"><td><span class="box ${x.done ? 'on' : ''}"></span></td><td class="pos">${esc(x.no)}</td><td>${esc(x.size)}</td><td>${esc(x.move)}</td><td>${esc(x.lens)}</td><td>${esc(x.desc)}${(x.takes || []).length ? `<span class="small">Takes: ${x.takes.map(t => esc(t.n) + (t.good ? ' (circled)' : '')).join(', ')}</span>` : ''}</td><td class="r-num">${esc(x.est)}</td></tr></tbody>`).join('')}</table></section>`; }).join('') || '<p class="tbc">No shots planned yet.</p>'}`);
};

/* schedule */
DOCS.schedule = () => doc(`${head('Shooting Schedule', `<b>${plural(S.days.length, 'day')}</b>${today()}`, keyMeta())}
  ${S.days.map((d, i) => { const st = dayStats(d), loc = S.locations.find(l => l.id === d.locationId); return `<section class="sh-grp"><h3><span>Day ${i + 1}${d.date ? ' · ' + fmtDate(d.date) : ''} · Call ${esc(d.call || 'TBC')}${loc ? ' · ' + esc(loc.name) : ''}</span><span>${fmtPages(st.pages)} pg · ${plural(st.shots, 'shot')}</span></h3>
    <table>${colg([8, 46, 10, 9, 27])}${th(['Sc.', 'Set', 'Time', 'Pages', 'Cast'])}
    ${st.sc.map(s => `<tbody><tr><td class="pos">${esc(s.no)}</td><td>${esc(s.ie)}. ${esc((s.set || '').toUpperCase())}${s.synopsis ? `<span class="small">${esc(s.synopsis)}</span>` : ''}</td><td>${esc(s.tod)}</td><td class="r-num">${fmtPages(eighths(s.pages))}</td><td class="sub">${esc(castNames(s).join(', '))}</td></tr></tbody>`).join('') || '<tbody><tr><td colspan="5" class="tbc">No scenes yet</td></tr></tbody>'}</table>${d.notes ? `<div class="sh-note"><b>Notes</b>${esc(d.notes)}</div>` : ''}</section>`; }).join('') || '<p class="tbc">No shoot days yet.</p>'}`);

/* call sheet */
DOCS.callsheet = id => {
  const d = S.days.find(x => x.id === id); if (!d) return '';
  const i = S.days.indexOf(d), st = dayStats(d), loc = S.locations.find(l => l.id === d.locationId) || {};
  const castIds = [...new Set(st.sc.flatMap(s => s.castIds || []))].map(c => S.cast.find(x => x.id === c)).filter(Boolean);
  const key = ['Director', 'Producer', '1st Assistant Director', 'Production Manager / Line Producer', 'Director of Photography', 'Production Sound Mixer', 'Unit Medic / First Aid']
    .flatMap(r => peopleFor(new RegExp('^' + r.replace(/[/()]/g, m => '\\' + m) + '$', 'i')).map(p => [r, p]));
  return `<div class="sheet doc">
    <div class="sh-head"><div><div class="sh-eyebrow">Call Sheet · Day ${i + 1} of ${S.days.length}</div><h1>${esc(S.meta.title || 'Untitled film')}</h1><div class="sh-co">${d.date ? fmtDate(d.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Date TBC'}</div></div>
      <div class="sh-right">Crew call<span class="big">${esc(d.call || 'TBC')}</span>Shooting call ${esc(d.shootCall || 'TBC')}</div></div>
    <dl class="sh-meta">
      <div><dt>Location</dt><dd>${esc(loc.name || 'TBC')}${loc.address ? '\n' + esc(loc.address) : ''}</dd></div>
      <div><dt>Location contact</dt><dd>${esc([loc.contact, loc.phone].filter(Boolean).join(', ') || '—')}</dd></div>
      <div><dt>Parking / base</dt><dd>${esc(d.parking || loc.parking || '—')}</dd></div>
      <div><dt>Nearest hospital</dt><dd>${esc(d.hospital || loc.hospital || '—')}</dd></div>
      <div><dt>Est. wrap</dt><dd>${esc(d.wrap || 'TBC')}</dd></div>
      <div><dt>Weather</dt><dd>${esc(d.weather || '—')}</dd></div>
      <div><dt>Sunrise / sunset</dt><dd>${esc([d.sunrise, d.sunset].filter(Boolean).join(' / ') || '—')}</dd></div>
      <div><dt>Today</dt><dd>${plural(st.sc.length, 'scene')} · ${fmtPages(st.pages)} pg</dd></div>
    </dl>
    <h2 class="sh-sec">Scenes</h2>
    <table>${colg([8, 44, 10, 9, 29])}${th(['Sc.', 'Set / description', 'Time', 'Pages', 'Cast'])}
    ${st.sc.map(s => `<tbody><tr><td class="pos">${esc(s.no)}</td><td><b>${esc(s.ie)}. ${esc((s.set || '').toUpperCase())}</b>${s.synopsis ? `<span class="small">${esc(s.synopsis)}</span>` : ''}</td><td>${esc(s.tod)}</td><td class="r-num">${fmtPages(eighths(s.pages))}</td><td class="sub">${esc(castNames(s).join(', '))}</td></tr></tbody>`).join('') || '<tbody><tr><td colspan="5" class="tbc">No scenes scheduled</td></tr></tbody>'}</table>
    ${castIds.length ? `<h2 class="sh-sec">Cast</h2><table>${colg([28, 30, 14, 28])}${th(['Character', 'Cast', 'Call', 'Phone'])}
      ${castIds.map(c => { const ppl = c.people.map(person).filter(Boolean); return `<tbody><tr><td class="pos">${esc(c.character || 'Unnamed')}</td><td>${esc(ppl.map(p => p.name).join(', ') || 'TBC')}</td><td class="pos">${esc((d.castCalls || {})[c.id] || d.call || '')}</td><td class="sub">${esc(ppl.map(p => p.phone).filter(Boolean).join(', '))}</td></tr></tbody>`; }).join('')}</table>` : ''}
    ${key.length ? `<h2 class="sh-sec">Key crew</h2><table>${colg([36, 34, 30])}${th(['Position', 'Name', 'Phone'])}${key.map(([r, p]) => `<tbody><tr><td class="pos">${esc(r)}</td><td>${esc(p.name)}</td><td class="sub">${esc(p.phone)}</td></tr></tbody>`).join('')}</table>` : ''}
    ${d.notes ? `<div class="sh-note"><b>Notes</b>${esc(d.notes)}</div>` : ''}
    ${foot()}</div>`;
};
DOCS.callsheetsAll = () => S.days.map(d => DOCS.callsheet(d.id)).join('');

/* equipment checklist with photos and GST total */
DOCS.equipment = () => {
  const t = equipTotals();
  return doc(`${head('Equipment List', `<b>${money(t.total)}</b>incl. GST · ${plural(S.equipment.length, 'item')}`)}
    ${S.equipCats.map(c => { const ct = catTotals(c); return `<section class="sh-grp"><h3><span>${esc(c.name || 'Category')}</span><span>${money(ct.total)}</span></h3>
      <table>${colg([5, 8, 49, 7, 10, 21])}${th(['', '', 'Item', 'Qty', 'Source', 'Notes'])}
      ${ct.items.map(e => `<tbody><tr><td><span class="box ${e.packed ? 'on' : ''}"></span></td><td>${e.photo ? `<img class="ph" data-img="${e.photo}" alt="">` : e.img ? `<img class="ph" src="${esc(e.img)}" alt="">` : ''}</td><td class="pos">${esc(e.name)}${n(e.cost) ? `<span class="small">${money(n(e.cost))} each ex GST</span>` : ''}</td><td class="r-num">${esc(e.qty)}</td><td>${esc(e.source)}</td><td class="sub">${esc([e.vendor, e.serial, e.notes].filter(Boolean).join(' · '))}</td></tr></tbody>`).join('') || '<tbody><tr><td colspan="6" class="tbc">No items</td></tr></tbody>'}</table></section>`; }).join('')}
    <div class="sh-total"><div><small>Subtotal ex GST</small><b>${money(t.ex)}</b></div><div><small>GST</small><b>${money(t.gst)}</b></div><div class="g"><small>Total incl. GST</small><b>${money(t.total)}</b></div></div>`);
};

DOCS.locations = () => doc(`${head('Locations', `<b>${plural(S.locations.length, 'location')}</b>${today()}`)}
  <table style="margin-top:14px">${colg([20, 26, 18, 11, 25])}${th(['Location', 'Address', 'Contact', 'Status', 'Notes'])}
  ${S.locations.map(l => `<tbody><tr><td class="pos">${esc(l.name)}${l.fee ? `<span class="small">${esc(l.fee)}</span>` : ''}</td><td class="sub">${esc(l.address)}</td><td>${esc(l.contact)}<span class="small">${esc(l.phone)}</span></td><td>${esc(l.status)}</td><td class="sub">${esc([l.parking && 'Parking: ' + l.parking, l.power && 'Power: ' + l.power, l.hospital && 'Hospital: ' + l.hospital, l.notes].filter(Boolean).join(' · '))}</td></tr></tbody>`).join('')}</table>`);

DOCS.props = () => doc(`${head('Props &amp; Wardrobe', `<b>${plural(S.props.length, 'item')}</b>${today()}`)}
  ${PROP_KINDS.map(k => { const l = S.props.filter(p => p.kind === k); return l.length ? `<section class="sh-grp"><h3><span>${k}</span><span>${l.length}</span></h3><table>${colg([5, 30, 17, 13, 12, 23])}${th(['', 'Item', 'Character', 'Scenes', 'Status', 'Source'])}
    ${l.map(p => `<tbody><tr><td><span class="box ${['Ready', 'On set', 'Returned'].includes(p.status) ? 'on' : ''}"></span></td><td class="pos">${esc(p.name)}</td><td>${esc(p.character)}</td><td>${esc(p.scenes)}</td><td>${esc(p.status)}</td><td class="sub">${esc(p.source)}</td></tr></tbody>`).join('')}</table></section>` : ''; }).join('') || '<p class="tbc">Nothing listed yet.</p>'}`);

DOCS.budget = () => {
  const t = budgetTotals();
  return doc(`${head('Budget', `<b>${money(t.est)}</b>estimated`)}
    ${BUDGET_CATS.map(cat => { const l = S.budget.filter(x => x.cat === cat), isEq = cat === 'Equipment'; if (!l.length && !isEq) return '';
      const est = l.reduce((a, x) => a + n(x.est), 0) + (isEq ? t.eq : 0), act = l.reduce((a, x) => a + n(x.actual), 0);
      return `<section class="sh-grp"><h3><span>${cat}</span><span>${money(est)}</span></h3><table>${colg([44, 16, 16, 24])}${th(['Line item', 'Estimate', 'Actual', 'Notes'])}
      ${isEq ? `<tbody><tr><td class="pos">Equipment list, incl. GST</td><td class="r-num">${money(t.eq)}</td><td></td><td class="sub">From equipment list</td></tr></tbody>` : ''}
      ${l.map(x => `<tbody><tr><td class="pos">${esc(x.item)}${x.paid ? '<span class="small">Paid</span>' : ''}</td><td class="r-num">${n(x.est) ? money(n(x.est)) : ''}</td><td class="r-num">${n(x.actual) ? money(n(x.actual)) : ''}</td><td class="sub">${esc(x.notes)}</td></tr></tbody>`).join('')}
      ${act ? `<tfoot><tr><td>Spent</td><td></td><td class="r-num">${money(act)}</td><td></td></tr></tfoot>` : ''}</table></section>`; }).join('')}
    <div class="sh-total"><div><small>Estimated</small><b>${money(t.est)}</b></div><div><small>Spent</small><b>${money(t.actual)}</b></div><div class="g"><small>Remaining</small><b>${money(t.left)}</b></div></div>`);
};

DOCS.tasks = () => doc(`${head('Production Tasks', `<b>${plural(S.tasks.filter(t => !t.done).length, 'open task')}</b>${today()}`)}
  ${PHASES.map(ph => { const l = S.tasks.filter(t => t.phase === ph); return l.length ? `<section class="sh-grp"><h3><span>${ph}</span><span>${l.filter(t => t.done).length}/${l.length}</span></h3><table>${colg([5, 57, 20, 18])}${th(['', 'Task', 'Owner', 'Due'])}
    ${l.map(t => `<tbody><tr class="${t.done ? 'done' : ''}"><td><span class="box ${t.done ? 'on' : ''}"></span></td><td>${esc(t.title)}</td><td>${esc(t.owner)}</td><td>${t.due ? fmtDate(t.due, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</td></tr></tbody>`).join('')}</table></section>` : ''; }).join('')}`);

A['print-doc'] = b => { const f = DOCS[b.dataset.doc]; if (f) printHTML(f(b.dataset.arg)); return false; };

/* ---------- Print centre ---------- */
const PRINTABLE = [
  ['crewlist', 'Crew & cast list'], ['scenes', 'Scene breakdown'], ['shotlist', 'Shot list'], ['schedule', 'Shooting schedule'],
  ['callsheetsAll', 'Call sheets, all days'], ['equipment', 'Equipment list'], ['locations', 'Locations'], ['props', 'Props & wardrobe'], ['budget', 'Budget'], ['tasks', 'Tasks'],
];
A['pc-toggle'] = b => { const k = b.dataset.doc, a = S.opts.printDocs || ['crewlist']; S.opts.printDocs = a.includes(k) ? a.filter(x => x !== k) : PRINTABLE.map(p => p[0]).filter(x => x === k || a.includes(x)); };
V.print = {
  title: 'Print', icon: 'print',
  render() {
    const pick = S.opts.printDocs || ['crewlist'];
    const sw = (k, lab) => `<label class="sw"><input type="checkbox" data-opt="${k}" ${S.opts[k] ? 'checked' : ''}><span class="t"></span>${lab}</label>`;
    return `${hero('Print', 'Print centre.', 'Pick the documents, check the preview, then print or save as PDF from your browser. Each document starts on a new A4 page.', btn('Print selected', 'pc-print', '', 'print'))}
    <div class="fchips" style="margin-bottom:14px">${PRINTABLE.map(([k, l]) => fchip(pick.includes(k), l, 'pc-toggle', `data-doc="${k}"`)).join('')}</div>
    <div class="pv-bar">${sw('contacts', 'Phone and email on crew list')}${sw('hideEmpty', 'Hide open positions')}
      <input class="field" data-meta="notes" value="${esc(S.meta.notes)}" placeholder="Footer note" aria-label="Footer note" style="flex:1;min-width:200px"></div>
    <div class="paper-wrap"><div class="paper">${pick.length ? V.print.doc() : '<p class="tbc" style="color:#999">Pick at least one document.</p>'}</div></div>`;
  },
  doc: () => (S.opts.printDocs || ['crewlist']).map(k => DOCS[k] ? DOCS[k]() : '').join(''),
};
A['pc-print'] = () => { printHTML(V.print.doc()); return false; };

/* ---------- Archive ---------- */
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
A['arch-filter'] = b => { S.opts.archF = b.dataset.f; };
A.restore = b => { restoreTrash(b.closest('[data-tid]').dataset.tid); return false; };
A.purge = b => {
  const tid = b.closest('[data-tid]').dataset.tid, t = S.trash.find(x => x.id === tid); if (!t) return false;
  openDlg(`<h3>Delete “${esc(t.label)}” for good?</h3><div class="sub">This cannot be undone. ${t.data.items && t.data.items.length ? `Its ${plural(t.data.items.length, 'item')} will be deleted too.` : ''}</div>
    <div class="dlg-foot"><button class="btn ghost press" data-act="close-dlg">Keep it</button><button class="btn danger press" data-act="purge-yes" data-tid="${tid}">Delete forever</button></div>`);
  return false;
};
A['purge-yes'] = b => { purgeTrash(b.dataset.tid); closeDlg(); toast('Deleted for good'); return false; };
A['purge-all'] = () => {
  openDlg(`<h3>Empty the archive?</h3><div class="sub">All ${plural(S.trash.length, 'archived thing')} will be deleted for good. This cannot be undone.</div>
    <div class="dlg-foot"><button class="btn ghost press" data-act="close-dlg">Keep them</button><button class="btn danger press" data-act="purge-all-yes">Empty archive</button></div>`);
  return false;
};
A['purge-all-yes'] = () => { [...S.trash].forEach(t => purgeTrash(t.id)); closeDlg(); toast('Archive emptied'); return false; };
V.archive = {
  title: 'Archive', icon: 'archive',
  badge: () => S.trash.length || '',
  render() {
    const f = S.opts.archF || 'all', types = [...new Set(S.trash.map(t => t.c))];
    const list = S.trash.filter(t => f === 'all' || t.c === f);
    return `${hero('Archive', `${plural(S.trash.length, 'removed thing')}.`, 'Anything you remove lands here: equipment, categories, crew, scenes, shots, files. Restore it to put it back where it was.', S.trash.length ? `<button class="btn ghost press" data-act="purge-all">${icon('trash')}Empty archive</button>` : '')}
    ${types.length > 1 ? `<div class="fchips" style="margin-bottom:14px">${fchip(f === 'all', 'All', 'arch-filter', 'data-f="all"', S.trash.length)}${types.map(c => fchip(f === c, TYPE[c] || c, 'arch-filter', `data-f="${c}"`, S.trash.filter(t => t.c === c).length)).join('')}</div>` : ''}
    <section class="card">
      ${list.length ? '' : empty('Nothing archived', 'Removed items will show up here.')}
      ${list.map(t => `<div class="r" style="--cols:110px 1fr 120px auto" data-tid="${t.id}">
        <span class="tag ${t.c === 'equipCats' ? 'acc' : ''}">${esc(TYPE[t.c] || t.c)}</span>
        <span class="w-full"><b style="font-weight:600">${esc(t.label)}</b>${t.data.items ? `<span class="hint"> · with ${plural(t.data.items.length, 'item')}${t.data.rec.quoted ? `, quoted ${money(n(t.data.rec.quoted))}` : ''}</span>` : ''}${t.data.catName ? `<span class="hint"> · from ${esc(t.data.catName)}</span>` : ''}</span>
        <span class="hint">${ago(t.at)}</span>
        <div class="row-acts"><button class="btn ghost press" data-act="restore" style="height:34px">${icon('upload')}Restore</button><button class="ib sm danger press" data-act="purge" title="Delete forever">${icon('x')}</button></div>
      </div>`).join('')}
    </section>`;
  },
};


