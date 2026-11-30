'use strict';
/* ============ Lighting & blocking diagrams: top-down set plans with lights, cameras, actors, grip and set pieces ============ */
/* 1 unit = 1 cm on the floor. Items face "up" (negative y) at rotation 0. */
const PL_FIXTURES = [
  ['Aputure LS 600d Pro', 'fresnel', 600, 5600, 55], ['Aputure LS 300d II', 'fresnel', 350, 5600, 55], ['Aputure 1200d Pro', 'fresnel', 1200, 5600, 45], ['Amaran 200x S', 'fresnel', 200, 4300, 55], ['Amaran 100d S', 'fresnel', 100, 5600, 55],
  ['Nanlite Forza 500 II', 'fresnel', 500, 5600, 55], ['Godox SL60W', 'fresnel', 60, 5600, 60], ['ARRI SkyPanel S60-C', 'panel', 450, 5600, 110], ['ARRI SkyPanel S30-C', 'panel', 220, 5600, 110], ['Aputure Nova P300c', 'panel', 360, 5600, 110],
  ['Litepanels Astra 1x1', 'panel', 100, 5600, 50], ['Bi-colour LED panel 1x1', 'panel', 50, 4300, 60], ['ARRI M18 HMI', 'hmi', 1800, 5600, 30], ['ARRI M40 HMI', 'hmi', 4000, 5600, 30], ['ARRI 650 Plus Fresnel', 'tung', 650, 3200, 40],
  ['ARRI 1K Fresnel', 'tung', 1000, 3200, 40], ['ARRI 2K Fresnel', 'tung', 2000, 3200, 40], ['Dedolight 150', 'spot', 150, 3200, 25], ['ETC Source Four', 'spot', 575, 3200, 26], ['Kino Flo 4ft 4-bank', 'tube', 220, 5600, 120],
  ['Astera Titan Tube', 'tube', 72, 5600, 120], ['Nanlite PavoTube 30C', 'tube', 30, 5600, 120], ['Aputure MC', 'panel', 5, 5600, 60], ['Practical lamp (60 W)', 'practical', 60, 2700, 360], ['China ball (200 W)', 'china', 200, 3200, 360],
  ['Softbox on LED (90 cm)', 'softbox', 300, 5600, 90], ['Sun / window', 'sun', 0, 5600, 60], ['Moonlight (blue)', 'sun', 0, 4100, 60],
];
const PL_ROLES = ['Key', 'Fill', 'Back / rim', 'Hair', 'Kicker', 'Background', 'Practical', 'Ambient', 'Motivated', 'Special'];
const PL_PALETTE = [
  ['Lights', [['light', 'fresnel', 'Fresnel / COB'], ['light', 'panel', 'LED panel'], ['light', 'softbox', 'Softbox'], ['light', 'tube', 'Tube'], ['light', 'hmi', 'HMI'], ['light', 'tung', 'Tungsten'], ['light', 'spot', 'Spot / ellipsoidal'], ['light', 'practical', 'Practical'], ['light', 'china', 'China ball'], ['light', 'sun', 'Sun / window']]],
  ['Camera & people', [['cam', '', 'Camera'], ['actor', '', 'Actor'], ['arrow', 'move', 'Movement'], ['arrow', 'dolly', 'Dolly track'], ['boom', '', 'Boom mic']]],
  ['Grip', [['grip', 'flag', 'Flag'], ['grip', 'frame', 'Diffusion frame'], ['grip', 'bounce', 'Bounce'], ['grip', 'neg', 'Negative fill'], ['grip', 'stand', 'C-stand'], ['grip', 'gen', 'Generator / distro']]],
  ['Set', [['set', 'wall', 'Wall'], ['set', 'door', 'Door'], ['set', 'window', 'Window'], ['set', 'table', 'Table'], ['set', 'sofa', 'Sofa'], ['set', 'bed', 'Bed'], ['set', 'chair', 'Chair'], ['set', 'car', 'Car'], ['set', 'plant', 'Plant'], ['text', '', 'Label']]],
];
const PL_KIND_LABEL = Object.fromEntries(PL_PALETTE.flatMap(g => g[1]).map(([t, k, l]) => [t + ':' + k, l]));
const PL_ROLE_COLOR = { 'Key': '#E9A23B', 'Fill': '#7FA7E8', 'Back / rim': '#9B3423', 'Hair': '#C77DD8', 'Kicker': '#E86A3B', 'Background': '#5BBE84', 'Practical': '#F0C36A', 'Ambient': '#8F938F', 'Motivated': '#E9A23B', 'Special': '#3EC1C9' };
const cctColor = k => k <= 3400 ? '#F2A64A' : k <= 4600 ? '#F5D7A0' : k <= 6000 ? '#F4F1E6' : '#BFD3FF';

SEEDS.push(s => { s.plots = []; });
PATCHES.push(s => { s.plots = s.plots || []; });
TYPE.plots = 'Diagram';
NEW.plots = () => ({ id: uid(), name: '', sceneId: '', shotIds: [], w: 900, h: 650, items: [], notes: '' });
function plNewItem(t, k, x, y) {
  const it = { id: uid(), t, k, x, y, r: 0, label: '' };
  if (t === 'light') { const f = PL_FIXTURES.find(f => f[1] === k) || PL_FIXTURES[0]; Object.assign(it, { fixture: f[0], watts: f[2], cct: f[3], beam: f[4], role: k === 'practical' ? 'Practical' : 'Key', dimmer: 100, gel: '', height: k === 'sun' ? '' : 2.2, mod: '' }); if (k === 'sun') it.r = 135; }
  if (t === 'cam') Object.assign(it, { label: 'A', lens: 35, height: 1.5, shotId: '' });
  if (t === 'actor') Object.assign(it, { castId: '', label: '' });
  if (t === 'arrow') Object.assign(it, { len: k === 'dolly' ? 300 : 200 });
  if (t === 'set' && k === 'wall') Object.assign(it, { len: 400 });
  if (t === 'text') it.label = 'Label';
  return it;
}
const curPlot = () => S.plots.find(p => p.id === S.opts.plot) || S.plots[0];
const plSel = { id: null };
const plUndo = [];
function plSnap(p) { plUndo.push(JSON.stringify(p.items)); if (plUndo.length > 50) plUndo.shift(); }

/* ---------- drawing ---------- */
function plWedge(deg, len, col, op = 0.16) {
  if (deg >= 300) return `<circle r="${len * 0.45}" fill="${col}" opacity="${op}"/>`;
  const a = rad(deg / 2), x = Math.sin(a) * len, y = -Math.cos(a) * len;
  return `<path d="M0 0 L${-x} ${y} A${len} ${len} 0 0 1 ${x} ${y} Z" fill="${col}" opacity="${op}"/>`;
}
function plItem(it, p) {
  const sel = it.id === plSel.id, lab = esc(it.label || '');
  let g = '';
  if (it.t === 'light') {
    const col = cctColor(n(it.cct) || 5600), rc = PL_ROLE_COLOR[it.role] || '#E9A23B', beam = n(it.beam) || 50, len = 120 + Math.min(260, Math.sqrt(n(it.watts) || 100) * 9) * (n(it.dimmer || 100) / 100);
    if (it.k === 'sun') g = `${plWedge(beam, 360, col, 0.13)}<g stroke="${rc}" stroke-width="5" stroke-linecap="round">${[-30, 0, 30].map(d => `<line x1="${Math.sin(rad(d)) * 30}" y1="${30}" x2="${Math.sin(rad(d)) * 30}" y2="-30" transform="rotate(${d})"/>`).join('')}</g><circle r="22" fill="${rc}"/>`;
    else {
      const body = it.k === 'panel' ? `<rect x="-26" y="-8" width="52" height="16" rx="3"/>` : it.k === 'softbox' ? `<path d="M-32 -6 L32 -6 L18 12 L-18 12 Z"/>` : it.k === 'tube' ? `<rect x="-40" y="-5" width="80" height="10" rx="5"/>` : it.k === 'practical' ? `<circle r="13"/>` : it.k === 'china' ? `<circle r="18"/>` : it.k === 'spot' ? `<path d="M-10 18 L10 18 L14 -14 L-14 -14 Z"/>` : `<path d="M-16 16 L16 16 L20 -10 L-20 -10 Z"/>`;
      g = `${plWedge(beam, len, col)}<g fill="${rc}" stroke="#1E1A15" stroke-width="2">${body}</g>`;
    }
    g += `<text y="${it.k === 'sun' ? 48 : 40}" class="pl-t" transform="rotate(${-it.r})">${lab || esc((it.role || '').split(' ')[0])}${it.k !== 'sun' && it.watts ? ' ' + it.watts + 'W' : ''}</text>`;
  } else if (it.t === 'cam') {
    const fov = deg(2 * Math.atan(24.9 / 2 / (n(it.lens) || 35)));
    g = `${plWedge(fov, 520, '#9B3423', 0.09)}<path d="M0 0 L${-Math.sin(rad(fov / 2)) * 520} ${-Math.cos(rad(fov / 2)) * 520} M0 0 L${Math.sin(rad(fov / 2)) * 520} ${-Math.cos(rad(fov / 2)) * 520}" stroke="#9B3423" stroke-width="1.5" stroke-dasharray="6 6" opacity=".6"/>
      <rect x="-20" y="-12" width="40" height="30" rx="5" fill="#1E1A15"/><path d="M-11 -12 L11 -12 L15 -26 L-15 -26 Z" fill="#1E1A15"/><text y="8" class="pl-t inv" transform="rotate(${-it.r})">${lab || 'A'}</text><text y="46" class="pl-t" transform="rotate(${-it.r})">${n(it.lens) || 35}mm</text>`;
  } else if (it.t === 'actor') {
    const c = S.cast.find(c => c.id === it.castId), nm = lab || (c ? c.character : 'Actor');
    g = `<circle r="20" fill="#5B7BD8" stroke="#1E1A15" stroke-width="2"/><path d="M-8 -17 L0 -30 L8 -17 Z" fill="#1E1A15"/><text y="5" class="pl-t inv" transform="rotate(${-it.r})">${esc(initials(nm))}</text><text y="44" class="pl-t" transform="rotate(${-it.r})">${esc(nm)}</text>`;
  } else if (it.t === 'arrow') {
    const L = n(it.len) || 200;
    g = it.k === 'dolly' ? `<g stroke="#8F938F" stroke-width="4"><line x1="-12" y1="0" x2="-12" y2="${-L}"/><line x1="12" y1="0" x2="12" y2="${-L}"/></g>${Array.from({ length: Math.floor(L / 30) + 1 }, (_, i) => `<line x1="-18" x2="18" y1="${-i * 30}" y2="${-i * 30}" stroke="#8F938F" stroke-width="2"/>`).join('')}<text x="26" y="${-L / 2}" class="pl-t" text-anchor="start">${lab || 'Dolly'}</text>`
      : `<line x1="0" y1="0" x2="0" y2="${-L + 16}" stroke="#5B7BD8" stroke-width="4" stroke-dasharray="10 7"/><path d="M-12 ${-L + 18} L0 ${-L} L12 ${-L + 18} Z" fill="#5B7BD8"/><text x="16" y="${-L / 2}" class="pl-t" text-anchor="start">${lab}</text>`;
  } else if (it.t === 'boom') {
    g = `<line x1="0" y1="0" x2="0" y2="-110" stroke="#8F938F" stroke-width="4"/><rect x="-6" y="-130" width="12" height="26" rx="5" fill="#1E1A15"/><circle r="12" fill="#8F938F"/><text y="34" class="pl-t" transform="rotate(${-it.r})">${lab || 'Boom'}</text>`;
  } else if (it.t === 'grip') {
    const k = it.k;
    g = k === 'flag' ? `<rect x="-40" y="-5" width="80" height="10" fill="#1E1A15"/>` : k === 'frame' ? `<rect x="-70" y="-6" width="140" height="12" fill="#FFFFFF" fill-opacity=".55" stroke="#8F938F" stroke-dasharray="5 4" stroke-width="2"/>` : k === 'bounce' ? `<rect x="-55" y="-6" width="110" height="12" fill="#FFFFFF" stroke="#C9C6BE" stroke-width="2"/>` : k === 'neg' ? `<rect x="-55" y="-6" width="110" height="12" fill="#1E1A15" stroke="#444" stroke-width="2"/>` : k === 'gen' ? `<rect x="-34" y="-24" width="68" height="48" rx="6" fill="#3a3a3a"/><path d="M-6 -14 L6 -2 L-2 -2 L6 14 L-8 0 L0 0 Z" fill="#F0C36A"/>` : `<g stroke="#8F938F" stroke-width="3"><line x1="0" y1="0" x2="-18" y2="14"/><line x1="0" y1="0" x2="18" y2="14"/><line x1="0" y1="0" x2="0" y2="-20"/></g><circle r="4" fill="#8F938F"/>`;
    g += `<text y="${k === 'gen' ? 42 : 28}" class="pl-t" transform="rotate(${-it.r})">${lab || esc(PL_KIND_LABEL['grip:' + k].split(' ')[0])}</text>`;
  } else if (it.t === 'set') {
    const k = it.k, L = n(it.len) || 400;
    const shapes = { wall: `<rect x="${-L / 2}" y="-6" width="${L}" height="12" fill="#6E6B64"/>`, door: `<rect x="-45" y="-4" width="90" height="8" fill="none" stroke="#6E6B64" stroke-width="2"/><path d="M-45 0 A90 90 0 0 1 45 -90" fill="none" stroke="#8F938F" stroke-dasharray="4 4"/><line x1="-45" y1="0" x2="-45" y2="-90" stroke="#6E6B64" stroke-width="3"/>`, window: `<rect x="-60" y="-6" width="120" height="12" fill="#BFD3FF" stroke="#6E6B64" stroke-width="2"/><line x1="-60" x2="60" y1="0" y2="0" stroke="#6E6B64"/>`, table: `<rect x="-60" y="-40" width="120" height="80" rx="6" fill="#C9A77C" stroke="#8B6A44" stroke-width="2"/>`, sofa: `<rect x="-90" y="-35" width="180" height="70" rx="12" fill="#A9B5A0" stroke="#6F7D66" stroke-width="2"/><rect x="-90" y="-35" width="180" height="20" rx="8" fill="#8E9C85"/>`, bed: `<rect x="-80" y="-100" width="160" height="200" rx="8" fill="#E6E2DA" stroke="#A9A49A" stroke-width="2"/><rect x="-70" y="-92" width="60" height="34" rx="8" fill="#fff"/><rect x="10" y="-92" width="60" height="34" rx="8" fill="#fff"/>`, chair: `<rect x="-22" y="-22" width="44" height="44" rx="6" fill="#C9A77C" stroke="#8B6A44" stroke-width="2"/><rect x="-22" y="-22" width="44" height="10" fill="#8B6A44"/>`, car: `<rect x="-90" y="-200" width="180" height="400" rx="60" fill="#8FA0B5" stroke="#55657A" stroke-width="2"/><rect x="-70" y="-120" width="140" height="70" rx="14" fill="#C9D6E6"/><rect x="-70" y="60" width="140" height="60" rx="14" fill="#C9D6E6"/>`, plant: `<circle r="28" fill="#5BBE84" opacity=".8"/><circle r="10" fill="#2F7D4F"/>` };
    g = (shapes[k] || shapes.table) + (lab ? `<text y="${k === 'wall' ? 26 : k === 'car' ? 0 : 6}" class="pl-t" transform="rotate(${-it.r})">${lab}</text>` : '');
  } else if (it.t === 'text') {
    g = `<text class="pl-t big" transform="rotate(${-it.r})">${lab}</text>`;
  }
  const hs = it.t === 'set' && it.k === 'wall' ? (n(it.len) || 400) / 2 + 16 : it.t === 'set' && it.k === 'car' ? 210 : it.t === 'set' && it.k === 'bed' ? 110 : 40;
  const selG = sel ? `<circle r="${hs}" class="pl-sel"/><line x1="0" y1="${-hs}" x2="0" y2="${-hs - 26}" class="pl-sel-l"/><circle cy="${-hs - 30}" r="9" class="pl-rot" data-rot="${it.id}"/>` : '';
  return `<g class="pl-i ${sel ? 'on' : ''}" data-pi="${it.id}" transform="translate(${it.x} ${it.y}) rotate(${it.r || 0})">${g}<circle r="${Math.min(hs, 46)}" class="pl-hit"/>${selG}</g>`;
}
function plSVG(p, opts = {}) {
  const grid = opts.print ? '' : `<defs><pattern id="plg" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0 L0 0 0 50" fill="none" class="pl-grid"/></pattern><pattern id="plg2" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="url(#plg)"/><path d="M100 0 L0 0 0 100" fill="none" class="pl-grid2"/></pattern></defs><rect width="${p.w}" height="${p.h}" fill="url(#plg2)"/>`;
  const order = { set: 0, grip: 2, arrow: 1, light: 3, boom: 4, actor: 5, cam: 6, text: 7 };
  const items = p.items.slice().sort((a, b) => (order[a.t] ?? 3) - (order[b.t] ?? 3));
  return `<svg viewBox="0 0 ${p.w} ${p.h}" class="pl-svg ${opts.print ? 'print' : ''}" id="${opts.print ? '' : 'plSvg'}" xmlns="http://www.w3.org/2000/svg">${grid}<rect width="${p.w}" height="${p.h}" class="pl-floor" fill="none"/>${items.map(it => plItem(it, p)).join('')}
    <g class="pl-scale" transform="translate(${p.w - 130} ${p.h - 24})"><line x1="0" x2="100" y1="0" y2="0" stroke-width="3"/><line x1="0" x2="0" y1="-6" y2="6"/><line x1="100" x2="100" y1="-6" y2="6"/><text x="50" y="-9" class="pl-t">1 m</text></g></svg>`;
}
function plLights(p) { return p.items.filter(i => i.t === 'light'); }
function plPower(p) { const w = plLights(p).filter(l => l.k !== 'sun').reduce((a, l) => a + n(l.watts) * Math.max(0.05, n(l.dimmer || 100) / 100), 0); return { w: Math.round(w), a: (w / 230).toFixed(1) }; }
function plKit(p) {
  const m = {}; plLights(p).filter(l => l.k !== 'sun').forEach(l => { const k = l.fixture || PL_KIND_LABEL['light:' + l.k]; m[k] = (m[k] || 0) + 1; });
  p.items.filter(i => i.t === 'grip' && i.k !== 'gen').forEach(i => { const k = PL_KIND_LABEL['grip:' + i.k]; m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).map(([name, qty]) => { const inKit = S.equipment.filter(e => e.name && (e.name.toLowerCase().includes(name.toLowerCase().split(' (')[0].split(' ').slice(0, 3).join(' ')) || name.toLowerCase().includes(e.name.toLowerCase()))).reduce((a, e) => a + (n(e.qty) || 1), 0); return { name, qty, inKit }; });
}

/* ---------- page ---------- */
V.plots = {
  title: 'Lighting diagrams', icon: 'sun',
  badge: () => S.plots.length || '',
  render() {
    const p = curPlot();
    const ss = S.scenes;
    if (!p) return `${hero('Lighting diagrams', 'Plan the light before you get there.', 'Top-down plans of each set with every light, flag and bounce, the camera and its lens, where actors stand and move. They become the gaffer\'s kit list and power plan, and print with the call sheet.')}
      <div class="pl-starts">${PL_TEMPLATES.map((t, i) => `<button class="pl-start press" data-act="pl-new" data-tpl="${i}"><b>${t[0]}</b><span class="hint">${t[1]}</span></button>`).join('')}<button class="pl-start press" data-act="pl-new" data-tpl="-1"><b>Blank set</b><span class="hint">Start from an empty floor</span></button></div>`;
    const sc = sceneById(p.sceneId), it = p.items.find(i => i.id === plSel.id);
    const pw = plPower(p), kit = plKit(p), lights = plLights(p);
    const loc = sc && S.locations.find(l => l.id === sc.locationId);
    return `${hero('Lighting diagrams', `${esc(p.name || (sc ? 'Scene ' + sc.no : 'Untitled diagram'))}.`, `${plural(lights.length, 'light')}, ${pw.w} W, about ${pw.a} A at 230 V.`, `${gbtn('Print', 'print-doc', `data-doc="plots" data-plot="${p.id}"`, 'print')}`)}
    <div class="pl-top">
      <select class="sel" data-opt="plot" aria-label="Diagram">${S.plots.map(x => { const s2 = sceneById(x.sceneId); return `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name || (s2 ? 'Scene ' + s2.no + ' ' + (s2.set || '') : 'Untitled'))}</option>`; }).join('')}</select>
      <div class="menu-wrap"><button class="btn ghost press" data-act="pl-newmenu">${icon('plus')}New diagram</button></div>
      <button class="btn ghost press" data-act="pl-dup">${icon('paste')}Duplicate</button>
      <button class="ib sm danger press" data-act="pl-del" title="Move diagram to archive">${icon('trash')}</button>
    </div>
    <div class="pl-wrap">
      <div class="pl-pal card">${PL_PALETTE.map(([g, list]) => `<div class="pl-pg">${g}</div><div class="pl-pl">${list.map(([t, k, l]) => `<button class="pl-pb press" data-act="pl-add" data-t="${t}" data-k="${k}" title="Add ${l}">${plIcon(t, k)}<span>${l}</span></button>`).join('')}</div>`).join('')}</div>
      <div class="pl-stage card"><div class="pl-bar">
        <button class="ib sm press" data-act="pl-undo" title="Undo" ${plUndo.length ? '' : 'disabled'}>${icon('undo')}</button>
        <button class="ib sm press" data-act="pl-rot" data-d="-15" title="Rotate left" ${it ? '' : 'disabled'}>${icon('undo')}</button>
        <button class="ib sm press" data-act="pl-rot" data-d="15" title="Rotate right" ${it ? '' : 'disabled'}>${icon('redo')}</button>
        <button class="ib sm press" data-act="pl-copy" title="Duplicate item" ${it ? '' : 'disabled'}>${icon('paste')}</button>
        <button class="ib sm danger press" data-act="pl-rm" title="Delete item" ${it ? '' : 'disabled'}>${icon('trash')}</button>
        <span class="hint" style="margin-left:auto">Drag to move, the round handle rotates. Arrow keys nudge, Delete removes.</span></div>
        <div class="pl-canvas" id="plCanvas">${plSVG(p)}</div>
      </div>
      <div class="pl-props card" data-c="plots" data-id="${p.id}">
        ${it ? plProps(it) : `<div class="card-head"><span class="ttl">Diagram</span></div>
          ${mf('name', 'Name', p.name, 'e.g. Kitchen, night')}
          <div class="mf"><label>Scene</label><select data-k="sceneId">${[['', 'No scene']].concat(ss.map(s => [s.id, `${s.no}. ${s.heading || s.ie + ' ' + s.set + ' - ' + s.tod}`])).map(([v, l]) => `<option value="${v}" ${v === p.sceneId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
          ${sc ? `<div class="mf"><label>Shots it covers</label><div class="pl-shots">${sceneShots(sc.id).map(s => `<button class="fchip press ${p.shotIds.includes(s.id) ? 'on' : ''}" data-act="pl-shot" data-sid="${s.id}">${esc(s.no || '?')} ${esc((s.size || '') + ' ' + (s.desc || '').slice(0, 24))}</button>`).join('') || '<span class="hint">No shots for this scene yet</span>'}</div></div>` : ''}
          <div class="grid2">${mf('w', 'Floor width (cm)', p.w, '900', 'number')}${mf('h', 'Floor depth (cm)', p.h, '650', 'number')}</div>
          ${mfArea('notes', 'Notes for the gaffer', p.notes, 'Power, rigging, timing of the sun, what to pre-light')}
          <div class="card-head" style="padding-top:12px"><span class="ttl">Kit from this diagram</span></div>
          ${kit.length ? kit.map(k => `<div class="r" style="--cols:1fr auto auto"><span>${esc(k.name)}</span><b>× ${k.qty}</b><span class="pill ${k.inKit >= k.qty ? 'ok' : 'acc'}">${k.inKit >= k.qty ? 'in kit' : k.inKit ? k.inKit + ' in kit' : 'not in kit'}</span></div>`).join('') + (kit.some(k => k.inKit < k.qty) ? `<button class="add-row press" data-act="pl-kit">${icon('plus')} Add missing items to Equipment</button>` : '') : '<p class="hint">Add lights and grip to build the kit list.</p>'}
          <div class="r" style="--cols:1fr auto"><span>Power draw</span><b>${pw.w} W · ${pw.a} A</b></div>
          ${loc && loc.power ? `<div class="r" style="--cols:1fr auto"><span>Location power</span><b>${esc(loc.power)}</b></div>` : ''}`}
      </div>
    </div>`;
  },
  after() { plBind(); },
  doc: () => DOCS.plots(curPlot() && curPlot().id),
};
function plIcon(t, k) {
  const it = plNewItem(t, k, 0, 0); it.label = ' ';
  const SC = { light: 1.7, cam: 1.3, actor: 1.5, boom: 0.38, arrow: 0.24, text: 1, 'grip:frame': 0.6, 'grip:bounce': 0.75, 'grip:neg': 0.75, 'grip:flag': 1, 'grip:gen': 1.1, 'grip:stand': 1.6, 'set:wall': 0.2, 'set:door': 0.75, 'set:window': 0.7, 'set:table': 0.65, 'set:sofa': 0.45, 'set:bed': 0.38, 'set:chair': 1.4, 'set:car': 0.2, 'set:plant': 1.4 };
  const sc = SC[t + ':' + k] || SC[t] || 0.8;
  const html = plItem(it).replace(/<text[^>]*>[\s\S]*?<\/text>/g, '').replace(/<path d="M0 0 L[^"]*" fill="[^"]*" opacity="0\.\d+"\/>/g, '').replace(/<circle r="[\d.]+" fill="[^"]*" opacity="0\.\d+"\/>/, '');
  return `<svg viewBox="-50 -50 100 100"><g transform="scale(${sc})">${html}</g></svg>`;
}
function plProps(it) {
  const f = (k, l, v, ph = '', type = 'text') => `<div class="mf"><label>${l}</label><input data-pk="${k}" type="${type}" value="${esc(v ?? '')}" placeholder="${esc(ph)}" autocomplete="off"></div>`;
  const s = (k, l, v, opts) => `<div class="mf"><label>${l}</label><select data-pk="${k}">${opts.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v ?? '') ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select></div>`;
  let b = `<div class="card-head"><span class="ttl">${esc(PL_KIND_LABEL[it.t + ':' + it.k] || it.t)}</span><button class="link press" data-act="pl-desel" style="margin-left:auto">Done</button></div>`;
  if (it.t === 'light') {
    const eqLights = S.equipment.filter(e => e.name).map(e => e.name);
    b += s('role', 'Job of this light', it.role, PL_ROLES) + `<div class="mf"><label>Fixture</label><input data-pk="fixture" list="plFix" value="${esc(it.fixture || '')}" autocomplete="off"><datalist id="plFix">${[...new Set([...PL_FIXTURES.map(f => f[0]), ...eqLights])].map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
      <div class="grid2">${f('watts', 'Watts', it.watts, '600', 'number')}${f('cct', 'Colour temp (K)', it.cct, '5600', 'number')}${f('dimmer', 'Dimmer %', it.dimmer, '100', 'number')}${f('beam', 'Beam angle °', it.beam, '55', 'number')}${f('height', 'Height (m)', it.height, '2.2')}${f('gel', 'Gel', it.gel, 'CTO, 1/2 CTB, Plus green')}</div>
      ${f('mod', 'Modifier', it.mod, 'Lantern, grid, 4x4 frame of 216, egg crate')}`;
  }
  if (it.t === 'cam') b += `<div class="grid2">${f('label', 'Camera', it.label, 'A')}${f('lens', 'Lens (mm)', it.lens, '35', 'number')}${f('height', 'Height (m)', it.height, '1.5')}</div>` + s('shotId', 'Shot', it.shotId, [['', 'No shot']].concat(S.shots.map(x => { const c = sceneById(x.sceneId); return [x.id, `${c ? 'Sc ' + c.no + ' · ' : ''}${x.no || ''} ${x.size || ''} ${(x.desc || '').slice(0, 30)}`]; })));
  if (it.t === 'actor') b += s('castId', 'Character', it.castId, [['', 'Pick a character']].concat(S.cast.filter(c => c.character).map(c => [c.id, c.character]))) + f('label', 'Or a name', it.label, 'e.g. Stand-in');
  if (it.t === 'arrow' || (it.t === 'set' && it.k === 'wall')) b += f('len', 'Length (cm)', it.len, '200', 'number') + f('label', 'Label', it.label, it.t === 'arrow' ? 'e.g. walks to window' : '');
  if (it.t === 'grip' || it.t === 'boom' || (it.t === 'set' && it.k !== 'wall') || it.t === 'text') b += f('label', 'Label', it.label, it.k === 'frame' ? '8x8 of 1/2 grid' : '');
  b += `<div class="grid2">${f('r', 'Rotation °', Math.round(it.r || 0), '0', 'number')}<div class="mf"><label>Position</label><input value="${(it.x / 100).toFixed(1)} m, ${(it.y / 100).toFixed(1)} m" disabled></div></div>`;
  if (it.t === 'light' && it.k !== 'sun') { const p = curPlot(), others = plLights(p).filter(l => l.k !== 'sun' && l.id !== it.id); const key = plLights(p).find(l => l.role === 'Key' && l.id !== it.id); if (key && it.role === 'Fill') { const ratio = (n(key.watts) * n(key.dimmer || 100)) / Math.max(1, n(it.watts) * n(it.dimmer || 100)); b += `<p class="hint">Key to fill output about ${ratio.toFixed(1)}:1 (${(Math.log2(Math.max(1, ratio))).toFixed(1)} stops) before distance and diffusion.</p>`; } }
  return b;
}
function plBind() {
  const svg = $('#plSvg'); if (!svg) return;
  const p = curPlot();
  const pt = e => { const m = svg.getScreenCTM().inverse(), q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; const r = q.matrixTransform(m); return { x: r.x, y: r.y }; };
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    if (!canEdit('plots')) return;
    const rot = e.target.closest('[data-rot]'), g = e.target.closest('[data-pi]');
    if (!g && !rot) { if (plSel.id) { plSel.id = null; render(); } return; }
    const it = p.items.find(i => i.id === (rot ? rot.dataset.rot : g.dataset.pi)); if (!it) return;
    e.preventDefault(); svg.setPointerCapture(e.pointerId);
    plSnap(p);
    const a = pt(e); drag = { it, rot: !!rot, dx: a.x - it.x, dy: a.y - it.y, moved: false };
    if (plSel.id !== it.id) { plSel.id = it.id; plRepaint(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return; const a = pt(e), it = drag.it;
    if (drag.rot) { it.r = Math.round(((deg(Math.atan2(a.x - it.x, -(a.y - it.y))) + 360) % 360) / (e.shiftKey ? 1 : 5)) * (e.shiftKey ? 1 : 5); }
    else { const snap = e.shiftKey ? 1 : 10; it.x = Math.max(0, Math.min(p.w, Math.round((a.x - drag.dx) / snap) * snap)); it.y = Math.max(0, Math.min(p.h, Math.round((a.y - drag.dy) / snap) * snap)); }
    drag.moved = true;
    const g = svg.querySelector(`[data-pi="${it.id}"]`); if (g) g.outerHTML = plItem(it, p);
  });
  const end = () => { if (!drag) return; if (!drag.moved) plUndo.pop(); drag = null; save(); plRepaint(true); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  $$('[data-pk]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const it = p.items.find(i => i.id === plSel.id); if (!it) return;
    let v = el.value; if (el.type === 'number') v = el.value === '' ? '' : +el.value;
    if (el.dataset.pk === 'fixture') { const f = PL_FIXTURES.find(f => f[0] === v); if (f) Object.assign(it, { watts: f[2], cct: f[3], beam: f[4] }); }
    it[el.dataset.pk] = v; save();
    const g = svg.querySelector(`[data-pi="${it.id}"]`); if (g) g.outerHTML = plItem(it, p);
    if (el.tagName === 'SELECT' || el.dataset.pk === 'fixture') plRepaint(false, true);
  }));
}
/* repaint the canvas + panel without a full page render (keeps scroll and focus) */
function plRepaint(full, keepFocus) {
  if (full || !keepFocus) { const y = scrollY; render(); scrollTo(0, y); return; }
}
document.addEventListener('keydown', e => {
  if (route !== 'plots' || !plSel.id || e.target.closest('input,textarea,select,[contenteditable="true"]') || $('#dlg').open) return;
  const p = curPlot(), it = p && p.items.find(i => i.id === plSel.id); if (!it || !canEdit('plots')) return;
  const st = e.shiftKey ? 50 : 10, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (mv) { e.preventDefault(); it.x += mv[0]; it.y += mv[1]; save(); render(); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); plSnap(p); p.items = p.items.filter(i => i !== it); plSel.id = null; save(); render(); }
  if ((e.key === 'r' || e.key === 'R')) { it.r = ((it.r || 0) + (e.shiftKey ? -15 : 15) + 360) % 360; save(); render(); }
});
A['pl-add'] = b => { const p = curPlot(); plSnap(p); const it = plNewItem(b.dataset.t, b.dataset.k, Math.round(p.w / 2 + (Math.random() - 0.5) * 80), Math.round(p.h / 2 + (Math.random() - 0.5) * 80)); p.items.push(it); plSel.id = it.id; };
A['pl-rm'] = () => { const p = curPlot(); plSnap(p); p.items = p.items.filter(i => i.id !== plSel.id); plSel.id = null; };
A['pl-copy'] = () => { const p = curPlot(), it = p.items.find(i => i.id === plSel.id); if (!it) return false; plSnap(p); const c = { ...it, id: uid(), x: it.x + 40, y: it.y + 40 }; p.items.push(c); plSel.id = c.id; };
A['pl-rot'] = b => { const p = curPlot(), it = p.items.find(i => i.id === plSel.id); if (!it) return false; plSnap(p); it.r = ((it.r || 0) + n(b.dataset.d) + 360) % 360; };
A['pl-undo'] = () => { const p = curPlot(); if (!plUndo.length) return false; p.items = JSON.parse(plUndo.pop()); };
A['pl-desel'] = () => { plSel.id = null; };
A['pl-shot'] = b => { const p = curPlot(), id = b.dataset.sid; p.shotIds = p.shotIds.includes(id) ? p.shotIds.filter(x => x !== id) : [...p.shotIds, id]; };
A['pl-dup'] = () => { const p = curPlot(); const c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.name = (p.name || 'Diagram') + ' (copy)'; c.items.forEach(i => i.id = uid()); S.plots.push(c); S.opts.plot = c.id; plSel.id = null; };
A['pl-del'] = () => { const p = curPlot(); removeRec('plots', p.id); S.opts.plot = ''; plSel.id = null; };
A['pl-newmenu'] = () => { openDlg(`<h3 style="margin:0 0 12px">New lighting diagram</h3><div class="pl-starts">${PL_TEMPLATES.map((t, i) => `<button class="pl-start press" data-act="pl-new" data-tpl="${i}"><b>${t[0]}</b><span class="hint">${t[1]}</span></button>`).join('')}<button class="pl-start press" data-act="pl-new" data-tpl="-1"><b>Blank set</b><span class="hint">Start from an empty floor</span></button></div>`, { wide: true }); return false; };
A['pl-new'] = b => {
  const t = PL_TEMPLATES[+b.dataset.tpl], p = NEW.plots();
  if (t) { p.name = t[0]; p.items = t[2]().map(([tt, k, x, y, r, extra]) => Object.assign(plNewItem(tt, k, x, y), { r: r || 0 }, extra || {})); }
  const sc = S.scenes.find(s => !S.plots.some(x => x.sceneId === s.id) && scheduledIds().has(s.id)) || null;
  if (sc && !t) p.sceneId = sc.id;
  S.plots.push(p); S.opts.plot = p.id; plSel.id = null; plUndo.length = 0;
  if ($('#dlg').open) { closeDlg(); }
  if (route !== 'plots') go('plots');
};
A['pl-kit'] = () => {
  const p = curPlot(), cat = S.equipCats.find(c => /light/i.test(c.name)) || S.equipCats.find(c => /grip/i.test(c.name)) || S.equipCats[0];
  if (!cat) { toast('Add an equipment category first'); return false; }
  let k = 0; plKit(p).forEach(x => { for (let i = x.inKit; i < x.qty; i++) { S.equipment.push(newItem(cat.id, x.name, 1)); k++; } });
  toast(`${plural(k, 'item')} added to ${cat.name}`);
};
PHOTO_COLS.push('plots');
const PL_TEMPLATES = [
  ['Three-point interview', 'Key, fill, back light, one camera', () => [['actor', '', 450, 300, 180], ['cam', '', 450, 560, 0, { lens: 50 }], ['light', 'softbox', 250, 420, 300, { role: 'Key', fixture: 'Softbox on LED (90 cm)', watts: 300 }], ['light', 'panel', 650, 470, 50, { role: 'Fill', fixture: 'Bi-colour LED panel 1x1', watts: 50, dimmer: 40 }], ['light', 'fresnel', 640, 140, 220, { role: 'Back / rim', fixture: 'Amaran 100d S', watts: 100 }], ['grip', 'neg', 720, 330, 90], ['set', 'wall', 450, 40, 0, { len: 800 }]]],
  ['Night interior, practical motivated', 'Lamp as source, soft key from its side', () => [['set', 'wall', 450, 40, 0, { len: 800 }], ['set', 'sofa', 450, 230, 180], ['actor', '', 450, 250, 180], ['light', 'practical', 300, 200, 0, { role: 'Practical' }], ['light', 'china', 280, 330, 120, { role: 'Key', dimmer: 60 }], ['light', 'tube', 760, 120, 240, { role: 'Back / rim', cct: 4100, gel: 'Moonlight blue' }], ['cam', '', 520, 560, 350, { lens: 35 }], ['grip', 'flag', 340, 420, 60]]],
  ['Day window light', 'Sun through a window, bounce for fill', () => [['set', 'wall', 450, 40, 0, { len: 800 }], ['set', 'window', 300, 46, 0], ['light', 'sun', 300, -40, 180, { role: 'Key' }], ['light', 'hmi', 300, -150, 180, { role: 'Key', fixture: 'ARRI M18 HMI' }], ['grip', 'frame', 300, 110, 0, { label: '8x8 of 1/2 grid' }], ['actor', '', 360, 260, 200], ['grip', 'bounce', 560, 280, 250], ['cam', '', 520, 560, 330, { lens: 50 }]]],
  ['Car interior, two-shot', 'Driver and passenger, rigged lights', () => [['set', 'car', 450, 330, 0], ['actor', '', 405, 290, 0], ['actor', '', 495, 290, 0], ['light', 'tube', 450, 120, 180, { role: 'Key', fixture: 'Astera Titan Tube' }], ['light', 'panel', 330, 330, 90, { role: 'Ambient', fixture: 'Aputure MC', watts: 5 }], ['cam', '', 450, 60, 180, { lens: 25 }]]],
  ['Two-person dialogue', 'Cross-backlit over-the-shoulders', () => [['actor', '', 360, 320, 90], ['actor', '', 540, 320, 270], ['light', 'fresnel', 640, 120, 230, { role: 'Key' }], ['light', 'fresnel', 260, 120, 130, { role: 'Key' }], ['light', 'panel', 450, 600, 0, { role: 'Fill', dimmer: 30 }], ['cam', '', 220, 420, 70, { lens: 50, label: 'A' }], ['cam', '', 680, 420, 290, { lens: 50, label: 'B' }]]],
];
PL_TEMPLATES.forEach(t => {}); // templates are plain data above

/* ---------- print ---------- */
DOCS.plots = id => {
  const list = id ? S.plots.filter(p => p.id === id) : S.plots;
  return list.map(p => {
    const sc = sceneById(p.sceneId), lights = plLights(p), pw = plPower(p);
    return `<div class="paper pl-paper">${head('Lighting diagram', esc(p.name || ''), [['Scene', sc ? `${esc(sc.no)}. ${esc(sc.heading || sc.set)}` : '—'], ['Shots', p.shotIds.map(x => (S.shots.find(s => s.id === x) || {}).no).filter(Boolean).join(', ') || '—'], ['Power', `${pw.w} W · ${pw.a} A`]])}
      ${plSVG(p, { print: true })}
      ${lights.length ? `<table class="rp-t"><thead><tr><th>Light</th><th>Fixture</th><th>W</th><th>K</th><th>Dim</th><th>Gel / modifier</th><th>Height</th></tr></thead><tbody>${lights.map(l => `<tr><td>${esc(l.label || l.role)}</td><td>${esc(l.fixture || '')}</td><td>${l.k === 'sun' ? '' : esc(l.watts)}</td><td>${esc(l.cct)}</td><td>${esc(l.dimmer)}%</td><td>${esc([l.gel, l.mod].filter(Boolean).join(', '))}</td><td>${l.height ? esc(l.height) + ' m' : ''}</td></tr>`).join('')}</tbody></table>` : ''}
      ${p.notes ? `<p style="margin-top:10px;white-space:pre-wrap">${esc(p.notes)}</p>` : ''}${foot()}</div>`;
  }).join('') || '<div class="paper"><p>No lighting diagrams yet.</p></div>';
};
const plotsForScenes = ids => S.plots.filter(p => ids.includes(p.sceneId));
CMDK_SRC.push(items => S.plots.forEach(p => { const sc = sceneById(p.sceneId); items.push({ t: p.name || (sc ? 'Lighting, scene ' + sc.no : 'Lighting diagram'), s: 'Lighting diagram', ic: 'sun', to: 'plots', opt: ['plot', p.id] }); }));
REMINDER_RULES.push((add, { next, wk }) => {
  if (!next || next.date > wk) return;
  const missing = next.sceneIds.map(sceneById).filter(s => s && !S.plots.some(p => p.sceneId === s.id));
  if (missing.length) add('lo', `${plural(missing.length, 'scene')} on the next shoot day ${missing.length === 1 ? 'has' : 'have'} no lighting diagram`, 'plots', 'DOP, Gaffer');
});
JOURNEY.splice(JOURNEY.findIndex(j => j[2] === 'storyboard') + 1, 0, ['plan', 'Draw the lighting diagrams', 'plots', () => S.plots.some(p => p.items.length > 2), 'Lights, cameras and blocking for each set. They become the gaffer\'s kit and power plan.']);
