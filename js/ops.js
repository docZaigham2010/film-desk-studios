/* Film Desk Studios: the pages that keep a production honest.
   Casting, looks (wardrobe and make-up change plot), travel, expenses with petty cash, POs and a cost report,
   safety (risks, signed releases, incidents, hospitals) and wrap with the hand-over to post. */

SEEDS.push(s => { s.expenses = []; s.floats = []; s.pos = []; s.travel = []; s.looks = []; s.risks = []; s.releases = []; s.incidents = []; s.auditions = []; s.wrap = { handedOver: false, done: {} }; });
PATCHES.push(s => { ['expenses', 'floats', 'pos', 'travel', 'looks', 'risks', 'releases', 'incidents', 'auditions'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; }); s.wrap = s.wrap || { handedOver: false, done: {} }; s.wrap.done = s.wrap.done || {}; });
Object.assign(TYPE, { expenses: 'Expense', floats: 'Petty cash float', pos: 'Purchase order', travel: 'Booking', looks: 'Look', risks: 'Risk', releases: 'Release', incidents: 'Incident', auditions: 'Candidate' });
PHOTO_COLS.push('expenses', 'looks', 'releases', 'auditions');
const opsTab = (key, cur, list) => `<div class="seg-row">${segBar('ops-tab', cur, list).replace(/data-act="ops-tab"/g, `data-act="ops-tab" data-key="${key}"`)}</div>`;
A['ops-tab'] = b => { S.opts[b.dataset.key] = b.dataset.v; };
RO_OK && RO_OK.add && ['ops-tab', 'au-f', 'lk-c', 'rel-view'].forEach(a => RO_OK.add(a));
const castName = id => (S.cast.find(c => c.id === id) || {}).character || '';
const scLabel = s => `${s.no}${s.set ? ' ' + s.set : ''}`;

/* =================== CASTING =================== */
const AU_ST = ['To invite', 'Invited', 'Auditioned', 'Callback', 'Shortlist', 'Offered', 'Booked', 'Passed'];
NEW.auditions = b => ({ id: uid(), castId: b.dataset.cast || S.opts.auCast || (S.cast[0] || {}).id || '', name: '', phone: '', email: '', link: '', at: '', status: 'To invite', rating: 0, notes: '', photo: '' });
V.casting = {
  title: 'Casting', icon: 'star',
  badge: () => S.cast.filter(c => c.character && !c.people.length).length || '',
  render() {
    const f = S.opts.auCast || 'all', chars = S.cast.filter(c => c.character), list = S.auditions.filter(a => f === 'all' || a.castId === f);
    const open = chars.filter(c => !c.people.length), next = S.auditions.filter(a => a.at && a.at >= isoDay(0) + 'T00:00' && !['Booked', 'Passed'].includes(a.status)).sort((a, b) => a.at.localeCompare(b.at));
    return `${hero('Casting', `${chars.length - open.length} of ${chars.length} roles cast.`, `${plural(S.auditions.length, 'candidate')}. Invite, audition, call back, offer and book. Booking adds the actor to the cast list and the call sheets.`, btn('Add candidate', 'add', `data-c="auditions" data-cast="${f === 'all' ? '' : f}"`, 'plus'))}
    <div class="fchips">${fchip(f === 'all', 'Every role', 'au-f', 'data-v="all"', S.auditions.length)}${chars.map(c => fchip(f === c.id, `${esc(c.character)}${c.people.length ? '' : ' · open'}`, 'au-f', `data-v="${c.id}"`, S.auditions.filter(a => a.castId === c.id).length)).join('')}</div>
    <div class="au-pipe">${AU_ST.slice(0, 7).map(s => `<div><b>${list.filter(a => a.status === s).length}</b><span>${s}</span></div>`).join('')}</div>
    ${next.length ? `<section class="card"><div class="card-head"><span class="ttl">Coming up</span><span class="hint">audition and callback times</span></div>${next.slice(0, 8).map(a => `<div class="r" style="--cols:150px 1fr auto"><b>${esc(fmtDate(a.at.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'short' }))} ${esc(a.at.slice(11, 16))}</b><span>${esc(a.name || 'Unnamed')} for ${esc(castName(a.castId))}</span><span class="pill">${a.status}</span></div>`).join('')}</section>` : ''}
    <section class="card">${list.length ? list.map(a => `<div class="au ${a.status === 'Booked' ? 'booked' : a.status === 'Passed' ? 'passed' : ''}" data-c="auditions" data-id="${a.id}">
      ${thumb(a, 'au-ph')}
      <div class="au-b"><div class="au-top">${inp('name', a.name, 'Actor name', 'b')}${sel('castId', a.castId, chars.map(c => [c.id, c.character]), 'w-auto', 'Role')}${sel('status', a.status, AU_ST, 'w-auto', 'Status')}</div>
        <div class="au-f">${inp('phone', a.phone, 'Phone', '', 'inputmode="tel"')}${inp('email', a.email, 'Email')}${inp('link', a.link, 'Self-tape or showreel link')}<input class="bare" type="datetime-local" data-k="at" value="${esc(a.at)}" aria-label="Audition time"></div>
        <div class="au-r"><span class="au-st">${[1, 2, 3, 4, 5].map(i => `<button class="press ${a.rating >= i ? 'on' : ''}" data-act="au-rate" data-v="${i}" title="${i} of 5">${icon('star')}</button>`).join('')}</span>${area('notes', a.notes, 'Notes: read, chemistry, availability, rate')}</div></div>
      <div class="au-a">${a.link && /^https?:/.test(a.link) ? `<a class="ib sm press" href="${esc(a.link)}" target="_blank" rel="noopener" title="Open the tape">${icon('open')}</a>` : ''}${a.status !== 'Booked' ? `<button class="btn ghost press" data-act="au-book">${icon('check')}Book</button>` : '<span class="pill ok">Booked</span>'}<button class="ib sm danger press" data-act="del" title="Remove">${icon('trash')}</button></div>
    </div>`).join('') : empty('No candidates yet', 'Add the actors you want to see. Paste their self-tape links and rate each read.')}
    <button class="add-row press" data-act="add" data-c="auditions" data-cast="${f === 'all' ? '' : f}">${icon('plus')} Add candidate</button></section>`;
  },
};
A['au-f'] = b => { S.opts.auCast = b.dataset.v; };
A['au-rate'] = b => { const a = rec('auditions', b.closest('[data-id]').dataset.id); a.rating = a.rating === +b.dataset.v ? 0 : +b.dataset.v; };
A['au-book'] = b => {
  const a = rec('auditions', b.closest('[data-id]').dataset.id), c = S.cast.find(x => x.id === a.castId); if (!a.name.trim()) { toast('Add the actor\'s name first'); return false; } if (!c) { toast('Pick the role first'); return false; }
  let p = Object.values(S.people).find(x => x.name.trim().toLowerCase() === a.name.trim().toLowerCase()); if (!p) p = createPerson(a.name); if (!p.phone && a.phone) p.phone = a.phone; if (!p.email && a.email) p.email = a.email;
  if (!c.people.includes(p.id)) c.people.push(p.id); a.status = 'Booked'; toast(`${a.name} booked as ${c.character}. Now get the talent release signed.`);
};

/* =================== LOOKS: wardrobe, hair and make-up change plot =================== */
NEW.looks = b => { const cid = b.dataset.cast; return { id: uid(), castId: cid, no: String(S.looks.filter(l => l.castId === cid).length + 1), name: '', costume: '', hair: '', makeup: '', notes: '', sceneIds: [], photo: '' }; };
const charScenes = cid => S.scenes.filter(s => (s.castIds || []).includes(cid));
const lookFor = (cid, sid) => S.looks.find(l => l.castId === cid && (l.sceneIds || []).includes(sid));
V.looks = {
  title: 'Looks', icon: 'shirt',
  badge: () => S.looks.length || '',
  render() {
    const tab = S.opts.looksTab || 'looks', chars = S.cast.filter(c => c.character);
    const gaps = chars.reduce((a, c) => a + charScenes(c.id).filter(s => !lookFor(c.id, s.id)).length, 0);
    const head2 = hero('Looks', `${plural(S.looks.length, 'look')} for ${plural(chars.length, 'character')}.`, gaps ? `${plural(gaps, 'scene')} still need a look picked. Costume, hair and make-up for every character in every scene.` : 'Costume, hair and make-up for every character in every scene. Every scene has a look.', gbtn('Print change plot', 'print-doc', 'data-doc="looks"', 'print'));
    if (!chars.length) return head2 + `<section class="card">${empty('No characters yet', 'Name your characters first, then give each one their looks.', btn('Characters', 'go', 'data-to="characters"', 'user'))}</section>`;
    if (tab === 'plot') return head2 + opsTab('looksTab', tab, [['looks', 'Looks'], ['plot', 'Change plot']]) + `<section class="card lk-plot"><div class="lp-scroll"><table class="lp"><thead><tr><th>Scene</th>${chars.map(c => `<th>${esc(c.character)}</th>`).join('')}</tr></thead><tbody>${S.scenes.map(s => `<tr><th><b>${esc(s.no)}</b><span>${esc(s.set || '')} ${esc(s.tod || '')}</span></th>${chars.map(c => { if (!(s.castIds || []).includes(c.id)) return '<td class="na"></td>'; const l = lookFor(c.id, s.id); return `<td>${l ? `<button class="lp-l press" data-act="lk-c" data-v="${l.id}">${l.photo ? `<img data-img="${l.photo}" alt="">` : ''}<b>Look ${esc(l.no)}</b><span>${esc(l.name || '')}</span></button>` : `<span class="lp-gap">No look</span>`}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="hint" style="margin-top:8px">Change a look's scenes on the Looks tab. A gap means the character is in the scene with nothing picked.</p></section>`;
    return head2 + opsTab('looksTab', tab, [['looks', 'Looks'], ['plot', 'Change plot']]) + chars.map(c => { const ls = S.looks.filter(l => l.castId === c.id), ss = charScenes(c.id); return `<section class="card" data-cast="${c.id}"><div class="card-head"><span class="ttl" style="font-size:16px">${esc(c.character)}</span><span class="hint">${plural(ss.length, 'scene')} · ${plural(ls.length, 'look')}</span></div>
      ${ls.map(l => `<div class="lk-card" data-c="looks" data-id="${l.id}">${thumb(l, 'lk-ph')}<div class="lk-b"><div class="lk-top"><span class="lk-no">Look ${inp('no', l.no, '1', 'lk-n')}</span>${inp('name', l.name, 'Name it: wedding day, after the fight', 'b')}<button class="ib sm danger press" data-act="del" title="Remove">${icon('trash')}</button></div>
        <div class="lk-f">${area('costume', l.costume, 'Costume: what they wear, sizes, where it comes from')}${area('hair', l.hair, 'Hair')}${area('makeup', l.makeup, 'Make-up, blood, dirt, sweat')}</div>
        <div class="lk-s"><span class="hint">Scenes</span>${ss.map(s => { const other = lookFor(c.id, s.id); return `<button class="fchip press ${(l.sceneIds || []).includes(s.id) ? 'on' : other ? 'dim' : ''}" data-act="lk-sc" data-v="${s.id}" title="${other && other.id !== l.id ? 'Look ' + esc(other.no) + ' now' : ''}">${esc(s.no)}</button>`; }).join('') || '<span class="hint">Not in any scene yet</span>'}</div></div></div>`).join('')}
      <button class="add-row press" data-act="add" data-c="looks" data-cast="${c.id}">${icon('plus')} Add a look for ${esc(c.character)}</button></section>`; }).join('');
  },
  doc: () => DOCS.looks(),
};
A['lk-sc'] = b => { const l = rec('looks', b.closest('[data-id]').dataset.id), sid = b.dataset.v; if (!l) return false; l.sceneIds = l.sceneIds || []; if (l.sceneIds.includes(sid)) l.sceneIds = l.sceneIds.filter(x => x !== sid); else { S.looks.filter(o => o.castId === l.castId && o.id !== l.id).forEach(o => o.sceneIds = (o.sceneIds || []).filter(x => x !== sid)); l.sceneIds.push(sid); } };
A['lk-c'] = b => { S.opts.looksTab = 'looks'; setTimeout(() => flashTo('looks', b.dataset.v), 50); };
DOCS.looks = () => { const chars = S.cast.filter(c => c.character); return `<div class="paper wide">${head('Change plot', esc(S.meta.title || ''))}<table class="pt"><thead><tr><th>Scene</th>${chars.map(c => `<th>${esc(c.character)}</th>`).join('')}</tr></thead><tbody>${S.scenes.map(s => `<tr><td><b>${esc(s.no)}</b> ${esc(s.set || '')} ${esc(s.tod || '')}</td>${chars.map(c => { if (!(s.castIds || []).includes(c.id)) return '<td></td>'; const l = lookFor(c.id, s.id); return `<td>${l ? `Look ${esc(l.no)}${l.name ? ': ' + esc(l.name) : ''}` : '<i>no look</i>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
  ${chars.map(c => S.looks.filter(l => l.castId === c.id).map(l => `<div class="pt-look"><b>${esc(c.character)}, look ${esc(l.no)}${l.name ? ': ' + esc(l.name) : ''}</b><span>Costume: ${esc(l.costume || '—')}</span><span>Hair: ${esc(l.hair || '—')}</span><span>Make-up: ${esc(l.makeup || '—')}</span><span>Scenes: ${(l.sceneIds || []).map(sceneById).filter(Boolean).map(s => s.no).join(', ') || '—'}</span></div>`).join('')).join('')}${foot()}</div>`; };

/* =================== TRAVEL =================== */
const TR_KIND = ['Flight', 'Train', 'Bus', 'Car', 'Pickup', 'Hotel', 'Homestay', 'Visa / permit'];
const TR_ST = ['Needed', 'Booked', 'Confirmed', 'Done', 'Cancelled'];
NEW.travel = b => ({ id: uid(), kind: b.dataset.kind || 'Flight', who: '', from: '', to: '', date: '', time: '', until: '', ref: '', cost: '', status: 'Needed', notes: '' });
const trIc = k => ({ Flight: 'open', Train: 'right', Bus: 'right', Car: 'right', Pickup: 'pin', Hotel: 'box', Homestay: 'box', 'Visa / permit': 'note' }[k] || 'right');
V.travel = {
  title: 'Travel', icon: 'pin',
  badge: () => S.travel.filter(t => t.status === 'Needed').length || '',
  render() {
    const tab = S.opts.travelTab || 'all', cost = S.travel.filter(t => t.status !== 'Cancelled').reduce((a, t) => a + n(t.cost), 0), need = S.travel.filter(t => t.status === 'Needed');
    const stays = S.travel.filter(t => ['Hotel', 'Homestay'].includes(t.kind) && t.status !== 'Cancelled');
    const list = (tab === 'stay' ? stays : S.travel).slice().sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.time || '').localeCompare(b.time || ''));
    const cols = '--cols:120px minmax(120px,1fr) minmax(150px,1.3fr) 130px 84px minmax(90px,.8fr) 100px 110px auto';
    return `${hero('Travel', `${plural(S.travel.length, 'booking')}, ${money(cost)}.`, `${need.length ? plural(need.length, 'booking') + ' still to make. ' : ''}Flights, trains, pickups and rooms for cast and crew. Costs count in the cost report under travel.`, btn('Add booking', 'add', 'data-c="travel"', 'plus'))}
    ${opsTab('travelTab', tab, [['all', 'Everything'], ['stay', 'Rooming list']])}
    <section class="card">${list.length ? `<div class="r head" style="${cols}"><span>Type</span><span>Who</span><span>From → to / address</span><span>Date</span><span>Time</span><span>PNR / booking</span><span class="rt">Cost</span><span>Status</span><span></span></div>` + list.map(t => `<div class="r tr ${t.status === 'Cancelled' ? 'done' : ''}" style="${cols}" data-c="travel" data-id="${t.id}">
      <span class="tr-k">${icon(trIc(t.kind))}${sel('kind', t.kind, TR_KIND, 'w-auto', 'Type')}</span>${inp('who', t.who, 'Names', 'b')}
      <span class="tr-ft">${inp('from', t.from, ['Hotel', 'Homestay'].includes(t.kind) ? 'Hotel name' : 'From')}${inp('to', t.to, ['Hotel', 'Homestay'].includes(t.kind) ? 'Address' : 'To')}</span>
      <span class="tr-d"><input class="bare" type="date" data-k="date" value="${esc(t.date)}" aria-label="Date">${['Hotel', 'Homestay'].includes(t.kind) ? `<input class="bare" type="date" data-k="until" value="${esc(t.until)}" aria-label="Check out">` : ''}</span>
      <input class="bare" type="time" data-k="time" value="${esc(t.time)}" aria-label="Time">${inp('ref', t.ref, 'PNR')}${inp('cost', t.cost, '0', 'numr', 'inputmode="decimal"')}${sel('status', t.status, TR_ST, 'w-auto', 'Status')}${acts(S.travel, t)}</div>`).join('') : empty(tab === 'stay' ? 'No rooms booked' : 'No travel yet', 'Add flights, trains, pickups and hotel rooms. Put the names of who travels in each booking.')}
      <div class="add-kinds">${TR_KIND.map(k => `<button class="fchip press" data-act="add" data-c="travel" data-kind="${k}">${icon('plus')}${k}</button>`).join('')}</div></section>
    ${stays.length && tab === 'stay' ? `<section class="card"><div class="card-head"><span class="ttl">Nights</span></div>${stays.map(t => { const nts = t.date && t.until ? Math.max(0, Math.round((new Date(t.until) - new Date(t.date)) / 864e5)) : 0; return `<div class="r" style="--cols:1fr auto auto"><span><b>${esc(t.from || t.kind)}</b> · ${esc(t.who || 'no names yet')}</span><span>${t.date ? fmtDate(t.date, { day: 'numeric', month: 'short' }) : '—'} to ${t.until ? fmtDate(t.until, { day: 'numeric', month: 'short' }) : '—'}</span><b>${plural(nts, 'night')}</b></div>`; }).join('')}</section>` : ''}`;
  },
  doc: () => `<div class="paper">${head('Travel & rooming', esc(S.meta.title || ''))}<table class="pt"><thead><tr><th>Date</th><th>Time</th><th>Type</th><th>Who</th><th>From / hotel</th><th>To / address</th><th>Booking</th><th>Status</th></tr></thead><tbody>${S.travel.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(t => `<tr><td>${esc(t.date)}${t.until ? ' → ' + esc(t.until) : ''}</td><td>${esc(t.time)}</td><td>${esc(t.kind)}</td><td>${esc(t.who)}</td><td>${esc(t.from)}</td><td>${esc(t.to)}</td><td>${esc(t.ref)}</td><td>${esc(t.status)}</td></tr>`).join('')}</tbody></table>${foot()}</div>`,
};

/* =================== EXPENSES, PETTY CASH, POs, COST REPORT =================== */
const PAY = ['Cash', 'UPI', 'Card', 'Bank transfer', 'Cheque'];
const PO_ST = ['Draft', 'Sent', 'Approved', 'Received', 'Paid', 'Cancelled'];
NEW.expenses = b => ({ id: uid(), date: isoDay(0), payee: '', desc: '', cat: b.dataset.cat || 'Food & catering', amount: '', gst: '0', gstin: '', method: b.dataset.float ? 'Cash' : 'UPI', floatId: b.dataset.float || '', photo: '', by: '' });
NEW.floats = () => ({ id: uid(), holder: '', given: '', date: isoDay(0), closed: false, notes: '' });
NEW.pos = () => ({ id: uid(), no: `PO-${pad(S.pos.length + 1).padStart(3, '0')}`, vendor: '', desc: '', cat: 'Equipment', amount: '', gst: '18', date: isoDay(0), status: 'Draft' });
const gstPart = e => { const r = n(e.gst) / 100; return n(e.amount) * r / (1 + r); };
const expTotal = () => S.expenses.reduce((a, e) => a + n(e.amount), 0);
const floatSpent = f => S.expenses.filter(e => e.floatId === f.id).reduce((a, e) => a + n(e.amount), 0);
const poCommitted = () => S.pos.filter(p => ['Approved', 'Received'].includes(p.status)).reduce((a, p) => a + n(p.amount) * (1 + n(p.gst) / 100), 0);
const travelCost = () => S.travel.filter(t => !['Cancelled', 'Needed'].includes(t.status)).reduce((a, t) => a + n(t.cost), 0);
/* the budget's "spent" now counts receipts, paid POs and booked travel as well as the actuals typed on budget lines */
const _budgetTotals = budgetTotals;
budgetTotals = function () { const t = _budgetTotals(), paidPO = S.pos.filter(p => p.status === 'Paid').reduce((a, p) => a + n(p.amount) * (1 + n(p.gst) / 100), 0), extra = expTotal() + paidPO + travelCost(); t.actual += extra; t.left = t.est - t.actual; t.extra = extra; return t; };
function costRows() {
  return BUDGET_CATS.map(cat => {
    const est = S.budget.filter(l => l.cat === cat).reduce((a, l) => a + n(l.est), 0) + (cat === 'Equipment' ? equipTotals().total : 0);
    const lines = S.budget.filter(l => l.cat === cat).reduce((a, l) => a + n(l.actual), 0), ex = S.expenses.filter(e => e.cat === cat).reduce((a, e) => a + n(e.amount), 0);
    const po = S.pos.filter(p => p.cat === cat && p.status === 'Paid').reduce((a, p) => a + n(p.amount) * (1 + n(p.gst) / 100), 0), tr = cat === 'Travel & transport' ? travelCost() : 0;
    const com = S.pos.filter(p => p.cat === cat && ['Approved', 'Received'].includes(p.status)).reduce((a, p) => a + n(p.amount) * (1 + n(p.gst) / 100), 0), spent = lines + ex + po + tr;
    return { cat, est, spent, com, left: est - spent - com };
  });
}
V.expenses = {
  title: 'Expenses', icon: 'wallet',
  badge: () => S.floats.filter(f => !f.closed).length || '',
  render() {
    const tab = S.opts.expTab || 'exp', t = budgetTotals(), gst = S.expenses.reduce((a, e) => a + gstPart(e), 0);
    const tabs = opsTab('expTab', tab, [['exp', 'Receipts'], ['float', 'Petty cash'], ['po', 'Purchase orders'], ['cost', 'Cost report']]);
    const top = hero('Money', `${money(t.actual)} spent of ${money(t.est)}.`, `${plural(S.expenses.length, 'receipt')}, ${money(gst)} of GST you can claim back. Petty cash, purchase orders and the cost report all feed the budget.`, `${gbtn('Print cost report', 'print-doc', 'data-doc="expenses"', 'print')}${btn('Add receipt', 'add', 'data-c="expenses"', 'plus')}`);
    let body = '';
    if (tab === 'exp') {
      const cols = '--cols:44px 112px minmax(110px,1fr) minmax(130px,1.4fr) 150px 100px 76px 112px 112px auto', list = S.expenses.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      body = `<section class="card">${list.length ? `<div class="r head" style="${cols}"><span></span><span>Date</span><span>Paid to</span><span>For</span><span>Budget line</span><span class="rt">Amount</span><span>GST</span><span>Paid by</span><span>From float</span><span></span></div>` + list.map(e => `<div class="r" style="${cols}" data-c="expenses" data-id="${e.id}">${thumb(e)}<input class="bare" type="date" data-k="date" value="${esc(e.date)}" aria-label="Date">${inp('payee', e.payee, 'Shop or person', 'b')}${inp('desc', e.desc, 'What it was for')}${sel('cat', e.cat, BUDGET_CATS, 'w-auto', 'Budget line')}${inp('amount', e.amount, '0', 'numr', 'inputmode="decimal"')}${sel('gst', e.gst, [['0', 'None'], ['5', '5%'], ['12', '12%'], ['18', '18%'], ['28', '28%']], 'w-auto', 'GST')}${sel('method', e.method, PAY, 'w-auto', 'Paid by')}${sel('floatId', e.floatId, [['', 'No float'], ...S.floats.map(f => [f.id, f.holder || 'Float'])], 'w-auto', 'Float')}${acts(S.expenses, e)}</div>`).join('') : empty('No receipts yet', 'Snap the receipt with the camera button on each row. Every rupee here counts against the budget.')}
        <button class="add-row press" data-act="add" data-c="expenses">${icon('plus')} Add receipt</button></section>
        <div class="totals"><div><div class="tl">Receipts</div><div class="tv">${money(expTotal())}</div></div><div><div class="tl">GST to claim</div><div class="tv">${money(gst)}</div></div><div><div class="tl">Without a photo</div><div class="tv">${S.expenses.filter(e => !e.photo).length}</div></div><div class="grand"><div class="tl">Budget left</div><div class="tv">${money(t.left)}</div></div></div>`;
    }
    if (tab === 'float') body = `<section class="card">${S.floats.length ? S.floats.map(f => { const sp = floatSpent(f), bal = n(f.given) - sp, ex = S.expenses.filter(e => e.floatId === f.id); return `<div class="fl-c ${f.closed ? 'done' : ''}" data-c="floats" data-id="${f.id}"><div class="fl-top">${inp('holder', f.holder, 'Who holds the cash', 'b')}<label class="fl-g"><span>Given</span>${inp('given', f.given, '0', 'numr', 'inputmode="decimal"')}</label><input class="bare" type="date" data-k="date" value="${esc(f.date)}" aria-label="Date given"><button class="ib sm danger press" data-act="del" title="Remove">${icon('trash')}</button></div>
        <div class="fl-bar"><i style="width:${n(f.given) ? Math.min(100, sp / n(f.given) * 100) : 0}%"></i></div>
        <div class="fl-n"><span>Spent <b>${money(sp)}</b></span><span>Cash left <b class="${bal < 0 ? 'neg' : ''}">${money(bal)}</b></span><span>${plural(ex.length, 'receipt')}, ${ex.filter(e => !e.photo).length} without a photo</span><label class="ck-l">${ck('closed', f.closed, 'Settled')}<span>Settled and cash returned</span></label></div>
        <button class="add-row press" data-act="add" data-c="expenses" data-float="${f.id}">${icon('plus')} Add a receipt from this float</button></div>`; }).join('') : empty('No petty cash yet', 'When someone takes cash for the day, add a float. Their receipts come off it and you see what they should hand back.')}
        <button class="add-row press" data-act="add" data-c="floats">${icon('plus')} Give out a float</button></section>`;
    if (tab === 'po') { const cols = '--cols:100px minmax(120px,1fr) minmax(140px,1.4fr) 150px 110px 76px 112px 120px auto'; body = `<section class="card">${S.pos.length ? `<div class="r head" style="${cols}"><span>PO</span><span>Vendor</span><span>For</span><span>Budget line</span><span class="rt">Amount</span><span>GST</span><span>Date</span><span>Status</span><span></span></div>` + S.pos.map(p => `<div class="r" style="${cols}" data-c="pos" data-id="${p.id}">${inp('no', p.no, 'PO-001', 'b')}${inp('vendor', p.vendor, 'Vendor')}${inp('desc', p.desc, 'What you are ordering')}${sel('cat', p.cat, BUDGET_CATS, 'w-auto', 'Budget line')}${inp('amount', p.amount, '0', 'numr', 'inputmode="decimal"')}${sel('gst', p.gst, [['0', 'None'], ['5', '5%'], ['12', '12%'], ['18', '18%'], ['28', '28%']], 'w-auto', 'GST')}<input class="bare" type="date" data-k="date" value="${esc(p.date)}" aria-label="Date">${sel('status', p.status, PO_ST, 'w-auto', 'Status')}<span class="r-acts"><button class="ib sm press" data-act="print-doc" data-doc="po" data-arg="${p.id}" title="Print this PO">${icon('print')}</button><button class="ib sm danger press" data-act="del" title="Remove">${icon('trash')}</button></span></div>`).join('') : empty('No purchase orders', 'Raise a PO before you hire or buy anything big. Approved POs show as committed money in the cost report.')}
      <button class="add-row press" data-act="add" data-c="pos">${icon('plus')} New purchase order</button></section><div class="totals"><div><div class="tl">Committed</div><div class="tv">${money(poCommitted())}</div></div><div><div class="tl">Paid</div><div class="tv">${money(S.pos.filter(p => p.status === 'Paid').reduce((a, p) => a + n(p.amount) * (1 + n(p.gst) / 100), 0))}</div></div></div>`; }
    if (tab === 'cost') { const rows = costRows(), T = rows.reduce((a, r) => ({ est: a.est + r.est, spent: a.spent + r.spent, com: a.com + r.com }), { est: 0, spent: 0, com: 0 }); body = `<section class="card"><div class="r head" style="--cols:1fr 120px 120px 120px 120px 90px"><span>Budget line</span><span class="rt">Budget</span><span class="rt">Spent</span><span class="rt">Committed</span><span class="rt">Left</span><span></span></div>${rows.map(r => `<div class="r ${r.left < 0 ? 'over' : ''}" style="--cols:1fr 120px 120px 120px 120px 90px"><b>${r.cat}</b><span class="rt">${money(r.est)}</span><span class="rt">${money(r.spent)}</span><span class="rt">${money(r.com)}</span><span class="rt ${r.left < 0 ? 'neg' : ''}">${money(r.left)}</span><span class="cr-bar"><i style="width:${r.est ? Math.min(100, (r.spent + r.com) / r.est * 100) : r.spent ? 100 : 0}%"></i></span></div>`).join('')}
      <div class="r tot" style="--cols:1fr 120px 120px 120px 120px 90px"><b>Total</b><b class="rt">${money(T.est)}</b><b class="rt">${money(T.spent)}</b><b class="rt">${money(T.com)}</b><b class="rt ${T.est - T.spent - T.com < 0 ? 'neg' : ''}">${money(T.est - T.spent - T.com)}</b><span></span></div></section><p class="hint">Spent is what is typed on budget lines plus receipts, paid purchase orders and booked travel. Committed is approved purchase orders not paid yet.</p>`; }
    return top + tabs + body;
  },
  doc: () => DOCS.expenses(),
};
DOCS.expenses = () => { const rows = costRows(); return `<div class="paper">${head('Cost report', esc(S.meta.title || ''), [['Date', fmtDate(isoDay(0))]])}<table class="pt"><thead><tr><th>Budget line</th><th class="rt">Budget</th><th class="rt">Spent</th><th class="rt">Committed</th><th class="rt">Left</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.cat}</td><td class="rt">${money(r.est)}</td><td class="rt">${money(r.spent)}</td><td class="rt">${money(r.com)}</td><td class="rt">${money(r.left)}</td></tr>`).join('')}</tbody></table>
  <h3 style="margin-top:18px">Receipts</h3><table class="pt"><thead><tr><th>Date</th><th>Paid to</th><th>For</th><th>Line</th><th class="rt">Amount</th><th class="rt">GST</th><th>Receipt</th></tr></thead><tbody>${S.expenses.map(e => `<tr><td>${esc(e.date)}</td><td>${esc(e.payee)}</td><td>${esc(e.desc)}</td><td>${esc(e.cat)}</td><td class="rt">${money(n(e.amount))}</td><td class="rt">${money(gstPart(e))}</td><td>${e.photo ? 'yes' : 'missing'}</td></tr>`).join('')}</tbody></table>${foot()}</div>`; };
DOCS.po = id => { const p = rec('pos', id || (S.pos[0] || {}).id); if (!p) return ''; const g = n(p.amount) * n(p.gst) / 100; return `<div class="paper">${head('Purchase order', `<b>${esc(p.no)}</b>`, [['Date', esc(p.date)], ['Production', esc(S.meta.title || '')], ['Vendor', esc(p.vendor)]])}<table class="pt"><thead><tr><th>Description</th><th>Budget line</th><th class="rt">Amount</th></tr></thead><tbody><tr><td>${esc(p.desc)}</td><td>${esc(p.cat)}</td><td class="rt">${money(n(p.amount))}</td></tr><tr><td></td><td>GST ${esc(p.gst)}%</td><td class="rt">${money(g)}</td></tr><tr><td></td><td><b>Total</b></td><td class="rt"><b>${money(n(p.amount) + g)}</b></td></tr></tbody></table><div class="sig-row"><div>Approved by</div><div>Vendor accepts</div></div>${foot()}</div>`; };

/* =================== SAFETY =================== */
const RISK_LV = ['Low', 'Medium', 'High'];
const REL_KIND = ['Talent', 'Minor (guardian)', 'Crew', 'Location', 'Background / extra', 'Music', 'Artwork / logo'];
NEW.risks = () => ({ id: uid(), sceneId: '', hazard: '', who: 'Cast and crew', level: 'Medium', control: '', owner: '', done: false });
NEW.releases = b => ({ id: uid(), kind: b.dataset.kind || 'Talent', personId: '', name: '', locationId: '', signed: false, signedAt: '', photo: '', notes: '' });
NEW.incidents = () => ({ id: uid(), date: isoDay(0), time: nowHM ? nowHM() : '', where: '', who: '', what: '', injury: false, action: '', reported: '' });
const relName = r => r.personId && person(r.personId) ? person(r.personId).name : r.locationId ? ((S.locations.find(l => l.id === r.locationId) || {}).name || r.name) : r.name;
V.safety = {
  title: 'Safety', icon: 'lock',
  badge: () => S.risks.filter(r => r.level === 'High' && !r.done).length + S.releases.filter(r => !r.signed).length || '',
  render() {
    const tab = S.opts.safeTab || 'risk';
    const castPeople = [...new Set(S.cast.flatMap(c => c.people))], unsigned = castPeople.filter(pid => !S.releases.some(r => r.kind === 'Talent' && r.signed && r.personId === pid));
    const top = hero('Safety', `${S.risks.filter(r => !r.done).length} open risks, ${S.releases.filter(r => r.signed).length} signed releases.`, `${unsigned.length ? `${plural(unsigned.length, 'actor')} without a signed talent release. ` : ''}Risk assessment per scene, releases signed on the phone, an incident log and the nearest hospital for each location.`, gbtn('Print risk assessment', 'print-doc', 'data-doc="safety"', 'print'));
    const tabs = opsTab('safeTab', tab, [['risk', 'Risks'], ['rel', 'Releases'], ['inc', 'Incidents'], ['er', 'Hospitals & contacts']]);
    let body = '';
    if (tab === 'risk') { const cols = '--cols:150px minmax(150px,1.3fr) 130px 100px minmax(150px,1.5fr) 120px 28px auto'; body = `<section class="card">${S.risks.length ? `<div class="r head" style="${cols}"><span>Scene</span><span>Hazard</span><span>Who is at risk</span><span>Level</span><span>How we control it</span><span>Owner</span><span title="Done"></span><span></span></div>` + S.risks.map(r => `<div class="r ${r.done ? 'done' : ''} rk-${r.level.toLowerCase()}" style="${cols}" data-c="risks" data-id="${r.id}">${sel('sceneId', r.sceneId, [['', 'Whole shoot'], ...S.scenes.map(s => [s.id, 'Sc ' + scLabel(s)])], 'w-auto', 'Scene')}${inp('hazard', r.hazard, 'Hazard: water, height, road, fire, stunt', 'b')}${inp('who', r.who, 'Who')}${sel('level', r.level, RISK_LV, 'w-auto', 'Level')}${inp('control', r.control, 'What we do about it')}${inp('owner', r.owner, 'Owner')}${ck('done', r.done, 'In place', 'ok')}${acts(S.risks, r)}</div>`).join('') : empty('No risks logged', 'Go through the script scene by scene. Water, heights, roads, fire, weapons, animals, night work, children.')}
      <button class="add-row press" data-act="add" data-c="risks">${icon('plus')} Add risk</button></section>${riskHints()}`; }
    if (tab === 'rel') body = `<section class="card">${unsigned.length ? `<div class="rel-need">${icon('note')}<span>Talent releases needed for ${unsigned.map(pid => esc((person(pid) || {}).name || '')).join(', ')}</span><button class="btn ghost press" data-act="rel-auto">Add them</button></div>` : ''}
      ${S.releases.length ? S.releases.map(r => `<div class="rel ${r.signed ? 'signed' : ''}" data-c="releases" data-id="${r.id}"><div class="rel-sig">${r.photo ? `<img data-img="${r.photo}" alt="Signature">` : `<span>Not signed</span>`}</div>
        <div class="rel-b">${sel('kind', r.kind, REL_KIND, 'w-auto', 'Kind')}${r.kind === 'Location' ? sel('locationId', r.locationId, [['', 'Pick location'], ...S.locations.map(l => [l.id, l.name || 'Unnamed'])], 'w-auto', 'Location') : sel('personId', r.personId, [['', 'Someone not in the app'], ...Object.values(S.people).map(p => [p.id, p.name])], 'w-auto', 'Person')}${!r.personId && r.kind !== 'Location' ? inp('name', r.name, 'Name') : ''}${inp('notes', r.notes, 'Fee, terms, guardian name')}</div>
        <div class="rel-a">${r.signed ? `<span class="pill ok">Signed ${esc(r.signedAt)}</span>` : ''}<button class="btn ${r.signed ? 'ghost' : 'plain'} press" data-act="rel-sign">${icon('pen')}${r.signed ? 'Sign again' : 'Sign on this device'}</button><button class="ib sm press" data-act="print-doc" data-doc="release" data-arg="${r.id}" title="Print">${icon('print')}</button><button class="ib sm danger press" data-act="del" title="Remove">${icon('trash')}</button></div></div>`).join('') : empty('No releases yet', 'Hand the phone or iPad to the actor or the owner. They read, sign with a finger and it is saved with the date.')}
      <div class="add-kinds">${REL_KIND.map(k => `<button class="fchip press" data-act="add" data-c="releases" data-kind="${k}">${icon('plus')}${k}</button>`).join('')}</div></section>`;
    if (tab === 'inc') { const cols = '--cols:112px 80px minmax(110px,1fr) minmax(110px,1fr) minmax(160px,1.6fr) 28px minmax(140px,1.3fr) auto'; body = `<section class="card">${S.incidents.length ? `<div class="r head" style="${cols}"><span>Date</span><span>Time</span><span>Where</span><span>Who</span><span>What happened</span><span title="Injury"></span><span>What we did</span><span></span></div>` + S.incidents.map(i => `<div class="r" style="${cols}" data-c="incidents" data-id="${i.id}"><input class="bare" type="date" data-k="date" value="${esc(i.date)}" aria-label="Date"><input class="bare" type="time" data-k="time" value="${esc(i.time)}" aria-label="Time">${inp('where', i.where, 'Where')}${inp('who', i.who, 'Who')}${inp('what', i.what, 'What happened', 'b')}${ck('injury', i.injury, 'Someone was hurt', 'danger')}${inp('action', i.action, 'First aid, hospital, who was told')}${acts(S.incidents, i)}</div>`).join('') : empty('Nothing logged', 'Log every near miss and injury the same day, even small ones.')}<button class="add-row press" data-act="add" data-c="incidents">${icon('plus')} Log an incident</button></section>`; }
    if (tab === 'er') body = `<section class="card"><div class="card-head"><span class="ttl">Nearest hospital for each location</span><span class="hint">prints on the call sheet</span></div>${S.locations.length ? S.locations.map(l => `<div class="r" style="--cols:minmax(140px,1fr) minmax(160px,1.4fr) 150px auto" data-c="locations" data-id="${l.id}"><b>${esc(l.name || 'Unnamed')}</b>${inp('hospital', l.hospital || '', 'Hospital name and address')}${inp('hospitalPhone', l.hospitalPhone || '', 'Phone', '', 'inputmode="tel"')}${l.hospital ? `<a class="ib sm press" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.hospital)}" title="Directions">${icon('pin')}</a>` : `<a class="ib sm press" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('hospital near ' + (l.address && !/^https?:/.test(l.address) ? l.address : l.name || ''))}" title="Find hospitals nearby">${icon('search')}</a>`}</div>`).join('') : empty('No locations yet', 'Add locations first.')}</section>
      <section class="card"><div class="card-head"><span class="ttl">Emergency numbers</span></div><div class="er-n"><div><b>112</b><span>All emergencies, India</span></div><div><b>108</b><span>Ambulance</span></div><div><b>101</b><span>Fire</span></div><div><b>100</b><span>Police</span></div></div>${mf('medic', 'Unit medic or first aider', S.meta.medic || '', 'Name and phone', 'text', 'data-meta')}</section>`;
    return top + tabs + body;
  },
  doc: () => DOCS.safety(),
};
function riskHints() {
  const kw = [['water|river|lake|sea|pool|rain|boat', 'Water: life jackets, a spotter, nobody alone near the edge'], ['roof|cliff|ladder|height|terrace|bridge', 'Height: harness, rails, no rigging over people'], ['road|car|drive|traffic|highway|bike', 'Road and vehicles: permits, road marshals, low speed, car mounts checked'], ['fire|candle|smoke|burn|cigarette', 'Fire and smoke: extinguisher on set, ventilation, fire safety person'], ['gun|knife|weapon|fight|punch|blood', 'Weapons and fights: prop weapons only, a fight coordinator, rehearse slowly'], ['night|dark', 'Night work: lights on paths, warm clothes, safe transport home'], ['child|kid|boy|girl|baby', 'Children: guardian on set, short hours, written consent'], ['dog|horse|animal|cow', 'Animals: a handler, keep quiet, plan the space']];
  const txt = S.scenes.map(s => [s, `${s.set || ''} ${s.synopsis || ''} ${s.heading || ''}`.toLowerCase()]);
  const hits = kw.map(([re, tip]) => [tip, txt.filter(([, t]) => new RegExp(re).test(t)).map(([s]) => s)]).filter(([, ss]) => ss.length);
  return hits.length ? `<section class="card"><div class="card-head"><span class="ttl">The script suggests</span><span class="hint">from scene settings and synopses</span></div>${hits.map(([tip, ss]) => `<div class="r" style="--cols:1fr auto"><span>${esc(tip)}</span><span class="hint">Sc ${ss.map(s => esc(s.no)).join(', ')}</span></div>`).join('')}</section>` : '';
}
A['rel-auto'] = () => { const castPeople = [...new Set(S.cast.flatMap(c => c.people))]; castPeople.filter(pid => !S.releases.some(r => r.kind === 'Talent' && r.personId === pid)).forEach(pid => S.releases.push({ ...NEW.releases({ dataset: { kind: 'Talent' } }), personId: pid })); };
const REL_TEXT = { Talent: 'I give the production permission to film and record me, and to use my name, image, voice and performance in the film and in its trailers, posters and publicity, in all media, worldwide, for as long as the film exists.', 'Minor (guardian)': 'As the parent or legal guardian of the child named above, I give the production permission to film and record the child and to use their image, voice and performance in the film and its publicity, in all media, worldwide. I will be present or have a named adult present during filming.', Crew: 'I agree that all work I do on this production belongs to the production, and that my name may be used in the credits and publicity.', Location: 'I own or control the location named above and give the production permission to enter, film and record it on the agreed dates, and to use what is filmed in the film and its publicity. The production will leave the location as it found it.', 'Background / extra': 'I give the production permission to film me in the background of scenes and to use those images in the film and its publicity, in all media, worldwide.', Music: 'I own the music named above and give the production a licence to use it in the film, its trailers and publicity, in all media, worldwide.', 'Artwork / logo': 'I own the artwork or logo named above and give the production permission to show it in the film and its publicity.' };
A['rel-sign'] = b => { relSignDlg(b.closest('[data-id]').dataset.id); return false; };
function relSignDlg(id) {
  const r = rec('releases', id); if (!r) return;
  openDlg(`<h3>${esc(r.kind)} release</h3><div class="sub">${esc(S.meta.title || 'The film')} · ${esc(relName(r) || 'Name not set')}</div><p class="rel-txt">${esc(REL_TEXT[r.kind] || REL_TEXT.Talent)}</p>
    <div class="rel-pad"><canvas id="relC" width="1200" height="360"></canvas><span class="rel-line">Sign above the line</span></div>
    <div class="dlg-foot"><button class="btn ghost press" id="relClr">Clear</button><button class="btn plain press" id="relOk">${icon('check')}Signed, save it</button></div>`, { wide: true });
  const c = $('#relC'), g = c.getContext('2d'); g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#141414'; let last = null, ink = 0;
  const pos = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) * c.width / q.width, (e.clientY - q.top) * c.height / q.height]; };
  c.addEventListener('pointerdown', e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} last = pos(e); });
  c.addEventListener('pointermove', e => { if (!last) return; e.preventDefault(); const ce = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const ev of (ce.length ? ce : [e])) { const p = pos(ev); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); ink += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; } });
  const up = () => { last = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  $('#relClr').onclick = () => { g.clearRect(0, 0, c.width, c.height); ink = 0; };
  $('#relOk').onclick = () => { if (ink < 60) return toast('Please sign first'); c.toBlob(async blob => { const key = 'img_' + uid(); await idb.put(key, blob); const x = rec('releases', id); x.photo = key; x.signed = true; x.signedAt = new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); save(true); closeDlg(); render(); toast('Release signed and saved'); }, 'image/png'); };
}
DOCS.release = id => { const r = rec('releases', id || (S.releases[0] || {}).id); if (!r) return ''; return `<div class="paper">${head(`${esc(r.kind)} release`, esc(S.meta.title || ''), [['Name', esc(relName(r) || '')], ['Date', esc(r.signedAt || '')]])}<p style="font-size:14px;line-height:1.6">${esc(REL_TEXT[r.kind] || REL_TEXT.Talent)}</p>${r.notes ? `<p style="font-size:13px"><b>Terms:</b> ${esc(r.notes)}</p>` : ''}<div class="rel-print">${r.photo ? `<img data-img="${r.photo}" alt="">` : ''}<span>Signature${r.signedAt ? ', signed ' + esc(r.signedAt) : ''}</span></div>${foot()}</div>`; };
DOCS.safety = () => `<div class="paper wide">${head('Risk assessment', esc(S.meta.title || ''), [['Medic', esc(S.meta.medic || '—')]])}<table class="pt"><thead><tr><th>Scene</th><th>Hazard</th><th>Who</th><th>Level</th><th>Control</th><th>Owner</th><th>In place</th></tr></thead><tbody>${S.risks.map(r => { const s = sceneById(r.sceneId); return `<tr><td>${s ? esc(scLabel(s)) : 'All'}</td><td>${esc(r.hazard)}</td><td>${esc(r.who)}</td><td>${esc(r.level)}</td><td>${esc(r.control)}</td><td>${esc(r.owner)}</td><td>${r.done ? 'yes' : ''}</td></tr>`; }).join('')}</tbody></table><h3 style="margin-top:16px">Hospitals</h3><table class="pt"><tbody>${S.locations.map(l => `<tr><td>${esc(l.name || '')}</td><td>${esc(l.hospital || '—')}</td><td>${esc(l.hospitalPhone || '')}</td></tr>`).join('')}</tbody></table>${foot()}</div>`;

/* =================== WRAP & HAND-OVER =================== */
function wrapChecks() {
  const shootDays = S.days, dpr = shootDays.filter(d => d.dprDone).length, cards = S.cards || [], safe = cards.filter(c => c.backup1 && c.backup2 && c.checksum).length;
  const castPeople = [...new Set(S.cast.flatMap(c => c.people))], rel = castPeople.filter(pid => S.releases.some(r => r.kind === 'Talent' && r.signed && r.personId === pid)).length;
  const floats = S.floats.filter(f => !f.closed).length, pos = S.pos.filter(p => ['Approved', 'Received', 'Sent'].includes(p.status)).length, noRcpt = S.expenses.filter(e => !e.photo).length;
  const auto = [['dpr', 'Production report filed for every day', `${dpr} of ${shootDays.length} days`, shootDays.length && dpr === shootDays.length, 'dpr'], ['cards', 'Every card backed up twice with checksums', cards.length ? `${safe} of ${cards.length} cards` : 'no cards logged yet', cards.length && safe === cards.length, 'camreports'], ['rel', 'Talent releases signed', `${rel} of ${castPeople.length} actors`, castPeople.length && rel === castPeople.length, 'safety'], ['floats', 'Petty cash settled', floats ? `${plural(floats, 'float')} still open` : 'all settled', !floats, 'expenses'], ['pos', 'Purchase orders paid', pos ? `${plural(pos, 'PO')} not paid` : 'nothing owed', !pos, 'expenses'], ['rcpt', 'A photo of every receipt', noRcpt ? `${noRcpt} missing` : 'all there', !noRcpt, 'expenses']];
  const manual = [['kit', 'Hired kit returned and checked in'], ['locs', 'Every location left clean, owners thanked'], ['props', 'Props and costumes returned or stored'], ['pay', 'Cast and crew paid'], ['thanks', 'Thank-you note sent to cast, crew and locations'], ['stills', 'Stills and behind the scenes collected'], ['wrapbook', 'Wrap book filed: contracts, releases, permits, receipts']];
  return { auto, manual };
}
V.wrap = {
  title: 'Wrap', icon: 'archive',
  render() {
    const W = S.wrap, { auto, manual } = wrapChecks(), doneN = auto.filter(a => a[3]).length + manual.filter(([k]) => W.done[k]).length, all = auto.length + manual.length;
    const circ = S.shots.filter(x => (x.takes || []).some(t => t.good)), noGood = S.shots.filter(x => (x.takes || []).length && !(x.takes || []).some(t => t.good)), never = S.shots.filter(x => !(x.takes || []).length && !x.done);
    return `${hero('Wrap', W.handedOver ? 'Handed over to post.' : `${doneN} of ${all} wrap jobs done.`, 'Close the books, return the kit, and hand the edit everything it needs: circled takes, the card list, notes and the missing shots.', `${gbtn('Print hand-over', 'print-doc', 'data-doc="wrap"', 'print')}${W.handedOver ? '' : btn('Mark handed over', 'wrap-hand', '', 'check')}`)}
    <div class="chk-bar" style="height:8px;margin-bottom:16px"><i style="width:${doneN / all * 100}%"></i></div>
    <div class="wr-grid"><section class="card"><div class="card-head"><span class="ttl">Checked for you</span></div>${auto.map(([k, l, s, ok, to]) => `<button class="wr-a press ${ok ? 'ok' : ''}" data-act="go" data-to="${to}"><i>${icon(ok ? 'check' : 'x')}</i><b>${l}</b><span>${s}</span></button>`).join('')}</section>
      <section class="card"><div class="card-head"><span class="ttl">Tick when done</span></div>${manual.map(([k, l]) => `<label class="chk ${W.done[k] ? 'on' : ''}"><input type="checkbox" data-act="wrap-tick" data-v="${k}" ${W.done[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}</section></div>
    <section class="card"><div class="card-head"><span class="ttl">For the editor</span><span class="hint">${plural(circ.length, 'shot')} with a circled take</span></div>
      <div class="wr-s"><div><b>${circ.length}</b><span>shots with a circled take</span></div><div class="${noGood.length ? 'warn' : ''}"><b>${noGood.length}</b><span>shot but nothing circled</span></div><div class="${never.length ? 'warn' : ''}"><b>${never.length}</b><span>never shot (pick-ups)</span></div><div><b>${(S.cards || []).length}</b><span>cards</span></div></div>
      ${never.length ? `<div class="r" style="--cols:1fr"><span class="hint">Not shot: ${never.slice(0, 30).map(x => esc(shotTag(x))).join(', ')}${never.length > 30 ? '…' : ''}</span></div>` : ''}
      ${mfArea('wrapNotes', 'Notes for post: music, ADR, VFX, anything the edit must know', S.meta.wrapNotes || '', 'ADR for scene 4, the plane noise. VFX: remove the sign in 12B.', 'data-meta')}</section>`;
  },
  doc: () => DOCS.wrap(),
};
A['wrap-tick'] = b => { S.wrap.done[b.dataset.v] = !S.wrap.done[b.dataset.v]; };
A['wrap-hand'] = () => { S.wrap.handedOver = true; S.wrap.handedAt = isoDay(0); toast('Handed over to post. Print the hand-over for the editor.'); };
DOCS.wrap = () => `<div class="paper">${head('Hand-over to post', esc(S.meta.title || ''), [['Date', fmtDate(S.wrap.handedAt || isoDay(0))]])}${S.meta.wrapNotes ? `<p style="font-size:13.5px;line-height:1.55;white-space:pre-wrap">${esc(S.meta.wrapNotes)}</p>` : ''}
  <h3>Circled takes</h3><table class="pt"><thead><tr><th>Shot</th><th>Description</th><th>Circled</th><th>Clip</th></tr></thead><tbody>${S.shots.filter(x => (x.takes || []).length).map(x => `<tr><td>${esc(shotTag(x))}</td><td>${esc(x.desc || '')}</td><td>${(x.takes || []).filter(t => t.good).map(t => 'T' + esc(t.n)).join(', ') || '<i>none</i>'}</td><td>${(x.takes || []).filter(t => t.good).map(t => esc(t.clip || '')).filter(Boolean).join(', ')}</td></tr>`).join('')}</tbody></table>
  <h3>Cards</h3><table class="pt"><thead><tr><th>Card</th><th>Camera</th><th>Clips</th><th>Backed up</th></tr></thead><tbody>${(S.cards || []).map(c => `<tr><td>${esc(c.label)}</td><td>${esc(c.cam || '')}</td><td>${esc(c.clips || '')}</td><td>${c.backup1 && c.backup2 ? 'twice' : c.backup1 ? 'once' : 'no'}</td></tr>`).join('')}</tbody></table>${foot()}</div>`;

/* ---------- links: looks join the web ---------- */
const _lf2 = linksFor;
linksFor = function (kind, id) {
  const L = _lf2(kind, id); if (!L) return L;
  const lookItem = l => lkItem(`${castName(l.castId)}, look ${l.no}`, l.name || l.costume || '', 'shirt', 'looks', 'looks', l.id, ['looksTab', 'looks']);
  if (kind === 'scenes') { const ls = S.looks.filter(l => (l.sceneIds || []).includes(id)); if (ls.length) L.groups.push(['Wardrobe looks', ls.map(lookItem), '']); const rs = S.risks.filter(r => r.sceneId === id); if (rs.length) L.groups.push(['Risks', rs.map(r => lkItem(r.hazard || 'Risk', `${r.level} · ${r.control || 'no control yet'}`, 'lock', 'safety', 'risks', r.id, ['safeTab', 'risk'])), '']); }
  if (kind === 'cast') { const ls = S.looks.filter(l => l.castId === id); if (ls.length) L.groups.push(['Wardrobe looks', ls.map(lookItem), '']); const au = S.auditions.filter(a => a.castId === id); if (au.length) L.groups.push(['Casting', au.map(a => lkItem(a.name || 'Candidate', a.status, 'star', 'casting', 'auditions', a.id, ['auCast', id])), '']); }
  return L;
};

/* ---------- reminders ---------- */
REMINDER_RULES.push((add, { next, wk }) => {
  const open = S.floats.filter(f => !f.closed && n(f.given) - floatSpent(f) <= 0); if (open.length) add('mid', `${plural(open.length, 'petty cash float')} spent out, top up or settle`, 'expenses', 'Production manager');
  const need = S.travel.filter(t => t.status === 'Needed' && t.date && t.date <= isoDay(7)); if (need.length) add('hi', `${plural(need.length, 'booking')} for this week not made yet`, 'travel', 'Production manager');
  const hi = S.risks.filter(r => r.level === 'High' && !r.done); if (hi.length) add('hi', `${plural(hi.length, 'high risk')} without controls in place`, 'safety', '1st AD');
  if (next && next.date <= wk) { const gaps = castOfDay(next).flatMap(c => next.sceneIds.filter(sid => (sceneById(sid) || {}).castIds && sceneById(sid).castIds.includes(c.id) && !lookFor(c.id, sid)).map(() => c.character)); if (gaps.length) add('lo', `No look picked for ${[...new Set(gaps)].join(', ')} on the next shoot day`, 'looks', 'Costume');
    const au = S.auditions.filter(a => a.at && a.at.slice(0, 10) === isoDay(0)); if (au.length) add('mid', `${plural(au.length, 'audition')} today`, 'casting', 'Casting director'); }
});
CMDK_SRC.push(items => { [['casting', 'Casting', 'star'], ['looks', 'Looks and change plot', 'shirt'], ['travel', 'Travel and rooming', 'pin'], ['expenses', 'Expenses, petty cash, POs', 'wallet'], ['safety', 'Safety, releases, hospitals', 'lock'], ['wrap', 'Wrap and hand-over', 'archive']].forEach(([to, t, ic]) => items.push({ t, s: 'Page', ic, to })); S.auditions.forEach(a => a.name && items.push({ t: a.name, s: `Candidate for ${castName(a.castId)}`, ic: 'star', to: 'casting' })); });
