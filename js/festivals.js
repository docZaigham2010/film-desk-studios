'use strict';
/* ============ Festivals: a calendar of the festivals worth submitting to, eligibility for your film, deadlines, fees and a submission tracker ============ */
SEEDS.push(s => { s.subs = []; s.festEdits = {}; s.festCustom = []; s.festProfile = {}; });
PATCHES.push(s => { s.subs = s.subs || []; s.festEdits = s.festEdits || {}; s.festCustom = s.festCustom || []; s.festProfile = s.festProfile || {}; });
Object.assign(TYPE, { subs: 'Submission', festCustom: 'Festival' });

function festAll() { return FESTS.map(f => S.festEdits[f.id] ? { ...f, ...S.festEdits[f.id], edited: true } : f).concat((S.festCustom || []).map(f => ({ tier: 4, cats: [], flags: [], prem: 'N', ...f, custom: true }))); }
const festById = id => festAll().find(f => f.id === id);

/* ---------- eligibility for your film ---------- */
const prof = () => Object.assign({ type: 'S', runtime: '', country: 'IN', screened: [], student: false, first: false, completed: '', doc: false, anim: false }, S.festProfile || {});
function eligible(f) { return eligibleFor(f, prof()); }

/* ---------- page ---------- */
const SUB_ST = ['Shortlist', 'Preparing', 'Submitted', 'Accepted', 'Rejected', 'Withdrawn', 'Screened'];
const SUB_CLS = { Accepted: 'ok', Screened: 'ok', Rejected: 'none', Withdrawn: 'none', Submitted: 'acc' };
const fO = () => Object.assign({ tab: 'browse', q: '', cat: '', region: '', tier: '', prem: '', fee: '', when: '', flag: '', elig: true, sort: 'deadline', mine: false }, S.opts.fest || {});
const subOf = id => S.subs.find(s => s.festId === id);
function festList() {
  const o = fO(), q = o.q.trim().toLowerCase(), k = prof().type;
  const by = { deadline: (a, b) => (a.c && a.c.next ? a.c.next.date : 9e15) - (b.c && b.c.next ? b.c.next.date : 9e15), tier: (a, b) => a.f.tier - b.f.tier || by.deadline(a, b), fest: (a, b) => (a.c && a.c.fest || 9e15) - (b.c && b.c.fest || 9e15), name: (a, b) => a.f.name.localeCompare(b.f.name) };
  return festAll().map(f => ({ f, c: festCycle(f), e: eligible(f) })).filter(({ f, c, e }) => {
    if (q && !`${f.name} ${f.city} ${COUNTRY[f.cc] || ''}`.toLowerCase().includes(q)) return false;
    if (o.cat && !f.cats.includes(o.cat)) return false;
    if (o.region && !regionOf(f.cc).includes(o.region) && f.cc !== o.region) return false;
    if (o.tier && f.tier > +o.tier) return false;
    if (o.prem === 'open' && f.prem === 'W') return false;
    if (o.prem === 'none' && f.prem !== 'N') return false;
    const fee = feeNum(feeFor(f, k));
    if (o.fee === 'free' && fee !== 0) return false;
    if (o.fee === '30' && !(fee != null && fee <= 30)) return false;
    if (o.fee === '60' && !(fee != null && fee <= 60)) return false;
    if (o.when === 'open' && !(c && c.isOpen && c.next)) return false;
    if (o.when === '30' && !(c && c.next && c.next.days <= 30 && c.isOpen)) return false;
    if (o.when === '90' && !(c && c.next && c.next.days <= 90)) return false;
    if (o.flag === 'OQ' && !f.flags.some(x => /^OQ/.test(x))) return false;
    if (o.flag && o.flag !== 'OQ' && !f.flags.includes(o.flag)) return false;
    if (o.elig && !e.ok) return false;
    return true;
  }).sort(by[o.sort] || by.deadline);
}
/* ---------- free plan: the first 10 festivals; Pro and Studio see every one ---------- */
const FEST_FREE = 10;
const festPaid = () => typeof Auth !== 'undefined' && !!(Auth.plan && /^(pro|studio)$/.test(Auth.plan.plan));
const _festListAll = festList;
let festHidden = 0;
festList = function () { const all = _festListAll(); if (festPaid()) { festHidden = 0; return all; } festHidden = Math.max(0, all.length - FEST_FREE); return all.slice(0, FEST_FREE); };
const festLock = () => festHidden ? `<div class="fe-lock"><span class="fe-lock-ic">${icon('lock')}</span><div><b>${festHidden} more festival${festHidden === 1 ? '' : 's'} fit your film</b><span>The free plan shows the first ${FEST_FREE}. Pro and Studio show every festival, with reminders before each deadline.</span></div><button class="btn press" data-act="fest-unlock" data-ro="ok">See plans <span class="dot">${icon('right')}</span></button></div>` : '';
const _festBrowse0 = festBrowse, _festCal0 = festCal;
festBrowse = (l, o) => _festBrowse0(l, o) + festLock();
festCal = (l, o) => _festCal0(l, o) + festLock();
A['fest-unlock'] = () => { S.opts.accTab = 'account'; go('access'); return false; };
RO_OK.add('fest-unlock');
setTimeout(() => { if (route === 'festivals') render(); }, 2500); // the plan arrives a moment after the page

V.festivals = {
  title: 'Festivals', icon: 'star',
  badge: () => S.subs.filter(s => ['Shortlist', 'Preparing'].includes(s.status)).map(s => festById(s.festId)).filter(f => { const c = f && festCycle(f); return c && c.next && c.isOpen && c.next.days <= 14; }).length || '',
  render() {
    const o = fO(), list = festList(), all = festAll();
    const tabs = [['browse', 'Find festivals'], ['cal', 'Calendar'], ['track', `My submissions${S.subs.length ? ' · ' + S.subs.length : ''}`], ['film', 'My film']];
    const spent = S.subs.filter(s => s.paid).reduce((a, s) => a + n(s.fee), 0), acc = S.subs.filter(s => ['Accepted', 'Screened'].includes(s.status)).length, dec = S.subs.filter(s => ['Accepted', 'Screened', 'Rejected'].includes(s.status)).length;
    const profSet = S.festProfile && S.festProfile.type;
    return `${hero('Festivals', `${all.length} festivals, ${list.length} ${o.elig ? 'open to your film' : 'shown'}.`, `Every deadline, fee and premiere rule in one place. ${S.subs.length ? `Tracking ${S.subs.length}: ${acc} accepted of ${dec} decided, $${spent} spent on fees.` : 'Tell it about your film, then shortlist and track.'}`, gbtn('Add a festival', 'fest-add', '', 'plus'))}
    <div class="seg-row">${segBar('fest-tab', o.tab, tabs)}</div>
    <p class="fe-note">${icon('clock')}<span>Dates and fees follow each festival's usual pattern and shift a little every year. Confirm on the official page before you pay, then correct the festival here so the whole team sees the real date.</span></p>
    ${!profSet && o.tab !== 'film' ? `<div class="next"><span class="nx-l"><span class="eyebrow"><i></i>Start here</span><b>Tell it about your film.</b><span class="mut">Short or feature, where it has screened, student or first film. Then every list shows only what you can enter.</span></span><button class="btn press" data-act="fest-tab" data-v="film">Set up my film <span class="dot">${icon('right')}</span></button></div>` : ''}
    ${o.tab === 'browse' ? festBrowse(list, o) : o.tab === 'cal' ? festCal(list, o) : o.tab === 'track' ? festTrack() : festFilm(prof())}`;
  },
  after() {
    const q = $('#feQ'); if (q) q.addEventListener('input', () => { const o = fO(); o.q = q.value; S.opts.fest = o; clearTimeout(q._t); q._t = setTimeout(() => { save(); const pos = q.selectionStart; render(); const q2 = $('#feQ'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } }, 250); });
    $$('[data-fe]').forEach(s => s.addEventListener('change', () => { const o = fO(); o[s.dataset.fe] = s.type === 'checkbox' ? s.checked : s.value; S.opts.fest = o; S.opts.festMore = 60; save(); render(); }));
    $$('[data-fp]').forEach(s => s.addEventListener('change', () => { const p = S.festProfile = S.festProfile || {}; p[s.dataset.fp] = s.type === 'checkbox' ? s.checked : s.value; if (!p.type) p.type = 'S'; save(true); render(); }));
    const add = $('#fpAdd'); if (add) add.addEventListener('change', () => { if (!add.value) return; const p = S.festProfile = S.festProfile || {}; p.screened = [...new Set([...(p.screened || []), add.value])]; if (!p.type) p.type = 'S'; save(true); render(); });
    if (S.opts.festOpen) { const id = S.opts.festOpen; S.opts.festOpen = ''; setTimeout(() => festDlg(id), 50); }
  },
};
A['fest-tab'] = b => { const o = fO(); o.tab = b.dataset.v; S.opts.fest = o; };
function festFilters(o) {
  const opt = (k, list, cur) => `<select class="sel" data-fe="${k}" data-ro="ok" aria-label="${k}">${list.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="fe-filt" data-ro="ok"><div class="fe-search">${icon('search')}<input id="feQ" value="${esc(o.q)}" placeholder="Search festivals, cities, countries" autocomplete="off"></div>
    ${opt('cat', [['', 'Every category'], ...CATS], o.cat)}${opt('region', [['', 'Anywhere'], ...Object.keys(REGION).map(r => [r, r]), ...Object.entries(COUNTRY).sort((a, b) => a[1].localeCompare(b[1]))], o.region)}
    ${opt('tier', [['', 'Any level'], ['1', 'Top tier only'], ['2', 'Major and up'], ['3', 'Strong and up']], o.tier)}${opt('when', [['', 'Any deadline'], ['open', 'Open now'], ['30', 'Closing in 30 days'], ['90', 'Due in 90 days']], o.when)}
    ${opt('fee', [['', 'Any fee'], ['free', 'Free to enter'], ['30', 'Up to $30'], ['60', 'Up to $60']], o.fee)}${opt('prem', [['', 'Any premiere rule'], ['open', 'No world premiere needed'], ['none', 'No premiere rule at all']], o.prem)}
    ${opt('flag', [['', 'Any focus'], ['OQ', 'Oscar qualifying'], ['BAFTA', 'BAFTA qualifying'], ['A', 'FIAPF competitive'], ['IN', 'India focus'], ['SA', 'South Asian films'], ['FIRST', 'First features'], ['STU', 'Students'], ['LGBT', 'LGBTQ+'], ['WMN', 'Women filmmakers'], ['GENRE', 'Genre'], ['KIDS', 'Kids']], o.flag)}
    ${opt('sort', [['deadline', 'Next deadline first'], ['tier', 'Most prestigious first'], ['fest', 'Festival date'], ['name', 'A to Z']], o.sort)}
    <label class="fe-elig"><input type="checkbox" data-fe="elig" ${o.elig ? 'checked' : ''}><span>Only ones my film can enter</span></label></div>`;
}
function festCard({ f, c, e }) {
  const s = subOf(f.id), k = prof().type, nx = c && c.next, urgent = nx && c.isOpen && nx.days <= 14;
  const tags = [...new Set(f.flags.filter(x => FLAG_SHORT[x]).map(x => FLAG_SHORT[x]))];
  return `<div class="fe-card ${s ? 'tracked' : ''}" data-act="fest-open" data-id="${f.id}" role="button" tabindex="0">
    <div class="fe-top"><span class="fe-tier t${f.tier}">${TIERS[f.tier]}</span>${s ? `<span class="pill ${SUB_CLS[s.status] || 'acc'}">${s.status}</span>` : ''}</div>
    <b class="fe-name">${esc(f.name)}</b><span class="fe-where">${icon('pin')}${esc(f.city || '')}${f.cc ? ', ' + esc(COUNTRY[f.cc] || f.cc) : ''}${c && c.fest ? ` · ${fmtD(c.fest)}` : ''}</span>
    <div class="fe-dl ${urgent ? 'urgent' : ''}">${nx ? (c.isOpen ? `<span>${nx.stage} deadline</span><b>${fmtD(nx.date)}</b><i>${nx.days === 0 ? 'today' : plural(nx.days, 'day')}</i>` : `<span>Opens</span><b>${fmtD(c.open)}</b><i>in ${dayDiff(T0(), c.open)} days</i>`) : '<span>No dates yet</span>'}</div>
    <div class="fe-meta"><span>${feeTxt(feeFor(f, k))}</span><span>${PREM[f.prem]}</span></div>
    <div class="fe-tags">${f.cats.map(x => `<span>${(CATS.find(y => y[0] === x) || [, x])[1]}</span>`).join('')}${tags.map(t => `<span class="fl">${t}</span>`).join('')}</div>
    ${!e.ok ? `<div class="fe-no">${esc(e.why[0])}</div>` : ''}</div>`;
}
function festBrowse(list, o) {
  const more = S.opts.festMore || 60;
  return `${festFilters(o)}${list.length ? `<div class="fe-grid">${list.slice(0, more).map(festCard).join('')}</div>${list.length > more ? `<button class="add-block press" data-act="fest-more" data-ro="ok">Show ${Math.min(60, list.length - more)} more</button>` : ''}` : `<div class="card">${empty('No festival matches', 'Loosen a filter, or untick "Only ones my film can enter" to see why the others are closed to you.')}</div>`}`;
}
A['fest-more'] = () => { S.opts.festMore = (S.opts.festMore || 60) + 60; };
A['fest-open'] = b => { festDlg(b.dataset.id); return false; };

/* ---------- calendar: deadlines and festival dates month by month ---------- */
function festCal(list, o) {
  const t0 = T0(), m0 = new Date(t0.getFullYear(), t0.getMonth(), 1), months = [...Array(12)].map((_, i) => new Date(t0.getFullYear(), t0.getMonth() + i, 1)), ev = months.map(() => []);
  list.forEach(({ f, c }) => { if (!c) return; const add = (d, kind, lbl) => { if (!d || d < m0) return; const i = (d.getFullYear() - t0.getFullYear()) * 12 + d.getMonth() - t0.getMonth(); if (i >= 0 && i < 12) ev[i].push({ d, kind, lbl, f }); }; add(c.open, 'open', 'Opens'); add(c.early, 'early', 'Early'); add(c.reg, 'reg', 'Regular'); add(c.late, 'late', f.late ? 'Late' : 'Final'); add(c.fest, 'fest', 'Festival'); });
  return `${festFilters(o)}<div class="fe-legend"><span><i class="k-open"></i>Opens</span><span><i class="k-early"></i>Early deadline</span><span><i class="k-reg"></i>Regular</span><span><i class="k-late"></i>Last chance</span><span><i class="k-fest"></i>Festival</span><label class="fe-elig"><input type="checkbox" data-fe="mine" ${o.mine ? 'checked' : ''}><span>Only my shortlist</span></label></div>
    <div class="fe-cal">${months.map((m, i) => { const xs = ev[i].filter(x => !o.mine || subOf(x.f.id)).sort((a, b) => a.d - b.d); return `<div class="fe-mo ${i === 0 ? 'now' : ''}"><div class="fe-mh"><b>${m.toLocaleDateString('en-GB', { month: 'long' })}</b><span>${m.getFullYear()}</span><span class="hint">${xs.filter(x => !['fest', 'open'].includes(x.kind)).length} deadlines</span></div>
      ${xs.slice(0, 40).map(x => `<button class="fe-ev k-${x.kind} ${subOf(x.f.id) ? 'mine' : ''} ${x.d < t0 ? 'past' : ''}" data-act="fest-open" data-id="${x.f.id}"><b>${x.d.getDate()}</b><span>${esc(x.f.name)}</span><i>${x.lbl}</i></button>`).join('') || '<p class="hint">Nothing this month.</p>'}${xs.length > 40 ? `<p class="hint">and ${xs.length - 40} more</p>` : ''}</div>`; }).join('')}</div>`;
}

/* ---------- festival detail ---------- */
function festDlg(id) {
  const draw = () => {
    const f = festById(id); if (!f) return closeDlg();
    const c = festCycle(f), e = eligible(f), s = subOf(id), t0 = T0();
    const rows = c ? [['Submissions open', c.open], ['Early deadline', c.early], ['Regular deadline', c.reg], [f.late ? 'Late deadline' : 'Final deadline', c.late], ['Decisions (about)', c.notify], ['Festival starts', c.fest]].filter(r => r[1]) : [];
    const ffq = `https://filmfreeway.com/festivals?q=${encodeURIComponent(f.name.replace(/\(.*\)/, '').trim())}`;
    openDlg(`<h3>${esc(f.name)}</h3><div class="sub">${esc(f.city || '')}${f.cc ? ', ' + esc(COUNTRY[f.cc] || f.cc) : ''} · ${TIERS[f.tier]}${f.flags.includes('BI') ? ' · every two years' : ''}${f.edited ? ' · corrected by your team' : ''}${f.custom ? ' · added by your team' : ''}</div>
      <div class="fe-verdict ${e.ok ? 'ok' : 'no'}">${icon(e.ok ? 'check' : 'x')}<div><b>${e.ok ? 'Your film can enter' : 'Your film cannot enter'}</b>${[...e.why, ...e.warn].map(x => `<span>${esc(x)}</span>`).join('')}</div></div>
      <div class="fe-tl">${rows.map(([l, d]) => `<div class="${d < t0 ? 'past' : ''} ${c.next && +d === +c.next.date ? 'nx' : ''}"><i></i><span>${l}</span><b>${fmtD(d, true)}</b><em>${d < t0 ? 'passed' : dayDiff(t0, d) === 0 ? 'today' : plural(dayDiff(t0, d), 'day')}</em></div>`).join('')}</div>
      <div class="sv-kv" style="margin:12px 0">${[['Short fee', feeTxt(f.feeS)], ['Feature fee', feeTxt(f.feeF)], ['Premiere', PREM[f.prem] || ''], ['Takes', f.cats.map(x => (CATS.find(y => y[0] === x) || [, x])[1]).join(', ')], ...f.flags.map(x => ['Note', FLAGS[x] || x])].map(([a, b]) => `<span>${a}</span><b>${esc(b)}</b>`).join('')}</div>
      <div class="map-acts">${f.url && f.url !== 'https://' ? `<a class="btn ghost press" href="${esc(f.url)}" target="_blank" rel="noopener">${icon(f.search ? 'search' : 'open')}${f.search ? 'Find their site' : 'Official site'}</a>` : ''}<a class="btn ghost press" href="${ffq}" target="_blank" rel="noopener">${icon('search')}FilmFreeway</a><button class="btn ghost press" data-act="fest-edit" data-id="${id}">${icon('pen')}Correct the dates</button>
        ${s ? `<button class="btn ghost press" data-act="fest-tab-go" data-v="track">${icon('list')}In my submissions: ${s.status}</button>` : `<button class="btn press" data-act="fest-track" data-id="${id}">Add to my shortlist <span class="dot">${icon('plus')}</span></button>`}</div>`, { wide: true, rerender: draw });
  };
  draw();
}
A['fest-track'] = b => { const f = festById(b.dataset.id), c = festCycle(f), k = prof().type; if (!subOf(f.id)) S.subs.push({ id: uid(), festId: f.id, status: 'Shortlist', stage: c && c.next ? c.next.stage : '', fee: feeNum(feeFor(f, k)) || '', paid: false, submittedOn: '', notifyOn: c && c.notify ? isoLocal(c.notify) : '', notes: '' }); toast(`${f.name} is on your shortlist`); };
const isoLocal = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
A['fest-tab-go'] = b => { const o = fO(); o.tab = b.dataset.v; S.opts.fest = o; closeDlg(); return false; };
A['fest-edit'] = b => {
  const f = festById(b.dataset.id);
  const fld = (k, l, ph) => `<div class="mf"><label>${l}</label><input data-fx="${k}" value="${esc(k === 'url' ? (f.url || '').replace(/^https:\/\/$/, '') : f[k] || '')}" placeholder="${ph}"></div>`;
  openDlg(`<h3>${esc(f.name)}</h3><div class="sub">Type what the official page says this year. Dates as month-day like 08-25, fees in US dollars like 25 or 25-60.</div>
    <div class="grid2">${f.custom ? `${fld('name', 'Name', 'Festival name')}${fld('city', 'City', 'City')}${fld('cc', 'Country code', 'IN')}<div class="mf"><label>Takes</label><input data-fx="cats" value="${esc(f.cats.join(' '))}" placeholder="F S D A"></div>` : ''}${fld('open', 'Submissions open', '07-15')}${fld('early', 'Early deadline', '08-04')}${fld('reg', 'Regular deadline', '08-25')}${fld('late', 'Late deadline', '09-15')}${fld('fest', 'Festival starts', '01-22')}${fld('feeS', 'Short fee (USD)', '50-95')}${fld('feeF', 'Feature fee (USD)', '85-130')}${fld('url', 'Official page', 'https://')}</div>
    <div class="dlg-foot">${f.edited ? `<button class="link press" data-act="fest-reset" data-id="${f.id}">Go back to the usual dates</button>` : f.custom ? `<button class="link press danger" data-act="fest-rm" data-id="${f.id}">Delete this festival</button>` : '<span></span>'}<div style="display:flex;gap:8px"><button class="btn ghost press" data-act="fest-open-again" data-id="${f.id}">Cancel</button><button class="btn press" data-act="fest-save" data-id="${f.id}">Save</button></div></div>`);
  return false;
};
A['fest-save'] = b => {
  const id = b.dataset.id, vals = {}; let bad = '';
  $$('#dlgBody [data-fx]').forEach(i => { let v = i.value.trim(); const k = i.dataset.fx; if (/^(open|early|reg|late|fest)$/.test(k) && v) { const m = v.match(/^(\d{1,2})[-/.](\d{1,2})$/); if (!m) { bad = k; return; } v = `${pad(+m[1])}-${pad(+m[2])}`; } if (k === 'cats') v = v.split(/[\s,]+/).filter(Boolean); if (k === 'cc') v = v.toUpperCase(); vals[k] = v; });
  if (bad) { toast('Dates go as month-day, like 08-25'); return false; }
  if (vals.url && !/^https?:/.test(vals.url)) vals.url = 'https://' + vals.url;
  const cu = S.festCustom.find(x => x.id === id); if (cu) Object.assign(cu, vals); else S.festEdits[id] = { ...vals, checkedAt: Date.now() };
  save(true); toast('Saved for the whole team'); festDlg(id); return false;
};
A['fest-reset'] = b => { delete S.festEdits[b.dataset.id]; save(true); festDlg(b.dataset.id); return false; };
A['fest-rm'] = b => { S.festCustom = S.festCustom.filter(x => x.id !== b.dataset.id); S.subs = S.subs.filter(s => s.festId !== b.dataset.id); closeDlg(); };
A['fest-open-again'] = b => { festDlg(b.dataset.id); return false; };
A['fest-add'] = () => { const id = 'c-' + uid(); S.festCustom.push({ id, name: 'New festival', city: '', cc: '', tier: 4, cats: ['F', 'S'], prem: 'N', fest: '', open: '', early: '', reg: '', late: '', feeS: '', feeF: '', url: '', flags: [] }); save(true); A['fest-edit']({ dataset: { id } }); return false; };

/* ---------- my submissions ---------- */
function festTrack() {
  if (!S.subs.length) return `<div class="card">${empty('No festivals on your list yet', 'Open any festival and add it to your shortlist. Its deadlines show up here, on the calendar and in your reminders.', `<button class="btn press" data-act="fest-tab" data-v="browse">Find festivals <span class="dot">${icon('right')}</span></button>`)}</div>`;
  const rows = S.subs.map(s => ({ s, f: festById(s.festId) })).filter(x => x.f).map(x => ({ ...x, c: festCycle(x.f) })).sort((a, b) => (a.c && a.c.next ? a.c.next.date : 9e15) - (b.c && b.c.next ? b.c.next.date : 9e15));
  const sum = st => S.subs.filter(s => s.status === st).length, spent = S.subs.filter(s => s.paid).reduce((a, s) => a + n(s.fee), 0), planned = S.subs.filter(s => !s.paid && ['Shortlist', 'Preparing'].includes(s.status)).reduce((a, s) => a + n(s.fee), 0);
  const prem = premiereClash(rows);
  return `<div class="stats">${[['On the list', sum('Shortlist') + sum('Preparing')], ['Submitted', sum('Submitted')], ['Accepted', sum('Accepted') + sum('Screened')], ['Fees paid', '$' + spent], ['Fees to come', '$' + planned]].map(([l, v]) => `<div class="stat"><span class="sl">${l}</span><span class="sv">${v}</span></div>`).join('')}</div>
    ${prem.length ? `<div class="card fe-clash"><div class="card-head"><span class="ttl">Premiere order</span></div>${prem.map(x => `<p>${icon('x')}<span>${esc(x)}</span></p>`).join('')}</div>` : ''}
    <div class="card"><div class="card-head"><span class="ttl">Every submission</span><span class="hint">Sorted by the next deadline</span></div>
    ${rows.map(({ s, f, c }) => { const nx = c && c.next, todo = ['Shortlist', 'Preparing'].includes(s.status); return `<div class="fe-sub" data-c="subs" data-id="${s.id}"><button class="fe-sn press" data-act="fest-open" data-id="${f.id}"><b>${esc(f.name)}</b><span>${esc(f.city || '')} · festival ${c && c.fest ? fmtD(c.fest, true) : '—'}</span></button>
      <div class="fe-sd ${todo && nx && nx.days <= 7 ? 'urgent' : ''}">${todo && nx ? `<b>${fmtD(nx.date)}</b><span>${nx.stage}, ${plural(nx.days, "day")}</span>` : s.status === 'Submitted' && s.notifyOn ? `<b>${fmtD(new Date(s.notifyOn))}</b><span>decision expected</span>` : `<b>${esc(s.status)}</b><span></span>`}</div>
      ${sel('status', s.status, SUB_ST, SUB_CLS[s.status] === 'ok' ? 'ok-sel' : '', 'Status')}
      <div class="fe-sf"><span>$</span><input data-k="fee" value="${esc(s.fee)}" inputmode="decimal" aria-label="Fee"><label class="ck-l">${ck('paid', s.paid, 'Paid')}<span>Paid</span></label></div>
      <label class="fe-dt"><span>Sent</span><input type="date" data-k="submittedOn" value="${esc(s.submittedOn)}"></label><label class="fe-dt"><span>Reply by</span><input type="date" data-k="notifyOn" value="${esc(s.notifyOn)}"></label>
      ${inp('notes', s.notes, 'Category, tracking number, screener password')}
      <button class="ib sm danger press" data-act="del" title="Remove">${icon('x')}</button></div>`; }).join('')}</div>`;
}
function premiereClash(rows) {
  const out = [], shown = rows.filter(r => ['Accepted', 'Screened'].includes(r.s.status) && r.c && r.c.fest).sort((a, b) => a.c.fest - b.c.fest);
  rows.filter(r => ['Shortlist', 'Preparing', 'Submitted', 'Accepted'].includes(r.s.status) && r.c && r.c.fest).forEach(b => shown.forEach(a => { if (a === b || a.c.fest >= b.c.fest) return; if (b.f.prem === 'W') out.push(`${b.f.name} wants a world premiere, but ${a.f.name} shows the film first on ${fmtD(a.c.fest)}.`); else if (b.f.prem === 'I' && a.f.cc !== prof().country) out.push(`${b.f.name} wants an international premiere, but ${a.f.name} comes first.`); else if (b.f.prem === 'C' && a.f.cc === b.f.cc) out.push(`${b.f.name} wants a premiere in ${COUNTRY[b.f.cc]}, and ${a.f.name} shows it there first.`); }));
  const pend = rows.filter(r => r.s.status === 'Submitted' && r.f.prem === 'W');
  if (pend.length && shown.length) out.push(`Still waiting on ${pend.map(r => r.f.name).join(', ')}, which want a world premiere. Screening anywhere first can cost you those.`);
  return [...new Set(out)];
}

/* ---------- my film ---------- */
function festFilm(p) {
  const opts = (k, list) => `<select class="sel" data-fp="${k}" data-ro="ok">${list.map(([v, t]) => `<option value="${v}" ${String(p[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const chk = (k, t) => `<label class="fe-elig"><input type="checkbox" data-fp="${k}" ${p[k] ? 'checked' : ''}><span>${t}</span></label>`;
  const scr = p.screened || [], countries = Object.entries(COUNTRY).sort((a, b) => a[1].localeCompare(b[1]));
  const best = festAll().map(f => ({ f, c: festCycle(f), e: eligible(f) })).filter(x => x.e.ok && x.c && x.c.next && x.c.isOpen).sort((a, b) => a.f.tier - b.f.tier || a.c.next.date - b.c.next.date).slice(0, 8);
  return `<div class="card" data-ro="ok"><div class="card-head"><span class="ttl">About your film</span><span class="hint">Used to check every festival's rules</span></div>
    <div class="grid2"><div class="mf"><label>Length</label>${opts('type', [['S', 'Short (40 minutes or less)'], ['F', 'Feature (over 40 minutes)']])}</div>
      <div class="mf"><label>Runtime in minutes</label><input data-fp="runtime" value="${esc(p.runtime)}" inputmode="numeric" placeholder="18"></div>
      <div class="mf"><label>Made in</label>${opts('country', countries)}</div>
      <div class="mf"><label>Finished on</label><input type="date" data-fp="completed" value="${esc(p.completed)}"></div></div>
    <div class="fe-checks">${chk('doc', 'It is a documentary')}${chk('anim', 'It is animated')}${chk('student', 'Made at a film school')}${chk('first', 'First or second feature')}</div>
    <div class="mf" style="margin-top:12px"><label>Where it has already screened in public</label><div class="tags">${scr.map(c => `<button class="tag on press" data-act="fp-scr" data-cc="${c}">${esc(COUNTRY[c] || c)} ${icon('x')}</button>`).join('') || '<span class="tag none">Nowhere yet, so every premiere is still open</span>'}
      <select class="sel" id="fpAdd" aria-label="Add a country"><option value="">Add a country…</option>${countries.filter(([c]) => !scr.includes(c)).map(([c, nm]) => `<option value="${c}">${nm}</option>`).join('')}</select></div></div></div>
    <div class="card"><div class="card-head"><span class="ttl">Best next moves</span><span class="hint">Open now, your film qualifies, most prestigious first</span></div>
    ${best.map(({ f, c }) => `<button class="lk-i press" data-act="fest-open" data-id="${f.id}">${icon('star')}<b>${esc(f.name)}</b><span>${TIERS[f.tier]} · ${c.next.stage} ${fmtD(c.next.date)} · ${feeTxt(feeFor(f, p.type))}</span>${icon('right')}</button>`).join('') || '<p class="hint">Nothing open right now. The calendar shows what opens next.</p>'}
    <p class="hint" style="margin-top:10px">Aim at the top tier while the world premiere is still yours. Once the film screens, the international and country premieres open the next ring of festivals.</p></div>`;
}
A['fp-scr'] = b => { const p = S.festProfile = S.festProfile || {}; p.screened = (p.screened || []).filter(c => c !== b.dataset.cc); };
['fest-open', 'fest-tab', 'fest-more', 'fest-tab-go', 'fest-open-again'].forEach(a => RO_OK.add(a));

/* ---------- reminders and search ---------- */
REMINDER_RULES.push(add => {
  const t0 = T0();
  S.subs.forEach(s => {
    const f = festById(s.festId); if (!f) return; const c = festCycle(f);
    if (['Shortlist', 'Preparing'].includes(s.status) && c && c.next && c.isOpen) {
      if (c.next.days <= 3) add('hi', `${f.name}: ${c.next.stage.toLowerCase()} deadline ${c.next.days ? 'in ' + plural(c.next.days, 'day') : 'today'}`, 'festivals', 'Festival coordinator');
      else if (c.next.days <= 14) add('mid', `${f.name}: ${c.next.stage.toLowerCase()} deadline on ${fmtD(c.next.date)}`, 'festivals', 'Festival coordinator');
    }
    if (s.status === 'Submitted' && s.notifyOn && new Date(s.notifyOn) < t0) add('lo', `${f.name} should have replied by now. Check email and the portal.`, 'festivals', 'Festival coordinator');
    if (s.status === 'Accepted' && !s.paid && n(s.fee)) add('lo', `${f.name}: fee still marked unpaid`, 'festivals', 'Producer');
  });
});
CMDK_SRC.push(items => festAll().forEach(f => items.push({ t: f.name, s: `Festival · ${f.city || ''}`, ic: 'star', to: 'festivals', fest: f.id })));
