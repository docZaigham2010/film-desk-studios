'use strict';
/* ============ Equipment, Locations, Props & wardrobe, Budget, Tasks ============ */

/* ---------- Equipment ---------- */
/* Budget v22 equipment list. Drone and two monitors are removed per the team chat; they start in the archive. */
const EQUIP_V22 = `**Camera and lenses (₹25,01,152)**
1. Blackmagic URSA Cine 12K LF full kit
2. Blazar Remus 1.5x anamorphic primes, 33/50/65/85/100mm (set of 5)
**Camera support and monitoring (₹9,71,266)**
3. Sachtler 75/2 Mk II tripod with FSB 8 Mk II head
4. Atomos Shinobi 7 monitor
5. Hollyland Mars 4K wireless video
6. Lilliput Q17 17.3" director's monitor
7. Kupo VESA mount
8. SmallRig 7" monitor arm
9. SmallRig NP-F970 batteries ×4 with charger
10. Tilta 15mm LWS rods
11. Tilta Nucleus-M follow focus kit
12. Tilta Mirage matte box with filters
13. Tilta 95mm Black Mist filters, 1/8 and 1/4
**Lighting (₹9,69,655)**
14. Aputure LS 600D Pro
15. Aputure Nova P300c
16. Amaran 300c ×2
17. Amaran 150c ×2
18. Amaran PT2c tube kit
19. Light Dome III and Lantern 90
20. Kupo C-stands and combo stands
21. Kupo 4×4 frames, flags and bounce
22. Kupo sandbags and clamps
23. Anchor extension boards and 30m cable drums
24. Antari Z-1500II fog machine
25. Antari FLG5 fog fluid ×2
**Sound (₹4,36,011)**
26. Zoom F8n Pro recorder
27. Sennheiser MKH 416 shotgun mic
28. RØDE Wireless PRO ×2 kits
29. RØDE Lavalier II ×2 spares
30. RØDE VXLR Pro ×2
31. RØDE Boompole Pro
32. Rycote Super-Shield
33. Sony MDR-7506 headphones
34. Orca OR-30 sound bag and Hosa XLR cables
35. SanDisk Extreme PRO 128GB cards ×4
36. Panasonic eneloop pro AA ×16 with charger
**Grip and camera movement (₹13,95,140)**
37. Proaim heavy-duty slider
38. DJI Ronin 2 Professional Combo
39. DJI TB50 batteries ×2 extra
40. Easyrig Vario 5 with gimbal vest
41. Gimbal mounting kit
42. Proaim apple boxes
43. Proaim safety cables and grip accessories
**Drone (₹24,43,780)**
44. DJI Inspire 3 (X9-8K Air)
45. DJI DL 24mm F2.8 lens
46. DJI DL 18mm F2.8 lens
47. DJI DL ND filter set
48. TB51 batteries ×2
49. DJI RC Plus second controller
50. DJI PROSSD 1TB extra
51. PROSSD reader
52. Landing pad and spare propellers
**Editing and colour (₹21,93,284)**
53. 16" MacBook Pro M5 Max, 128GB/2TB
54. Second 16" MacBook Pro M5 Max with Pro Apps Bundle
55. DaVinci Resolve Mini Panel
56. BenQ PD3205U 32" 4K monitors ×2
57. Sonnet Solo10G adapter
**Data storage and backup (₹3,53,653)**
58. Synology DS923+ NAS
59. E10G22-T1-Mini 10GbE card
60. Seagate IronWolf 8TB drives ×4
61. Samsung T7 Shield 4TB ×2
62. TP-Link TL-SX105 10G switch
63. Cat6a cables
**Mix and mastering room (₹9,81,883)**
64. UA Apollo Twin X DUO Gen 2
65. ADAM A77H monitors ×2
66. ADAM Sub8 subwoofer
67. Beyerdynamic DT 1990 PRO MKII headphones
68. IsoAcoustics ISO-200 pair
69. ISO-200 SUB stand
70. Primacoustic London 12 acoustic kit
71. Mogami Gold TRS to XLR cables ×2
72. Hosa XLR cables ×2
73. Apple Thunderbolt 5 Pro cable
74. iZotope Ozone 12 Advanced
75. Apple Creator Studio, 1 year
76. APC Easy UPS SRV1KI
**Power (₹6,61,480)**
77. FXLion 196Wh B-mount batteries ×8
78. FXLion dual chargers ×2
79. Tilta 12V power cables
80. APC Back-UPS BX1600
81. EcoFlow DELTA 2 ×2
**Production accessories (₹2,60,314)**
82. Motorola walkie-talkies ×8
83. Pelican 1615 Air case
84. Custom foam insert
85. Blazar lens cases ×2
86. Proaim Cine Cube bag for monitors
87. Proaim Cine Cube bag for power
88. Cine Cube P-CBCC-03 for camera accessories
89. Cine Cube P-CBCC-03 for sound
90. Proaim rolling case for C-stands
91. Acrylic clapperboard
92. VSGO cleaning kit
93. Hosa and Tilta spare cables
**Crew merch (₹70,000)**
94. T-shirts ×60
95. Jackets ×60
96. Caps ×60
97. ID cards ×100
**Rain gear (₹1,53,429)**
98. Decathlon raincoat sets ×50
99. G4Free 68" umbrellas ×10
**BTS camera (₹13,92,788)**
100. Sony PXW-FX9 6K full frame body
101. Sony FE PZ 28-135mm F4 G OSS lens
102. Sony BP-U70 batteries ×3
103. Sony BC-U2A dual charger
104. Sony XQD G 120GB cards ×2 with MRW-G1 reader
105. Sachtler Dr. Bag 3 camera bag`;

const SOURCES = ['Buy', 'Rent', 'Own', 'Borrow'];
/* "**Lighting (₹9,69,655)**" -> category; "16. Amaran 300c ×2" -> item qty 2 */
function parseEquip(text) {
  const cats = []; let curCat = null;
  text.split(/\r?\n/).forEach(raw => {
    const line = raw.trim(); if (!line) return;
    const head = line.match(/^[*_#\s]*([^*_#].*?)[*_\s]*$/);
    const isHead = /^[*_#]/.test(line) || /:$/.test(line) || (/\(\s*[₹$€£]?\s*[\d,]+.*\)\s*[*_]*$/.test(line) && !/^\d+[.)]/.test(line));
    if (isHead && head) {
      let nm = head[1].replace(/:$/, '').trim(), amount = '';
      const am = nm.match(/\(\s*(?:₹|Rs\.?|INR|\$|€|£)?\s*([\d,]+(?:\.\d+)?)\s*\)\s*$/i);
      if (am) { amount = am[1].replace(/,/g, ''); nm = nm.slice(0, am.index).trim(); }
      curCat = { name: nm, amount, items: [] }; cats.push(curCat); return;
    }
    const num = line.match(/^(\d+)[.)]/);
    let item = line.replace(/^(\d+[.)]|[-•*–])\s*/, '').trim(); if (!item) return;
    let qty = 1;
    const q = item.match(/(?:^|\s)[×x]\s*(\d+)\b(?!\s*(?:mm|"|gb|tb|k\b))/i);
    if (q) { qty = +q[1]; item = (item.slice(0, q.index) + item.slice(q.index + q[0].length)).replace(/\s{2,}/g, ' ').trim(); }
    if (!curCat) { curCat = { name: '', amount: '', items: [] }; cats.push(curCat); }
    curCat.items.push({ name: item, qty, n: num ? +num[1] : 0 });
  });
  return cats;
}
const newItem = (catId, name = '', qty = 1, no = 0) => ({ id: uid(), catId, no, name, qty: String(qty), cost: '', source: 'Buy', vendor: '', serial: '', packed: false, returned: false, notes: '', photo: '' });
SEEDS.push(s => {
  s.equipCats = []; s.equipment = [];
  parseEquip(EQUIP_V22).forEach(c => {
    const cat = { id: uid(), name: c.name, quoted: c.amount, gst: '18', note: '' };
    s.equipCats.push(cat);
    c.items.forEach(it => s.equipment.push(newItem(cat.id, it.name, it.qty, it.n)));
  });
  const at = Date.now();
  // removed per team chat: drone category, Hollyland Mars 4K, Lilliput Q17
  const drone = s.equipCats.find(c => c.name === 'Drone');
  if (drone) {
    const idx = s.equipCats.indexOf(drone), items = s.equipment.filter(e => e.catId === drone.id);
    s.equipCats.splice(idx, 1); s.equipment = s.equipment.filter(e => e.catId !== drone.id);
    s.trash.push({ id: uid(), c: 'equipCats', at, label: 'Drone', data: { rec: drone, idx, items } });
  }
  ['Hollyland Mars 4K wireless video', 'Lilliput Q17 17.3" director\'s monitor'].forEach(nm => {
    const i = s.equipment.findIndex(e => e.name === nm); if (i < 0) return;
    const r = s.equipment.splice(i, 1)[0], cat = s.equipCats.find(c => c.id === r.catId);
    s.trash.push({ id: uid(), c: 'equipment', at, label: r.name, data: { rec: r, idx: i, catName: cat ? cat.name : '' } });
  });
  const sup = s.equipCats.find(c => c.name === 'Camera support and monitoring');
  if (sup) sup.note = 'The v22 amount still includes the removed Hollyland Mars 4K and Lilliput Q17. Enter the revised quote here.';
});
Object.assign(TYPE, { equipment: 'Item', equipCats: 'Category', locations: 'Location', props: 'Item', budget: 'Budget line', tasks: 'Task' });
GROUP.equipment = 'catId';
NEW.equipCats = () => ({ id: uid(), name: '', quoted: '', gst: '18', note: '' });
NEW.equipment = b => newItem(b.dataset.cat);
BEFORE_DEL.equipCats = c => { const items = S.equipment.filter(e => e.catId === c.id); S.equipment = S.equipment.filter(e => e.catId !== c.id); return { items }; };
RESTORE.equipCats = d => { S.equipCats.splice(Math.min(d.idx, S.equipCats.length), 0, d.rec); S.equipment.push(...(d.items || [])); };
BEFORE_DEL.equipment = r => { const c = S.equipCats.find(x => x.id === r.catId); return { catName: c ? c.name : '' }; };
RESTORE.equipment = d => {
  if (!S.equipCats.some(c => c.id === d.rec.catId)) {
    let c = S.equipCats.find(x => x.name === (d.catName || 'Restored items'));
    if (!c) { c = { id: uid(), name: d.catName || 'Restored items', quoted: '', gst: '18', note: '' }; S.equipCats.push(c); }
    d.rec.catId = c.id;
  }
  S.equipment.splice(Math.min(d.idx, S.equipment.length), 0, d.rec);
};

function catTotals(c) {
  const g = n(c.gst) / 100, items = S.equipment.filter(e => e.catId === c.id);
  const itemsEx = items.reduce((a, e) => a + n(e.qty || 1) * n(e.cost), 0);
  const qIncl = n(c.quoted), qEx = qIncl / (1 + g);
  const ex = qEx + itemsEx, total = qIncl + itemsEx * (1 + g);
  return { items, ex, gst: total - ex, total, itemsEx };
}
function equipTotals() {
  return S.equipCats.reduce((a, c) => { const t = catTotals(c); a.ex += t.ex; a.gst += t.gst; a.total += t.total; return a; }, { ex: 0, gst: 0, total: 0 });
}
A['eq-filter'] = b => { S.opts.eqFilter = b.dataset.f; };
V.equipment = {
  title: 'Equipment', icon: 'box',
  badge: () => S.equipment.length,
  render() {
    const f = S.opts.eqFilter || 'all', t = equipTotals();
    const packed = S.equipment.filter(e => e.packed).length;
    const show = e => f === 'all' || (f === 'pack' ? !e.packed : f === 'packed' ? e.packed : e.source === 'Rent');
    const cols = '--cols:28px 44px minmax(180px,2fr) 60px 110px 90px minmax(0,1fr) auto';
    const archived = S.trash.filter(x => x.c === 'equipment' || x.c === 'equipCats').length;
    return `${hero('Equipment', `<span data-tot="total">${money(t.total)}</span> including GST.`, `${plural(S.equipment.length, 'item')} in ${plural(S.equipCats.length, 'category', 'categories')}, ${packed} packed. Product photos and market prices were checked online. Tap a photo to replace it with your own.`, `${gbtn('Paste a list', 'eq-paste', '', 'paste')}${gbtn('Print checklist', 'print-doc', 'data-doc="equipment"', 'print')}`)}
    <div class="toolbar"><div class="fchips">
      ${fchip(f === 'all', 'All', 'eq-filter', 'data-f="all"', S.equipment.length)}${fchip(f === 'pack', 'To pack', 'eq-filter', 'data-f="pack"', S.equipment.length - packed)}${fchip(f === 'packed', 'Packed', 'eq-filter', 'data-f="packed"', packed)}${fchip(f === 'rent', 'Rented', 'eq-filter', 'data-f="rent"', S.equipment.filter(e => e.source === 'Rent').length)}</div>
      <div class="search">${icon('search')}<input class="field" data-search placeholder="Search gear" aria-label="Search equipment"></div></div>
    ${S.equipCats.map((c, i) => {
      const ct = catTotals(c), items = ct.items.filter(show), pk = ct.items.filter(e => e.packed).length;
      return `<section class="card" data-c="equipCats" data-id="${c.id}">
        <div class="card-head"><span class="num">${pad(i + 1)}</span>${inp('name', c.name, 'Category name', 'ttl')}
          <span class="pill ${ct.items.length && pk === ct.items.length ? 'ok' : ''}">${pk}/${ct.items.length} packed</span>
          <span class="money" data-tot="cat-${c.id}">${money(ct.total)}</span>${acts(S.equipCats, c)}</div>
        <div class="r" style="--cols:auto 150px auto 70px 1fr;padding:4px 0 8px;border-top:0">
          <span class="hint w-auto">Quoted amount incl. GST</span>${inp('quoted', c.quoted, cur() + '0', 'numr b w-auto', 'inputmode="numeric" style="max-width:150px"')}
          <span class="hint w-auto">GST %</span>${inp('gst', c.gst, '18', 'numr w-auto', 'inputmode="decimal" style="max-width:70px"')}
          <span class="hint w-full">${c.note ? `<span style="color:var(--accent)">${esc(c.note)}</span>` : 'Item costs you enter below are added on top, plus GST.'}</span>
        </div>
        ${(() => { const m = catMarket(c); if (!m.priced) return ''; const d = m.total - ct.total, pct = ct.total ? Math.round(d / ct.total * 100) : 0;
          return `<div class="cmp"><span>Market check, ${m.priced} of ${m.count} items priced online:</span><b>${money(m.total)}</b>${n(c.quoted) ? `<span class="mkt ${d > 0 ? 'up' : 'down'}">${d > 0 ? `${money(d)} more` : `${money(-d)} less`} than this category (${pct > 0 ? '+' : ''}${pct}%)</span>` : ''}${m.est ? '<span class="mkt">includes USD conversions</span>' : ''}${n(c.quoted) ? `<button class="btn ghost press" data-act="eq-use-market" style="margin-left:auto">Use market prices</button>` : ''}</div>`; })()}
        ${items.length ? `<div class="r head" style="${cols}"><span></span><span></span><span>Item</span><span>Qty</span><span>Cost each, ex GST</span><span>Source</span><span>Notes</span><span></span></div>` : ''}
        ${items.map(e => `<div class="r ${e.packed ? 'done' : ''}" style="${cols}" data-c="equipment" data-id="${e.id}" data-hay="${esc((e.name + ' ' + c.name + ' ' + e.notes).toLowerCase())}">
          ${ck('packed', e.packed, 'Packed', 'ok')}${thumb(e)}
          <div class="w-grow nm">${inp('name', e.name, 'Item', 'b')}${mktLine(e)}</div>
          ${inp('qty', e.qty, '1', 'numr w-auto', 'inputmode="numeric" style="width:56px"')}
          ${inp('cost', e.cost, cur() + '0', 'numr', 'inputmode="decimal"')}
          ${sel('source', e.source, SOURCES, 'w-auto', 'Source')}
          ${inp('notes', e.notes, 'Vendor, serial, notes')}
          ${acts(ct.items, e, `<button class="ib sm press" data-act="eq-open" title="Details">${icon('open')}</button>`)}
        </div>`).join('')}
        <button class="add-row press" data-act="add" data-c="equipment" data-cat="${c.id}">${icon('plus')} Add item</button>
      </section>`;
    }).join('')}
    <button class="add-block press" data-act="add" data-c="equipCats">${icon('plus')} Add category</button>
    <div class="totals">
      <div><div class="tl">Subtotal ex GST</div><div class="tv" data-tot="ex">${money(t.ex)}</div></div>
      <div><div class="tl">GST</div><div class="tv" data-tot="gst">${money(t.gst)}</div></div>
      <div><div class="tl">Items</div><div class="tv">${S.equipment.length}</div></div>
      ${(() => { const m = marketTotals(); return m.priced ? `<div><div class="tl">Market check, ${m.priced} items</div><div class="tv">${money(m.total)}</div></div>` : ''; })()}
      <div class="grand"><div class="tl">Total including GST</div><div class="tv" data-tot="total">${money(t.total)}</div></div>
    </div>
    ${archived ? `<p class="hint">${plural(archived, 'removed item or category', 'removed items and categories')} in the <a href="#/archive">archive</a>. Restore any of them from there.</p>` : ''}`;
  },
  live() {
    const t = equipTotals();
    $$('[data-tot="total"]').forEach(x => x.textContent = money(t.total));
    $$('[data-tot="ex"]').forEach(x => x.textContent = money(t.ex));
    $$('[data-tot="gst"]').forEach(x => x.textContent = money(t.gst));
    S.equipCats.forEach(c => { const x = $(`[data-tot="cat-${c.id}"]`); if (x) x.textContent = money(catTotals(c).total); });
  },
  doc: () => DOCS.equipment(),
};
A['eq-open'] = b => { eqDlg(b.closest('[data-id]').dataset.id); return false; };
function eqDlg(id) {
  const draw = () => {
    const e = rec('equipment', id); if (!e) return closeDlg();
    const cats = S.equipCats.map(c => [c.id, c.name || 'Unnamed']);
    openDlg(`<div data-c="equipment" data-id="${e.id}">
      <div style="display:flex;gap:14px;align-items:center">${thumb(e, 'lg')}<div style="flex:1;min-width:0"><h3>${esc(e.name || 'Item')}</h3><div class="sub" style="margin:0">${e.photo ? 'Tap the photo to view or replace it' : 'Tap the square to add a photo'}</div></div></div>
      <label class="fl">Item</label><input class="field" data-k="name" value="${esc(e.name)}" autocomplete="off">
      <div class="grid2 c3"><div><label class="fl">Category</label><select class="field" data-k="catId">${cats.map(([v, l]) => `<option value="${v}" ${v === e.catId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        <div><label class="fl">Quantity</label><input class="field" data-k="qty" value="${esc(e.qty)}" inputmode="numeric"></div>
        <div><label class="fl">Cost each, ex GST</label><input class="field" data-k="cost" value="${esc(e.cost)}" inputmode="decimal" placeholder="${cur()}0"></div></div>
      <div class="grid2 c3"><div><label class="fl">Source</label><select class="field" data-k="source">${SOURCES.map(x => `<option ${x === e.source ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        <div><label class="fl">Vendor / rental house</label><input class="field" data-k="vendor" value="${esc(e.vendor)}"></div>
        <div><label class="fl">Serial number</label><input class="field" data-k="serial" value="${esc(e.serial)}"></div></div>
      ${e.mkt !== undefined ? `<label class="fl">Market price</label><div class="hint">${mktLine(e)}${e.mktNote ? `<br>${esc(e.mktNote)}` : ''}</div>` : ''}
      <label class="fl">Notes</label><textarea class="field" data-k="notes" rows="3">${esc(e.notes)}</textarea>
      <div class="dlg-foot"><div style="display:flex;gap:18px;flex-wrap:wrap"><label class="sw"><input type="checkbox" data-k="packed" ${e.packed ? 'checked' : ''}><span class="t"></span>Packed</label><label class="sw"><input type="checkbox" data-k="returned" ${e.returned ? 'checked' : ''}><span class="t"></span>Returned</label></div>
      <div style="display:flex;gap:8px;align-items:center"><button class="link press" data-act="del">Archive</button><button class="btn plain press" data-act="close-dlg">Done</button></div></div></div>`,
      { wide: true, rerender: draw });
  };
  draw();
}
A['eq-paste'] = () => {
  openDlg(`<h3>Paste an equipment list</h3><div class="sub">One item per line. A line in bold or ending with a colon starts a category, and an amount in brackets becomes its quote, e.g. <b>**Lighting (₹9,69,655)**</b>. "×4" sets the quantity.</div>
    <textarea class="field" id="eqPaste" rows="12" placeholder="**Lighting (₹9,69,655)**&#10;14. Aputure LS 600D Pro&#10;16. Amaran 300c ×2"></textarea>
    <label class="fl">Lines without a category go into</label>
    <select class="field" id="eqPasteCat">${S.equipCats.map(c => `<option value="${c.id}">${esc(c.name || 'Unnamed')}</option>`).join('')}<option value="__new">A new category</option></select>
    <div class="dlg-foot"><span class="hint" id="eqPasteInfo">Nothing to add yet</span><button class="btn press" data-act="eq-paste-go">Add to list <span class="dot">${icon('plus')}</span></button></div>`, { wide: true });
  const ta = $('#eqPaste');
  ta.addEventListener('input', () => { const c = parseEquip(ta.value), k = c.reduce((a, x) => a + x.items.length, 0); $('#eqPasteInfo').textContent = k ? `${plural(k, 'item')}${c.filter(x => x.name).length ? `, ${plural(c.filter(x => x.name).length, 'category', 'categories')}` : ''}` : 'Nothing to add yet'; });
  setTimeout(() => ta.focus(), 50);
  return false;
};
A['eq-paste-go'] = () => {
  const cats = parseEquip($('#eqPaste').value); let added = 0;
  const fallback = $('#eqPasteCat').value;
  cats.forEach(c => {
    let cat;
    if (c.name) {
      cat = S.equipCats.find(x => x.name.trim().toLowerCase() === c.name.toLowerCase());
      if (!cat) { cat = { id: uid(), name: c.name, quoted: c.amount, gst: '18', note: '' }; S.equipCats.push(cat); }
      else if (c.amount && !cat.quoted) cat.quoted = c.amount;
    } else if (fallback === '__new' || !S.equipCats.length) { cat = { id: uid(), name: 'New items', quoted: '', gst: '18', note: '' }; S.equipCats.push(cat); }
    else cat = S.equipCats.find(x => x.id === fallback);
    c.items.forEach(it => { S.equipment.push(newItem(cat.id, it.name, it.qty)); added++; });
  });
  closeDlg(); toast(added ? `${plural(added, 'item')} added` : 'Nothing was added');
};

/* ---------- Locations ---------- */
const LOC_STATUS = ['Scouting', 'Requested', 'Confirmed', 'Declined'];
SEEDS.push(s => { s.locations = []; s.props = []; s.budget = []; s.tasks = TASK_TEMPLATE.map(([phase, title]) => ({ id: uid(), phase, title, owner: '', due: '', done: false })); });
NEW.locations = () => ({ id: uid(), name: '', address: '', contact: '', phone: '', status: 'Scouting', fee: '', parking: '', power: '', hospital: '', notes: '', photo: '' });
V.locations = {
  title: 'Locations', icon: 'pin',
  badge: () => S.locations.length || '',
  render() {
    const conf = S.locations.filter(l => l.status === 'Confirmed').length;
    return `${hero('Locations', 'Locations.', S.locations.length ? `${conf} of ${S.locations.length} confirmed. Address, contact and nearest hospital flow into the call sheets.` : 'Add every place you plan to shoot, with the owner contact and permission status.', `${S.locations.length ? gbtn('Print', 'print-doc', 'data-doc="locations"', 'print') : ''}${btn('Add location', 'add', 'data-c="locations"')}`)}
    ${S.locations.length ? '' : `<div class="card">${empty('No locations yet', 'Add a location, then link scenes and shoot days to it.', btn('Add location', 'add', 'data-c="locations"'))}</div>`}
    ${S.locations.map(l => {
      const scenes = S.scenes.filter(s => s.locationId === l.id);
      return `<section class="card" data-c="locations" data-id="${l.id}">
        <div class="card-head">${thumb(l, 'md')}${inp('name', l.name, 'Location name', 'ttl')}${sel('status', l.status, LOC_STATUS, l.status === 'Confirmed' ? 'ok-sel' : '', 'Permission status')}${acts(S.locations, l)}</div>
        <div class="grid2">
          ${mf('address', 'Address', l.address, 'Full address or map link', 'text', 'data-k', 'span2')}${mf('contact', 'Contact person', l.contact, 'Owner or manager')}${mf('phone', 'Phone', l.phone, '')}
          ${mf('fee', 'Fee / permit', l.fee, cur() + '0, permit no.')}${mf('power', 'Power', l.power, 'Mains, generator needed?')}${mf('parking', 'Parking / base camp', l.parking, '')}${mf('hospital', 'Nearest hospital', l.hospital, 'Name and phone')}
          ${mfArea('notes', 'Notes', l.notes, 'Noise, access times, restrictions, toilets', 'data-k', 'span2')}
          <div class="mf span2"><label>Scenes here</label><div class="tags" style="padding:5px 0">${scenes.length ? scenes.map(s => `<span class="tag">${esc(sceneTag(s) + ' ' + (s.set || ''))}</span>`).join('') : '<span class="tag none">Link scenes from the breakdown</span>'}</div></div>
        </div>
      </section>`;
    }).join('')}`;
  },
  doc: () => DOCS.locations(),
};
BEFORE_DEL.locations = l => { const scenes = S.scenes.filter(s => s.locationId === l.id).map(s => s.id), days = S.days.filter(d => d.locationId === l.id).map(d => d.id); S.scenes.forEach(s => scenes.includes(s.id) && (s.locationId = '')); S.days.forEach(d => days.includes(d.id) && (d.locationId = '')); return { scenes, days }; };
RESTORE.locations = d => { S.locations.splice(Math.min(d.idx, S.locations.length), 0, d.rec); S.scenes.forEach(s => (d.scenes || []).includes(s.id) && !s.locationId && (s.locationId = d.rec.id)); S.days.forEach(x => (d.days || []).includes(x.id) && !x.locationId && (x.locationId = d.rec.id)); };

/* ---------- Props & wardrobe ---------- */
const PROP_KINDS = ['Prop', 'Wardrobe', 'Set dressing', 'Makeup / SFX', 'Vehicle', 'Animal'];
const PROP_STATUS = ['Needed', 'Sourcing', 'Ready', 'On set', 'Returned'];
NEW.props = () => ({ id: uid(), kind: S.opts.propKind && S.opts.propKind !== 'all' ? S.opts.propKind : 'Prop', name: '', character: '', scenes: '', status: 'Needed', source: '', cost: '', notes: '', photo: '' });
A['prop-filter'] = b => { S.opts.propKind = b.dataset.f; };
V.props = {
  title: 'Props & wardrobe', icon: 'shirt',
  badge: () => S.props.length || '',
  render() {
    const f = S.opts.propKind || 'all', list = S.props.filter(p => f === 'all' || p.kind === f);
    const ready = S.props.filter(p => ['Ready', 'On set', 'Returned'].includes(p.status)).length;
    const cols = '--cols:44px 1fr 130px 140px 110px 120px 1fr auto';
    return `${hero('Art & wardrobe', 'Props and wardrobe.', S.props.length ? `${ready} of ${S.props.length} ready. Track every prop, costume, vehicle and SFX item by scene and character.` : 'List everything the art and costume teams must source, by scene and character.', `${S.props.length ? gbtn('Print', 'print-doc', 'data-doc="props"', 'print') : ''}${btn('Add item', 'add', 'data-c="props"')}`)}
    <div class="fchips" style="margin-bottom:14px">${fchip(f === 'all', 'All', 'prop-filter', 'data-f="all"', S.props.length)}${PROP_KINDS.map(k => fchip(f === k, k, 'prop-filter', `data-f="${k}"`, S.props.filter(p => p.kind === k).length)).join('')}</div>
    <section class="card">
      ${list.length ? `<div class="r head" style="${cols}"><span></span><span>Item</span><span>Type</span><span>Character</span><span>Scenes</span><span>Status</span><span>Source / notes</span><span></span></div>` : empty('Nothing here yet', 'Add props, costumes and set dressing as you break down each scene.')}
      ${list.map(p => `<div class="r ${p.status === 'Returned' ? 'done' : ''}" style="${cols}" data-c="props" data-id="${p.id}">
        ${thumb(p)}${inp('name', p.name, 'Item', 'b w-grow')}${sel('kind', p.kind, PROP_KINDS, 'w-auto', 'Type')}${inp('character', p.character, 'Character')}${inp('scenes', p.scenes, 'Sc. 4, 12')}${sel('status', p.status, PROP_STATUS, 'w-auto', 'Status')}${inp('source', p.source, 'Borrow from…, buy, make')}${acts(list, p)}
      </div>`).join('')}
      <button class="add-row press" data-act="add" data-c="props">${icon('plus')} Add item</button>
    </section>`;
  },
  doc: () => DOCS.props(),
};

/* ---------- Budget ---------- */
const BUDGET_CATS = ['Development & script', 'Cast', 'Crew', 'Equipment', 'Locations & permits', 'Art, props & wardrobe', 'Food & catering', 'Travel & transport', 'Post-production', 'Music & licensing', 'Marketing & festivals', 'Insurance & legal', 'Contingency'];
GROUP.budget = 'cat';
NEW.budget = b => ({ id: uid(), cat: b.dataset.cat, item: '', est: '', actual: '', paid: false, notes: '' });
function budgetTotals() {
  const eq = equipTotals().total;
  const est = S.budget.reduce((a, l) => a + n(l.est), 0) + eq, actual = S.budget.reduce((a, l) => a + n(l.actual), 0);
  return { est, actual, eq, left: est - actual };
}
V.budget = {
  title: 'Budget', icon: 'wallet',
  render() {
    const t = budgetTotals(), cols = '--cols:1fr 140px 140px 28px 1fr auto';
    return `${hero('Budget', `<span data-tot="b-est">${money(t.est)}</span> estimated.`, `${money(t.actual)} spent so far. The equipment total, including GST, comes in automatically from the Equipment page.`, gbtn('Print', 'print-doc', 'data-doc="budget"', 'print'))}
    ${BUDGET_CATS.map(cat => {
      const lines = S.budget.filter(l => l.cat === cat), isEq = cat === 'Equipment';
      const cEst = lines.reduce((a, l) => a + n(l.est), 0) + (isEq ? t.eq : 0), cAct = lines.reduce((a, l) => a + n(l.actual), 0);
      return `<section class="card">
        <div class="card-head"><span class="ttl" style="font-size:16px">${cat}</span><span class="money" data-tot="bc-${cat}">${money(cEst)}</span>${cAct ? `<span class="pill">${money(cAct)} spent</span>` : ''}</div>
        ${lines.length || isEq ? `<div class="r head" style="${cols}"><span>Line item</span><span class="rt">Estimate</span><span class="rt">Actual</span><span title="Paid">Paid</span><span>Notes</span><span></span></div>` : ''}
        ${isEq ? `<div class="r" style="${cols}"><a href="#/equipment" class="b" style="padding:6px 8px;text-decoration:none">Equipment list, incl. GST</a><span class="rt money" style="padding-right:8px">${money(t.eq)}</span><span></span><span></span><span class="hint">From the Equipment page</span><span></span></div>` : ''}
        ${lines.map(l => `<div class="r ${l.paid ? 'done' : ''}" style="${cols}" data-c="budget" data-id="${l.id}">
          ${inp('item', l.item, 'Line item', 'b w-full')}${inp('est', l.est, 'Estimate', 'numr', 'inputmode="decimal"')}${inp('actual', l.actual, 'Actual', 'numr', 'inputmode="decimal"')}${ck('paid', l.paid, 'Paid', 'ok')}${inp('notes', l.notes, 'Vendor, invoice no.')}${acts(lines, l)}
        </div>`).join('')}
        <button class="add-row press" data-act="add" data-c="budget" data-cat="${cat}">${icon('plus')} Add line</button>
      </section>`;
    }).join('')}
    <div class="totals">
      <div><div class="tl">Estimated</div><div class="tv" data-tot="b-est">${money(t.est)}</div></div>
      <div><div class="tl">Spent</div><div class="tv" data-tot="b-act">${money(t.actual)}</div></div>
      <div><div class="tl">Lines</div><div class="tv">${S.budget.length + 1}</div></div>
      <div class="grand"><div class="tl">Remaining</div><div class="tv" data-tot="b-left">${money(t.left)}</div></div>
    </div>`;
  },
  live() {
    const t = budgetTotals();
    $$('[data-tot="b-est"]').forEach(x => x.textContent = money(t.est));
    $$('[data-tot="b-act"]').forEach(x => x.textContent = money(t.actual));
    $$('[data-tot="b-left"]').forEach(x => x.textContent = money(t.left));
    BUDGET_CATS.forEach(cat => { const x = $(`[data-tot="bc-${cat}"]`); if (x) x.textContent = money(S.budget.filter(l => l.cat === cat).reduce((a, l) => a + n(l.est), 0) + (cat === 'Equipment' ? t.eq : 0)); });
  },
  doc: () => DOCS.budget(),
};

/* ---------- Tasks ---------- */
const PHASES = ['Financing', 'Pre-production', 'Production', 'Post-production', 'Distribution'];
const TASK_TEMPLATE = [
  ['Financing', 'Cut a strong pitch short (teaser) for sponsors'],
  ['Financing', 'Write the 1 to 2 page synopsis'],
  ['Financing', 'Shoot the proof of concept'],
  ['Financing', 'Sponsor deck: marketing reach plus co-producer title'],
  ['Financing', 'Offer 5 to 10 free commercials to sponsors who fund equipment'],
  ['Financing', 'Executive Producer title for the main financier'],
  ['Financing', 'Plan funding in phases and tie each phase to a milestone'],
  ['Pre-production', 'Lock the shooting script'],
  ['Pre-production', 'Break down every scene'],
  ['Pre-production', 'Casting and auditions'],
  ['Pre-production', 'Recce and lock locations, get permissions'],
  ['Pre-production', 'Finalise shot list with DP'],
  ['Pre-production', 'Camera and lens test'],
  ['Pre-production', 'Table read and rehearsals'],
  ['Pre-production', 'Sign crew and cast agreements, release forms'],
  ['Production', 'Send call sheet the night before each day'],
  ['Production', 'Back up footage to two drives every day'],
  ['Production', 'Daily wrap report'],
  ['Post-production', 'Assemble and rough cut'],
  ['Post-production', 'Picture lock'],
  ['Post-production', 'Colour grade'],
  ['Post-production', 'Sound design and final mix'],
  ['Post-production', 'Subtitles and deliverables'],
  ['Distribution', 'Festival strategy and submissions'],
  ['Distribution', 'Poster, trailer and press kit'],
];
GROUP.tasks = 'phase';
NEW.tasks = b => ({ id: uid(), phase: b.dataset.phase || 'Pre-production', title: '', owner: '', due: '', done: false });
A['task-filter'] = b => { S.opts.taskDone = !S.opts.taskDone; };
V.tasks = {
  title: 'Tasks', icon: 'list',
  badge: () => S.tasks.filter(t => !t.done).length || '',
  render() {
    const open = S.tasks.filter(t => !t.done).length, hide = !S.opts.taskDone;
    const cols = '--cols:28px 1fr 170px 150px auto';
    return `${hero('Tasks', `${plural(open, 'task')} open.`, `${S.tasks.length - open} done. From financing to festivals, every job with an owner and a date.`, `${gbtn(hide ? 'Show done' : 'Hide done', 'task-filter', '', 'check')}${gbtn('Print', 'print-doc', 'data-doc="tasks"', 'print')}`)}
    ${PHASES.map(ph => {
      const all = S.tasks.filter(t => t.phase === ph), list = all.filter(t => !hide || !t.done), dn = all.filter(t => t.done).length;
      return `<section class="card">
        <div class="card-head"><span class="ttl" style="font-size:16px">${ph}</span><span class="pill ${all.length && dn === all.length ? 'ok' : ''}">${dn}/${all.length}</span></div>
        ${all.length ? prog(dn / all.length * 100, 'ok') : ''}
        ${list.map(t => `<div class="r ${t.done ? 'done' : ''}" style="${cols}" data-c="tasks" data-id="${t.id}">
          ${ck('done', t.done, 'Done', 'ok')}${inp('title', t.title, 'Task', 'b w-grow strike')}${inp('owner', t.owner, 'Owner', '', 'list="peopleList"')}${inp('due', t.due, '', '', 'type="date"')}${acts(all, t)}
        </div>`).join('')}
        <button class="add-row press" data-act="add" data-c="tasks" data-phase="${ph}">${icon('plus')} Add task</button>
      </section>`;
    }).join('')}`;
  },
  doc: () => DOCS.tasks(),
};
