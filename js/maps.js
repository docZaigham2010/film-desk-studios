'use strict';
/* ============ Maps: a pin for every location, Google Maps links and directions for the whole team, per scene and per day ============ */
function locLatLng(l) {
  if (!l) return null;
  if (isFinite(parseFloat(l.lat)) && isFinite(parseFloat(l.lng))) return { lat: +l.lat, lng: +l.lng };
  const a = String(l.address || '');
  const m = a.match(/@(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/) || a.match(/[?&](?:q|ll|query|destination)=(-?\d{1,3}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/) || a.match(/^\s*(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/) || a.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  return m ? { lat: +m[1], lng: +m[2] } : null;
}
const locQuery = l => { const c = locLatLng(l); if (c) return `${c.lat},${c.lng}`; const a = String(l.address || ''); return /^https?:/.test(a) ? '' : [a, l.name].filter(Boolean).join(', ') || l.name || ''; };
const mapsUrl = l => { const a = String(l.address || ''); if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[^/]+\/maps)/.test(a) && !locLatLng(l)) return a; const q = locQuery(l); return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : ''; };
const dirUrl = l => { const q = locQuery(l); return q ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}` : mapsUrl(l); };
const embedUrl = l => { const q = locQuery(l); return q ? `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed` : ''; };
const mapBtns = (l, small) => { const u = mapsUrl(l); if (!u) return ''; return `<a class="${small ? 'fchip' : 'btn ghost'} press map-a" href="${esc(u)}" target="_blank" rel="noopener">${icon('pin')}${small ? esc(l.name || 'Map') : 'Open in Google Maps'}</a>${small ? '' : `<a class="btn ghost press map-a" href="${esc(dirUrl(l))}" target="_blank" rel="noopener">${icon('right')}Directions</a>`}`; };

/* ---------- Locations page: a map under every location ---------- */
const _locRender = V.locations.render;
V.locations.render = function () {
  const html = _locRender.call(this);
  const sc = S.scenes.filter(s => s.set || s.heading);
  if (!S.locations.length || !sc.length) return html;
  const rows = sc.map(s => { const l = S.locations.find(x => x.id === s.locationId); return `<div class="r" style="--cols:54px 1fr 1fr auto"><b>${esc(s.no)}</b><span>${esc(s.heading || `${s.ie} ${s.set}`)}</span><select class="sel" data-scene-loc="${s.id}" aria-label="Location for scene ${esc(s.no)}"><option value="">No location yet</option>${S.locations.map(x => `<option value="${x.id}" ${x.id === s.locationId ? 'selected' : ''}>${esc(x.name || 'Unnamed')}</option>`).join('')}</select>${l && mapsUrl(l) ? `<a class="ib sm press" href="${esc(mapsUrl(l))}" target="_blank" rel="noopener" title="Open ${esc(l.name)} in Google Maps">${icon('pin')}</a>` : '<span></span>'}</div>`; }).join('');
  const i = html.indexOf('</section>') + 10;
  return html.slice(0, i) + `<div class="card"><div class="card-head"><span class="ttl">Where each scene is shot</span><span class="hint">Everyone on the team sees the pin and directions</span></div>${rows}</div>` + html.slice(i);
};
const _locAfter = V.locations.after;
V.locations.after = function () {
  _locAfter && _locAfter.call(this);
  $$('#view section[data-c="locations"]').forEach(sec => {
    const l = rec('locations', sec.dataset.id); if (!l) return;
    const c = locLatLng(l), emb = embedUrl(l);
    const box = document.createElement('div'); box.className = 'map-box';
    box.innerHTML = `${emb ? `<iframe class="map-if" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${esc(emb)}" title="Map of ${esc(l.name)}"></iframe>` : `<div class="map-empty">${icon('pin')}<span>Paste a Google Maps link or address above, search the place, or drop a pin where you stand on the recce.</span></div>`}
      <div class="map-acts">${mapBtns(l)}
        <button class="btn ghost press" data-act="loc-here" data-ro="ok">${icon('focus')}Pin where I am</button>
        <button class="btn ghost press" data-act="loc-find">${icon('search')}Find from address</button>
        ${mapsUrl(l) ? `<button class="btn ghost press" data-act="loc-share" data-ro="ok">${icon('upload')}Share</button>` : ''}
        ${c ? `<span class="hint">${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}</span>` : ''}</div>`;
    sec.appendChild(box);
  });
  $$('[data-scene-loc]').forEach(s => s.addEventListener('change', () => { const sc = rec('scenes', s.dataset.sceneLoc); sc.locationId = s.value; save(true); render(); }));
};
const locOf = b => rec('locations', b.closest('[data-c="locations"]').dataset.id);
A['loc-here'] = b => {
  const l = locOf(b); if (!navigator.geolocation) { toast('This device cannot share its location'); return false; }
  toast('Finding where you are');
  navigator.geolocation.getCurrentPosition(p => { l.lat = +p.coords.latitude.toFixed(6); l.lng = +p.coords.longitude.toFixed(6); l.tz = Intl.DateTimeFormat().resolvedOptions().timeZone; save(true); render(); toast('Pin dropped for ' + (l.name || 'this location')); }, () => toast('Location was not shared'), { enableHighAccuracy: true, timeout: 15000 });
  return false;
};
A['loc-find'] = async b => {
  const l = locOf(b), q = (String(l.address || '').replace(/^https?:\S+/, '').trim() || l.name || '').trim();
  if (!q) { toast('Type the address or name first'); return false; }
  try { const r = await geocode(q.split(',').slice(0, 2).join(',')); if (!r.length) { toast('Not found. Paste a Google Maps link instead'); return false; } Object.assign(l, { lat: r[0].latitude, lng: r[0].longitude, tz: r[0].timezone }); save(true); render(); toast(`Pinned at ${r[0].name}${r[0].admin1 ? ', ' + r[0].admin1 : ''}. Check it on the map.`); }
  catch { toast('Needs internet'); }
  return false;
};
A['loc-share'] = b => { const l = locOf(b), u = mapsUrl(l), t = `${l.name || 'Location'}${l.address && !/^https?:/.test(l.address) ? ', ' + l.address : ''}`; if (navigator.share) navigator.share({ title: t, text: t, url: u }).catch(() => {}); else { navigator.clipboard && navigator.clipboard.writeText(`${t}\n${u}`); toast('Map link copied'); } return false; };
/* a pasted Google Maps link with coordinates fills the pin right away */
document.addEventListener('change', e => { const t = e.target; if (t.dataset.k !== 'address') return; const row = t.closest('[data-c="locations"]'); if (!row) return; const l = rec('locations', row.dataset.id); const c = locLatLng({ address: t.value }); if (c) { l.lat = c.lat; l.lng = c.lng; } save(true); render(); });

/* ---------- Scenes page: a map link beside each scene's location ---------- */
const _scAfter = V.scenes.after;
V.scenes.after = function () {
  _scAfter && _scAfter.call(this);
  $$('#view [data-c="scenes"] select[data-k="locationId"]').forEach(s => { const l = S.locations.find(x => x.id === s.value); if (!l || !mapsUrl(l)) return; const a = document.createElement('a'); a.className = 'ib sm press'; a.href = mapsUrl(l); a.target = '_blank'; a.rel = 'noopener'; a.title = 'Open in Google Maps'; a.innerHTML = icon('pin'); s.after(a); });
};

/* ---------- call sheet: map and directions for the day ---------- */
const _csDoc = DOCS.callsheet;
DOCS.callsheet = id => {
  const html = _csDoc(id), d = S.days.find(x => x.id === id) || curCallDay(); if (!d) return html;
  const locs = [...new Set([d.locationId, ...d.sceneIds.map(sceneById).filter(Boolean).map(s => s.locationId)].filter(Boolean))].map(x => S.locations.find(l => l.id === x)).filter(l => l && mapsUrl(l));
  if (!locs.length) return html;
  const block = `<div class="cs-maps"><b>Maps and directions</b>${locs.map(l => `<div><span>${esc(l.name)}${l.address && !/^https?:/.test(l.address) ? ', ' + esc(l.address) : ''}</span><a href="${esc(dirUrl(l))}">${esc(dirUrl(l))}</a></div>`).join('')}</div>`;
  const i = html.lastIndexOf('</div>');
  return i > 0 ? html.slice(0, i) + block + html.slice(i) : html + block;
};
CMDK_SRC.push(items => S.locations.filter(l => mapsUrl(l)).forEach(l => items.push({ t: `Map: ${l.name || 'Location'}`, s: 'Google Maps', ic: 'pin', to: 'locations' })));
REMINDER_RULES.push((add, { next, wk }) => {
  if (!next || next.date > wk) return;
  const ids = [...new Set([next.locationId, ...next.sceneIds.map(sceneById).filter(Boolean).map(s => s.locationId)].filter(Boolean))];
  const noPin = ids.map(x => S.locations.find(l => l.id === x)).filter(l => l && !mapsUrl(l));
  if (noPin.length) add('mid', `No map pin for ${noPin.map(l => l.name || 'a location').join(', ')}`, 'locations', 'Location manager');
  const noLoc = next.sceneIds.map(sceneById).filter(s => s && !s.locationId);
  if (noLoc.length) add('lo', `${plural(noLoc.length, 'scene')} on the next shoot day ${noLoc.length === 1 ? 'has' : 'have'} no location`, 'locations', 'Location manager');
});
