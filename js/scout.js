'use strict';
/* ============ Location scouting (geotagged photos taken in the app), shot reference images, and links between everything ============ */
SEEDS.push(s => { s.scoutPics = []; s.shotRefs = []; });
PATCHES.push(s => { s.scoutPics = s.scoutPics || []; s.shotRefs = s.shotRefs || []; });
Object.assign(TYPE, { scoutPics: 'Scout photo', shotRefs: 'Shot reference' });
PHOTO_COLS.push('scoutPics', 'shotRefs');
const SCOUT_TAGS = ['Wide', 'Angle', 'Detail', 'Light', 'Power', 'Sound', 'Access', 'Parking', 'Base camp', 'Problem'];
const SCOUT_CHECKS = [['power', 'Power available'], ['sound', 'Quiet enough to record'], ['light', 'Sun and light work'], ['space', 'Room for camera, lights, crew'], ['access', 'Vehicle access and load-in'], ['parking', 'Parking and base camp'], ['toilets', 'Toilets and green room'], ['signal', 'Phone signal'], ['permit', 'Permission sorted'], ['hospital', 'Hospital nearby'], ['food', 'Food and water nearby'], ['safety', 'Safe for cast and crew']];
const kmBetween = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const picLL = p => isFinite(parseFloat(p.lat)) && isFinite(parseFloat(p.lng)) ? { lat: +p.lat, lng: +p.lng } : null;
const llUrl = c => `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`;
function nearestLoc(c, maxKm = 1) { let best = null, d = maxKm; S.locations.forEach(l => { const ll = locLatLng(l); if (!ll) return; const k = kmBetween(c, ll); if (k < d) { d = k; best = l; } }); return best; }

/* ---------- EXIF: read GPS from uploaded photos, write GPS into photos taken here ---------- */
function exifRead(buf) {
  const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return null;
  let o = 2;
  while (o < v.byteLength - 4) {
    const mk = v.getUint16(o), len = v.getUint16(o + 2);
    if (mk === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {
      const t = o + 10, le = v.getUint16(t) === 0x4949, u16 = p => v.getUint16(t + p, le), u32 = p => v.getUint32(t + p, le);
      const ents = p => { const n = u16(p), m = {}; for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; m[u16(e)] = { type: u16(e + 2), count: u32(e + 4), at: e + 8 }; } return m; };
      const size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8 };
      const ptr = e => e.count * (size[e.type] || 1) > 4 ? u32(e.at) : e.at;
      const rat = (p, k = 0) => u32(p + k * 8) / (u32(p + k * 8 + 4) || 1);
      const str = e => { let s = '', p = ptr(e); for (let i = 0; i < e.count - 1; i++) s += String.fromCharCode(v.getUint8(t + p + i)); return s; };
      const i0 = ents(u32(4)), out = {};
      if (i0[0x8769]) { const ex = ents(u32(i0[0x8769].at)); if (ex[0x9003]) out.taken = str(ex[0x9003]); }
      if (i0[0x8825]) {
        const g = ents(u32(i0[0x8825].at));
        if (g[2] && g[4]) {
          const dms = e => { const p = ptr(e); return rat(p) + rat(p, 1) / 60 + rat(p, 2) / 3600; };
          out.lat = dms(g[2]) * (g[1] && str(g[1]) === 'S' ? -1 : 1); out.lng = dms(g[4]) * (g[3] && str(g[3]) === 'W' ? -1 : 1);
          if (g[6]) out.alt = rat(ptr(g[6])); if (g[0x11]) out.heading = rat(ptr(g[0x11]));
        }
      }
      return out;
    }
    if ((mk & 0xFF00) !== 0xFF00) break; o += 2 + len;
  }
  return null;
}
function exifBlock(m) {
  const u32 = x => [x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255], rat = (a, b) => [...u32(Math.round(a)), ...u32(b)];
  const asc = s => [...[...s].map(c => c.charCodeAt(0) & 127), 0];
  const dms = x => { x = Math.abs(x); const d = Math.floor(x), mm = Math.floor((x - d) * 60), s = (x - d - mm / 60) * 3600; return [...rat(d, 1), ...rat(mm, 1), ...rat(s * 1000, 1000)]; };
  const ifd = (ents, start) => {
    ents.sort((a, b) => a.tag - b.tag); const head = 2 + ents.length * 12 + 4, data = [], out = [ents.length >> 8, ents.length & 255];
    ents.forEach(e => { out.push(e.tag >> 8, e.tag & 255, 0, e.type, ...u32(e.count)); if (e.b.length <= 4) { const b = e.b.slice(); while (b.length < 4) b.push(0); out.push(...b); } else { out.push(...u32(start + head + data.length)); data.push(...e.b); if (data.length & 1) data.push(0); } });
    out.push(0, 0, 0, 0); return out.concat(data);
  };
  const d = new Date(m.at || Date.now()), dt = `${d.getFullYear()}:${pad(d.getMonth() + 1)}:${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const gps = [{ tag: 0, type: 1, count: 4, b: [2, 3, 0, 0] }, { tag: 1, type: 2, count: 2, b: asc(m.lat < 0 ? 'S' : 'N') }, { tag: 2, type: 5, count: 3, b: dms(m.lat) }, { tag: 3, type: 2, count: 2, b: asc(m.lng < 0 ? 'W' : 'E') }, { tag: 4, type: 5, count: 3, b: dms(m.lng) }];
  if (m.alt != null && isFinite(m.alt)) gps.push({ tag: 5, type: 1, count: 1, b: [m.alt < 0 ? 1 : 0] }, { tag: 6, type: 5, count: 1, b: rat(Math.abs(m.alt) * 10, 10) });
  if (m.heading != null && isFinite(m.heading)) gps.push({ tag: 0x10, type: 2, count: 2, b: asc('M') }, { tag: 0x11, type: 5, count: 1, b: rat(m.heading * 100, 100) });
  const desc = asc((m.desc || 'Location scout').replace(/[^\x20-\x7e]/g, '').slice(0, 120)), make = asc('Film Desk Studios');
  const i0 = ptr => [{ tag: 0x010E, type: 2, count: desc.length, b: desc }, { tag: 0x010F, type: 2, count: make.length, b: make }, { tag: 0x0132, type: 2, count: 20, b: asc(dt) }, { tag: 0x8825, type: 4, count: 1, b: u32(ptr) }];
  const L = ifd(i0(0), 8).length, tiff = [0x4D, 0x4D, 0, 42, ...u32(8), ...ifd(i0(8 + L), 8), ...ifd(gps, 8 + L)];
  const seg = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff], len = seg.length + 2;
  return new Uint8Array([0xFF, 0xE1, len >> 8, len & 255, ...seg]);
}
async function withGeotag(blob, m) {
  if (!m || !isFinite(m.lat)) return blob;
  const b = new Uint8Array(await blob.arrayBuffer()); let o = 2;
  if (b[2] === 0xFF && b[3] === 0xE0) o = 4 + (b[4] << 8 | b[5]);
  return new Blob([b.slice(0, 2), exifBlock(m), b.slice(o)], { type: 'image/jpeg' });
}

/* ---------- live position and compass while the scout camera is open ---------- */
const GEO = { watch: null, pos: null, heading: null, on: false };
function geoStart() {
  if (GEO.on) return; GEO.on = true;
  if (navigator.geolocation) GEO.watch = navigator.geolocation.watchPosition(p => { GEO.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude }; geoPaint(); }, () => geoPaint('Location not shared'), { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  window.addEventListener('deviceorientationabsolute', geoOri); window.addEventListener('deviceorientation', geoOri);
}
function geoStop() { GEO.on = false; if (GEO.watch != null) navigator.geolocation.clearWatch(GEO.watch); GEO.watch = null; window.removeEventListener('deviceorientationabsolute', geoOri); window.removeEventListener('deviceorientation', geoOri); }
function geoOri(e) { const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? (360 - e.alpha) % 360 : null; if (h != null) { GEO.heading = Math.round(h); geoPaint(); } }
function geoPaint(err) {
  const el = $('#scGeo'); if (!el) return;
  const p = GEO.pos;
  el.innerHTML = p ? `${icon('pin')}<span>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</span><b class="${p.acc > 50 ? 'warn' : ''}">±${Math.round(p.acc)} m</b>${GEO.heading != null ? `<span>${GEO.heading}° ${compass(GEO.heading)}</span>` : ''}` : `${icon('pin')}<span>${err || 'Finding your position…'}</span>`;
  const ar = $('#scArrow'); if (ar && GEO.heading != null) ar.style.transform = `rotate(${GEO.heading}deg)`;
}
async function askCompass() { try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch {} }

/* ---------- the scout camera ---------- */
let scoutShots = 0;
A['scout-cam'] = b => {
  askCompass(); scoutShots = 0;
  const locId = b.dataset.loc || (S.opts.scoutLoc && S.opts.scoutLoc !== 'all' && S.opts.scoutLoc !== 'none' ? S.opts.scoutLoc : '');
  openDlg(`<div class="scam"><div class="scam-v"><video id="scVid" playsinline muted></video><div class="scam-geo" id="scGeo"></div><div class="scam-cmp"><i id="scArrow">${icon('up')}</i></div><div class="scam-flash" id="scFlash"></div></div>
    <div class="scam-bar"><select class="sel" id="scLoc" aria-label="Location"><option value="">Match the nearest location</option>${S.locations.map(l => `<option value="${l.id}" ${l.id === locId ? 'selected' : ''}>${esc(l.name || 'Unnamed')}</option>`).join('')}<option value="new">A new location here</option></select>
      <select class="sel" id="scTag" aria-label="Tag">${SCOUT_TAGS.map(t => `<option>${t}</option>`).join('')}</select>
      <button class="scam-shut press" data-act="scout-snap" aria-label="Take photo"><span></span></button>
      <span class="hint" id="scCount">Every photo saves its GPS position, compass direction and time</span>
      <button class="ib press" data-act="scout-flip" title="Switch camera">${icon('redo')}</button><button class="btn plain press" data-act="close-dlg">Done</button></div></div>`, { wide: true, onClose: () => { camStop(); geoStop(); } });
  geoStart(); geoPaint();
  camStart($('#scVid'), { width: { ideal: 2560 }, height: { ideal: 1440 } }).catch(() => { const c = $('#scCount'); if (c) c.textContent = 'Camera blocked. Use Upload photos instead.'; });
  return false;
};
A['scout-flip'] = () => { Cam.facing = Cam.facing === 'environment' ? 'user' : 'environment'; camStart($('#scVid')).catch(() => {}); return false; };
A['scout-snap'] = async () => {
  const v = $('#scVid'); if (!v || !v.videoWidth) { toast('Camera is not ready'); return false; }
  const k = Math.min(1, 2048 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  const fl = $('#scFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  const raw = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); const p = GEO.pos;
  let locId = $('#scLoc').value;
  if (locId === 'new') { const l = NEW.locations(); l.name = 'Scouted ' + new Date().toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); if (p) Object.assign(l, { lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); S.locations.push(l); locId = l.id; const o = document.createElement('option'); o.value = l.id; o.textContent = l.name; $('#scLoc').insertBefore(o, $('#scLoc').lastElementChild); $('#scLoc').value = l.id; }
  if (!locId && p) { const nl = nearestLoc(p); if (nl) locId = nl.id; }
  const loc = S.locations.find(l => l.id === locId);
  const meta = { lat: p && p.lat, lng: p && p.lng, alt: p && p.alt, heading: GEO.heading, at: Date.now(), desc: `${S.meta.title || 'Film'} scout${loc ? ' - ' + loc.name : ''}` };
  const blob = await withGeotag(raw, p ? meta : null), key = 'sc_' + uid(); await idb.put(key, blob);
  S.scoutPics.push({ id: uid(), locationId: locId, photo: key, lat: p ? +p.lat.toFixed(6) : '', lng: p ? +p.lng.toFixed(6) : '', acc: p ? Math.round(p.acc) : '', alt: p && p.alt != null ? Math.round(p.alt) : '', heading: GEO.heading, at: meta.at, by: whoAmI(), tag: $('#scTag').value, caption: '' });
  if (loc && p && !locLatLng(loc)) Object.assign(loc, { lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
  save(true); scoutShots++;
  $('#scCount').textContent = `${plural(scoutShots, 'photo')} saved${loc ? ' to ' + loc.name : ''}${p ? '' : ' (no GPS yet)'}`;
  return false;
};
async function scoutAddFiles(files, locId) {
  let k = 0, geo = 0;
  for (const f of files) {
    if (!/^image\//.test(f.type)) continue;
    try {
      const g = /jpe?g/i.test(f.type) ? exifRead(await f.arrayBuffer()) : null, c = g && isFinite(g.lat) ? g : null;
      const at = (g && g.taken && Date.parse(g.taken.replace(/^(\d+):(\d+):(\d+) /, '$1-$2-$3T'))) || f.lastModified || Date.now();
      const lid = locId || (c && (nearestLoc(c) || {}).id) || '';
      const blob = await withGeotag(await shrinkImage(f, 2048), c ? { ...c, at } : null), key = 'sc_' + uid(); await idb.put(key, blob);
      S.scoutPics.push({ id: uid(), locationId: lid, photo: key, lat: c ? +c.lat.toFixed(6) : '', lng: c ? +c.lng.toFixed(6) : '', acc: '', alt: c && c.alt != null ? Math.round(c.alt) : '', heading: c && c.heading != null ? Math.round(c.heading) : null, at, by: whoAmI(), tag: 'Wide', caption: (f.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 60) });
      k++; c && geo++;
    } catch {}
  }
  save(true); render(); toast(`${plural(k, 'photo')} added${k ? `, ${geo} with GPS` : ''}`);
}
A['scout-up'] = b => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
  const locId = b.dataset.loc || (S.opts.scoutLoc && !['all', 'none'].includes(S.opts.scoutLoc) ? S.opts.scoutLoc : '');
  inp.onchange = () => scoutAddFiles([...inp.files], locId);
  inp.click(); return false;
};
A['scout-newloc'] = () => {
  if (!navigator.geolocation) { toast('This device cannot share its location'); return false; }
  toast('Finding where you are');
  navigator.geolocation.getCurrentPosition(p => { const l = NEW.locations(); Object.assign(l, { name: 'Scouted ' + new Date().toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); S.locations.push(l); S.opts.scoutLoc = l.id; save(true); render(); toast('New location pinned. Give it a name.'); }, () => toast('Location was not shared'), { enableHighAccuracy: true, timeout: 15000 });
  return false;
};

/* ---------- Location scouting page ---------- */
function spotMap(pics, loc) {
  const pts = pics.map(p => ({ p, c: picLL(p) })).filter(x => x.c); const lc = loc && locLatLng(loc);
  if (pts.length < 2 && !(pts.length && lc)) return '';
  const all = pts.map(x => x.c).concat(lc ? [lc] : []), la0 = Math.min(...all.map(c => c.lat)), la1 = Math.max(...all.map(c => c.lat)), lo0 = Math.min(...all.map(c => c.lng)), lo1 = Math.max(...all.map(c => c.lng));
  const cosk = Math.cos((la0 + la1) / 2 * Math.PI / 180), wM = Math.max((lo1 - lo0) * cosk, 1e-5), hM = Math.max(la1 - la0, 1e-5), sc = Math.min(520 / wM, 220 / hM);
  const xy = c => [40 + (c.lng - lo0) * cosk * sc + (520 - wM * sc) / 2, 30 + (la1 - c.lat) * sc + (220 - hM * sc) / 2];
  const spanM = Math.round(Math.max(kmBetween({ lat: la0, lng: lo0 }, { lat: la0, lng: lo1 }), kmBetween({ lat: la0, lng: lo0 }, { lat: la1, lng: lo0 })) * 1000);
  return `<div class="card"><div class="card-head"><span class="ttl">Spot map</span><span class="hint">Where each photo was taken and which way the camera faced · ${spanM} m across · north up</span></div>
    <svg class="spot" viewBox="0 0 600 280">${lc ? `<g transform="translate(${xy(lc)})"><circle r="9" class="spot-loc"/><text y="-14" text-anchor="middle">${esc(loc.name || '')}</text></g>` : ''}
    ${pts.map(({ p, c }, i) => { const [x, y] = xy(c); return `<g transform="translate(${x},${y})" class="spot-p" data-act="scout-view" data-id="${p.id}">${p.heading != null ? `<path d="M0 0 L-9 -30 A31 31 0 0 1 9 -30 Z" transform="rotate(${p.heading})" class="spot-fov"/>` : ''}<circle r="6"/><text x="9" y="4">${i + 1}</text></g>`; }).join('')}</svg></div>`;
}
V.scout = {
  title: 'Location scouting', icon: 'image',
  badge: () => S.scoutPics.length || '',
  render() {
    const f = S.opts.scoutLoc || 'all', loc = S.locations.find(l => l.id === f);
    const pics = S.scoutPics.filter(p => f === 'all' || (f === 'none' ? !S.locations.some(l => l.id === p.locationId) : p.locationId === f)).sort((a, b) => b.at - a.at);
    const unsorted = S.scoutPics.filter(p => !S.locations.some(l => l.id === p.locationId)).length;
    const places = new Set(S.scoutPics.map(p => p.locationId).filter(Boolean)).size;
    return `${hero('Location scouting', S.scoutPics.length ? `${plural(S.scoutPics.length, 'photo')} from ${plural(places, 'place')}.` : 'Scout with your phone.', 'Take photos inside the app and each one keeps its GPS pin, compass direction and time, written into the photo file too. Photos sort themselves to the nearest location.', `${gbtn('Upload photos', 'scout-up', '', 'upload')}${gbtn('New location where I am', 'scout-newloc', 'data-ro="ok"', 'pin')}<button class="btn press" data-act="scout-cam">Take geotagged photos <span class="dot">${icon('camera')}</span></button>`)}
    <div class="fchips" style="margin-bottom:12px">${fchip(f === 'all', 'All', 'scout-f', 'data-f="all"', S.scoutPics.length)}${S.locations.map(l => fchip(f === l.id, esc(l.name || 'Unnamed'), 'scout-f', `data-f="${l.id}"`, S.scoutPics.filter(p => p.locationId === l.id).length)).join('')}${unsorted ? fchip(f === 'none', 'Not sorted', 'scout-f', 'data-f="none"', unsorted) : ''}</div>
    ${loc ? scoutLocCard(loc, pics) : ''}
    ${spotMap(pics, loc)}
    ${pics.length ? `<div class="sc-grid">${pics.map(p => scoutCard(p)).join('')}</div>` : `<div class="card">${empty(loc ? 'No photos of this place yet' : 'No scout photos yet', 'Open the camera on the recce. Shoot wides from every angle, then the power points, parking, sun direction and anything that could be a problem.', `<button class="btn press" data-act="scout-cam">Open the camera <span class="dot">${icon('camera')}</span></button>`)}</div>`}`;
  },
};
A['scout-f'] = b => { S.opts.scoutLoc = b.dataset.f; };
function scoutCard(p) {
  const c = picLL(p);
  return `<figure class="sc-ph" data-c="scoutPics" data-id="${p.id}"><button class="sc-img press" data-act="scout-view"><img data-img="${p.photo}" alt="${esc(p.caption || p.tag)}">${c ? `<span class="sc-gps">${icon('pin')}${p.acc ? '±' + p.acc + ' m' : 'GPS'}</span>` : ''}${p.heading != null ? `<span class="sc-dir" style="--h:${p.heading}deg">${icon('up')}</span>` : ''}</button>
    <figcaption><div class="sc-row">${sel('tag', p.tag, SCOUT_TAGS, 'w-auto', 'Tag')}${sel('locationId', p.locationId, [['', 'Not sorted'], ...S.locations.map(l => [l.id, l.name || 'Unnamed'])], 'w-auto', 'Location')}</div>
    ${inp('caption', p.caption, 'What this shows')}
    <div class="sc-meta"><span>${new Date(p.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${p.by ? ' · ' + esc(p.by) : ''}</span>${c ? `<a class="link" href="${llUrl(c)}" target="_blank" rel="noopener">Map</a>` : '<span class="hint">no GPS</span>'}<button class="ib sm danger press" data-act="del" title="Remove">${icon('x')}</button></div></figcaption></figure>`;
}
function scoutLocCard(l, pics) {
  const r = l.recce || {}, ok = SCOUT_CHECKS.filter(([k]) => r[k] === 'ok').length, no = SCOUT_CHECKS.filter(([k]) => r[k] === 'no').length;
  const geo = pics.map(picLL).filter(Boolean);
  return `<section class="card" data-c="locations" data-id="${l.id}"><div class="card-head">${inp('name', l.name, 'Location name', 'ttl')}${sel('status', l.status, LOC_STATUS, l.status === 'Confirmed' ? 'ok-sel' : '', 'Permission status')}<span class="pill ${no ? 'acc' : ok === SCOUT_CHECKS.length ? 'ok' : ''}">${ok}/${SCOUT_CHECKS.length} checks</span></div>
    <div class="grid2">${mf('recceDate', 'Recce date', l.recceDate, '', 'date')}${mf('recceBy', 'Scouted by', l.recceBy, 'Names')}${mf('address', 'Address or map link', l.address, 'Paste a Google Maps link', 'text', 'data-k', 'span2')}</div>
    <div class="rc-grid">${SCOUT_CHECKS.map(([k, t]) => `<button class="rc press ${r[k] || ''}" data-act="recce" data-k="${k}">${r[k] === 'ok' ? icon('check') : r[k] === 'no' ? icon('x') : '<i></i>'}<span>${t}</span></button>`).join('')}</div>
    ${mfArea('notes', 'Recce notes', l.notes, 'Noise at what times, where the sun is when, what we would need to bring', 'data-k')}
    <div class="map-acts" style="margin-top:10px">${mapBtns(l)}${!locLatLng(l) && geo.length ? `<button class="btn ghost press" data-act="scout-pin">${icon('pin')}Pin from the photos</button>` : ''}</div>
    <div style="margin-top:10px">${lkBar('locations', l.id)}</div></section>`;
}
A.recce = b => { const l = rec('locations', b.closest('[data-c="locations"]').dataset.id); l.recce = l.recce || {}; const k = b.dataset.k; l.recce[k] = { '': 'ok', ok: 'no', no: '' }[l.recce[k] || '']; };
A['scout-pin'] = b => { const l = rec('locations', b.closest('[data-c="locations"]').dataset.id), g = S.scoutPics.filter(p => p.locationId === l.id).map(picLL).filter(Boolean); if (!g.length) return false; l.lat = +(g.reduce((a, c) => a + c.lat, 0) / g.length).toFixed(6); l.lng = +(g.reduce((a, c) => a + c.lng, 0) / g.length).toFixed(6); toast('Pinned at the middle of the photos'); };
A['scout-view'] = b => { scoutView(b.dataset.id || b.closest('[data-id]').dataset.id); return false; };
function scoutView(id) {
  const draw = async () => {
    const p = rec('scoutPics', id); if (!p) return closeDlg();
    const list = S.scoutPics.filter(x => x.locationId === p.locationId).sort((a, b) => b.at - a.at), i = list.indexOf(p), c = picLL(p), l = S.locations.find(x => x.id === p.locationId);
    const u = await blobURL(p.photo);
    openDlg(`<h3>${esc(p.caption || p.tag || 'Scout photo')}</h3><div class="sub">${esc(l ? l.name : 'Not sorted')} · ${new Date(p.at).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${p.by ? ' · ' + esc(p.by) : ''}</div>
      <div class="sv"><div class="sv-img">${u ? `<img src="${u}" alt="">` : ''}${i > 0 ? `<button class="ib sv-prev press" data-act="sv-go" data-id="${list[i - 1].id}" title="Previous">${icon('up')}</button>` : ''}${i < list.length - 1 ? `<button class="ib sv-next press" data-act="sv-go" data-id="${list[i + 1].id}" title="Next">${icon('down')}</button>` : ''}</div>
      <div class="sv-side">${c ? `<iframe class="map-if sm" loading="lazy" src="https://maps.google.com/maps?q=${c.lat},${c.lng}&z=17&output=embed" title="Where this was taken"></iframe>` : '<p class="hint">This photo has no GPS position.</p>'}
        <div class="sv-kv">${c ? `<span>Position</span><b>${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}</b>` : ''}${p.acc ? `<span>Accuracy</span><b>±${p.acc} m</b>` : ''}${p.alt !== '' && p.alt != null ? `<span>Altitude</span><b>${p.alt} m</b>` : ''}${p.heading != null ? `<span>Camera faced</span><b>${p.heading}° ${compass(p.heading)}</b>` : ''}<span>Tag</span><b>${esc(p.tag || '')}</b></div>
        <div class="map-acts">${c ? `<a class="btn ghost press" href="${llUrl(c)}" target="_blank" rel="noopener">${icon('pin')}Google Maps</a><a class="btn ghost press" href="https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}" target="_blank" rel="noopener">${icon('right')}Directions</a>` : ''}${u ? `<a class="btn ghost press" href="${u}" download="${esc((l ? l.name : 'scout').replace(/[^\w-]+/g, '_'))}_${p.id}.jpg">${icon('download')}Download with geotag</a>` : ''}${l ? `<button class="btn ghost press" data-act="sv-cover" data-id="${p.id}">${icon('image')}Use as location photo</button>` : ''}</div></div></div>`, { wide: true, rerender: draw });
  };
  draw();
}
A['sv-go'] = b => { scoutView(b.dataset.id); return false; };
A['sv-cover'] = async b => { const p = rec('scoutPics', b.dataset.id), l = rec('locations', p.locationId), bl = await idb.get(p.photo); if (!bl) return false; const key = 'img_' + uid(); await idb.put(key, await shrinkImage(bl, 900)); l.photo = key; save(true); toast('Location photo set'); return false; };

/* ---------- Locations page: scout photos and shoot dates, times and directions for each place ---------- */
const daysAt = l => S.days.filter(d => d.locationId === l.id || d.sceneIds.some(id => { const s = sceneById(id); return s && s.locationId === l.id; })).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
const _locR2 = V.locations.render;
V.locations.render = function () {
  const html = _locR2.call(this), rows = S.days.filter(d => d.date).sort((a, b) => a.date.localeCompare(b.date));
  if (!rows.length || !S.locations.length) return html;
  const tbl = `<div class="card"><div class="card-head"><span class="ttl">Where we shoot, day by day</span><span class="hint">Tap Directions on the day to follow Google Maps</span></div>
    ${rows.map(d => { const ls = [...new Set([d.locationId, ...d.sceneIds.map(sceneById).filter(Boolean).map(s => s.locationId)].filter(Boolean))].map(x => S.locations.find(l => l.id === x)).filter(Boolean); return `<div class="r ld" style="--cols:150px 74px 1fr auto"><b>${esc(dayLabel(d))}</b><span class="hint">Call ${esc(d.call || '—')}</span><span>${ls.map(l => esc(l.name || 'Unnamed')).join(', ') || '<span class="hint">No location</span>'} <span class="hint">· ${d.sceneIds.map(sceneById).filter(Boolean).map(s => 'Sc ' + esc(s.no)).join(', ')}</span></span><span class="map-acts">${ls.filter(l => mapsUrl(l)).map(l => `<a class="fchip press" href="${esc(dirUrl(l))}" target="_blank" rel="noopener">${icon('right')}Directions${ls.length > 1 ? ' · ' + esc(l.name) : ''}</a>`).join('')}</span></div>`; }).join('')}</div>`;
  const i = html.indexOf('</section>') + 10;
  return html.slice(0, i) + tbl + html.slice(i);
};
const _locA2 = V.locations.after;
V.locations.after = function () {
  _locA2 && _locA2.call(this);
  $$('#view section[data-c="locations"]').forEach(sec => {
    const l = rec('locations', sec.dataset.id); if (!l) return;
    const pics = S.scoutPics.filter(p => p.locationId === l.id).sort((a, b) => b.at - a.at), days = daysAt(l);
    const box = document.createElement('div'); box.className = 'loc-x';
    box.innerHTML = `<div class="loc-days"><div class="lx-h"><b>Shoot days here</b><button class="link press" data-act="loc-addday" data-id="${l.id}">Schedule a day here</button></div>
      ${days.map(d => `<div class="r" style="--cols:70px 140px 100px 100px 1fr" data-c="days" data-id="${d.id}"><b>Day ${S.days.indexOf(d) + 1}</b><input type="date" data-k="date" value="${esc(d.date || '')}" aria-label="Date"><input type="time" data-k="call" value="${esc(d.call || '')}" aria-label="Crew call" title="Crew call"><input type="time" data-k="wrap" value="${esc(d.wrap || '')}" aria-label="Wrap" title="Wrap"><span class="hint">${d.sceneIds.map(sceneById).filter(Boolean).filter(s => s.locationId === l.id || d.locationId === l.id).map(s => 'Sc ' + esc(s.no)).join(', ') || 'No scenes yet'}</span></div>`).join('') || '<p class="hint">Not on the schedule yet.</p>'}</div>
      <div class="lx-h"><b>Scout photos</b><span class="map-acts"><button class="link press" data-act="scout-cam" data-loc="${l.id}">Take photos</button><button class="link press" data-act="loc-scout" data-id="${l.id}">${pics.length ? `All ${pics.length}` : 'Open scouting'}</button></span></div>
      ${pics.length ? `<div class="lx-strip">${pics.slice(0, 8).map(p => `<button class="press" data-act="scout-view" data-id="${p.id}"><img data-img="${p.photo}" alt=""></button>`).join('')}</div>` : ''}
      <div style="margin-top:10px">${lkBar('locations', l.id)}</div>`;
    sec.appendChild(box);
  });
  hydrateImgs($('#view'));
};
A['loc-scout'] = b => { S.opts.scoutLoc = b.dataset.id; go('scout'); return false; };
A['loc-addday'] = b => { const d = NEW.days ? NEW.days({ dataset: {} }) : { id: uid(), date: '', call: '', sceneIds: [] }; d.locationId = b.dataset.id; d.sceneIds = d.sceneIds || []; const have = scheduledIds(); S.scenes.filter(s => s.locationId === b.dataset.id && !have.has(s.id)).forEach(s => d.sceneIds.push(s.id)); S.days.push(d); toast(`Day ${S.days.length} added${d.sceneIds.length ? ' with ' + plural(d.sceneIds.length, 'scene') : ''}. Set the date and call time.`); };

/* ---------- shot list: reference images per shot ---------- */
const refsOf = sid => S.shotRefs.filter(r => r.shotId === sid);
const _shA = V.shots.after;
V.shots.after = function () {
  _shA && _shA.call(this);
  $$('#view .r[data-c="shots"]').forEach(row => {
    const t = row.querySelector('[data-act="takes"]'); if (!t) return;
    const rs = refsOf(row.dataset.id), w = document.createElement('span'); w.className = 'sh-x';
    t.replaceWith(w); w.appendChild(t);
    w.insertAdjacentHTML('afterbegin', `<button class="ref-b press ${rs.length ? 'has' : ''}" data-act="shot-refs" title="Reference images">${rs.length ? `<img data-img="${rs[0].photo}" alt=""><b>${rs.length}</b>` : icon('image')}</button>`);
  });
  hydrateImgs($('#view'));
};
A['shot-refs'] = b => { refsDlg(b.closest('[data-id]').dataset.id); return false; };
function refsDlg(sid) {
  const draw = () => {
    const sh = rec('shots', sid); if (!sh) return closeDlg();
    const sc = sceneById(sh.sceneId), rs = refsOf(sid);
    openDlg(`<h3>${sc ? esc(sceneTag(sc)) + ' · ' : ''}Shot ${esc(sh.no)} references</h3><div class="sub">${esc(sh.size || '')} · ${esc(sh.move || '')}${sh.lens ? ' · ' + esc(sh.lens) : ''}${sh.desc ? ' · ' + esc(sh.desc) : ''}</div>
      <div style="margin:4px 0 12px">${lkBar('shots', sid)}</div>
      ${rs.length ? `<div class="rf-grid">${rs.map(r => `<figure class="rf" data-c="shotRefs" data-id="${r.id}"><button class="press" data-act="photo"><img data-img="${r.photo}" alt=""></button>${inp('caption', r.caption, 'Why this frame: light, angle, colour')}<button class="ib sm danger press rf-x" data-act="del" title="Remove">${icon('x')}</button></figure>`).join('')}</div>` : '<p class="hint">Add frames from films, stills, sketches or recce photos, so the DOP and the team see the shot the same way.</p>'}
      <div class="dlg-foot"><div class="map-acts"><button class="btn ghost press" data-act="ref-up" data-shot="${sid}">${icon('upload')}Upload</button><button class="btn ghost press" data-act="ref-cam" data-shot="${sid}">${icon('camera')}Take a photo</button>${S.refs && S.refs.length ? `<button class="btn ghost press" data-act="ref-mb" data-shot="${sid}">${icon('layers')}From moodboard</button>` : ''}${S.scoutPics.length ? `<button class="btn ghost press" data-act="ref-sc" data-shot="${sid}">${icon('pin')}From scouting</button>` : ''}</div><button class="btn plain press" data-act="close-dlg">Done</button></div>`, { wide: true, rerender: draw });
  };
  draw();
}
const refAdd = async (sid, files) => { let k = 0; for (const f of files) { if (!/^image\//.test(f.type)) continue; try { const key = 'img_' + uid(); await idb.put(key, await shrinkImage(f, 1400)); S.shotRefs.push({ id: uid(), shotId: sid, photo: key, caption: (f.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/^image$/, '').slice(0, 60) }); k++; } catch {} } save(true); refsDlg(sid); toast(`${plural(k, 'reference')} added`); };
A['ref-up'] = b => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.onchange = () => refAdd(b.dataset.shot, [...i.files]); i.click(); return false; };
A['ref-cam'] = b => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment'; i.onchange = () => refAdd(b.dataset.shot, [...i.files]); i.click(); return false; };
const refPick = (sid, list, title) => openDlg(`<h3>${title}</h3><div class="sub">Tap the frames to add to this shot</div><div class="rf-grid pick">${list.map(r => `<button class="press" data-act="ref-take" data-shot="${sid}" data-key="${r.photo}" data-cap="${esc(r.caption || r.tag || '')}"><img data-img="${r.photo}" alt=""></button>`).join('')}</div><div class="dlg-foot"><span></span><button class="btn plain press" data-act="shot-refs-back" data-shot="${sid}">Back to the shot</button></div>`, { wide: true });
A['ref-mb'] = b => { refPick(b.dataset.shot, S.refs, 'From the moodboard'); return false; };
A['ref-sc'] = b => { const sh = rec('shots', b.dataset.shot), sc = sceneById(sh.sceneId), mine = S.scoutPics.filter(p => sc && p.locationId === sc.locationId); refPick(b.dataset.shot, mine.length ? mine : S.scoutPics, mine.length ? 'Scout photos of this scene\'s location' : 'Scout photos'); return false; };
A['ref-take'] = async b => { const bl = await idb.get(b.dataset.key); if (!bl) return false; const key = 'img_' + uid(); await idb.put(key, bl); S.shotRefs.push({ id: uid(), shotId: b.dataset.shot, photo: key, caption: b.dataset.cap }); save(true); b.classList.add('on'); b.disabled = true; toast('Added'); return false; };
A['shot-refs-back'] = b => { refsDlg(b.dataset.shot); return false; };

/* =================== links between everything =================== */
const lkItem = (t, s, ic, route, c, id, opt) => ({ t, s, ic, route, c, id, opt });
function linksFor(kind, id) {
  const g = [];
  const dayItems = ds => ds.map(d => lkItem(dayLabel(d), [d.call ? 'Call ' + d.call : '', d.wrap ? 'wrap ' + d.wrap : ''].filter(Boolean).join(', '), 'cal', 'today', 'days', d.id, ['todayDay', d.id]));
  const scItems = ss => ss.map(s => lkItem(`Sc ${s.no} ${s.set || ''}`, `${s.ie || ''} ${s.tod || ''} · ${fmtPages(eighths(s.pages)) || 0} pg`, 'scenes', 'scenes', 'scenes', s.id));
  const locItems = ls => ls.map(l => lkItem(l.name || 'Unnamed', l.status + (mapsUrl(l) ? ' · on the map' : ''), 'pin', 'locations', 'locations', l.id));
  const castItems = cs => cs.map(c => lkItem(c.character, c.people.map(person).filter(Boolean).map(p => p.name).join(', ') || 'not cast', 'user', 'characters', 'cast', c.id));
  const shotItems = ss => ss.map(x => lkItem(`Shot ${x.no} ${x.size || ''}`, [x.desc, refsOf(x.id).length ? plural(refsOf(x.id).length, 'reference') : '', (x.takes || []).length ? plural(x.takes.length, 'take') : ''].filter(Boolean).join(' · '), 'camera', 'shots', 'shots', x.id, ['shotScene', x.sceneId]));
  const plotItems = ps => ps.map(p => lkItem(p.name || 'Lighting diagram', plural(plLights(p).length, 'light'), 'sun', 'plots', 'plots', p.id, ['plot', p.id]));
  const propsFor = (nos, names) => S.props.filter(p => (nos.length && String(p.scenes || '').split(/[\s,;]+/).some(x => nos.includes(x))) || (names.length && names.includes(String(p.character || '').trim().toUpperCase()))).map(p => lkItem(p.name || p.kind, `${p.kind} · ${p.status}`, 'shirt', 'props', 'props', p.id));
  const picItems = ps => ps.slice(0, 12).map(p => lkItem(p.caption || p.tag, new Date(p.at).toLocaleDateString(), 'image', 'scout', 'scoutPics', p.id, ['scoutLoc', p.locationId || 'none']));
  const daysOfScenes = ids => S.days.filter(d => d.sceneIds.some(x => ids.includes(x)));
  const castOf = s => (s.castIds || []).map(c => S.cast.find(x => x.id === c)).filter(Boolean);
  let title = '', sub = '';
  if (kind === 'scenes') {
    const s = sceneById(id); if (!s) return null; title = `Scene ${s.no}`; sub = s.heading || s.set || '';
    const l = S.locations.find(x => x.id === s.locationId);
    g.push(['Location', l ? locItems([l]) : [], 'No location yet'], ['Shoot days', dayItems(daysOfScenes([s.id])), 'Not scheduled'], ['Characters', castItems(castOf(s)), 'Nobody in this scene'], ['Shots', shotItems(sceneShots(s.id)), 'No shots planned'], ['Lighting', plotItems(plotsForScenes([s.id])), ''], ['Props & wardrobe', propsFor([String(s.no)], castOf(s).map(c => c.character.toUpperCase())), ''], ['Scout photos of the location', l ? picItems(S.scoutPics.filter(p => p.locationId === l.id)) : [], '']);
  }
  if (kind === 'locations') {
    const l = rec('locations', id); if (!l) return null; title = l.name || 'Location'; sub = l.address && !/^https?:/.test(l.address) ? l.address : l.status;
    const ss = S.scenes.filter(s => s.locationId === l.id), cs = [...new Set(ss.flatMap(s => s.castIds || []))].map(c => S.cast.find(x => x.id === c)).filter(Boolean);
    g.push(['Shoot days', dayItems(daysAt(l)), 'Not scheduled'], ['Scenes', scItems(ss), 'No scenes linked'], ['Characters', castItems(cs), ''], ['Shots', shotItems(ss.flatMap(s => sceneShots(s.id))).slice(0, 20), ''], ['Lighting', plotItems(plotsForScenes(ss.map(s => s.id))), ''], ['Scout photos', picItems(S.scoutPics.filter(p => p.locationId === l.id)), 'No scout photos']);
  }
  if (kind === 'cast') {
    const c = rec('cast', id); if (!c) return null; title = c.character || 'Character'; sub = c.people.map(person).filter(Boolean).map(p => p.name).join(', ') || 'not cast yet';
    const ss = S.scenes.filter(s => (s.castIds || []).includes(c.id)), ls = [...new Set(ss.map(s => s.locationId).filter(Boolean))].map(x => S.locations.find(l => l.id === x)).filter(Boolean);
    g.push(['Scenes', scItems(ss), 'Not in any scene'], ['Shoot days', dayItems(daysOfScenes(ss.map(s => s.id))), 'Not scheduled'], ['Locations', locItems(ls), ''], ['Props & wardrobe', propsFor([], [String(c.character || '').trim().toUpperCase()]), '']);
  }
  if (kind === 'shots') {
    const x = rec('shots', id); if (!x) return null; const s = sceneById(x.sceneId), l = s && S.locations.find(z => z.id === s.locationId);
    title = `Shot ${x.no}`; sub = `${s ? 'Scene ' + s.no + ' · ' : ''}${x.size || ''} ${x.move || ''}`;
    g.push(['Scene', s ? scItems([s]) : [], ''], ['Location', l ? locItems([l]) : [], 'Scene has no location'], ['Shoot day', s ? dayItems(daysOfScenes([s.id])) : [], 'Not scheduled'], ['Characters', s ? castItems(castOf(s)) : [], ''], ['Lighting', plotItems(S.plots.filter(p => (p.shotIds || []).includes(x.id) || p.items.some(i => i.shotId === x.id))), '']);
  }
  return { title, sub, groups: g.filter(([, items, none]) => items.length || none) };
}
function lkBar(kind, id) {
  const L = linksFor(kind, id); if (!L) return '';
  const chips = L.groups.filter(([, it]) => it.length).map(([t, it]) => `<button class="lk press" data-act="lk-open" data-kind="${kind}" data-id="${id}">${icon(it[0].ic)}<span>${it.length === 1 ? esc(it[0].t) : `${it.length} ${esc(t.toLowerCase())}`}</span></button>`).join('');
  return `<span class="lk-bar" data-ro="ok">${chips}<button class="lk all press" data-act="lk-open" data-kind="${kind}" data-id="${id}" title="Everything linked">${icon('layers')}<span>All links</span></button></span>`;
}
A['lk-open'] = b => { lkDlg(b.dataset.kind, b.dataset.id); return false; };
function lkDlg(kind, id) {
  const L = linksFor(kind, id); if (!L) return;
  openDlg(`<h3>${esc(L.title)}</h3><div class="sub">${esc(L.sub)} · everything linked to it</div>
    ${L.groups.map(([t, it, none]) => `<div class="lk-g"><div class="lk-gh">${esc(t)}<span>${it.length || ''}</span></div>${it.length ? it.map(x => `<button class="lk-i press" data-act="lk-go" data-route="${x.route}" data-c="${x.c}" data-id="${x.id}" ${x.opt ? `data-ok="${x.opt[0]}" data-ov="${esc(x.opt[1])}"` : ''}>${icon(x.ic)}<b>${esc(x.t)}</b><span>${esc(x.s || '')}</span>${icon('right')}</button>`).join('') : `<p class="hint">${esc(none)}</p>`}</div>`).join('')}
    <div class="dlg-foot"><span></span><button class="btn plain press" data-act="close-dlg">Done</button></div>`);
}
function flashTo(c, id) { setTimeout(() => { const el = $(`#view [data-c="${c}"][data-id="${id}"]`); if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); }, 200); }
A['lk-go'] = b => { const d = { ...b.dataset }; if (d.ok) S.opts[d.ok] = d.ov; closeDlg(); if (d.c === 'scoutPics') { go('scout'); setTimeout(() => scoutView(d.id), 250); return false; } go(d.route); flashTo(d.c, d.id); return false; };
RO_OK && RO_OK.add && ['lk-open', 'lk-go', 'scout-view', 'sv-go', 'shot-refs', 'loc-scout', 'scout-f', 'scout-flip', 'shot-refs-back'].forEach(a => RO_OK.add(a));
/* show the link bar on scenes and characters */
const _scA2 = V.scenes.after;
V.scenes.after = function () { _scA2 && _scA2.call(this); $$('#view section[data-c="scenes"]').forEach(sec => { const d = document.createElement('div'); d.className = 'r lk-row'; d.style.cssText = '--cols:1fr'; d.innerHTML = lkBar('scenes', sec.dataset.id); sec.appendChild(d); }); };
const _chA = V.characters.after;
V.characters.after = function () { _chA && _chA.call(this); $$('#view section.ch[data-c="cast"]').forEach(sec => { const d = document.createElement('div'); d.className = 'lk-row'; d.innerHTML = lkBar('cast', sec.dataset.id); const a = sec.querySelector('.ch-acts'); a ? a.before(d) : sec.appendChild(d); }); };

CMDK_SRC.push(items => { items.push({ t: 'Location scouting', s: 'Geotagged photos', ic: 'image', to: 'scout' }); });
REMINDER_RULES.push((add, { next, wk }) => { if (!next || next.date > wk) return; const ls = [...new Set([next.locationId, ...next.sceneIds.map(sceneById).filter(Boolean).map(s => s.locationId)].filter(Boolean))].map(x => S.locations.find(l => l.id === x)).filter(Boolean); const un = ls.filter(l => !S.scoutPics.some(p => p.locationId === l.id)); if (un.length) add('lo', `No scout photos of ${un.map(l => l.name || 'a location').join(', ')}`, 'scout', 'Location manager'); const bad = ls.filter(l => SCOUT_CHECKS.some(([k]) => (l.recce || {})[k] === 'no')); if (bad.length) add('mid', `Recce problems still open at ${bad.map(l => l.name).join(', ')}`, 'scout', 'Location manager'); });
