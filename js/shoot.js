'use strict';
/* ============ Shoot: Today, stripboard, Day Out of Days, script supervisor, camera / sound / DIT reports, daily report, hours ============ */
SEEDS.push(s => { s.notices = []; s.cards = []; s.times = []; s.contNotes = []; s.wilds = []; s.doodX = {}; });
PATCHES.push(s => { ['notices', 'cards', 'times', 'contNotes', 'wilds'].forEach(k => s[k] = s[k] || []); s.doodX = s.doodX || {}; });
Object.assign(TYPE, { notices: 'Notice', cards: 'Card', times: 'Timesheet', contNotes: 'Continuity note', wilds: 'Wild track' });
PHOTO_COLS.push('contNotes');
const NG = ['Focus', 'Performance', 'Lines', 'Camera', 'Sound', 'Boom in', 'Light', 'Continuity', 'Props', 'Background', 'Plane / noise', 'Other'];
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const hm = t => { if (!t) return null; const [h, m] = String(t).split(':').map(Number); return isFinite(h) ? h * 60 + (m || 0) : null; };
const fmtDur = m => m == null || !isFinite(m) ? '—' : `${Math.floor(m / 60)}h ${pad(Math.round(m % 60))}m`;
function todayDay() { const t0 = isoDay(0); return S.days.find(d => d.date === t0) || S.days.filter(d => d.date && d.date > t0).sort((a, b) => a.date.localeCompare(b.date))[0] || S.days[S.days.length - 1]; }
const pickDay = k => S.days.find(d => d.id === S.opts[k]) || todayDay();
const dayLabel = d => d ? `Day ${S.days.indexOf(d) + 1}${d.date ? ' · ' + fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }) : ''}` : '';
const daySel = (k, d) => S.days.length ? `<select class="sel" data-opt="${k}" data-ro="ok" aria-label="Shoot day">${S.days.map(x => `<option value="${x.id}" ${x === d ? 'selected' : ''}>${esc(dayLabel(x))}</option>`).join('')}</select>` : '';
const noDays = (t) => `${hero(t, t + '.', 'Add shoot days on the stripboard or schedule first.')}<div class="card">${empty('No shoot days yet', 'Plan the days, then this page fills itself in.', `<a class="btn press" href="#/stripboard">Open the stripboard <span class="dot">${icon('right')}</span></a>`)}</div>`;
const castOfDay = d => [...new Set(d.sceneIds.map(sceneById).filter(Boolean).flatMap(s => s.castIds || []))].map(id => S.cast.find(c => c.id === id)).filter(Boolean);
const stripCast = s => (s.castIds || []).map(id => S.cast.findIndex(c => c.id === id) + 1).filter(Boolean).sort((a, b) => a - b).join(', ');

/* =================== TODAY =================== */
V.today = {
  title: 'Today on set', icon: 'clock',
  render() {
    const d = pickDay('todayDay'); if (!d) return noDays('Today on set');
    const i = S.days.indexOf(d), st = dayStats(d), loc = S.locations.find(l => l.id === d.locationId) || st.sc.map(s => S.locations.find(l => l.id === s.locationId)).find(Boolean);
    const isToday = d.date === isoDay(0), done = d.doneIds || [];
    const ll = loc && locLatLng(loc);
    let sun = null; if (ll && d.date) { try { sun = sunDay(d.date, ll.lat, ll.lng, loc.tz); } catch {} }
    const st2 = x => sun ? fmtT(x, sun.off) : '';
    const next = st.sc.find(s => !done.includes(s.id));
    const clock = [['Crew call', d.call], ['Shooting call', d.shootCall], ['First shot', d.firstShot], ['Lunch', d.lunchOut ? `${d.lunchOut}${d.lunchIn ? ' – ' + d.lunchIn : ''}` : ''], ['Camera wrap', d.camWrap], ['Wrap', d.wrapAt || d.wrap]];
    const plots = plotsForScenes(d.sceneIds);
    const shotsDone = st.sc.flatMap(s => sceneShots(s.id)).filter(s => s.done).length;
    return `${hero(isToday ? 'Today on set' : 'Next shoot day', `${esc(dayLabel(d))}.`, `Day ${i + 1} of ${S.days.length}. ${plural(st.sc.length, 'scene')}, ${fmtPages(st.pages)} pages, ${shotsDone}/${st.shots} shots done.`, daySel('todayDay', d))}
    <div class="td-grid">
      <div class="card td-clock"><div class="card-head"><span class="ttl">The day</span><span class="hint" id="tdNow">${isToday ? 'Now ' + nowHM() : ''}</span></div>
        <div class="td-times">${clock.map(([l, v]) => `<div class="${v ? '' : 'mut'}"><span class="sl">${l}</span><b>${esc(v || '—')}</b></div>`).join('')}</div>
        <div class="td-stamp">${[['firstShot', 'First shot'], ['lunchOut', 'Lunch out'], ['lunchIn', 'Back from lunch'], ['camWrap', 'Camera wrap'], ['wrapAt', 'Wrap']].map(([k, l]) => `<button class="fchip press ${d[k] ? 'on' : ''}" data-act="td-stamp" data-k="${k}" data-day="${d.id}">${d[k] ? icon('check') : icon('clock')}${l}${d[k] ? ' ' + esc(d[k]) : ''}</button>`).join('')}</div>
        ${d.lunchOut && !d.lunchIn ? '' : d.firstShot && !d.lunchOut && hm(nowHM()) - hm(d.call) > 330 && isToday ? `<p class="hint warn">Almost 6 hours since call. Break for lunch soon.</p>` : ''}
      </div>
      <div class="card"><div class="card-head"><span class="ttl">Light & weather</span></div>
        ${sun ? `<div class="td-times"><div><span class="sl">Sunrise</span><b>${st2(sun.rise)}</b></div><div><span class="sl">Golden</span><b>${st2(sun.goldStart)}</b></div><div><span class="sl">Sunset</span><b>${st2(sun.set)}</b></div><div><span class="sl">Last light</span><b>${st2(sun.dusk)}</b></div></div>` : `<p class="hint">${loc ? 'Pin the location on the map to get sun times.' : 'Set a location for this day.'}</p>`}
        ${d.weather ? `<p style="margin:8px 0 4px">${esc(d.weather)}</p>` : ''}<a class="link" href="#/tools" data-act="go-tool" data-v="sun">Sun & weather</a></div>
      <div class="card"><div class="card-head"><span class="ttl">Where</span></div>
        ${loc ? `<b>${esc(loc.name)}</b>${loc.address && !/^https?:/.test(loc.address) ? `<p class="hint" style="margin:2px 0 8px">${esc(loc.address)}</p>` : ''}<div class="map-acts">${mapBtns(loc)}</div>
          ${loc.hospital || d.hospital ? `<p class="hint" style="margin-top:8px">Nearest hospital: ${esc(d.hospital || loc.hospital)}</p>` : ''}${loc.parking || d.parking ? `<p class="hint">Parking: ${esc(d.parking || loc.parking)}</p>` : ''}` : '<p class="hint">No location set for this day.</p>'}</div>
    </div>
    <div class="td-quick">${[['tools', 'clap', 'Slate', 'slate'], ['walkie', 'megaphone', 'Walkie', ''], ['scriptsup', 'note', 'Script supervisor', ''], ['duties', 'list', 'My duties', ''], ['camreports', 'camera', 'Camera & data', ''], ['dpr', 'chart', 'Daily report', ''], ['callsheets', 'megaphone', 'Call sheet', '']].map(([to, ic, l, tab]) => `<button class="td-q press" data-act="go-tool" data-to="${to}" data-v="${tab}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
    <div class="card"><div class="card-head"><span class="ttl">Scenes today</span>${next ? `<span class="pill acc">Up next: ${esc(next.no)}</span>` : st.sc.length ? '<span class="pill ok">All scenes done</span>' : ''}</div>
      ${st.sc.length ? st.sc.map(s => { const sh = sceneShots(s.id), dn = sh.filter(x => x.done).length, isDone = done.includes(s.id); return `<div class="td-sc ${isDone ? 'done' : ''} ${s === next ? 'next' : ''}"><span class="strip-dot" style="background:${stripColor(s.ie, effTod(s))}"></span><b>${esc(s.no)}</b><span class="b">${esc(s.heading || `${s.ie} ${s.set} - ${s.tod}`)}<span class="hint"> · ${fmtPages(eighths(s.pages))} pg${stripCast(s) ? ' · cast ' + stripCast(s) : ''}</span></span><span class="hint">${dn}/${sh.length} shots</span><button class="fchip press ${isDone ? 'on' : ''}" data-act="td-scdone" data-day="${d.id}" data-sid="${s.id}">${isDone ? icon('check') + 'Done' : 'Mark done'}</button></div>`; }).join('') : `<p class="hint">No scenes on this day yet. <a class="link" href="#/stripboard">Add them on the stripboard</a>.</p>`}</div>
    <div class="td-grid2">
      <div class="card"><div class="card-head"><span class="ttl">Cast called</span></div>
        ${castOfDay(d).map(c => `<div class="r" style="--cols:1fr auto auto"><span><b>${esc(c.character)}</b> <span class="hint">${esc(c.people.map(person).filter(Boolean).map(p => p.name).join(', ') || 'not cast')}</span></span><span class="hint">call</span><b>${esc((d.castCalls || {})[c.id] || d.call || '—')}</b></div>`).join('') || '<p class="hint">No cast in today\'s scenes.</p>'}</div>
      <div class="card"><div class="card-head"><span class="ttl">Lighting today</span><a class="link" href="#/plots">All diagrams</a></div>
        ${plots.length ? plots.map(p => { const sc = sceneById(p.sceneId), pw = plPower(p); return `<button class="td-pl press" data-act="td-plot" data-id="${p.id}"><span class="td-plv">${plSVG(p, { print: true })}</span><span><b>${esc(p.name || 'Scene ' + (sc ? sc.no : ''))}</b><span class="hint">${plural(plLights(p).length, 'light')} · ${pw.w} W</span></span></button>`; }).join('') : '<p class="hint">No lighting diagrams for today\'s scenes.</p>'}</div>
    </div>
    <div class="card"><div class="card-head"><span class="ttl">Notice board</span><span class="hint">Everyone on the film sees this</span></div>
      <form class="wk-say" data-form="notice"><input name="t" placeholder="Post a notice: changes, safety, transport, food" autocomplete="off"><button class="ib press">${icon('right')}</button></form>
      ${S.notices.slice().reverse().slice(0, 12).map(x => `<div class="r nt" style="--cols:1fr auto auto" data-c="notices" data-id="${x.id}"><span><b>${esc(x.by || '')}</b> ${esc(x.text)}</span><span class="hint">${new Date(x.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><button class="ib sm danger press" data-act="del" title="Remove">${icon('x')}</button></div>`).join('') || '<p class="hint">No notices.</p>'}</div>`;
  },
};
A['td-stamp'] = b => { const d = rec('days', b.dataset.day), k = b.dataset.k; d[k] = d[k] ? '' : nowHM(); if (d[k]) toast(`${b.textContent.trim()} at ${d[k]}`); };
A['td-scdone'] = b => { const d = rec('days', b.dataset.day); d.doneIds = d.doneIds || []; const id = b.dataset.sid; d.doneIds = d.doneIds.includes(id) ? d.doneIds.filter(x => x !== id) : [...d.doneIds, id]; };
A['td-plot'] = b => { S.opts.plot = b.dataset.id; go('plots'); return false; };
A['go-tool'] = b => { if (b.dataset.v) S.opts.toolTab = b.dataset.v; go(b.dataset.to || 'tools'); return false; };
FORMS.notice = f => { const t = f.t.value.trim(); if (!t) return false; S.notices.push({ id: uid(), text: t, by: whoAmI(), at: Date.now() }); };

/* =================== STRIPBOARD =================== */
V.stripboard = {
  title: 'Stripboard', icon: 'layers',
  render() {
    const sched = scheduledIds(), pool = S.scenes.filter(s => !sched.has(s.id));
    const strip = (s, dayId) => `<div class="strip" draggable="true" data-strip="${s.id}" data-from="${dayId || ''}" style="--sc:${stripColor(s.ie, effTod(s))}"><span class="st-no">${esc(s.no)}</span><span class="st-ie">${esc(s.ie)}</span><span class="st-set">${esc(s.set || s.heading || '')}</span><span class="st-tod">${esc((effTod(s) || '').slice(0, 1))}</span><span class="st-pg">${fmtPages(eighths(s.pages)) || '—'}</span><span class="st-cast">${stripCast(s)}</span>
      ${dayId ? `<span class="st-mv"><button class="ib sm press" data-act="sb-mv" data-day="${dayId}" data-sid="${s.id}" data-d="-1" title="Earlier">${icon('up')}</button><button class="ib sm press" data-act="sb-mv" data-day="${dayId}" data-sid="${s.id}" data-d="1" title="Later">${icon('down')}</button><button class="ib sm press" data-act="sb-out" data-day="${dayId}" data-sid="${s.id}" title="Unschedule">${icon('x')}</button></span>` : S.days.length ? `<select class="st-add" data-sbadd="${s.id}" aria-label="Schedule on day"><option value="">Add to…</option>${S.days.map((d, i) => `<option value="${d.id}">Day ${i + 1}</option>`).join('')}</select>` : ''}</div>`;
    return `${hero('Stripboard', `${S.days.length ? plural(S.days.length, 'shoot day') : 'No shoot days yet'}.`, `${plural(S.scenes.length - pool.length, 'scene')} scheduled, ${pool.length} still to place. Drag strips between days. Colours: white int day, yellow ext day, blue int night, green ext night.`, `${gbtn('Print', 'print-doc', 'data-doc="stripboard"', 'print')}${btn('Add shoot day', 'add', 'data-c="days"')}`)}
    <div class="sb-legend"><span><i style="background:#fff"></i>Int day</span><span><i style="background:#f2d04b"></i>Ext day</span><span><i style="background:#4a78d0"></i>Int night</span><span><i style="background:#3f9a54"></i>Ext night</span><span class="hint">Number list = cast numbers from the Characters page</span></div>
    <div class="sb-cols">
      <div class="sb-col sb-pool" data-drop=""><div class="sb-h"><b>Not scheduled</b><span class="hint">${pool.length}</span></div>${pool.map(s => strip(s)).join('') || '<p class="hint" style="padding:8px">Every scene is on a day.</p>'}</div>
      ${S.days.map((d, i) => { const st = dayStats(d), loc = S.locations.find(l => l.id === d.locationId); return `<div class="sb-col" data-drop="${d.id}"><div class="sb-h"><b>Day ${i + 1}</b><span class="hint">${d.date ? fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }) : 'no date'}</span><span class="pill">${fmtPages(st.pages) || '0'} pg</span></div>
        <div class="sb-meta"><input type="date" data-sbdate="${d.id}" value="${esc(d.date || '')}" aria-label="Date"><select data-sbloc="${d.id}" aria-label="Location"><option value="">Location…</option>${S.locations.map(l => `<option value="${l.id}" ${l.id === d.locationId ? 'selected' : ''}>${esc(l.name || 'Unnamed')}</option>`).join('')}</select></div>
        ${d.sceneIds.map(sceneById).filter(Boolean).map(s => strip(s, d.id)).join('') || '<p class="hint sb-empty">Drop scenes here</p>'}
        <div class="sb-foot hint">${plural(st.shots, 'shot')}${st.est ? ' · ' + st.est + ' min est.' : ''}${loc ? ' · ' + esc(loc.name) : ''}</div></div>`; }).join('')}
    </div>`;
  },
  after() {
    let dragId = null, from = null;
    $$('.strip[draggable]').forEach(el => { el.addEventListener('dragstart', e => { dragId = el.dataset.strip; from = el.dataset.from; e.dataTransfer.effectAllowed = 'move'; el.classList.add('drag'); }); el.addEventListener('dragend', () => el.classList.remove('drag')); });
    $$('[data-drop]').forEach(col => {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', e => {
        e.preventDefault(); col.classList.remove('over'); if (!dragId) return;
        const to = col.dataset.drop, target = e.target.closest('.strip');
        S.days.forEach(d => { d.sceneIds = d.sceneIds.filter(x => x !== dragId); });
        if (to) { const d = rec('days', to), at = target && target.dataset.strip !== dragId ? d.sceneIds.indexOf(target.dataset.strip) : -1; if (at >= 0) d.sceneIds.splice(at, 0, dragId); else d.sceneIds.push(dragId); }
        dragId = null; save(true); render();
      });
    });
    $$('[data-sbadd]').forEach(s => s.addEventListener('change', () => { if (!s.value) return; rec('days', s.value).sceneIds.push(s.dataset.sbadd); save(true); render(); }));
    $$('[data-sbdate]').forEach(s => s.addEventListener('change', () => { rec('days', s.dataset.sbdate).date = s.value; save(true); render(); }));
    $$('[data-sbloc]').forEach(s => s.addEventListener('change', () => { rec('days', s.dataset.sbloc).locationId = s.value; save(true); render(); }));
  },
  doc: () => DOCS.stripboard(),
};
A['sb-mv'] = b => { const d = rec('days', b.dataset.day), a = d.sceneIds, i = a.indexOf(b.dataset.sid), j = i + n(b.dataset.d); if (j < 0 || j >= a.length) return false; [a[i], a[j]] = [a[j], a[i]]; };
A['sb-out'] = b => { const d = rec('days', b.dataset.day); d.sceneIds = d.sceneIds.filter(x => x !== b.dataset.sid); };
DOCS.stripboard = () => `<div class="paper">${head('Stripboard', esc(S.meta.title || ''))}${S.days.map((d, i) => { const st = dayStats(d); return `<div class="sbp-day">Day ${i + 1} ${d.date ? '· ' + fmtDate(d.date) : ''} · ${fmtPages(st.pages)} pages</div>${st.sc.map(s => `<div class="sbp" style="background:${stripColor(s.ie, effTod(s))}"><b>${esc(s.no)}</b><span>${esc(s.ie)}</span><span class="b">${esc(s.set || '')}</span><span>${esc(effTod(s) || '')}</span><span>${fmtPages(eighths(s.pages))}</span><span>${stripCast(s)}</span></div>`).join('')}`; }).join('')}${foot()}</div>`;

/* =================== DAY OUT OF DAYS =================== */
const DOOD_CODES = ['', 'SW', 'W', 'WF', 'SWF', 'H', 'T', 'R', 'F', 'D'];
function doodGrid() {
  const cast = S.cast.filter(c => c.character);
  return cast.map(c => {
    const work = S.days.map(d => d.sceneIds.some(id => { const s = sceneById(id); return s && (s.castIds || []).includes(c.id); }));
    const first = work.indexOf(true), last = work.lastIndexOf(true);
    const codes = work.map((w, i) => { const x = (S.doodX[c.id] || {})[S.days[i].id]; if (x !== undefined) return x; if (!w) return first >= 0 && i > first && i < last ? 'H' : ''; return first === last ? 'SWF' : i === first ? 'SW' : i === last ? 'WF' : 'W'; });
    const w = codes.filter(x => /W/.test(x)).length, h = codes.filter(x => x === 'H').length, t = codes.filter(x => x === 'T').length, r = codes.filter(x => x === 'R').length;
    return { c, codes, w, h, t, r, total: w + h + t + r, start: first >= 0 ? S.days[first] : null, end: last >= 0 ? S.days[last] : null };
  });
}
V.dood = {
  title: 'Day Out of Days', icon: 'grid',
  render() {
    if (!S.days.length) return noDays('Day Out of Days');
    const g = doodGrid();
    return `${hero('Day Out of Days', `${plural(g.filter(x => x.w).length, 'actor')} across ${plural(S.days.length, 'day')}.`, 'Worked out from the stripboard. SW start work, W work, WF work finish, SWF one day, H hold. Tap a cell to set travel (T), rehearsal (R), fitting (F) or drop (D).', gbtn('Print', 'print-doc', 'data-doc="dood"', 'print'))}
    <div class="card dd-wrap"><table class="dd"><thead><tr><th class="dd-n">#</th><th class="dd-c">Character</th>${S.days.map((d, i) => `<th>${i + 1}<span>${d.date ? fmtDate(d.date, { day: 'numeric', month: 'short' }) : ''}</span></th>`).join('')}<th>W</th><th>H</th><th>Total</th><th>Start</th><th>Finish</th></tr></thead>
      <tbody>${g.map((r, k) => `<tr><td class="dd-n">${S.cast.indexOf(r.c) + 1}</td><td class="dd-c"><b>${esc(r.c.character)}</b><span>${esc(r.c.people.map(person).filter(Boolean).map(p => p.name).join(', '))}</span></td>${r.codes.map((x, i) => `<td><button class="dd-x press c-${x || 'none'}" data-act="dood-x" data-cid="${r.c.id}" data-day="${S.days[i].id}" title="Change">${x}</button></td>`).join('')}<td><b>${r.w}</b></td><td>${r.h}</td><td><b>${r.total}</b></td><td class="hint">${r.start ? 'Day ' + (S.days.indexOf(r.start) + 1) : ''}</td><td class="hint">${r.end ? 'Day ' + (S.days.indexOf(r.end) + 1) : ''}</td></tr>`).join('')}</tbody></table></div>`;
  },
  doc: () => DOCS.dood(),
};
A['dood-x'] = b => { const m = S.doodX[b.dataset.cid] = S.doodX[b.dataset.cid] || {}, cur = b.textContent.trim(), nx = ['T', 'R', 'F', 'D', 'H', ''][(['T', 'R', 'F', 'D', 'H', ''].indexOf(cur) + 1) % 6]; if (/W/.test(cur)) { toast('Work days come from the stripboard'); return false; } m[b.dataset.day] = nx; if (nx === '') delete m[b.dataset.day]; };
DOCS.dood = () => { const g = doodGrid(); return `<div class="paper wide">${head('Day Out of Days', esc(S.meta.title || ''))}<table class="rp-t dd-p"><thead><tr><th>#</th><th>Character</th>${S.days.map((d, i) => `<th>${i + 1}</th>`).join('')}<th>W</th><th>H</th><th>Tot</th></tr></thead><tbody>${g.map(r => `<tr><td>${S.cast.indexOf(r.c) + 1}</td><td>${esc(r.c.character)}</td>${r.codes.map(x => `<td>${x}</td>`).join('')}<td>${r.w}</td><td>${r.h}</td><td>${r.total}</td></tr>`).join('')}</tbody></table>${foot()}</div>`; };

/* =================== SCRIPT SUPERVISOR =================== */
V.scriptsup = {
  title: 'Script supervisor', icon: 'note',
  render() {
    const d = pickDay('ssDay'); if (!d) return noDays('Script supervisor');
    const st = dayStats(d), sc = st.sc.find(s => s.id === S.opts.ssScene) || st.sc[0] || S.scenes.find(s => s.id === S.opts.ssScene);
    const tab = S.opts.ssTab || 'takes';
    const allTakes = st.sc.flatMap(s => sceneShots(s.id).flatMap(x => x.takes || []));
    return `${hero('Script supervisor', `${plural(allTakes.length, 'take')} today, ${allTakes.filter(t => t.good).length} circled.`, 'Log every take, mark circled and NG takes, keep continuity notes and photos, and line the script with coverage. The editor\'s log prints from here.', `${daySel('ssDay', d)}${gbtn('Editor\'s log', 'print-doc', 'data-doc="editorlog"', 'print')}`)}
    <div class="fchips" style="margin-bottom:10px">${st.sc.map(s => fchip(sc && s.id === sc.id, `Sc ${esc(s.no)} ${esc((s.set || '').slice(0, 18))}`, 'ss-scene', `data-sid="${s.id}"`, sceneShots(s.id).reduce((a, x) => a + (x.takes || []).length, 0))).join('') || '<span class="hint">No scenes on this day.</span>'}</div>
    ${sc ? `<div class="seg-row">${segBar('ss-tab', tab, [['takes', 'Takes'], ['cont', 'Continuity'], ['lined', 'Lined script']])}<span class="hint">${esc(sc.heading || sc.set)}</span></div>${tab === 'takes' ? ssTakes(sc, d) : tab === 'cont' ? ssCont(sc) : ssLined(sc)}` : ''}`;
  },
};
A['ss-scene'] = b => { S.opts.ssScene = b.dataset.sid; };
A['ss-tab'] = b => { S.opts.ssTab = b.dataset.v; };
function ssTakes(sc, d) {
  const shots = sceneShots(sc.id);
  if (!shots.length) return `<div class="card">${empty('No shots for this scene', 'Add them on the Shot list, or add one now.', `<button class="btn press" data-act="ss-addshot" data-sid="${sc.id}">Add a shot <span class="dot">${icon('plus')}</span></button>`)}</div>`;
  return shots.map(sh => {
    const takes = sh.takes || [];
    return `<div class="card" data-c="shots" data-id="${sh.id}"><div class="card-head"><span class="ttl">${esc(sh.no || '?')} ${esc(sh.size || '')}</span><span class="hint">${esc(sh.desc || '')}${sh.lens ? ' · ' + esc(sh.lens) : ''}</span><label class="ck-l" style="margin-left:auto">${ck('done', sh.done, 'Shot complete')}<span class="hint">Complete</span></label></div>
      ${takes.length ? `<div class="tk-h"><span>Take</span><span>Cam / roll</span><span>Timecode</span><span>Length</span><span>Circle</span><span>Notes and NG</span><span></span></div>` : ''}
      ${takes.map(t => `<div class="tk ${t.good ? 'good' : t.ng && t.ng.length ? 'ng' : ''}" data-tk="${t.id}"><b>${esc(t.n)}</b><input data-tkk="roll" value="${esc((t.cam || '') + (t.roll ? ' ' + t.roll : ''))}" placeholder="A001"><input data-tkk="tc" value="${esc(t.tc || '')}" placeholder="TC in"><input data-tkk="len" value="${esc(t.len || '')}" placeholder="0:45"><button class="tk-c press ${t.good ? 'on' : ''}" data-act="tk-good" data-sh="${sh.id}" data-tk="${t.id}" title="Circle take">${t.good ? icon('check') : ''}</button>
        <div class="tk-n"><input data-tkk="note" value="${esc(t.note || '')}" placeholder="Note"><div class="tk-ng">${NG.map(g => `<button class="ngc press ${(t.ng || []).includes(g) ? 'on' : ''}" data-act="tk-ng" data-sh="${sh.id}" data-tk="${t.id}" data-g="${g}">${g}</button>`).join('')}</div></div>
        <button class="ib sm danger press" data-act="tk-del" data-sh="${sh.id}" data-tk="${t.id}" title="Remove take">${icon('x')}</button></div>`).join('')}
      <div class="tk-add"><button class="btn ghost press" data-act="tk-add" data-sh="${sh.id}">${icon('plus')}Take ${takes.length + 1}</button><button class="btn ghost press" data-act="tk-timer" data-sh="${sh.id}">${icon('clock')}<span id="tkT-${sh.id}">${TK.sh === sh.id ? 'Stop timing' : 'Time a take'}</span></button><span class="hint">${takes.filter(t => t.good).length} circled of ${takes.length}</span></div></div>`;
  }).join('');
}
const TK = { sh: null, t0: 0 };
const tkFind = b => { const sh = rec('shots', b.dataset.sh); return [sh, (sh.takes || []).find(t => t.id === b.dataset.tk)]; };
A['tk-add'] = b => { const sh = rec('shots', b.dataset.sh); sh.takes = sh.takes || []; const last = sh.takes[sh.takes.length - 1]; sh.takes.push({ id: uid(), n: sh.takes.length + 1, cam: last ? last.cam : 'A', roll: last ? last.roll : ((S.slate && S.slate.roll) || (S.opts.slate && S.opts.slate.roll)) || '', tc: nowHM(), len: '', good: false, ng: [], note: '', at: Date.now() }); };
A['tk-good'] = b => { const [, t] = tkFind(b); t.good = !t.good; if (t.good) t.ng = []; };
A['tk-ng'] = b => { const [, t] = tkFind(b); t.ng = t.ng || []; const g = b.dataset.g; t.ng = t.ng.includes(g) ? t.ng.filter(x => x !== g) : [...t.ng, g]; if (t.ng.length) t.good = false; };
A['tk-del'] = b => { const [sh, t] = tkFind(b); sh.takes = sh.takes.filter(x => x !== t); sh.takes.forEach((x, i) => x.n = i + 1); };
A['tk-timer'] = b => { const sh = rec('shots', b.dataset.sh); if (TK.sh === sh.id) { const secs = Math.round((Date.now() - TK.t0) / 1000), t = (sh.takes || [])[sh.takes.length - 1]; if (t) t.len = `${Math.floor(secs / 60)}:${pad(secs % 60)}`; TK.sh = null; toast(`Take ran ${Math.floor(secs / 60)}:${pad(secs % 60)}`); } else { if (!(sh.takes || []).length) A['tk-add'](b); TK.sh = sh.id; TK.t0 = Date.now(); return false; } };
A['ss-addshot'] = b => { const s = NEW.shots({ dataset: { scene: b.dataset.sid } }); s.sceneId = b.dataset.sid; S.shots.push(s); };
document.addEventListener('input', e => { const t = e.target; if (!t.dataset.tkk) return; const sh = rec('shots', t.closest('[data-c="shots"]').dataset.id), tk = (sh.takes || []).find(x => x.id === t.closest('[data-tk]').dataset.tk); if (!tk) return; if (t.dataset.tkk === 'roll') { const m = t.value.trim().match(/^([A-Z])?\s*(.*)$/i); tk.cam = (m[1] || '').toUpperCase(); tk.roll = m[2]; if (!m[2] && m[1] && m[1].length === 1) tk.roll = ''; } else tk[t.dataset.tkk] = t.value; save(); });
function ssCont(sc) {
  const notes = S.contNotes.filter(x => x.sceneId === sc.id), chars = (sc.castIds || []).map(id => S.cast.find(c => c.id === id)).filter(Boolean);
  return `<div class="card"><div class="card-head"><span class="ttl">Continuity</span>${btn('Add note', 'add', `data-c="contNotes" data-scene="${sc.id}"`)}</div>
    ${notes.map(x => `<div class="r ct" style="--cols:auto 160px 1fr auto" data-c="contNotes" data-id="${x.id}">${thumb(x, 'md')}${sel('castId', x.castId, [['', 'Whole scene'], ...chars.map(c => [c.id, c.character])])}${area('text', x.text, 'Hair over left ear, cup half full in right hand, jacket open')}${acts(notes, x)}</div>`).join('') || '<p class="hint">Add notes and photos for hair, makeup, wardrobe, props and set dressing so the next shot matches.</p>'}</div>
    <div class="card" data-c="scenes" data-id="${sc.id}"><div class="grid2">${mf('storyDay', 'Story day', sc.storyDay, 'e.g. Day 3, morning')}${mf('timed', 'Timed on set', sc.timed, '1:45')}${mfArea('lineChanges', 'Lines changed or dropped', sc.lineChanges, 'Who changed what, so the editor knows', 'data-k', 'span2')}</div></div>`;
}
NEW.contNotes = b => ({ id: uid(), sceneId: b.dataset.scene, castId: '', text: '', photo: '' });
GROUP.contNotes = 'sceneId';
function ssLined(sc) {
  const blocks = S.sp && S.sp.blocks ? S.sp.blocks : [], start = blocks.findIndex(b => b.sceneId === sc.id);
  if (start < 0) return `<div class="card">${empty('This scene is not in the screenplay', 'Lined script works with scenes written or imported on the Script page.')}</div>`;
  let end = blocks.findIndex((b, i) => i > start && b.t === 'scene'); if (end < 0) end = blocks.length;
  const lines = blocks.slice(start, end), shots = sceneShots(sc.id), pick = S.opts.lineShot;
  const cols = shots.map((sh, k) => { const a = lines.findIndex(b => b.id === sh.lineFrom), z = lines.findIndex(b => b.id === sh.lineTo); return { sh, k, a, z: z < 0 ? a : z }; });
  return `<div class="card"><div class="card-head"><span class="ttl">Lined script</span><span class="hint">Pick a shot, then tap its first and last line</span></div>
    <div class="fchips" style="margin-bottom:10px">${shots.map(sh => fchip(pick === sh.id, `${esc(sh.no || '?')} ${esc(sh.size || '')}`, 'ln-pick', `data-sid="${sh.id}"`)).join('') || '<span class="hint">Add shots first.</span>'}</div>
    <div class="ln" style="--n:${shots.length}">${lines.map((b, i) => `<div class="ln-r ${pick ? 'pickable' : ''}" data-act="${pick ? 'ln-set' : ''}" data-bid="${b.id}"><div class="ln-cols">${cols.map(c => `<i class="${c.a >= 0 && i >= c.a && i <= c.z ? 'on' : ''} ${c.a === i ? 'top' : ''} ${c.z === i ? 'bot' : ''}" style="--c:${['#9B3423', '#3E63B8', '#2F7D4F', '#D9922B', '#8E44AD', '#16A2B8'][c.k % 6]}">${c.a === i ? esc(c.sh.no || '') : ''}</i>`).join('')}</div><div class="ln-t t-${b.t}">${b.x}</div></div>`).join('')}</div></div>`;
}
A['ln-pick'] = b => { S.opts.lineShot = S.opts.lineShot === b.dataset.sid ? '' : b.dataset.sid; };
A['ln-set'] = b => { const sh = rec('shots', S.opts.lineShot); if (!sh) return false; const id = b.dataset.bid; if (!sh.lineFrom || (sh.lineFrom && sh.lineTo)) { sh.lineFrom = id; sh.lineTo = ''; } else { const bl = S.sp.blocks, a = bl.findIndex(x => x.id === sh.lineFrom), z = bl.findIndex(x => x.id === id); if (z < a) { sh.lineTo = sh.lineFrom; sh.lineFrom = id; } else sh.lineTo = id; } };
DOCS.editorlog = () => {
  const d = pickDay('ssDay'); if (!d) return '';
  const st = dayStats(d);
  return `<div class="paper">${head("Editor's log", esc(dayLabel(d)), [['Production', esc(S.meta.title || '')]])}<table class="rp-t"><thead><tr><th>Sc</th><th>Shot</th><th>Take</th><th>Cam/roll</th><th>TC</th><th>Len</th><th>Circle</th><th>Notes</th></tr></thead><tbody>
    ${st.sc.flatMap(s => sceneShots(s.id).flatMap(sh => (sh.takes || []).map(t => `<tr><td>${esc(s.no)}</td><td>${esc(sh.no || '')} ${esc(sh.size || '')}</td><td>${t.n}</td><td>${esc((t.cam || '') + ' ' + (t.roll || ''))}</td><td>${esc(t.tc || '')}</td><td>${esc(t.len || '')}</td><td>${t.good ? '◯' : ''}</td><td>${esc([(t.ng || []).length ? 'NG: ' + t.ng.join(', ') : '', t.note].filter(Boolean).join('. '))}</td></tr>`))).join('')}</tbody></table>
    ${st.sc.filter(s => s.lineChanges).map(s => `<p><b>Sc ${esc(s.no)} line changes:</b> ${esc(s.lineChanges)}</p>`).join('')}${foot()}</div>`;
};

/* =================== CAMERA, SOUND & DATA REPORTS =================== */
NEW.cards = () => { const d = pickDay('crDay'); const k = S.cards.filter(c => c.dayId === (d && d.id)).length; return { id: uid(), dayId: d ? d.id : '', label: `A${pad(S.cards.length + 1).padStart(3, '0')}`, cam: 'A', size: '', clips: '', offload: '', backup1: false, backup2: false, checksum: false, formatted: false, by: '', notes: '' }; };
NEW.wilds = () => { const d = pickDay('crDay'); return { id: uid(), dayId: d ? d.id : '', sceneId: '', desc: '', file: '', len: '' }; };
V.camreports = {
  title: 'Camera & data', icon: 'camera',
  badge: () => S.cards.filter(c => !c.backup1 || !c.backup2).length || '',
  render() {
    const d = pickDay('crDay'); if (!d) return noDays('Camera & data');
    const tab = S.opts.crTab || 'cam', st = dayStats(d);
    const takes = st.sc.flatMap(s => sceneShots(s.id).flatMap(sh => (sh.takes || []).map(t => ({ s, sh, t }))));
    const cards = S.cards.filter(c => c.dayId === d.id);
    let body = '';
    if (tab === 'cam') {
      const rolls = {}; takes.forEach(x => { const k = `${x.t.cam || 'A'} ${x.t.roll || 'no roll'}`; (rolls[k] = rolls[k] || []).push(x); });
      body = Object.entries(rolls).map(([k, xs]) => `<div class="card"><div class="card-head"><span class="ttl">Camera ${esc(k)}</span><span class="hint">${plural(xs.length, 'take')}, ${xs.filter(x => x.t.good).length} circled</span></div>
        <div class="r cr-h" style="--cols:50px 80px 50px 1fr 70px 70px 60px"><b>Sc</b><b>Shot</b><b>Tk</b><b>Description</b><b>Lens</b><b>TC</b><b>Circle</b></div>
        ${xs.map(x => `<div class="r" style="--cols:50px 80px 50px 1fr 70px 70px 60px"><span>${esc(x.s.no)}</span><span>${esc(x.sh.no || '')} ${esc(x.sh.size || '')}</span><span>${x.t.n}</span><span class="hint">${esc(x.sh.desc || '')}${x.t.note ? ' · ' + esc(x.t.note) : ''}</span><span>${esc(x.sh.lens || '')}</span><span>${esc(x.t.tc || '')}</span><span>${x.t.good ? '◯' : (x.t.ng || []).length ? 'NG' : ''}</span></div>`).join('')}</div>`).join('') || `<div class="card">${empty('No takes logged yet', 'Takes come from the slate and the script supervisor page.')}</div>`;
    }
    if (tab === 'sound') {
      body = `<div class="card"><div class="card-head"><span class="ttl">Sound report</span><span class="hint">Per take, from the slate and script supervisor</span></div>
        ${takes.map(x => `<div class="r" style="--cols:50px 80px 40px 1fr 1fr"><span>${esc(x.s.no)}</span><span>${esc(x.sh.no || '')}</span><span>${x.t.n}</span><span>${x.t.mos ? '<b>MOS</b>' : esc(x.t.tc || '')}</span><span class="hint">${(x.t.ng || []).filter(g => /Sound|Boom|Plane/.test(g)).join(', ')}</span></div>`).join('') || '<p class="hint">No takes yet.</p>'}</div>
        <div class="card"><div class="card-head"><span class="ttl">Wild tracks and room tone</span>${btn('Add', 'add', 'data-c="wilds"')}</div>
        ${S.wilds.filter(w => w.dayId === d.id).map((w, i, arr) => `<div class="r" style="--cols:140px 1fr 110px 80px auto" data-c="wilds" data-id="${w.id}">${sel('sceneId', w.sceneId, [['', 'Scene'], ...st.sc.map(s => [s.id, 'Sc ' + s.no])])}${inp('desc', w.desc, 'Room tone, door slam, crowd walla')}${inp('file', w.file, 'File name')}${inp('len', w.len, '0:30')}${acts(arr, w)}</div>`).join('') || '<p class="hint">Record 30 seconds of room tone at every location.</p>'}</div>`;
    }
    if (tab === 'dit') {
      body = `<div class="card"><div class="card-head"><span class="ttl">Cards and backups</span>${btn('Add card', 'add', 'data-c="cards"')}</div>
        <div class="r cr-h" style="--cols:90px 60px 80px 70px 1fr 60px 60px 66px 70px auto"><b>Card</b><b>Cam</b><b>Size GB</b><b>Clips</b><b>Offloaded by / time</b><b>Copy 1</b><b>Copy 2</b><b>Checksum</b><b>Format OK</b><span></span></div>
        ${cards.map(c => `<div class="r ${c.backup1 && c.backup2 && c.checksum ? 'done' : ''}" style="--cols:90px 60px 80px 70px 1fr 60px 60px 66px 70px auto" data-c="cards" data-id="${c.id}">${inp('label', c.label, 'A001')}${inp('cam', c.cam, 'A')}${inp('size', c.size, '512')}${inp('clips', c.clips, '0')}${inp('offload', c.offload, 'Name 14:20')}${ck('backup1', c.backup1, 'First backup verified')}${ck('backup2', c.backup2, 'Second backup verified')}${ck('checksum', c.checksum, 'Checksum matched')}${c.backup1 && c.backup2 && c.checksum ? `<span class="pill ok">Safe</span>` : `<span class="pill acc">Keep</span>`}${acts(cards, c)}</div>`).join('') || '<p class="hint">Log every card as it comes off the camera. A card is only safe to format after two verified copies.</p>'}
        <div class="hint" style="padding:8px 0">Total today: ${cards.reduce((a, c) => a + n(c.size), 0)} GB on ${plural(cards.length, 'card')}.</div></div>`;
    }
    return `${hero('Camera & data', `${plural(takes.length, 'take')}, ${plural(cards.length, 'card')}.`, 'Camera report by roll, sound report and the DIT log of every card and backup.', `${daySel('crDay', d)}${gbtn('Print', 'print-doc', `data-doc="camreport"`, 'print')}`)}
    <div class="seg-row">${segBar('cr-tab', tab, [['cam', 'Camera report'], ['sound', 'Sound report'], ['dit', 'DIT / data']])}</div>${body}`;
  },
  doc: () => DOCS.camreport(),
};
A['cr-tab'] = b => { S.opts.crTab = b.dataset.v; };
DOCS.camreport = () => { const d = pickDay('crDay'); if (!d) return ''; const st = dayStats(d), cards = S.cards.filter(c => c.dayId === d.id); return `<div class="paper">${head('Camera and data report', esc(dayLabel(d)))}<table class="rp-t"><thead><tr><th>Sc</th><th>Shot</th><th>Tk</th><th>Cam/roll</th><th>Lens</th><th>TC</th><th>Circle</th><th>Notes</th></tr></thead><tbody>${st.sc.flatMap(s => sceneShots(s.id).flatMap(sh => (sh.takes || []).map(t => `<tr><td>${esc(s.no)}</td><td>${esc(sh.no || '')}</td><td>${t.n}</td><td>${esc((t.cam || '') + ' ' + (t.roll || ''))}</td><td>${esc(sh.lens || '')}</td><td>${esc(t.tc || '')}</td><td>${t.good ? '◯' : ''}</td><td>${esc(t.note || '')}</td></tr>`))).join('')}</tbody></table>
  ${cards.length ? `<h3>Cards</h3><table class="rp-t"><thead><tr><th>Card</th><th>Cam</th><th>GB</th><th>Clips</th><th>Offload</th><th>Copy 1</th><th>Copy 2</th><th>Checksum</th></tr></thead><tbody>${cards.map(c => `<tr><td>${esc(c.label)}</td><td>${esc(c.cam)}</td><td>${esc(c.size)}</td><td>${esc(c.clips)}</td><td>${esc(c.offload)}</td><td>${c.backup1 ? 'Yes' : 'No'}</td><td>${c.backup2 ? 'Yes' : 'No'}</td><td>${c.checksum ? 'Yes' : 'No'}</td></tr>`).join('')}</tbody></table>` : ''}${foot()}</div>`; };
REMINDER_RULES.push(add => { const u = S.cards.filter(c => !c.backup1 || !c.backup2).length; if (u) add('hi', `${plural(u, 'card')} without two verified backups. Do not format them.`, 'camreports', 'DIT, 1st AC'); });

/* =================== DAILY PRODUCTION REPORT =================== */
V.dpr = {
  title: 'Daily report', icon: 'chart',
  badge: () => S.days.filter(d => d.date && d.date < isoDay(0) && !d.dprDone).length || '',
  render() {
    const d = pickDay('dprDay'); if (!d) return noDays('Daily report');
    const r = dprData(d);
    return `${hero('Daily production report', `${esc(dayLabel(d))}.`, `${r.scDone.length} of ${r.sc.length} scenes, ${fmtPages(r.pgDone)} of ${fmtPages(r.pg)} pages, ${r.setups} setups, ${r.takes} takes. Filled in from the day; add what happened.`, `${daySel('dprDay', d)}${gbtn('Print', 'print-doc', 'data-doc="dpr"', 'print')}`)}
    <div class="stats">${[['Scenes', `${r.scDone.length}/${r.sc.length}`], ['Pages', `${fmtPages(r.pgDone) || 0}/${fmtPages(r.pg) || 0}`], ['Setups', r.setups], ['Takes', `${r.takes} · ${r.circled} circled`]].map(([l, v]) => `<div class="stat"><span class="sl">${l}</span><span class="sv">${v}</span></div>`).join('')}</div>
    <section class="card" data-c="days" data-id="${d.id}"><div class="card-head"><span class="ttl">Times</span><span class="hint">Stamp them live on the Today page</span></div><div class="grid2">
      ${mf('call', 'Crew call', d.call, '', 'time')}${mf('firstShot', 'First shot', d.firstShot, '', 'time')}${mf('lunchOut', 'Lunch out', d.lunchOut, '', 'time')}${mf('lunchIn', 'Lunch in', d.lunchIn, '', 'time')}${mf('camWrap', 'Camera wrap', d.camWrap, '', 'time')}${mf('wrapAt', 'Wrap', d.wrapAt, '', 'time')}
      ${mfArea('delays', 'Delays and why', d.delays, 'Rain 40 min, late actor, generator fault', 'data-k', 'span2')}${mfArea('incidents', 'Accidents and incidents', d.incidents, 'None', 'data-k', 'span2')}${mfArea('dprNotes', 'Notes for the producer', d.dprNotes, 'Scenes carried over, extra spend, things to fix tomorrow', 'data-k', 'span2')}</div></section>
    <div class="card"><div class="card-head"><span class="ttl">Scenes</span></div>${r.sc.map(s => `<div class="r" style="--cols:auto 50px 1fr auto auto"><button class="fchip press ${r.done.includes(s.id) ? 'on' : ''}" data-act="td-scdone" data-day="${d.id}" data-sid="${s.id}">${r.done.includes(s.id) ? 'Shot' : 'Not shot'}</button><b>${esc(s.no)}</b><span>${esc(s.heading || s.set)}</span><span class="hint">${fmtPages(eighths(s.pages))} pg</span><span class="hint">${sceneShots(s.id).filter(x => x.done).length}/${sceneShots(s.id).length} shots</span></div>`).join('') || '<p class="hint">No scenes scheduled.</p>'}</div>
    <div class="card"><div class="card-head"><span class="ttl">People</span></div><div class="r" style="--cols:1fr auto"><span>Cast worked</span><b>${r.cast.length}</b></div><div class="r" style="--cols:1fr auto"><span>Timesheets in</span><b>${r.times.length}</b></div><div class="r" style="--cols:1fr auto"><span>Overtime hours</span><b>${r.ot.toFixed(1)}</b></div><div class="r" style="--cols:1fr auto"><span>Spent today</span><b>${money(r.spent)}</b></div></div>
    <div class="tl-btns" style="margin-bottom:16px">${d.dprDone ? `<span class="pill ok">Filed ${new Date(d.dprDone).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><button class="btn ghost press" data-act="dpr-file" data-day="${d.id}">Reopen</button>` : `<button class="btn press" data-act="dpr-file" data-day="${d.id}">File the report <span class="dot">${icon('check')}</span></button>`}</div>`;
  },
  doc: () => DOCS.dpr(),
};
function dprData(d) {
  const st = dayStats(d), done = d.doneIds || [], scDone = st.sc.filter(s => done.includes(s.id));
  const shots = st.sc.flatMap(s => sceneShots(s.id)), takes = shots.flatMap(s => s.takes || []);
  const times = S.times.filter(t => t.dayId === d.id);
  return { sc: st.sc, done, scDone, pg: st.pages, pgDone: scDone.reduce((a, s) => a + eighths(s.pages), 0), setups: shots.filter(s => s.done || (s.takes || []).length).length, takes: takes.length, circled: takes.filter(t => t.good).length, cast: castOfDay(d), times, ot: times.reduce((a, t) => a + timeCalc(t).ot, 0), spent: (S.expenses || []).filter(x => x.date === d.date).reduce((a, x) => a + n(x.amount), 0) };
}
A['dpr-file'] = b => { const d = rec('days', b.dataset.day); d.dprDone = d.dprDone ? '' : Date.now(); if (d.dprDone) toast('Daily report filed'); };
DOCS.dpr = () => { const d = pickDay('dprDay'); if (!d) return ''; const r = dprData(d); return `<div class="paper">${head('Daily production report', esc(dayLabel(d)), [['Production', esc(S.meta.title || '')], ['Scenes', `${r.scDone.length}/${r.sc.length}`], ['Pages', `${fmtPages(r.pgDone) || 0}/${fmtPages(r.pg) || 0}`]])}
  <table class="rp-t"><tbody>${[['Crew call', d.call], ['First shot', d.firstShot], ['Lunch', [d.lunchOut, d.lunchIn].filter(Boolean).join(' – ')], ['Camera wrap', d.camWrap], ['Wrap', d.wrapAt], ['Setups', r.setups], ['Takes', `${r.takes} (${r.circled} circled)`], ['Cast worked', r.cast.map(c => c.character).join(', ')], ['Overtime hours', r.ot.toFixed(1)], ['Spent', money(r.spent)]].map(([a, b]) => `<tr><th style="width:30%">${a}</th><td>${esc(b || '—')}</td></tr>`).join('')}</tbody></table>
  <h3>Scenes</h3><table class="rp-t"><tbody>${r.sc.map(s => `<tr><td>${esc(s.no)}</td><td>${esc(s.heading || s.set)}</td><td>${fmtPages(eighths(s.pages))}</td><td>${r.done.includes(s.id) ? 'Complete' : 'Not shot'}</td></tr>`).join('')}</tbody></table>
  ${[['Delays', d.delays], ['Incidents', d.incidents], ['Notes', d.dprNotes]].filter(x => x[1]).map(([a, b]) => `<p><b>${a}:</b> ${esc(b)}</p>`).join('')}${foot()}</div>`; };

/* =================== HOURS & TIMESHEETS =================== */
NEW.times = () => { const d = pickDay('hrDay'); return { id: uid(), dayId: d ? d.id : '', personId: '', in: d ? d.call : '', mealOut: '', mealIn: '', out: '', note: '' }; };
const hrO = () => Object.assign({ std: 12, turn: 10, otx: 1.5 }, S.opts.hours || {});
function timeCalc(t) {
  const a = hm(t.in), z = hm(t.out); if (a == null || z == null) return { worked: 0, ot: 0, cost: 0 };
  let w = (z < a ? z + 1440 : z) - a; const mo = hm(t.mealOut), mi = hm(t.mealIn); if (mo != null && mi != null) w -= (mi < mo ? mi + 1440 : mi) - mo;
  const o = hrO(), p = S.people[t.personId], rate = n(p && p.rate), hrs = w / 60, ot = Math.max(0, hrs - o.std), cost = rate ? rate + ot * (rate / o.std) * o.otx : 0;
  return { worked: hrs, ot, cost };
}
function turnaround(t) {
  const d = S.days.find(x => x.id === t.dayId), i = S.days.indexOf(d); if (i <= 0) return null;
  const prev = S.times.find(x => x.dayId === S.days[i - 1].id && x.personId === t.personId); if (!prev || !prev.out || !t.in) return null;
  return (hm(t.in) + 1440 - hm(prev.out)) / 60;
}
function turnaroundIssues() { const o = hrO(); return S.times.filter(t => { const r = turnaround(t); return r != null && r < o.turn; }).length; }
V.hours = {
  title: 'Hours', icon: 'clock',
  render() {
    const d = pickDay('hrDay'); if (!d) return noDays('Hours');
    const ts = S.times.filter(t => t.dayId === d.id), o = hrO();
    const people = Object.values(S.people).filter(p => p.name).sort((a, b) => a.name.localeCompare(b.name));
    const tot = ts.reduce((a, t) => { const c = timeCalc(t); return [a[0] + c.worked, a[1] + c.ot, a[2] + c.cost]; }, [0, 0, 0]);
    return `${hero('Hours', `${plural(ts.length, 'timesheet')}, ${tot[0].toFixed(1)} hours.`, `Overtime after ${o.std} hours at ${o.otx}×, turnaround under ${o.turn} hours flagged. Cost uses each person's day rate from People.`, `${daySel('hrDay', d)}${gbtn('Print', 'print-doc', 'data-doc="hours"', 'print')}`)}
    <div class="card"><div class="card-head"><span class="ttl">Timesheets</span><button class="btn ghost press" data-act="hr-fill" data-day="${d.id}">${icon('users')}Add everyone on the crew</button>${btn('Add', 'add', 'data-c="times"')}</div>
      <div class="r cr-h" style="--cols:1.4fr 90px 90px 90px 90px 70px 60px 90px 70px auto"><b>Person</b><b>In</b><b>Meal out</b><b>Meal in</b><b>Out</b><b>Hours</b><b>OT</b><b>Cost</b><b>Turn</b><span></span></div>
      ${ts.map(t => { const c = timeCalc(t), tr = turnaround(t); return `<div class="r" style="--cols:1.4fr 90px 90px 90px 90px 70px 60px 90px 70px auto" data-c="times" data-id="${t.id}">${sel('personId', t.personId, [['', 'Pick a person'], ...people.map(p => [p.id, p.name])])}<input type="time" data-k="in" value="${esc(t.in)}"><input type="time" data-k="mealOut" value="${esc(t.mealOut)}"><input type="time" data-k="mealIn" value="${esc(t.mealIn)}"><input type="time" data-k="out" value="${esc(t.out)}"><b>${c.worked ? c.worked.toFixed(1) : '—'}</b><span class="${c.ot ? 'warn' : ''}">${c.ot ? c.ot.toFixed(1) : ''}</span><span>${c.cost ? money(c.cost) : ''}</span><span class="${tr != null && tr < o.turn ? 'warn' : 'hint'}">${tr != null ? tr.toFixed(1) + 'h' : ''}</span>${acts(ts, t)}</div>`; }).join('') || '<p class="hint">Add a sheet for each person, or everyone at once.</p>'}
      <div class="r" style="--cols:1fr auto auto auto"><b>Total</b><span>${tot[0].toFixed(1)} h</span><span class="${tot[1] ? 'warn' : ''}">${tot[1].toFixed(1)} h OT</span><b>${money(tot[2])}</b></div></div>
    <div class="card" data-ro="ok"><div class="card-head"><span class="ttl">Rules</span></div><div class="grid2">
      <div class="mf"><label>Standard day (hours)</label><input id="hrStd" value="${o.std}" inputmode="decimal"></div><div class="mf"><label>Overtime rate (×)</label><input id="hrOtx" value="${o.otx}" inputmode="decimal"></div><div class="mf"><label>Minimum turnaround (hours)</label><input id="hrTurn" value="${o.turn}" inputmode="decimal"></div></div></div>`;
  },
  after() { [['hrStd', 'std'], ['hrOtx', 'otx'], ['hrTurn', 'turn']].forEach(([id, k]) => { const el = $('#' + id); el && el.addEventListener('change', () => { const o = hrO(); o[k] = n(el.value); S.opts.hours = o; save(true); render(); }); }); },
  doc: () => DOCS.hours(),
};
A['hr-fill'] = b => { const d = rec('days', b.dataset.day), have = new Set(S.times.filter(t => t.dayId === d.id).map(t => t.personId)); const ids = [...new Set([...allRoles().flatMap(r => r.people), ...castOfDay(d).flatMap(c => c.people)])].filter(id => S.people[id] && !have.has(id)); ids.forEach(id => S.times.push({ id: uid(), dayId: d.id, personId: id, in: d.call || '', mealOut: '', mealIn: '', out: '', note: '' })); toast(`${plural(ids.length, 'timesheet')} added`); };
DOCS.hours = () => { const d = pickDay('hrDay'); if (!d) return ''; const ts = S.times.filter(t => t.dayId === d.id); return `<div class="paper">${head('Timesheets', esc(dayLabel(d)))}<table class="rp-t"><thead><tr><th>Person</th><th>In</th><th>Meal</th><th>Out</th><th>Hours</th><th>OT</th><th>Cost</th></tr></thead><tbody>${ts.map(t => { const c = timeCalc(t), p = S.people[t.personId]; return `<tr><td>${esc(p ? p.name : '')}</td><td>${esc(t.in)}</td><td>${esc([t.mealOut, t.mealIn].filter(Boolean).join('–'))}</td><td>${esc(t.out)}</td><td>${c.worked.toFixed(1)}</td><td>${c.ot.toFixed(1)}</td><td>${c.cost ? money(c.cost) : ''}</td></tr>`; }).join('')}</tbody></table>${foot()}</div>`; };
REMINDER_RULES.push(add => { const t = turnaroundIssues(); if (t) add('mid', `${plural(t, 'person', 'people')} had less than ${hrO().turn} hours turnaround`, 'hours', 'Production manager'); });

/* =================== call sheet: share and mark sent =================== */
const _csRender = V.callsheets.render;
V.callsheets.render = function () {
  const html = _csRender.call(this); if (!S.days.length) return html;
  const d = curCallDay(), i = html.indexOf('<section class="card" data-c="days"');
  const bar = `<div class="card cs-send"><div class="card-head"><span class="ttl">${d.sentAt ? 'Sent' : 'Not sent yet'}</span><span class="hint">${d.sentAt ? new Date(d.sentAt).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Send it the night before'}</span>
    <button class="btn ghost press" data-act="cs-share" style="margin-left:auto">${icon('upload')}Share as text</button><button class="btn ${d.sentAt ? 'ghost' : ''} press" data-act="cs-sent">${d.sentAt ? 'Mark not sent' : 'Mark as sent'}${d.sentAt ? '' : ` <span class="dot">${icon('check')}</span>`}</button></div></div>`;
  return i > 0 ? html.slice(0, i) + bar + html.slice(i) : html;
};
A['cs-sent'] = () => { const d = curCallDay(); d.sentAt = d.sentAt ? '' : Date.now(); };
A['cs-share'] = () => {
  const d = curCallDay(), st = dayStats(d), loc = S.locations.find(l => l.id === d.locationId);
  const txt = [`${S.meta.title || 'Shoot'} · Call sheet ${dayLabel(d)}`, `Crew call ${d.call || '—'}, shooting ${d.shootCall || '—'}, wrap ${d.wrap || '—'}`, loc ? `Location: ${loc.name}${mapsUrl(loc) ? ' ' + dirUrl(loc) : ''}` : '', d.weather ? `Weather: ${d.weather}` : '', d.sunrise ? `Sunrise ${d.sunrise}, sunset ${d.sunset}` : '', `Scenes: ${st.sc.map(s => s.no + ' ' + (s.set || '')).join(', ')}`, castOfDay(d).map(c => `${c.character}: ${(d.castCalls || {})[c.id] || d.call}`).join('\n'), d.hospital || (loc && loc.hospital) ? `Hospital: ${d.hospital || loc.hospital}` : '', d.notes || ''].filter(Boolean).join('\n');
  if (navigator.share) navigator.share({ title: 'Call sheet', text: txt }).then(() => { d.sentAt = Date.now(); save(true); render(); }).catch(() => {});
  else { navigator.clipboard && navigator.clipboard.writeText(txt); toast('Call sheet copied. Paste it in the crew group.'); }
  return false;
};
