'use strict';
/* ============ Pre-production: breakdown, characters, index cards, storyboard, moodboard, sides, reports ============
   Everything reads the script (S.sp) through spAnalyze / spPaginate, and the scene records it keeps in S.scenes. */

const BD_CATS = [
  ['extras', 'Extras', '#2fa36b'], ['stunts', 'Stunts', '#f08c2e'], ['vehicles', 'Vehicles', '#d6409f'], ['props', 'Props', '#8e4ec6'],
  ['wardrobe', 'Wardrobe', '#e8a33d'], ['makeup', 'Makeup & hair', '#f07ca0'], ['sfx', 'Special effects', '#3e63dd'], ['vfx', 'Visual effects', '#00a2c7'],
  ['animals', 'Animals', '#a17c4f'], ['art', 'Set dressing', '#b08968'], ['greenery', 'Greenery', '#4caf50'], ['equipment', 'Special equipment', '#9a6b2f'],
  ['camera', 'Camera', '#c9a227'], ['sound', 'Sound', '#7c8a96'], ['music', 'Music', '#5bb0e8'], ['mfx', 'Mechanical effects', '#6e56cf'],
  ['security', 'Security', '#5a5a5a'], ['labor', 'Additional labour', '#909090'], ['misc', 'Miscellaneous', '#c2b280'],
];
const BD = Object.fromEntries(BD_CATS.map(([k, l, c]) => [k, { l, c }]));
const SB_ASPECT = [['16/9', '16:9'], ['2.39/1', '2.39:1 scope'], ['1.85/1', '1.85:1'], ['4/3', '4:3'], ['1/1', '1:1'], ['9/16', '9:16 vertical']];
const MB_TAGS = ['Look', 'Lighting', 'Colour', 'Wardrobe', 'Locations', 'Props', 'Camera', 'Casting', 'Other'];

SEEDS.push(s => { s.elements = []; s.refs = []; });
PATCHES.push(s => { if (!Array.isArray(s.elements)) s.elements = []; if (!Array.isArray(s.refs)) s.refs = []; });
Object.assign(TYPE, { elements: 'Element', refs: 'Reference' });
PHOTO_COLS.push('shots', 'refs');
NEW.elements = () => ({ id: uid(), cat: 'props', name: '', sceneIds: [], skip: [], auto: true, notes: '' });

/* breakdown colours, in the standard strip-board scheme */
const effTod = s => s.todEff || s.tod;
const stripColor = (ie, tod) => { const night = /NIGHT|DUSK|EVENING/i.test(tod || ''); return ie === 'EXT' ? (night ? '#3f9a54' : '#f2d04b') : (night ? '#4a78d0' : '#ffffff'); };
const stripName = (ie, tod) => `${ie === 'EXT' ? 'Ext' : 'Int'} ${/NIGHT|DUSK|EVENING/i.test(tod || '') ? 'night' : 'day'}`;

/* ---------- script scenes: text per scene, element matching ---------- */
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const elRe = name => new RegExp(`(^|[^\\p{L}\\p{N}])${escRe(name.trim().toUpperCase())}(?:S|ES)?(?=$|[^\\p{L}\\p{N}])`, 'u');
function scriptScenes() {
  const out = []; let cur = null;
  S.sp.blocks.forEach(b => {
    if (b.t === 'scene') { cur = { b, sid: b.sceneId, text: '', blocks: [] }; out.push(cur); }
    if (cur) { cur.blocks.push(b); if (b.t !== 'note' && b.t !== 'section') cur.text += '\n' + plain(b.x).toUpperCase(); }
  });
  return out;
}
function elScenes(el, ss = scriptScenes()) {
  const set = new Set(el.sceneIds || []);
  if (el.auto !== false && el.name.trim()) { const re = elRe(el.name); ss.forEach(x => { if (x.sid && re.test(x.text)) set.add(x.sid); }); }
  (el.skip || []).forEach(id => set.delete(id));
  return [...set].filter(id => sceneById(id));
}
function sceneElements(sid, ss = scriptScenes()) { return S.elements.filter(e => elScenes(e, ss).includes(sid)); }
const sceneNoList = ids => ids.map(sceneById).filter(Boolean).sort((a, b) => S.scenes.indexOf(a) - S.scenes.indexOf(b)).map(s => s.no).join(', ');

/* ---------- tagging from the script editor ---------- */
A['sp-tag'] = () => {
  const s = getSelection(), txt = s && !s.isCollapsed ? s.toString().replace(/\s+/g, ' ').trim() : '';
  if (!txt) return toast('Select a word or phrase in the script first, then tag it'), false;
  if (txt.length > 60) return toast('Select a shorter phrase, like a prop or a vehicle'), false;
  spRead();
  const ex = S.elements.find(e => e.name.trim().toUpperCase() === txt.toUpperCase());
  openDlg(`<div class="dlg"><h3>Tag “${esc(txt)}”</h3><div class="sub">Pick what it is. It is found in every scene that mentions it and shows on the breakdown sheets, the reports and the call sheets.${ex ? ` Already tagged as <b>${esc(BD[ex.cat].l)}</b>.` : ''}</div>
    <div class="bd-pick">${BD_CATS.map(([k, l, c]) => `<button class="press ${ex && ex.cat === k ? 'on' : ''}" data-act="bd-tag" data-cat="${k}" data-name="${esc(txt)}" style="--c:${c}"><i></i>${l}</button>`).join('')}</div>
    <div class="dlg-foot">${ex ? `<button class="link press" data-act="bd-untag" data-id="${ex.id}">Remove this tag</button>` : '<span></span>'}<button class="btn ghost press" data-act="close-dlg">Cancel</button></div></div>`);
  return false;
};
A['bd-tag'] = b => {
  const name = b.dataset.name, ex = S.elements.find(e => e.name.trim().toUpperCase() === name.toUpperCase());
  if (ex) ex.cat = b.dataset.cat; else S.elements.push(Object.assign(NEW.elements(), { name: titleCase(name), cat: b.dataset.cat }));
  closeDlg(); toast(`Tagged as ${BD[b.dataset.cat].l}`); return false;
};
A['bd-untag'] = b => { const i = S.elements.findIndex(e => e.id === b.dataset.id); if (i >= 0) S.elements.splice(i, 1); closeDlg(); toast('Tag removed'); return false; };
A['close-dlg'] = () => { closeDlg(); return false; };

/* highlight tagged words inside the editor (CSS Custom Highlight API: no DOM changes, caret-safe) */
let hlStyle = null;
spTags = function () {
  if (!window.CSS || !CSS.highlights || !window.Highlight) return;
  if (!hlStyle) { hlStyle = document.createElement('style'); hlStyle.textContent = BD_CATS.map(([k, , c]) => `::highlight(bd-${k}){background-color:${c}40;text-decoration:underline 2px ${c};text-underline-offset:3px}`).join('') + '::highlight(sp-find){background-color:#ffd54a}'; document.head.append(hlStyle); }
  BD_CATS.forEach(([k]) => CSS.highlights.delete('bd-' + k));
  const root = spEd(); if (!root || S.opts.bdHi === false || !S.elements.length) return;
  const sets = {}, els = S.elements.filter(e => e.name.trim().length > 1).map(e => ({ e, re: new RegExp(elRe(e.name).source, 'gu') }));
  [...root.children].forEach(blk => {
    if (blk.dataset.t === 'character') return;
    const nodes = [], w = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT); let txt = '';
    while (w.nextNode()) { nodes.push([w.currentNode, txt.length]); txt += w.currentNode.textContent; }
    if (!txt.trim()) return;
    const up = txt.toUpperCase();
    const at = off => { for (let i = nodes.length - 1; i >= 0; i--) if (nodes[i][1] <= off) return [nodes[i][0], off - nodes[i][1]]; return null; };
    els.forEach(({ e, re }) => {
      re.lastIndex = 0; let m;
      while ((m = re.exec(up))) {
        const s0 = m.index + m[1].length, s1 = m.index + m[0].length, a = at(s0), z = at(s1);
        if (a && z) { const r = new Range(); try { r.setStart(a[0], Math.min(a[1], a[0].length)); r.setEnd(z[0], Math.min(z[1], z[0].length)); (sets[e.cat] = sets[e.cat] || []).push(r); } catch {} }
        if (!m[0].length) re.lastIndex++;
      }
    });
  });
  Object.entries(sets).forEach(([k, rs]) => CSS.highlights.set('bd-' + k, new Highlight(...rs)));
};

/* ---------- Breakdown ---------- */
A['bd-tab'] = b => { S.opts.bdTab = b.dataset.tab; };
A['bd-cat'] = b => { S.opts.bdCat = S.opts.bdCat === b.dataset.cat ? '' : b.dataset.cat; };
A['bd-x'] = b => {
  const el = rec('elements', b.dataset.el), sid = b.dataset.scene; if (!el) return;
  if ((el.sceneIds || []).includes(sid)) el.sceneIds = el.sceneIds.filter(x => x !== sid);
  else el.skip = [...new Set([...(el.skip || []), sid])];
};
FORMS['bd-add'] = f => {
  const name = f.name.value.trim(); if (!name) return false;
  const sid = f.dataset.scene, cat = f.cat.value;
  let el = S.elements.find(e => e.name.trim().toUpperCase() === name.toUpperCase());
  if (!el) { el = Object.assign(NEW.elements(), { name, cat }); S.elements.push(el); }
  if (sid) { el.skip = (el.skip || []).filter(x => x !== sid); if (!elScenes(el).includes(sid)) el.sceneIds = [...new Set([...(el.sceneIds || []), sid])]; }
  S.opts.bdLastCat = cat;
};
A['bd-to-props'] = () => {
  const ss = scriptScenes(); let k = 0;
  S.elements.filter(e => ['props', 'wardrobe', 'vehicles', 'art'].includes(e.cat)).forEach(e => {
    const kind = { props: 'Prop', wardrobe: 'Wardrobe', vehicles: 'Vehicle', art: 'Set dressing' }[e.cat];
    const scenes = sceneNoList(elScenes(e, ss));
    const p = S.props.find(x => x.name.trim().toUpperCase() === e.name.trim().toUpperCase());
    if (p) { p.scenes = scenes; } else { S.props.push(Object.assign(NEW.props(), { name: e.name, kind, scenes, fromBreakdown: true })); k++; }
  });
  toast(k ? `Added ${plural(k, 'item')} to Props & wardrobe, scene numbers updated` : 'Props & wardrobe scene numbers updated');
};
A['bd-hi'] = () => { S.opts.bdHi = S.opts.bdHi === false; };
function bdSheet(s, ss, print) {
  const els = sceneElements(s.id, ss), byCat = {};
  els.forEach(e => (byCat[e.cat] = byCat[e.cat] || []).push(e));
  const cast = castNames(s), col = stripColor(s.ie, effTod(s));
  if (print) {
    const box = (l, c, items) => `<div class="bdp-box"><div class="bdp-h" style="border-color:${c}">${l}</div>${items.length ? items.map(x => `<div>${esc(x)}</div>`).join('') : '<div class="bdp-none"></div>'}</div>`;
    return `<div class="sheet doc bdp">
      <div class="bdp-top" style="background:${col}"><div><b>BREAKDOWN SHEET</b><span>${esc(S.meta.title || 'Untitled film')}</span></div><div class="bdp-no">${esc(s.no || '')}</div></div>
      <table class="bdp-meta"><tr><td><span>Scene</span>${esc(s.no || '')}</td><td><span>Int / Ext</span>${esc(s.ie)}</td><td><span>Day / Night</span>${esc(s.tod || '')}</td><td><span>Pages</span>${esc(s.pages || '')}</td><td><span>Script page</span>${esc(s.page || '')}</td><td><span>Strip</span>${stripName(s.ie, effTod(s))}</td></tr>
      <tr><td colspan="6"><span>Set</span>${esc((s.set || '').toUpperCase())}${s.locationId ? ` · ${esc((S.locations.find(l => l.id === s.locationId) || {}).name || '')}` : ''}</td></tr>
      <tr><td colspan="6"><span>Synopsis</span>${esc(s.synopsis || '')}</td></tr></table>
      <div class="bdp-grid">${box('Cast', '#e5484d', cast)}${BD_CATS.filter(([k]) => byCat[k] || ['extras', 'props', 'wardrobe', 'makeup', 'vehicles', 'sfx', 'stunts', 'art'].includes(k)).map(([k, l, c]) => box(l, c, (byCat[k] || []).map(e => e.name))).join('')}</div>
      ${s.notes ? `<div class="bdp-notes"><span>Notes</span>${esc(s.notes)}</div>` : ''}${foot()}</div>`;
  }
  const filt = S.opts.bdCat;
  return `<section class="card bd-sheet" data-c="scenes" data-id="${s.id}" style="--strip:${col}">
    <div class="bd-head"><span class="bd-no">${esc(s.no || '–')}</span><div class="bd-slug"><b>${esc(s.heading || sceneSlug(s))}</b><span>${stripName(s.ie, effTod(s))} · ${esc(s.pages || '0')} pg${s.page ? ` · script p. ${s.page}` : ''}${s.orphan ? ' · <em>removed from script</em>' : ''}</span></div>
      ${s.fromScript ? `<button class="ib sm press" data-act="sp-open-scene" data-scene="${s.id}" title="Open in script">${icon('pen')}</button>` : ''}</div>
    ${s.synopsis ? `<p class="bd-syn">${esc(s.synopsis)}</p>` : ''}
    <div class="bd-cats">
      <div class="bd-cat" style="--c:#e5484d"><span class="bd-l">Cast</span><div class="tags">${cast.map(c => `<span class="tag on">${esc(c)}</span>`).join('') || '<span class="hint">No speaking parts</span>'}</div></div>
      ${BD_CATS.filter(([k]) => byCat[k] && (!filt || filt === k)).map(([k, l, c]) => `<div class="bd-cat" style="--c:${c}"><span class="bd-l">${l}</span><div class="tags">${byCat[k].map(e => `<span class="tag el"><i></i>${esc(e.name)}<button class="press" data-act="bd-x" data-el="${e.id}" data-scene="${s.id}" title="Not in this scene" aria-label="Remove ${esc(e.name)} from this scene">${icon('x')}</button></span>`).join('')}</div></div>`).join('')}
    </div>
    <form class="bd-add" data-form="bd-add" data-scene="${s.id}"><input class="field" name="name" list="bdNames" placeholder="Add an element to this scene" autocomplete="off"><select class="sel" name="cat">${BD_CATS.map(([k, l]) => `<option value="${k}" ${k === (S.opts.bdLastCat || 'props') ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn ghost press">${icon('plus')}Add</button></form>
  </section>`;
}
V.breakdown = {
  title: 'Breakdown', icon: 'tag',
  badge: () => S.elements.length || '',
  render() {
    const ss = scriptScenes(), tab = S.opts.bdTab || 'sheets', filt = S.opts.bdCat;
    const counts = {}; S.elements.forEach(e => { counts[e.cat] = (counts[e.cat] || 0) + 1; });
    const list = filt ? S.scenes.filter(s => sceneElements(s.id, ss).some(e => e.cat === filt)) : S.scenes;
    return `${hero('Breakdown', 'Script breakdown.', `${plural(S.elements.length, 'element')} tagged across ${plural(S.scenes.length, 'scene')}. Select words in the script and press the tag button, or add them here. Anything tagged is found in every scene that mentions it.`,
      `${gbtn('Send to props list', 'bd-to-props', '', 'box')}${S.scenes.length ? btn('Print sheets', 'print-doc', 'data-doc="breakdown"', 'print') : ''}`)}
    <div class="seg-row"><div class="seg"><button class="press ${tab === 'sheets' ? 'on' : ''}" data-act="bd-tab" data-tab="sheets">Breakdown sheets</button><button class="press ${tab === 'elements' ? 'on' : ''}" data-act="bd-tab" data-tab="elements">Elements</button></div>
      <label class="sw sm"><input type="checkbox" ${S.opts.bdHi !== false ? 'checked' : ''} data-act-change="bd-hi" onchange="A['bd-hi']();save(true)"><span class="t"></span>Highlight tags in the script</label></div>
    <div class="fchips"><button class="fchip press ${!filt ? 'on' : ''}" data-act="bd-cat" data-cat="${filt || ''}">All</button>${BD_CATS.filter(([k]) => counts[k]).map(([k, l, c]) => `<button class="fchip press ${filt === k ? 'on' : ''}" data-act="bd-cat" data-cat="${k}" style="--c:${c}"><i class="sw-dot"></i>${l} <b>${counts[k]}</b></button>`).join('')}</div>
    <datalist id="bdNames">${S.elements.map(e => `<option value="${esc(e.name)}">`).join('')}</datalist>
    ${!S.scenes.length ? `<div class="card">${empty('No scenes yet', 'Write the script first. Every scene heading becomes a breakdown sheet here.', btn('Open the script', 'go', 'data-to="script"', 'script'))}</div>` : ''}
    ${tab === 'sheets' ? list.map(s => bdSheet(s, ss)).join('') : V.breakdown.elements(ss)}`;
  },
  elements(ss) {
    const filt = S.opts.bdCat;
    const groups = BD_CATS.filter(([k]) => S.elements.some(e => e.cat === k) && (!filt || filt === k));
    return `<section class="card"><form class="bd-add" data-form="bd-add" style="margin:0"><input class="field" name="name" placeholder="New element, e.g. Red umbrella" autocomplete="off"><select class="sel" name="cat">${BD_CATS.map(([k, l]) => `<option value="${k}" ${k === (filt || S.opts.bdLastCat || 'props') ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn plain press">${icon('plus')}Add</button></form></section>
    ${groups.map(([k, l, c]) => `<section class="card"><div class="card-head"><span class="ttl"><i class="sw-dot" style="--c:${c}"></i>${l}</span><span class="hint">${S.elements.filter(e => e.cat === k).length}</span></div>
      ${S.elements.filter(e => e.cat === k).map(e => { const sc = elScenes(e, ss); return `<div class="r" data-c="elements" data-id="${e.id}" style="--cols:1.2fr 150px 1fr auto auto">
        ${inp('name', e.name, 'Name', 'b')}${sel('cat', e.cat, BD_CATS.map(([a, b]) => [a, b]), 'w-auto', 'Category')}
        <span class="hint" title="Scenes">${sc.length ? 'Sc. ' + esc(sceneNoList(sc)) : 'Not found in any scene'}</span>
        <label class="sw sm" title="Find it automatically wherever the script mentions it"><input type="checkbox" data-k="auto" ${e.auto !== false ? 'checked' : ''}><span class="t"></span>Auto</label>
        <button class="ib sm danger press" data-act="del" title="Remove element">${icon('trash')}</button></div>`; }).join('')}</section>`).join('') || `<div class="card">${empty('Nothing tagged yet', 'Select a word in the script, like a prop or a car, and press the tag button in the toolbar.')}</div>`}`;
  },
  doc: () => DOCS.breakdown(),
};
DOCS.breakdown = () => { const ss = scriptScenes(); return S.scenes.map(s => bdSheet(s, ss, true)).join(''); };
A['sp-open-scene'] = b => { const s = sceneById(b.dataset.scene); const bl = s && S.sp.blocks.find(x => x.sceneId === s.id); if (bl) S.opts.spJump = bl.id; go('script'); return false; };

/* ---------- Characters ---------- */
function charStats() {
  const an = spAnalyze(), P = spPaginate(), by = {};
  an.chars.forEach((c, name) => {
    const ids = [...c.scenes]; let eighths8 = 0; ids.forEach(id => { eighths8 += P.eighthsOf(id); });
    by[name] = { cues: c.cues, words: c.words, scenes: ids.map(id => S.sp.blocks.find(b => b.id === id)).filter(Boolean), first: c.first, eighths: eighths8 };
  });
  return by;
}
V.characters = {
  title: 'Characters', icon: 'user',
  badge: () => S.cast.filter(c => c.character.trim()).length || '',
  render() {
    const st = charStats(), up = c => (c.character || '').trim().toUpperCase();
    const list = S.cast.filter(c => c.character.trim()).sort((a, b) => ((st[up(b)] || {}).cues || 0) - ((st[up(a)] || {}).cues || 0));
    const total = Object.values(st).reduce((a, x) => a + x.cues, 0) || 1;
    return `${hero('Characters', 'Who is in the story.', `${plural(list.length, 'character')}. Names come from the script automatically; add the description, age and arc here, and cast an actor in Cast.`, `${btn('Add character', 'add', 'data-c="cast"')}`)}
    ${list.length ? '' : `<div class="card">${empty('No characters yet', 'Write character names as cues in the script (Tab from action), and they appear here.', btn('Open the script', 'go', 'data-to="script"', 'script'))}</div>`}
    <div class="ch-grid">${list.map(c => {
      const s = st[up(c)], actors = c.people.map(person).filter(Boolean).map(p => p.name).filter(Boolean);
      const share = s ? Math.round(s.cues / total * 100) : 0;
      return `<section class="card ch" data-c="cast" data-id="${c.id}">
        <div class="ch-top"><span class="ch-av">${esc(initials(c.character))}</span><div class="ch-nm"><b>${esc(c.character)}</b><span>${esc(c.billing || '')}${actors.length ? ' · played by ' + esc(actors.join(', ')) : ' · <a href="#/cast">not cast yet</a>'}</span></div>
          ${c.fromScript ? `<button class="ib sm press" data-act="char-rename" title="Rename everywhere in the script">${icon('pen')}</button>` : `<button class="ib sm danger press" data-act="del" title="Remove">${icon('trash')}</button>`}</div>
        ${c.fromScript && c.inScript === false ? '<div class="cmp">No longer speaks in the script.</div>' : ''}
        ${s ? `<div class="ch-stats"><span><b>${s.scenes.length}</b> scenes</span><span><b>${s.cues}</b> lines</span><span><b>${s.words.toLocaleString('en-IN')}</b> words</span><span><b>${share}%</b> of dialogue</span></div>
          <div class="ch-bar"><i style="width:${share}%"></i></div>
          <div class="ch-sc">${s.scenes.map(b => `<button class="tag press" data-act="sp-goto-block" data-bid="${b.id}" title="${esc(plain(b.x).toUpperCase())}">${esc(b.no || '?')}</button>`).join('')}</div>` : !c.fromScript ? '<div class="hint">Not in the script yet. Write the name as a character cue to link it.</div>' : ''}
        <div class="ch-f">${c.fromScript ? '' : `<div class="mf"><label>Name</label>${inp('character', c.character, 'Character name')}</div>`}
          <div class="grid2 c2"><div class="mf"><label>Age</label>${inp('age', c.age || '', 'e.g. late 30s')}</div><div class="mf"><label>Gender</label>${inp('gender', c.gender || '', '')}</div></div>
          <div class="mf"><label>Description</label>${area('desc', c.desc || '', 'Look, background, how they speak')}</div>
          <div class="mf"><label>Arc</label>${area('arc', c.arc || '', 'Where they start, where they end')}</div>
          <div class="mf"><label>Wardrobe & look</label>${area('look', c.look || '', 'Costume changes, makeup, hair')}</div></div>
        <div class="ch-acts">${s ? `<button class="link press" data-act="char-hi" data-name="${esc(up(c))}">Highlight in script</button><button class="link press" data-act="char-sides" data-name="${esc(up(c))}">Sides</button>` : ''}<a class="link" href="#/cast">Casting</a></div>
      </section>`;
    }).join('')}</div>`;
  },
  doc: () => DOCS.characters(),
};
DOCS.characters = () => {
  const st = charStats(), up = c => (c.character || '').trim().toUpperCase();
  const list = S.cast.filter(c => c.character.trim());
  return doc(`${head('Character List', `<b>${plural(list.length, 'character')}</b>${today()}`)}
    <table style="margin-top:14px">${colg([18, 14, 8, 8, 8, 44])}${th(['Character', 'Actor', 'Scenes', 'Lines', 'Words', 'Description'])}
    ${list.map(c => { const s = st[up(c)]; return `<tbody><tr><td class="pos">${esc(c.character)}<span class="small">${esc([c.age, c.gender].filter(Boolean).join(', '))}</span></td><td>${esc(c.people.map(person).filter(Boolean).map(p => p.name).join(', '))}</td><td class="r-num">${s ? s.scenes.length : 0}</td><td class="r-num">${s ? s.cues : 0}</td><td class="r-num">${s ? s.words : 0}</td><td class="sub">${esc(c.desc || '')}${s ? `<span class="small">Sc. ${esc(s.scenes.map(b => b.no).join(', '))}</span>` : ''}</td></tr></tbody>`; }).join('')}</table>`);
};
A['char-hi'] = b => { S.opts.spHi = b.dataset.name; S.opts.spTab = 'chars'; go('script'); return false; };
A['char-sides'] = b => { S.opts.sidesChar = b.dataset.name; const st = charStats()[b.dataset.name]; if (st) S.opts.sidesScenes = st.scenes.map(x => x.id); S.opts.sidesMode = 'pick'; go('sides'); return false; };
A['sp-goto-block'] = b => { S.opts.spJump = b.dataset.bid; go('script'); return false; };
A['char-rename'] = b => {
  const c = rec('cast', b.closest('[data-id]').dataset.id); if (!c) return false;
  openDlg(`<div class="dlg"><h3>Rename ${esc(c.character)}</h3><div class="sub">Every cue in the script changes too. Extensions like (V.O.) are kept.</div>
    <input class="field" id="chNew" value="${esc(c.character)}" autocomplete="off"><div class="dlg-foot"><span></span><button class="btn plain press" data-act="char-rename-go" data-id="${c.id}">Rename</button></div></div>`);
  setTimeout(() => { const i = $('#chNew'); i.focus(); i.select(); }, 40); return false;
};
A['char-rename-go'] = b => {
  const c = rec('cast', b.dataset.id), nv = $('#chNew').value.trim(); if (!c || !nv) return false;
  const old = c.character.trim().toUpperCase(), NV = nv.toUpperCase(); let k = 0;
  S.sp.blocks.forEach(x => { if (x.t === 'character' && cueName(x.x) === old) { const ext = plain(x.x).replace(/^[^(^]*/, '').trim(); x.x = esc(NV) + (ext ? ' ' + esc(ext) : ''); k++; } });
  const re = new RegExp(`\\b${escRe(old)}\\b`, 'g');
  S.sp.blocks.forEach(x => { if (x.t === 'action' && re.test(x.x)) x.x = x.x.replace(re, NV); });
  c.character = nv; spSync(); closeDlg(); toast(`Renamed ${plural(k, 'cue')}`); return false;
};

/* ---------- Index cards (scene outline) ---------- */
V.cards = {
  title: 'Index cards', icon: 'grid',
  render() {
    const ss = scriptScenes(), P = spPaginate();
    const items = []; S.sp.blocks.forEach(b => { if (b.t === 'section') items.push({ sec: b }); if (b.t === 'scene') items.push({ sc: ss.find(x => x.b === b) }); });
    return `${hero('Outline', 'Index cards.', `${plural(ss.length, 'scene')}, ${plural(P.pages.length, 'page')}. Drag a card to move the whole scene in the script. Synopses here print on the breakdown and the call sheets.`, `${btn('Open script', 'go', 'data-to="script"', 'script')}`)}
    <div class="ic-grid" id="icGrid">${items.map(it => {
      if (it.sec) return `<div class="ic-sec">${esc(plain(it.sec.x))}</div>`;
      const x = it.sc, s = x.sid && sceneById(x.sid), h = parseHeading(x.b.x), col = stripColor(h.ie, s ? effTod(s) : h.tod);
      const chars = s ? castNames(s) : [];
      return `<article class="ic press" draggable="true" data-bid="${x.b.id}" ${s ? `data-c="scenes" data-id="${s.id}"` : ''} style="--strip:${col}">
        <div class="ic-h"><span class="ic-no">${esc(x.b.no || '')}</span><b>${esc(plain(x.b.x).toUpperCase() || 'UNTITLED SCENE')}</b></div>
        ${s ? area('synopsis', s.synopsis, 'What happens', 'ic-syn') : ''}
        <div class="ic-f"><span>${fmtPages(P.eighthsOf(x.b.id))} pg</span><span class="ic-ch">${esc(chars.slice(0, 4).join(', '))}${chars.length > 4 ? ' +' + (chars.length - 4) : ''}</span><button class="ib sm press" data-act="sp-goto-block" data-bid="${x.b.id}" title="Open in script">${icon('pen')}</button></div>
      </article>`;
    }).join('')}
      <form class="ic ic-new" data-form="ic-new"><b>New scene</b><input class="field" name="h" placeholder="INT. KITCHEN - NIGHT" autocomplete="off"><button class="btn ghost press">${icon('plus')}Add to the end</button></form></div>`;
  },
  live(t) { const r = bound(t); if (r && t.dataset.k === 'synopsis') r.autoSyn = false; },
  after() {
    const g = $('#icGrid'); let drag = null;
    g.addEventListener('dragstart', e => { const c = e.target.closest('.ic[data-bid]'); if (!c || e.target.matches('textarea')) return; drag = c.dataset.bid; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; });
    g.addEventListener('dragover', e => { if (!drag) return; e.preventDefault(); $$('.ic', g).forEach(x => x.classList.remove('over')); const c = e.target.closest('.ic[data-bid]'); if (c) c.classList.add('over'); });
    g.addEventListener('drop', e => { e.preventDefault(); const c = e.target.closest('.ic[data-bid]'); if (drag && c && c.dataset.bid !== drag) { spMoveScene(drag, c.dataset.bid); render(); toast('Scene moved in the script'); } drag = null; });
    g.addEventListener('dragend', () => { drag = null; $$('.ic', g).forEach(x => x.classList.remove('over', 'drag')); });
  },
};
FORMS['ic-new'] = f => { const h = f.h.value.trim(); if (!h) return false; S.sp.blocks.push({ id: uid(), t: 'scene', x: esc(h.toUpperCase()) }, { id: uid(), t: 'action', x: '' }); spSync(); };
V.scenes.live = t => { const r = bound(t); if (r && t.dataset.k === 'synopsis') r.autoSyn = false; };

/* ---------- Storyboard ---------- */
let sbTarget = null;
A['sb-up'] = b => { const row = b.closest('[data-id]'); photoTarget = { c: 'shots', id: row.dataset.id }; $('#photoIn').click(); return false; };
A['sb-scene'] = b => { S.opts.sbScene = b.dataset.scene; };
V.storyboard = {
  title: 'Storyboard', icon: 'image',
  badge: () => { const n = S.shots.filter(s => s.photo).length; return n ? `${n}/${S.shots.length}` : ''; },
  render() {
    const asp = S.opts.sbAspect || '16/9', pick = S.opts.sbScene || 'all';
    const scenes = S.scenes.filter(s => pick === 'all' || s.id === pick);
    return `${hero('Storyboard', 'Frame by frame.', `${plural(S.shots.length, 'shot')}, ${S.shots.filter(s => s.photo).length} with a frame. Every panel is a shot from the shot list: draw it, drop a photo or a reference frame.`,
      `<select class="sel" data-opt="sbAspect" aria-label="Frame shape">${SB_ASPECT.map(([v, l]) => `<option value="${v}" ${v === asp ? 'selected' : ''}>${l}</option>`).join('')}</select>${S.shots.length ? btn('Print', 'print-doc', 'data-doc="storyboard"', 'print') : ''}`)}
    <div class="fchips"><button class="fchip press ${pick === 'all' ? 'on' : ''}" data-act="sb-scene" data-scene="all">All scenes</button>${S.scenes.map(s => `<button class="fchip press ${pick === s.id ? 'on' : ''}" data-act="sb-scene" data-scene="${s.id}">${esc(sceneTag(s))}</button>`).join('')}</div>
    ${!S.scenes.length ? `<div class="card">${empty('No scenes yet', 'Write the script first, then add shots to each scene here or in the shot list.', btn('Open the script', 'go', 'data-to="script"', 'script'))}</div>` : ''}
    ${scenes.map(s => { const sh = sceneShots(s.id); return `<section class="sb-scene" style="--strip:${stripColor(s.ie, effTod(s))}">
      <div class="sb-sh"><span class="bd-no">${esc(s.no || '')}</span><b>${esc(s.heading || sceneSlug(s))}</b><span class="hint">${plural(sh.length, 'shot')}</span></div>
      <div class="sb-grid" style="--asp:${asp}">${sh.map(x => `<article class="sb-p" data-c="shots" data-id="${x.id}">
        <div class="sb-frame">${x.photo ? `<img data-img="${x.photo}" alt="" data-act="photo">` : `<div class="sb-empty"><button class="btn ghost press" data-act="sb-draw">${icon('pen')}Draw</button><button class="btn ghost press" data-act="sb-up">${icon('upload')}Photo</button></div>`}
          <span class="sb-tag">${esc(s.no || '')}${esc(x.no)}</span>${x.photo ? `<button class="ib sm press sb-edit" data-act="sb-draw" title="Draw over this frame">${icon('pen')}</button>` : ''}</div>
        <div class="sb-meta">${sel('size', x.size, SIZES, 'w-auto', 'Shot size')}${sel('move', x.move, MOVES, 'w-auto', 'Camera move')}${inp('lens', x.lens, 'Lens', 'w-auto')}</div>
        ${area('desc', x.desc, 'Action in the frame')}${inp('audio', x.audio || '', 'Dialogue / sound', 'sb-au')}
      </article>`).join('')}<button class="sb-add press" data-act="add" data-c="shots" data-scene="${s.id}">${icon('plus')}<span>Add shot</span></button></div></section>`; }).join('')}`;
  },
  doc: () => DOCS.storyboard(),
};
DOCS.storyboard = () => {
  const asp = S.opts.sbAspect || '16/9', out = [];
  S.scenes.forEach(s => { const sh = sceneShots(s.id); for (let i = 0; i < sh.length; i += 6) out.push({ s, sh: sh.slice(i, i + 6), part: i }); });
  return out.map(({ s, sh }) => doc(`${head('Storyboard', `<b>${esc(sceneTag(s))}</b>${esc(s.heading || sceneSlug(s))}`)}
    <div class="sbp" style="--asp:${asp}">${sh.map(x => `<div class="sbp-p"><div class="sbp-f">${x.photo ? `<img data-img="${x.photo}" alt="">` : ''}</div><div class="sbp-c"><b>${esc(s.no || '')}${esc(x.no)}</b> ${esc([x.size, x.move, x.lens].filter(Boolean).join(' · '))}</div><div class="sbp-d">${esc(x.desc || '')}${x.audio ? `<i>${esc(x.audio)}</i>` : ''}</div></div>`).join('')}</div>`)).join('') || doc(`${head('Storyboard')}<p>No shots yet.</p>`);
};
/* sketch pad */
A['sb-draw'] = b => { const row = b.closest('[data-id]'); sbTarget = row.dataset.id; sbOpen(); return false; };
async function sbOpen() {
  const x = rec('shots', sbTarget); if (!x) return;
  const [aw, ah] = (S.opts.sbAspect || '16/9').split('/').map(Number), W = 1280, H = Math.round(W * ah / aw);
  openDlg(`<div class="dlg sb-dlg"><h3>Shot ${esc((sceneById(x.sceneId) || {}).no || '')}${esc(x.no)}</h3><div class="sub">${esc(x.desc || 'Sketch the frame. Stick figures are fine.')}</div>
    <div class="sb-tools"><button class="pen-c press on" data-pc="#1b1b1b" style="--c:#1b1b1b" title="Ink"></button><button class="pen-c press" data-pc="#8a8a8a" style="--c:#8a8a8a" title="Grey"></button><button class="pen-c press" data-pc="#9B3423" style="--c:#9B3423" title="Red, for movement"></button><button class="pen-c press" data-pc="#2f6fd6" style="--c:#2f6fd6" title="Blue"></button><button class="pen-c press" data-pc="erase" title="Eraser" style="--c:#fff">${icon('x')}</button>
      <span class="sp-sep"></span><input type="range" id="sbSize" min="1" max="30" value="4" aria-label="Brush size"><span class="sp-sep"></span>
      <button class="btn ghost press" id="sbArrow" title="Draw a straight arrow for camera or actor movement">Arrow</button><button class="btn ghost press" id="sbThirds">Thirds</button><button class="btn ghost press" id="sbUndo">${icon('undo')}Undo</button><button class="btn ghost press" id="sbClear">Clear</button></div>
    <div class="sb-pad" style="aspect-ratio:${aw}/${ah};--ar:${aw / ah}"><canvas id="sbC" width="${W}" height="${H}"></canvas><canvas id="sbG" width="${W}" height="${H}"></canvas></div>
    <div class="dlg-foot"><span class="hint">Draws with a mouse, finger or Apple Pencil. With a pencil, your palm is ignored. Ctrl or Cmd Z undoes.</span><button class="btn plain press" id="sbSave">Save frame</button></div></div>`, { wide: true });
  const c = $('#sbC'), g = c.getContext('2d'), guide = $('#sbG').getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
  if (x.photo) { const u = await blobURL(x.photo); if (u) await new Promise(r => { const im = new Image(); im.onload = () => { const k = Math.min(W / im.width, H / im.height); g.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); r(); }; im.onerror = r; im.src = u; }); }
  let color = '#1b1b1b', arrow = false, last = null, start = null, before = null; const hist = [g.getImageData(0, 0, W, H)];
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const size = () => +$('#sbSize').value * (color === 'erase' ? 4 : 1) * (e => e)(1);
  let penSeen = false, activeId = null;
  c.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') penSeen = true;
    if ((penSeen && e.pointerType === 'touch') || activeId !== null) return; /* palm rejection: once a pencil is used, fingers do not draw */
    e.preventDefault(); activeId = e.pointerId; try { c.setPointerCapture(e.pointerId); } catch {} last = start = pos(e); before = g.getImageData(0, 0, W, H);
  });
  c.addEventListener('pointermove', e => {
    if (!last || e.pointerId !== activeId) return; e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; /* every sample the pencil sent, for smooth lines */
    g.strokeStyle = color === 'erase' ? '#fff' : color;
    if (arrow) { g.lineWidth = size(); g.putImageData(before, 0, 0); drawArrow(g, start, pos(e)); return; }
    for (const ev of (evs.length ? evs : [e])) { const p = pos(ev), pr = ev.pressure && ev.pointerType === 'pen' ? 0.3 + ev.pressure * 1.1 : 1; g.lineWidth = size() * pr; g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; }
  });
  const sbKey = e => { if (!$('#sbC')) return document.removeEventListener('keydown', sbKey); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $('#sbUndo').click(); } };
  document.addEventListener('keydown', sbKey);
  const up = e => { if (e && activeId !== null && e.pointerId !== activeId) return; activeId = null; if (!last) return; last = null; hist.push(g.getImageData(0, 0, W, H)); if (hist.length > 40) hist.shift(); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  function drawArrow(ctx, a, b) { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 18 + ctx.lineWidth * 2; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.moveTo(b[0] - L * Math.cos(ang - .45), b[1] - L * Math.sin(ang - .45)); ctx.lineTo(...b); ctx.lineTo(b[0] - L * Math.cos(ang + .45), b[1] - L * Math.sin(ang + .45)); ctx.stroke(); }
  $$('.pen-c').forEach(p => p.onclick = () => { color = p.dataset.pc; $$('.pen-c').forEach(q => q.classList.toggle('on', q === p)); });
  $('#sbArrow').onclick = e => { arrow = !arrow; e.currentTarget.classList.toggle('on', arrow); };
  $('#sbThirds').onclick = e => { const on = e.currentTarget.classList.toggle('on'); guide.clearRect(0, 0, W, H); if (on) { guide.strokeStyle = 'rgba(210,54,43,.5)'; guide.lineWidth = 2; [1, 2].forEach(i => { guide.beginPath(); guide.moveTo(W * i / 3, 0); guide.lineTo(W * i / 3, H); guide.moveTo(0, H * i / 3); guide.lineTo(W, H * i / 3); guide.stroke(); }); } };
  $('#sbUndo').onclick = () => { if (hist.length > 1) { hist.pop(); g.putImageData(hist[hist.length - 1], 0, 0); } };
  $('#sbClear').onclick = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); hist.push(g.getImageData(0, 0, W, H)); };
  $('#sbSave').onclick = () => c.toBlob(async blob => {
    const key = 'img_' + uid(); await idb.put(key, blob);
    const r = rec('shots', sbTarget); if (r) { r.photo = key; } save(true); closeDlg(); toast('Frame saved');
  }, 'image/jpeg', .86);
}

/* ---------- Moodboard ---------- */
A['mb-add'] = () => { $('#mbIn').click(); return false; };
A['mb-tag'] = b => { S.opts.mbTag = S.opts.mbTag === b.dataset.tag ? '' : b.dataset.tag; };
async function mbFiles(list) {
  let k = 0;
  for (const f of list) { if (!/^image\//.test(f.type)) continue; try { const b = await shrinkImage(f, 1400), key = 'img_' + uid(); await idb.put(key, b); S.refs.push({ id: uid(), photo: key, caption: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), tag: S.opts.mbTag || 'Look' }); k++; } catch {} }
  save(true); render(); if (k) toast(`Added ${plural(k, 'image')}`); else toast('No images found');
}
V.moodboard = {
  title: 'Moodboard', icon: 'layers',
  badge: () => S.refs.length || '',
  render() {
    const t = S.opts.mbTag, list = S.refs.filter(r => !t || r.tag === t);
    return `${hero('Look book', 'Moodboard.', `${plural(S.refs.length, 'reference')}. Frames, colour, light, wardrobe and places that show how the film should feel. Drop images anywhere on this page.`, `${S.refs.length ? gbtn('Print', 'print-doc', 'data-doc="moodboard"', 'print') : ''}${btn('Add images', 'mb-add', '', 'upload')}`)}
    <div class="fchips"><button class="fchip press ${!t ? 'on' : ''}" data-act="mb-tag" data-tag="${t || ''}">All</button>${MB_TAGS.map(x => { const k = S.refs.filter(r => r.tag === x).length; return `<button class="fchip press ${t === x ? 'on' : ''}" data-act="mb-tag" data-tag="${x}">${x}${k ? ` <b>${k}</b>` : ''}</button>`; }).join('')}</div>
    ${list.length ? `<div class="mb-grid">${list.map(r => `<figure class="mb" data-c="refs" data-id="${r.id}"><button class="mb-img press" data-act="photo"><img data-img="${r.photo}" alt="${esc(r.caption)}"></button>
      <figcaption>${inp('caption', r.caption, 'Caption')}<div class="mb-row">${sel('tag', r.tag, MB_TAGS, 'w-auto', 'Group')}<button class="ib sm danger press" data-act="del" title="Remove">${icon('trash')}</button></div></figcaption></figure>`).join('')}</div>`
      : `<div class="drop" id="mbDrop"><b>Drop reference images here</b>stills from films, photos, paintings, colour palettes${`<div>${btn('Choose images', 'mb-add', '', 'upload')}</div>`}</div>`}
    <input type="file" id="mbIn" accept="image/*" multiple hidden>`;
  },
  after() {
    $('#mbIn').addEventListener('change', e => { const l = [...e.target.files]; e.target.value = ''; if (l.length) mbFiles(l); });
    const v = $('#view');
    v.ondragover = e => { if (route === 'moodboard') { e.preventDefault(); } };
    v.ondrop = e => { if (route !== 'moodboard' || !e.dataTransfer.files.length) return; e.preventDefault(); mbFiles([...e.dataTransfer.files]); };
  },
  doc: () => DOCS.moodboard(),
};
DOCS.moodboard = () => {
  const out = []; MB_TAGS.forEach(t => { const l = S.refs.filter(r => r.tag === t); for (let i = 0; i < l.length; i += 6) out.push([t, l.slice(i, i + 6)]); });
  return out.map(([t, l]) => doc(`${head('Moodboard', `<b>${t}</b>${today()}`)}<div class="mbp">${l.map(r => `<figure><img data-img="${r.photo}" alt=""><figcaption>${esc(r.caption)}</figcaption></figure>`).join('')}</div>`)).join('') || doc(`${head('Moodboard')}<p>No references yet.</p>`);
};

/* ---------- Sides ---------- */
function sidesBlocks(ids) {
  const out = []; ids.forEach(bid => { const r = spSceneRange(bid); if (r) out.push(...S.sp.blocks.slice(r[0], r[1])); });
  return out;
}
function sidesSel() {
  const mode = S.opts.sidesMode || 'day';
  if (mode === 'day') { const d = S.days.find(x => x.id === S.opts.sidesDay) || S.days[0]; return d ? d.sceneIds.map(id => (S.sp.blocks.find(b => b.sceneId === id) || {}).id).filter(Boolean) : []; }
  const all = new Set(S.sp.blocks.filter(b => b.t === 'scene').map(b => b.id));
  return (S.opts.sidesScenes || []).filter(id => all.has(id));
}
function sidesOpts(name) {
  const d = (S.opts.sidesMode || 'day') === 'day' && (S.days.find(x => x.id === S.opts.sidesDay) || S.days[0]);
  const hi = name !== undefined ? name : S.opts.sidesChar || '';
  return { header: `SIDES${d ? ` · DAY ${S.days.indexOf(d) + 1}${d.date ? ' · ' + fmtDate(d.date, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}` : ''}${hi ? ' · ' + hi : ''}`, hi, watermark: S.opts.sidesWm === undefined ? (hi || '') : S.opts.sidesWm.replace('{name}', hi), noRev: true, pageOne: true };
}
A['sides-mode'] = b => { S.opts.sidesMode = b.dataset.mode; };
A['sides-sc'] = b => { const id = b.dataset.bid, l = new Set(S.opts.sidesScenes || []); l.has(id) ? l.delete(id) : l.add(id); S.opts.sidesScenes = [...l]; S.opts.sidesMode = 'pick'; };
A['sides-all'] = b => { S.opts.sidesScenes = b.dataset.on ? S.sp.blocks.filter(x => x.t === 'scene').map(x => x.id) : []; };
A['sides-print'] = () => { const ids = sidesSel(); if (!ids.length) return toast('Pick at least one scene'), false; printScreenplay(sidesBlocks(ids), sidesOpts()); return false; };
A['sides-each'] = () => {
  const ids = sidesSel(); if (!ids.length) return toast('Pick at least one scene'), false;
  const blocks = sidesBlocks(ids), names = [...new Set(blocks.filter(b => b.t === 'character').map(b => cueName(b.x)).filter(Boolean))];
  if (!names.length) return toast('Nobody speaks in these scenes'), false;
  const paper = SP_PAPER[S.sp.set.paper] || SP_PAPER.letter;
  let st = $('#spPageStyle'); if (!st) { st = document.createElement('style'); st.id = 'spPageStyle'; document.head.append(st); }
  st.textContent = `@media print{@page{size:${paper.w} ${paper.h};margin:0}}`;
  printHTML(names.map(nm => spPagesHTML(blocks, sidesOpts(nm))).join(''));
  toast(`Printing a set for each of ${plural(names.length, 'actor')}`); return false;
};
V.sides = {
  title: 'Sides', icon: 'side',
  render() {
    const mode = S.opts.sidesMode || 'day', ids = sidesSel(), blocks = sidesBlocks(ids);
    const names = [...new Set(S.sp.blocks.filter(b => b.t === 'character').map(b => cueName(b.x)).filter(Boolean))].sort();
    const heads = S.sp.blocks.filter(b => b.t === 'scene'), o = sidesOpts();
    return `${hero('Sides', 'Pages for the actors.', 'Pick a shoot day or the scenes you need, highlight one actor\'s lines and print. Each set carries a watermark so copies can be traced.', `${gbtn('A set per actor', 'sides-each', '', 'user')}${btn('Print sides', 'sides-print', '', 'print')}`)}
    <div class="sides">
      <section class="card sides-ctl">
        <div class="seg"><button class="press ${mode === 'day' ? 'on' : ''}" data-act="sides-mode" data-mode="day">Shoot day</button><button class="press ${mode === 'pick' ? 'on' : ''}" data-act="sides-mode" data-mode="pick">Pick scenes</button></div>
        ${mode === 'day' ? (S.days.length ? `<label class="fl">Day</label><select class="field" data-opt="sidesDay">${S.days.map((d, i) => `<option value="${d.id}" ${d.id === (S.opts.sidesDay || S.days[0].id) ? 'selected' : ''}>Day ${i + 1}${d.date ? ' · ' + fmtDate(d.date) : ''} · ${plural(d.sceneIds.length, 'scene')}</option>`).join('')}</select>` : `<div class="hint" style="margin-top:10px">No shoot days yet. Plan them in <a href="#/schedule">Schedule</a>, or pick scenes.</div>`)
          : `<div class="sides-sc">${heads.map(b => `<label class="ck-row"><input type="checkbox" data-act="sides-sc" data-bid="${b.id}" ${ids.includes(b.id) ? 'checked' : ''}><span><b>${esc(b.no || '')}</b> ${esc(plain(b.x).toUpperCase())}</span></label>`).join('') || '<div class="hint">No scenes in the script yet.</div>'}</div>
          <div style="display:flex;gap:12px;margin-top:6px"><button class="link press" data-act="sides-all" data-on="1">All</button><button class="link press" data-act="sides-all">None</button></div>`}
        <label class="fl">Highlight lines for</label><select class="field" data-opt="sidesChar"><option value="">Nobody</option>${names.map(nm => `<option ${nm === S.opts.sidesChar ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select>
        <label class="fl">Watermark</label><input class="field" data-opt="sidesWm" value="${esc(S.opts.sidesWm === undefined ? '' : S.opts.sidesWm)}" placeholder="The actor's name">
        <div class="hint" style="margin-top:12px">${plural(ids.length, 'scene')} · ${plural(blocks.length ? spPaginate(blocks).pages.length : 0, 'page')}</div>
      </section>
      <div class="sides-prev">${ids.length ? spPagesHTML(blocks, o) : `<div class="card">${empty('Nothing picked yet', 'Choose a shoot day or tick scenes on the left.')}</div>`}</div>
    </div>`;
  },
  doc: () => spPagesHTML(sidesBlocks(sidesSel()), sidesOpts()),
};
/* checkboxes with data-act: keep their checked state change */
document.addEventListener('change', e => { if (e.target.matches('input[type=checkbox][data-act="sides-sc"]')) { /* handled by click */ } });

/* ---------- Reports ---------- */
function bar(rows, total, fmt = x => x) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="rp-bars">${rows.map(([l, v, c]) => `<div class="rp-b"><span class="rp-l">${esc(l)}</span><span class="rp-tr"><i style="width:${v / max * 100}%;${c ? `background:${c}` : ''}"></i></span><span class="rp-v">${fmt(v)}${total ? ` <em>${Math.round(v / total * 100)}%</em>` : ''}</span></div>`).join('')}</div>`;
}
function reportData() {
  const P = spPaginate(), an = P.an, ss = scriptScenes();
  const scenes = S.scenes.filter(s => !s.orphan), e8 = s => eighths(s.pages);
  const tot8 = scenes.reduce((a, s) => a + e8(s), 0) || 1;
  const grp = f => { const m = {}; scenes.forEach(s => { const k = f(s); if (!m[k]) m[k] = [0, 0]; m[k][0]++; m[k][1] += e8(s); }); return m; };
  const ie = grp(s => s.ie === 'INT/EXT' ? 'INT/EXT' : s.ie), dn = grp(s => /NIGHT|DUSK|EVENING/i.test(effTod(s)) ? 'Night' : 'Day'), sets = grp(s => s.set || 'Untitled set');
  const strip = grp(s => stripName(s.ie, effTod(s)));
  const chars = [...an.chars.values()].sort((a, b) => b.cues - a.cues);
  const els = BD_CATS.map(([k, l, c]) => [l, S.elements.filter(e => e.cat === k).length, c]).filter(x => x[1]);
  const words = S.sp.blocks.reduce((a, b) => a + (SP_FMT[b.t] ? plain(b.x).split(/\s+/).filter(Boolean).length : 0), 0);
  const dlg = S.sp.blocks.filter(b => b.t === 'dialogue').reduce((a, b) => a + plain(b.x).split(/\s+/).filter(Boolean).length, 0);
  return { P, an, ss, scenes, tot8, ie, dn, sets, strip, chars, els, words, dlg };
}
V.reports = {
  title: 'Reports', icon: 'chart',
  render() {
    const d = reportData(), pages = d.P.pages.length;
    const tile = (v, l) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`;
    const pg = v => fmtPages(v) + ' pg';
    return `${hero('Reports', 'The script in numbers.', 'Page counts, day and night, sets, characters and tagged elements, worked out from the script as you write.', `${btn('Print', 'print-doc', 'data-doc="reports"', 'print')}`)}
    <div class="stats">${tile(pages, 'Pages')}${tile(d.scenes.length, 'Scenes')}${tile(fmtMin(pages), 'Screen time, about')}${tile(d.chars.length, 'Speaking parts')}${tile(Object.keys(d.sets).length, 'Sets')}${tile(d.words ? Math.round(d.dlg / d.words * 100) + '%' : '0%', 'Dialogue')}</div>
    <div class="grid2 c2" style="align-items:start">
      <section class="card"><div class="card-head"><span class="ttl">Interior and exterior</span><span class="hint">by pages</span></div>${bar(Object.entries(d.ie).map(([k, v]) => [k, v[1], k === 'EXT' ? '#e8c341' : k === 'INT' ? 'var(--ink)' : '#999']), d.tot8, pg)}</section>
      <section class="card"><div class="card-head"><span class="ttl">Day and night</span><span class="hint">by pages</span></div>${bar(Object.entries(d.dn).map(([k, v]) => [k, v[1], k === 'Night' ? '#4a78d0' : '#e8c341']), d.tot8, pg)}</section>
      <section class="card"><div class="card-head"><span class="ttl">Strip colours</span><span class="hint">scenes</span></div>${bar(Object.entries(d.strip).map(([k, v]) => [k, v[0], stripColor(/Ext/.test(k) ? 'EXT' : 'INT', /night/.test(k) ? 'NIGHT' : 'DAY')]), d.scenes.length)}</section>
      <section class="card"><div class="card-head"><span class="ttl">Tagged elements</span><a class="link" href="#/breakdown">Breakdown</a></div>${d.els.length ? bar(d.els) : '<div class="hint">Nothing tagged yet.</div>'}</section>
    </div>
    <section class="card"><div class="card-head"><span class="ttl">Characters</span><a class="link" href="#/characters">Characters</a></div>
      <table class="rp-t"><thead><tr><th>Character</th><th>Scenes</th><th>Lines</th><th>Words</th><th>First scene</th></tr></thead><tbody>${d.chars.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${c.scenes.size}</td><td>${c.cues}</td><td>${c.words.toLocaleString('en-IN')}</td><td>${esc(c.first ? c.first.no || '' : '')}</td></tr>`).join('') || '<tr><td colspan="5" class="hint">No characters yet.</td></tr>'}</tbody></table></section>
    <section class="card"><div class="card-head"><span class="ttl">Sets</span><span class="hint">most pages first</span></div>
      <table class="rp-t"><thead><tr><th>Set</th><th>Scenes</th><th>Pages</th><th>Scene numbers</th></tr></thead><tbody>${Object.entries(d.sets).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${v[0]}</td><td>${fmtPages(v[1])}</td><td class="hint">${esc(d.scenes.filter(s => (s.set || 'Untitled set') === k).map(s => s.no).join(', '))}</td></tr>`).join('') || '<tr><td colspan="4" class="hint">No scenes yet.</td></tr>'}</tbody></table></section>`;
  },
  doc: () => DOCS.reports(),
};
DOCS.reports = () => {
  const d = reportData(), pages = d.P.pages.length;
  const row = (a, b) => `<tr><td>${esc(a)}</td><td class="r-num">${b}</td></tr>`;
  return doc(`${head('Script Report', `<b>${plural(pages, 'page')}</b>${plural(d.scenes.length, 'scene')}`)}
    <table style="margin-top:14px">${colg([70, 30])}${th(['Summary', 'Total'])}<tbody>${row('Pages', pages)}${row('Scenes', d.scenes.length)}${row('Screen time, about', fmtMin(pages))}${row('Speaking parts', d.chars.length)}${row('Sets', Object.keys(d.sets).length)}
    ${Object.entries(d.ie).map(([k, v]) => row(`${k} pages`, fmtPages(v[1]))).join('')}${Object.entries(d.dn).map(([k, v]) => row(`${k} pages`, fmtPages(v[1]))).join('')}${d.els.map(([l, v]) => row(`${l} tagged`, v)).join('')}</tbody></table>
    <table style="margin-top:14px">${colg([40, 15, 15, 15, 15])}${th(['Character', 'Scenes', 'Lines', 'Words', 'First'])}<tbody>${d.chars.map(c => `<tr><td class="pos">${esc(c.name)}</td><td>${c.scenes.size}</td><td>${c.cues}</td><td>${c.words}</td><td>${esc(c.first ? c.first.no || '' : '')}</td></tr>`).join('')}</tbody></table>
    <table style="margin-top:14px">${colg([40, 12, 12, 36])}${th(['Set', 'Scenes', 'Pages', 'Scene numbers'])}<tbody>${Object.entries(d.sets).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => `<tr><td class="pos">${esc(k)}</td><td>${v[0]}</td><td class="r-num">${fmtPages(v[1])}</td><td class="sub">${esc(d.scenes.filter(s => (s.set || 'Untitled set') === k).map(s => s.no).join(', '))}</td></tr>`).join('')}</tbody></table>`);
};
