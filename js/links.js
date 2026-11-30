/* Film Desk Studios: one web of links between the script and everything that visualises it.
   Scene <-> script, index card, shots, storyboard frames, lighting diagrams, moodboard looks, shot references, characters, location. */

/* ---------- lookups ---------- */
const refL = (r, k) => r[k] || (r[k] = []);
const looksForScene = sid => S.refs.filter(r => (r.sceneIds || []).includes(sid));
const looksForShot = id => S.refs.filter(r => (r.shotIds || []).includes(id));
const looksForCast = cid => S.refs.filter(r => (r.castIds || []).includes(cid));
/* a diagram covers a shot if it names it, or if it is a whole-scene diagram (no shots picked) for that shot's scene */
const diagsForShot = x => S.plots.filter(p => (p.shotIds || []).includes(x.id) || p.items.some(i => i.shotId === x.id) || (p.sceneId && p.sceneId === x.sceneId && !(p.shotIds || []).length));
const diagShots = p => { const ids = new Set([...(p.shotIds || []), ...p.items.map(i => i.shotId).filter(Boolean)]); return ids.size ? S.shots.filter(x => ids.has(x.id)) : p.sceneId ? sceneShots(p.sceneId) : []; };
const scriptBlockOf = sid => S.sp && S.sp.blocks.find(b => b.t === 'scene' && b.sceneId === sid);
const shotTag = x => { const s = sceneById(x.sceneId); return `${s ? s.no : ''}${x.no || ''}`; };

/* ---------- link items ---------- */
const lkSc = s => lkItem(`Sc ${s.no} ${s.set || ''}`, `${s.ie || ''} ${s.tod || ''} · ${fmtPages(eighths(s.pages)) || 0} pg`, 'scenes', 'scenes', 'scenes', s.id);
const lkShot = x => lkItem(`Shot ${shotTag(x)} ${x.size || ''}`, [x.desc, x.lens].filter(Boolean).join(' · '), 'camera', 'shots', 'shots', x.id, ['shotScene', x.sceneId]);
const lkFrame = x => lkItem(`Frame ${shotTag(x)}`, x.photo ? (x.desc || 'drawn') : 'not drawn yet', 'pen', 'storyboard', 'shots', x.id, ['sbScene', x.sceneId]);
const lkLook = r => lkItem(r.caption || r.tag || 'Reference', r.tag || 'Moodboard', 'layers', 'moodboard', 'refs', r.id, ['mbTag', '']);
const lkDiag = p => lkItem(p.name || 'Lighting diagram', `${plural(plLights(p).length, 'light')}${(p.shotIds || []).length ? ' · ' + plural(p.shotIds.length, 'shot') : ' · whole scene'}`, 'sun', 'plots', 'plots', p.id, ['plot', p.id]);
const lkCast = c => lkItem(c.character, c.people.map(person).filter(Boolean).map(p => p.name).join(', ') || 'not cast', 'user', 'characters', 'cast', c.id);
const lkScript = s => { const b = scriptBlockOf(s.id); return b ? [lkItem(`Scene ${s.no} in the script`, 'Opens the screenplay at this heading', 'script', 'script', 'sp', b.id, ['spJump', b.id])] : []; };
const lkCard = s => [lkItem(`Index card ${s.no}`, (s.synopsis || 'No synopsis yet').slice(0, 70), 'grid', 'cards', 'scenes', s.id)];
const lkRefs = x => { const n = refsOf(x.id).length; return n ? [lkItem(plural(n, 'shot reference'), `Shot ${shotTag(x)}`, 'image', 'shots', 'shotRefs', x.id)] : []; };

/* ---------- extend linksFor ---------- */
const _linksFor = linksFor;
linksFor = function (kind, id) {
  const castOf = s => (s.castIds || []).map(c => S.cast.find(x => x.id === c)).filter(Boolean);
  if (kind === 'plots') {
    const p = rec('plots', id); if (!p) return null; const s = sceneById(p.sceneId), shots = diagShots(p);
    const base = s ? _linksFor('scenes', s.id) : null, keep = base ? base.groups.filter(([t]) => !['Shots', 'Lighting'].includes(t)) : [];
    const g = [['Scene', s ? [lkSc(s)] : [], 'Not linked to a scene. Pick one in the panel on the right.'], ...keep,
      ['Shots it lights', shots.map(lkShot), s ? '' : ''], ['Storyboard frames', shots.map(lkFrame), ''],
      ['Looks', [...new Set([...(s ? looksForScene(s.id) : []), ...shots.flatMap(x => looksForShot(x.id))])].map(lkLook), ''],
      ['In the script', s ? lkScript(s) : [], '']];
    return { title: p.name || 'Lighting diagram', sub: s ? `Scene ${s.no}` : 'No scene', groups: g.filter(([, it, none]) => it.length || none) };
  }
  if (kind === 'refs') {
    const r = rec('refs', id); if (!r) return null;
    const ss = (r.sceneIds || []).map(sceneById).filter(Boolean), xs = (r.shotIds || []).map(i => rec('shots', i)).filter(Boolean), cs = (r.castIds || []).map(i => rec('cast', i)).filter(Boolean);
    return { title: r.caption || 'Reference', sub: r.tag || 'Moodboard', groups: [['Scenes', ss.map(lkSc), 'Not linked to a scene'], ['Shots', xs.map(lkShot), ''], ['Storyboard frames', xs.map(lkFrame), ''], ['Characters', cs.map(lkCast), ''], ['Lighting', [...new Set(xs.flatMap(diagsForShot).concat(S.plots.filter(p => ss.some(s => s.id === p.sceneId))))].map(lkDiag), '']].filter(([, it, none]) => it.length || none) };
  }
  const L = _linksFor(kind, id); if (!L) return L;
  const add = (t, it, none) => { if (it.length || none) L.groups.push([t, it, none || '']); };
  if (kind === 'scenes') {
    const s = sceneById(id), sh = sceneShots(id);
    add('Storyboard', sh.map(lkFrame), sh.length ? '' : 'No frames yet');
    add('Looks', looksForScene(id).concat(sh.flatMap(x => looksForShot(x.id))).filter((v, i, a) => a.indexOf(v) === i).map(lkLook), '');
    add('In the script', lkScript(s).concat(lkCard(s)), '');
  }
  if (kind === 'shots') {
    const x = rec('shots', id);
    const li = L.groups.find(([t]) => t === 'Lighting'); if (li) li[1] = diagsForShot(x).map(lkDiag); else add('Lighting', diagsForShot(x).map(lkDiag), '');
    add('Storyboard frame', [lkFrame(x)], ''); add('References', lkRefs(x), ''); add('Looks', looksForShot(id).map(lkLook), '');
    const s = sceneById(x.sceneId); if (s) add('In the script', lkScript(s), '');
  }
  if (kind === 'cast') add('Looks', looksForCast(id).map(lkLook), '');
  return L;
};
const _lkGo = A['lk-go'];
A['lk-go'] = b => { if (b.dataset.c === 'shotRefs') { closeDlg(); refsDlg(b.dataset.id); return false; } return _lkGo(b); };

/* ---------- lighting from a shot: open, link, unlink, create ---------- */
function lightDlg(sid) {
  const draw = () => {
    const x = rec('shots', sid); if (!x) return closeDlg();
    const s = sceneById(x.sceneId), mine = diagsForShot(x), others = S.plots.filter(p => !mine.includes(p) && (!p.sceneId || p.sceneId === x.sceneId));
    const card = (p, linked) => `<div class="dg-c"><button class="dg-th press" data-act="dg-open" data-id="${p.id}" title="Open diagram">${plSVG(p, { print: true })}</button><div class="dg-i"><b>${esc(p.name || 'Lighting diagram')}</b><span>${plural(plLights(p).length, 'light')} · ${plPower(p).w} W${!(p.shotIds || []).length && p.sceneId ? ' · whole scene' : ''}</span></div>
      <div class="dg-a">${linked ? ((p.shotIds || []).includes(sid) ? `<button class="btn ghost press" data-act="dg-unlink" data-id="${p.id}" data-shot="${sid}">Unlink</button>` : '') : `<button class="btn ghost press" data-act="dg-link" data-id="${p.id}" data-shot="${sid}">${icon('plus')}Use for this shot</button>`}<button class="btn plain press" data-act="dg-open" data-id="${p.id}">Open</button></div></div>`;
    openDlg(`<h3>Lighting for shot ${esc(shotTag(x))}</h3><div class="sub">${s ? esc(sceneTag(s)) + ' · ' : ''}${esc([x.size, x.move, x.lens].filter(Boolean).join(' · ') || 'Shot')}${x.desc ? ' · ' + esc(x.desc) : ''}</div>
      ${mine.length ? `<div class="dg-grid">${mine.map(p => card(p, true)).join('')}</div>` : `<p class="hint">No diagram lights this shot yet. Start one here and it opens already linked to scene ${esc(s ? s.no : '')} and shot ${esc(shotTag(x))}.</p>`}
      ${others.length ? `<div class="lk-gh" style="margin-top:14px">Other diagrams you could use<span>${others.length}</span></div><div class="dg-grid">${others.slice(0, 6).map(p => card(p, false)).join('')}</div>` : ''}
      <div class="dlg-foot"><button class="btn ghost press" data-act="dg-new" data-shot="${sid}">${icon('plus')}New diagram for this shot</button><button class="btn plain press" data-act="close-dlg">Done</button></div>`, { wide: true, rerender: draw });
  };
  draw();
}
A['shot-light'] = b => { lightDlg(b.closest('[data-id]').dataset.id); return false; };
A['dg-open'] = b => { S.opts.plot = b.dataset.id; if (typeof plSel !== 'undefined') plSel.id = null; closeDlg(); go('plots'); return false; };
A['dg-link'] = b => { const p = rec('plots', b.dataset.id), x = rec('shots', b.dataset.shot); if (!p || !x) return false; if (!p.sceneId) p.sceneId = x.sceneId; p.shotIds = [...new Set([...(p.shotIds || []), x.id])]; toast('Diagram linked to the shot'); };
A['dg-unlink'] = b => { const p = rec('plots', b.dataset.id); if (p) p.shotIds = (p.shotIds || []).filter(i => i !== b.dataset.shot); toast('Unlinked'); };
A['dg-new'] = b => {
  const x = rec('shots', b.dataset.shot); if (!x) return false; const s = sceneById(x.sceneId), p = NEW.plots();
  p.name = `Sc ${s ? s.no : ''}${x.no || ''}${s && s.set ? ' ' + s.set : ''}`.trim(); p.sceneId = x.sceneId; p.shotIds = [x.id];
  const cam = plNewItem('cam', '', p.w / 2, p.h - 120); cam.shotId = x.id; cam.label = 'A'; const mm = parseInt(x.lens, 10); if (mm) cam.lens = mm; cam.r = 0;
  p.items.push(cam); (s ? castOf2(s) : []).slice(0, 3).forEach((c, i) => { const a = plNewItem('actor', '', p.w / 2 + (i - 1) * 120, p.h / 2 - 40); a.r = 180; a.castId = c.id; a.label = c.character; p.items.push(a); });
  S.plots.push(p); S.opts.plot = p.id; if (typeof plSel !== 'undefined') plSel.id = null; closeDlg(); go('plots'); toast('Diagram started with the camera and cast placed'); return false;
};
const castOf2 = s => (s.castIds || []).map(c => S.cast.find(x => x.id === c)).filter(Boolean);

/* ---------- shot list: lighting button beside the reference button ---------- */
const _shA2 = V.shots.after;
V.shots.after = function () {
  _shA2 && _shA2.call(this);
  $$('#view .r[data-c="shots"] .sh-x').forEach(w => { const x = rec('shots', w.closest('[data-id]').dataset.id); if (!x) return; const n = diagsForShot(x).length;
    w.insertAdjacentHTML('afterbegin', `<button class="dg-b press ${n ? 'has' : ''}" data-act="shot-light" title="${n ? plural(n, 'lighting diagram') : 'Plan the light for this shot'}">${icon('sun')}${n ? `<b>${n}</b>` : ''}</button>`); });
};

/* ---------- storyboard: every frame shows what it is linked to ---------- */
const _sbA = V.storyboard.after;
V.storyboard.after = function () {
  _sbA && _sbA.call(this);
  $$('#view .sb-p[data-c="shots"]').forEach(a => {
    const x = rec('shots', a.dataset.id); if (!x) return; const ds = diagsForShot(x), rs = refsOf(x.id), ls = looksForShot(x.id).concat(looksForScene(x.sceneId));
    const d = document.createElement('div'); d.className = 'sb-links'; d.dataset.ro = 'ok';
    d.innerHTML = `<button class="lk press ${ds.length ? '' : 'nil'}" data-act="shot-light">${icon('sun')}<span>${ds.length ? esc(ds.length === 1 ? ds[0].name || 'Diagram' : ds.length + ' diagrams') : 'Light it'}</span></button>
      <button class="lk press ${rs.length ? '' : 'nil'}" data-act="shot-refs">${icon('image')}<span>${rs.length ? plural(rs.length, 'ref') : 'Refs'}</span></button>
      ${ls.length ? `<button class="lk press" data-act="lk-open" data-kind="shots" data-id="${x.id}">${icon('layers')}<span>${plural(ls.length, 'look')}</span></button>` : ''}
      <button class="lk all press" data-act="lk-open" data-kind="shots" data-id="${x.id}" title="Everything linked to this shot">${icon('layers')}<span>Links</span></button>`;
    a.appendChild(d);
  });
  $$('#view .sb-scene').forEach(sec => { const ad = sec.querySelector('[data-scene]'), h = sec.querySelector('.sb-sh'); if (!ad || !h) return; h.insertAdjacentHTML('beforeend', `<button class="lk press" data-act="lk-open" data-kind="scenes" data-id="${ad.dataset.scene}" data-ro="ok">${icon('layers')}<span>Scene links</span></button>`); });
};

/* ---------- moodboard: tag each look to scenes, shots and characters ---------- */
const _mbA = V.moodboard.after;
V.moodboard.after = function () {
  _mbA && _mbA.call(this);
  $$('#view figure.mb[data-c="refs"]').forEach(f => {
    const r = rec('refs', f.dataset.id); if (!r) return;
    const ss = (r.sceneIds || []).map(sceneById).filter(Boolean), xs = (r.shotIds || []).map(i => rec('shots', i)).filter(Boolean), cs = (r.castIds || []).map(i => rec('cast', i)).filter(Boolean);
    const chips = [...ss.map(s => `<span>Sc ${esc(s.no)}</span>`), ...xs.map(x => `<span>${esc(shotTag(x))}</span>`), ...cs.map(c => `<span>${esc(c.character)}</span>`)].join('');
    const d = document.createElement('div'); d.className = 'mb-links';
    d.innerHTML = `${chips ? `<button class="mb-lc press" data-act="lk-open" data-kind="refs" data-id="${r.id}" data-ro="ok">${chips}</button>` : ''}<button class="lk press ${chips ? '' : 'nil'}" data-act="mb-link">${icon('layers')}<span>${chips ? 'Edit links' : 'Link to scenes, shots, characters'}</span></button>`;
    f.querySelector('figcaption').appendChild(d);
  });
};
function mbLinkDlg(rid) {
  const draw = () => {
    const r = rec('refs', rid); if (!r) return closeDlg();
    const on = (k, v) => (r[k] || []).includes(v) ? 'on' : '', picked = (r.sceneIds || []).map(sceneById).filter(Boolean);
    openDlg(`<div class="mbl"><div class="mbl-img"><img data-img="${r.photo}" alt=""></div><div class="mbl-b"><h3>What this look is for</h3><div class="sub">${esc(r.caption || r.tag || 'Reference')}. Linked looks show up on the scene, its shots, the storyboard frames and the lighting diagrams.</div>
      <div class="lk-gh">Scenes<span>${(r.sceneIds || []).length || ''}</span></div><div class="fchips">${S.scenes.map(s => `<button class="fchip press ${on('sceneIds', s.id)}" data-act="mbl" data-k="sceneIds" data-v="${s.id}" data-r="${rid}">${esc(s.no)} ${esc(s.set || '')}</button>`).join('') || '<span class="hint">No scenes yet</span>'}</div>
      ${picked.length ? `<div class="lk-gh">Shots in those scenes<span>${(r.shotIds || []).length || ''}</span></div><div class="fchips">${picked.flatMap(s => sceneShots(s.id)).map(x => `<button class="fchip press ${on('shotIds', x.id)}" data-act="mbl" data-k="shotIds" data-v="${x.id}" data-r="${rid}">${esc(shotTag(x))} ${esc(x.size || '')}</button>`).join('') || '<span class="hint">No shots in these scenes yet</span>'}</div>` : ''}
      <div class="lk-gh">Characters<span>${(r.castIds || []).length || ''}</span></div><div class="fchips">${S.cast.map(c => `<button class="fchip press ${on('castIds', c.id)}" data-act="mbl" data-k="castIds" data-v="${c.id}" data-r="${rid}">${esc(c.character)}</button>`).join('') || '<span class="hint">No characters yet</span>'}</div></div></div>
      <div class="dlg-foot"><span></span><button class="btn plain press" data-act="mbl-done">Done</button></div>`, { wide: true, rerender: draw });
    hydrateImgs($('#dlg'));
  };
  draw();
}
A['mb-link'] = b => { mbLinkDlg(b.closest('[data-id]').dataset.id); return false; };
A['mbl'] = b => { const r = rec('refs', b.dataset.r); if (!r) return false; const l = refL(r, b.dataset.k), v = b.dataset.v, i = l.indexOf(v); i >= 0 ? l.splice(i, 1) : l.push(v);
  if (b.dataset.k === 'sceneIds' && i >= 0) r.shotIds = (r.shotIds || []).filter(x => (rec('shots', x) || {}).sceneId !== v); };
A['mbl-done'] = () => { closeDlg(); render(); return false; };

/* ---------- index cards: what each scene already has ---------- */
const _icA = V.cards.after;
V.cards.after = function () {
  _icA && _icA.call(this);
  $$('#view .ic[data-c="scenes"]').forEach(c => {
    const id = c.dataset.id, sh = sceneShots(id), drawn = sh.filter(x => x.photo).length, dg = plotsForScenes([id]).length, lk = looksForScene(id).length;
    const f = c.querySelector('.ic-f'); if (!f) return;
    f.insertAdjacentHTML('beforebegin', `<div class="ic-l" data-ro="ok"><span title="Shots">${icon('camera')}${sh.length}</span><span title="Frames drawn">${icon('pen')}${drawn}/${sh.length}</span><span title="Lighting diagrams">${icon('sun')}${dg}</span><span title="Looks">${icon('layers')}${lk}</span><button class="ib sm press" data-act="lk-open" data-kind="scenes" data-id="${id}" title="Everything linked to this scene">${icon('right')}</button></div>`);
  });
};

/* ---------- lighting diagram editor: link bar and storyboard thumbnails ---------- */
const _plA = V.plots.after;
V.plots.after = function () {
  _plA && _plA.call(this);
  const p = typeof curPlot === 'function' && curPlot(); if (!p) return;
  const top = $('#view .pl-top'); if (top && !$('#view .pl-links')) top.insertAdjacentHTML('afterend', `<div class="pl-links">${lkBar('plots', p.id)}</div>`);
  $$('#view .pl-shots [data-sid]').forEach(b => { const x = rec('shots', b.dataset.sid); if (x && x.photo) b.insertAdjacentHTML('afterbegin', `<img data-img="${x.photo}" alt="">`); });
  hydrateImgs($('#view'));
};

/* ---------- script navigator: each scene opens its web of links ---------- */
if (typeof spNavPaint === 'function') {
  const _spNP = spNavPaint;
  spNavPaint = function (P) {
    _spNP(P);
    if ((S.opts.spTab || 'scenes') !== 'scenes') return;
    $$('#spNavList .sp-nv[data-bid]').forEach(n => { const b = S.sp.blocks.find(x => x.id === n.dataset.bid); const s = b && b.sceneId && sceneById(b.sceneId); if (!s) return;
      const k = sceneShots(s.id).length; n.insertAdjacentHTML('beforeend', `<span class="sp-lk" data-act="lk-open" data-kind="scenes" data-id="${s.id}" title="Everything linked to this scene">${icon('layers')}${k || ''}</span>`); });
  };
}

RO_OK && RO_OK.add && ['shot-light', 'dg-open'].forEach(a => RO_OK.add(a));
