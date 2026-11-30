'use strict';
/* ============ Toolkit: sun & weather, exposure meter, white balance, slate, viewfinder, calculators, stopwatch ============ */
const TOOL_TABS = [['sun', 'Sun & weather', 'sun'], ['meter', 'Exposure meter', 'focus'], ['wb', 'White balance', 'image'], ['slate', 'Digital slate', 'clap'], ['finder', 'Viewfinder', 'camera'], ['calc', 'Calculators', 'grid'], ['timer', 'Stopwatch', 'clock']];
CMDK_SRC.push(items => TOOL_TABS.forEach(([k, l, ic]) => items.push({ t: l, s: 'Toolkit', ic, to: 'tools', opt: ['toolTab', k] })));
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const segBar = (act, cur, list) => `<div class="seg">${list.map(([k, l]) => `<button class="press ${k === cur ? 'on' : ''}" data-act="${act}" data-v="${k}" data-ro="ok">${l}</button>`).join('')}</div>`;

/* ---------- camera, shared by meter / white balance / viewfinder ---------- */
const Cam = { stream: null, track: null, tab: null, raf: 0, facing: 'environment' };
async function camStart(video, extra = {}) {
  camStop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('This browser cannot open the camera');
  Cam.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: Cam.facing, width: { ideal: 1920 }, height: { ideal: 1080 }, ...extra }, audio: false });
  Cam.track = Cam.stream.getVideoTracks()[0];
  video.srcObject = Cam.stream; await video.play().catch(() => {});
  return Cam.track;
}
function camStop() {
  cancelAnimationFrame(Cam.raf); Cam.raf = 0;
  if (Cam.stream) Cam.stream.getTracks().forEach(t => t.stop());
  Cam.stream = Cam.track = null; Cam.tab = null;
}
window.addEventListener('hashchange', () => { if (route !== 'tools') { camStop(); timerStopTick(); slClose(); } });
const camCaps = () => { try { return Cam.track && Cam.track.getCapabilities ? Cam.track.getCapabilities() : {}; } catch { return {}; } };
const camSet = () => { try { return Cam.track ? Cam.track.getSettings() : {}; } catch { return {}; } };
/* sRGB 0-255 -> linear 0-1 */
const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
function sampleRegion(video, cv, fx = 0.5, fy = 0.5, size = 0.08) {
  const w = video.videoWidth, h = video.videoHeight; if (!w) return null;
  const s = Math.max(4, Math.round(Math.min(w, h) * size)), x = Math.max(0, Math.min(w - s, Math.round(fx * w - s / 2))), y = Math.max(0, Math.min(h - s, Math.round(fy * h - s / 2)));
  cv.width = 48; cv.height = 48;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(video, x, y, s, s, 0, 0, 48, 48);
  const d = g.getImageData(0, 0, 48, 48).data; let r = 0, gg = 0, b = 0, k = 0, clip = 0;
  for (let i = 0; i < d.length; i += 4) { r += lin(d[i]); gg += lin(d[i + 1]); b += lin(d[i + 2]); k++; if (d[i] > 250 || d[i + 1] > 250 || d[i + 2] > 250) clip++; }
  return { r: r / k, g: gg / k, b: b / k, Y: 0.2126 * r / k + 0.7152 * gg / k + 0.0722 * b / k, clip: clip / k };
}

V.tools = {
  title: 'Toolkit', icon: 'focus',
  render() {
    const tab = S.opts.toolTab || 'sun';
    return `${hero('Toolkit', 'Everything you reach for on set.', 'Sun and weather for any location, a light meter, a white balance reader, a slate, a director\'s viewfinder and the camera maths.')}
    <div class="tool-tabs">${TOOL_TABS.map(([k, l, ic]) => `<button class="tt press ${k === tab ? 'on' : ''}" data-act="tool-tab" data-v="${k}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
    <div id="toolBody">${(TOOLS[tab] || TOOLS.sun).html()}</div>`;
  },
  after() { const t = TOOLS[S.opts.toolTab || 'sun']; t && t.init && t.init(); },
  patch() { return !!Cam.stream && Cam.tab === (S.opts.toolTab || 'sun'); },
};
A['tool-tab'] = b => { camStop(); timerStopTick(); if (b.dataset.v !== 'slate') slClose(); S.opts.toolTab = b.dataset.v; };
const TOOLS = {};

/* =================== SUN & WEATHER =================== */
function sunAt(ms, lat, lng) {
  const jd = ms / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
  const L0 = ((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360 + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T), e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(rad(M)) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(rad(2 * M)) * (0.019993 - 0.000101 * T) + Math.sin(rad(3 * M)) * 0.000289;
  const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(om));
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(rad(om));
  const dec = Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lam)));
  const y = Math.tan(rad(eps / 2)) ** 2;
  const eq = 4 * deg(y * Math.sin(2 * rad(L0)) - 2 * e * Math.sin(rad(M)) + 4 * e * y * Math.sin(rad(M)) * Math.cos(2 * rad(L0)) - 0.5 * y * y * Math.sin(4 * rad(L0)) - 1.25 * e * e * Math.sin(2 * rad(M)));
  const d = new Date(ms), utcMin = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
  const tst = ((utcMin + eq + 4 * lng) % 1440 + 1440) % 1440, ha = rad(tst / 4 - 180), la = rad(lat);
  const cz = Math.max(-1, Math.min(1, Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha)));
  const el = 90 - deg(Math.acos(cz));
  const az = (deg(Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(dec) * Math.cos(la))) + 180) % 360;
  return { el, az };
}
/* times (ms) the sun crosses elevation h during the local day */
function sunCross(day0, lat, lng, h) {
  const out = [], step = 6e4 * 4; let prev = sunAt(day0, lat, lng).el;
  for (let t = day0 + step; t <= day0 + 864e5; t += step) {
    const cur = sunAt(t, lat, lng).el;
    if ((prev - h) * (cur - h) <= 0 && prev !== cur) {
      let a = t - step, b = t; for (let i = 0; i < 18; i++) { const m = (a + b) / 2, v = sunAt(m, lat, lng).el; if ((sunAt(a, lat, lng).el - h) * (v - h) <= 0) b = m; else a = m; }
      out.push({ t: (a + b) / 2, rising: cur > prev });
    }
    prev = cur;
  }
  return out;
}
function tzOffsetMin(tz, ms) {
  if (!tz) return -new Date(ms).getTimezoneOffset();
  try { const s = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(new Date(ms)).find(p => p.type === 'timeZoneName').value; const m = s.match(/GMT([+-])(\d+):?(\d+)?/); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0)) : 0; } catch { return -new Date(ms).getTimezoneOffset(); }
}
function sunDay(dateStr, lat, lng, tz) {
  const [Y, Mo, D] = dateStr.split('-').map(Number), off = tzOffsetMin(tz, Date.UTC(Y, Mo - 1, D, 12));
  const day0 = Date.UTC(Y, Mo - 1, D) - off * 6e4;
  const find = (h, rise) => { const c = sunCross(day0, lat, lng, h).find(x => x.rising === rise); return c ? c.t : null; };
  let noon = day0, best = -99; for (let t = day0; t < day0 + 864e5; t += 6e4 * 5) { const e = sunAt(t, lat, lng).el; if (e > best) { best = e; noon = t; } }
  const r = { day0, off, noon, maxEl: best,
    astroDawn: find(-18, true), nautDawn: find(-12, true), dawn: find(-6, true), blueEnd: find(-4, true), rise: find(-0.833, true), goldEnd: find(6, true),
    goldStart: find(6, false), set: find(-0.833, false), blueStart: find(-4, false), dusk: find(-6, false), nautDusk: find(-12, false), astroDusk: find(-18, false) };
  r.len = r.rise && r.set ? r.set - r.rise : best > 0 ? 864e5 : 0;
  r.riseAz = r.rise ? sunAt(r.rise, lat, lng).az : null; r.setAz = r.set ? sunAt(r.set, lat, lng).az : null;
  return r;
}
const fmtT = (ms, off) => { if (ms == null) return '—'; const d = new Date(ms + off * 6e4); return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
const compass = a => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(a / 22.5) % 16];
function moonPhase(ms) {
  const syn = 29.530588853, age = (((ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % syn + syn) % syn;
  const ill = (1 - Math.cos(2 * Math.PI * age / syn)) / 2;
  const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  return { age, ill, name: names[Math.round(age / syn * 8) % 8] };
}
const WMO = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm, hail', 99: 'Thunderstorm, hail' };
const wxCache = {};
async function fetchWx(lat, lng) {
  const k = `${lat.toFixed(3)},${lng.toFixed(3)}`, c = wxCache[k];
  if (c && Date.now() - c.at < 30 * 6e4) return c.d;
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,precipitation_probability,cloud_cover,wind_speed_10m,wind_gusts_10m,weather_code,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max&timezone=auto&forecast_days=16`;
  const d = await (await fetch(u)).json(); wxCache[k] = { at: Date.now(), d }; return d;
}
async function geocode(q) { const r = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`)).json(); return r.results || []; }
function sunLoc() {
  const o = S.opts.sunLoc; if (o && isFinite(o.lat)) return o;
  const l = S.locations.find(l => isFinite(parseFloat(l.lat)) && isFinite(parseFloat(l.lng)));
  return l ? { name: l.name, lat: +l.lat, lng: +l.lng, tz: l.tz || '', locId: l.id } : null;
}
function sunDate() {
  if (S.opts.sunDate) return S.opts.sunDate;
  const t0 = isoDay(0), d = S.days.filter(d => d.date && d.date >= t0).sort((a, b) => a.date.localeCompare(b.date))[0];
  return d ? d.date : t0;
}
function sunPathSVG(info, lat, lng, at) {
  const R = 120, c = 140, pt = (el, az) => { const r = R * (90 - Math.max(el, 0)) / 90, a = rad(az); return [c + r * Math.sin(a), c - r * Math.cos(a)]; };
  let path = ''; for (let t = info.day0; t <= info.day0 + 864e5; t += 6e4 * 10) { const s = sunAt(t, lat, lng); if (s.el > 0) { const [x, y] = pt(s.el, s.az); path += (path ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } }
  const now = sunAt(at, lat, lng), [nx, ny] = pt(now.el, now.az);
  const ray = az => { const [x, y] = pt(0, az); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="sp-ray"/>`; };
  return `<svg viewBox="0 0 280 280" class="sunpath" aria-label="Sun path">
    ${[0, 30, 60].map(e => `<circle cx="${c}" cy="${c}" r="${R * (90 - e) / 90}" class="sp-ring"/>`).join('')}
    <line x1="${c}" y1="${c - R}" x2="${c}" y2="${c + R}" class="sp-ring"/><line x1="${c - R}" y1="${c}" x2="${c + R}" y2="${c}" class="sp-ring"/>
    ${['N', 'E', 'S', 'W'].map((l, i) => { const [x, y] = pt(-9, i * 90); return `<text x="${x}" y="${y + 4}" class="sp-lab">${l}</text>`; }).join('')}
    ${info.riseAz != null ? ray(info.riseAz) : ''}${info.setAz != null ? ray(info.setAz) : ''}
    <path d="${path}" class="sp-path"/>
    ${now.el > 0 ? `<circle cx="${nx}" cy="${ny}" r="9" class="sp-sun"/>` : ''}
  </svg>`;
}
TOOLS.sun = {
  html() {
    const loc = sunLoc(), date = sunDate();
    const locOpts = S.locations.filter(l => l.name);
    const head = `<div class="card"><div class="tl-row">
      <div class="mf"><label>Location</label><div class="geo-wrap"><input id="geoQ" placeholder="Search a place, e.g. Gulmarg" value="${esc(loc ? loc.name : '')}" autocomplete="off" data-ro="ok"><div class="geo-res" id="geoRes"></div></div></div>
      <div class="mf" style="max-width:170px"><label>Date</label><input type="date" id="sunDate" value="${date}" data-ro="ok"></div>
      <div class="tl-btns"><button class="btn ghost press" data-act="sun-here" data-ro="ok">${icon('pin')}Where I am</button></div>
    </div>
    ${locOpts.length ? `<div class="chips-row">${locOpts.map(l => `<button class="fchip press ${loc && loc.locId === l.id ? 'on' : ''}" data-act="sun-loc" data-id="${l.id}" data-ro="ok">${icon('pin')}${esc(l.name)}${l.lat ? '' : ' · find'}</button>`).join('')}</div>` : ''}
    ${S.days.length ? `<div class="chips-row">${S.days.slice(0, 30).map((d, i) => d.date ? `<button class="fchip press ${d.date === date ? 'on' : ''}" data-act="sun-day" data-v="${d.date}" data-ro="ok">Day ${i + 1} · ${fmtDate(d.date, { day: 'numeric', month: 'short' })}</button>` : '').join('')}</div>` : ''}</div>`;
    if (!loc) return head + empty('Pick a location', 'Search a place, use where you are, or set a point on one of your locations. Sunrise, golden hour, blue hour, sun direction and a 16 day forecast follow.');
    const info = sunDay(date, loc.lat, loc.lng, loc.tz), o = info.off, f = t => fmtT(t, o);
    const at = S.opts.sunAt != null ? info.day0 + S.opts.sunAt * 6e4 : Math.min(Math.max(Date.now(), info.day0), info.day0 + 864e5 - 6e4);
    const atMin = Math.round((at - info.day0) / 6e4), sp = sunAt(at, loc.lat, loc.lng), mp = moonPhase(info.noon);
    const len = info.len ? `${Math.floor(info.len / 36e5)} h ${Math.round(info.len % 36e5 / 6e4)} min` : 'No daylight';
    const shadow = sp.el > 0.5 ? (1 / Math.tan(rad(sp.el))).toFixed(1) + '×' : '—';
    const bars = [['Night', info.day0, info.astroDawn || info.dawn], ['Blue hour', info.dawn, info.blueEnd], ['Golden hour', info.blueEnd, info.goldEnd], ['Day', info.goldEnd, info.goldStart], ['Golden hour', info.goldStart, info.blueStart], ['Blue hour', info.blueStart, info.dusk], ['Night', info.dusk, info.day0 + 864e5]];
    const tl = bars.filter(b => b[1] && b[2] && b[2] > b[1]).map(([l, a, b]) => `<i class="tl-${l.split(' ')[0].toLowerCase()}" style="left:${(a - info.day0) / 864e3}%;width:${(b - a) / 864e3}%" title="${l} ${f(a)} to ${f(b)}"></i>`).join('');
    return head + `
    <div class="sun-grid">
      <div class="card sun-main">
        <div class="card-head"><span class="ttl">${esc(loc.name || 'Location')}</span><span class="hint">${fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · UTC${o >= 0 ? '+' : '-'}${pad(Math.floor(Math.abs(o) / 60))}:${pad(Math.abs(o) % 60)}</span></div>
        <div class="sun-big">
          <div><span class="sl">Sunrise</span><b>${f(info.rise)}</b><span class="hint">${info.riseAz != null ? Math.round(info.riseAz) + '° ' + compass(info.riseAz) : ''}</span></div>
          <div><span class="sl">Sunset</span><b>${f(info.set)}</b><span class="hint">${info.setAz != null ? Math.round(info.setAz) + '° ' + compass(info.setAz) : ''}</span></div>
          <div><span class="sl">Solar noon</span><b>${f(info.noon)}</b><span class="hint">${Math.round(info.maxEl)}° high</span></div>
          <div><span class="sl">Daylight</span><b class="sm">${len}</b><span class="hint">${mp.name}, ${Math.round(mp.ill * 100)}% lit</span></div>
        </div>
        <div class="tl-day">${tl}${[0, 6, 12, 18].map(h => `<span style="left:${h / 24 * 100}%">${pad(h)}</span>`).join('')}<b style="left:${atMin / 14.4}%"></b></div>
        <div class="sun-rows">
          <div><span class="dot-k blue"></span>Morning blue hour<b>${f(info.dawn)} – ${f(info.blueEnd)}</b></div>
          <div><span class="dot-k gold"></span>Morning golden hour<b>${f(info.blueEnd)} – ${f(info.goldEnd)}</b></div>
          <div><span class="dot-k gold"></span>Evening golden hour<b>${f(info.goldStart)} – ${f(info.blueStart)}</b></div>
          <div><span class="dot-k blue"></span>Evening blue hour<b>${f(info.blueStart)} – ${f(info.dusk)}</b></div>
          <div><span class="dot-k"></span>First light (civil dawn)<b>${f(info.dawn)}</b></div>
          <div><span class="dot-k"></span>Last light (civil dusk)<b>${f(info.dusk)}</b></div>
          <div><span class="dot-k"></span>Nautical dawn / dusk<b>${f(info.nautDawn)} / ${f(info.nautDusk)}</b></div>
          <div><span class="dot-k"></span>Astronomical dark<b>${f(info.astroDusk)} – ${f(info.astroDawn)}</b></div>
        </div>
      </div>
      <div class="card sun-side">
        <div class="card-head"><span class="ttl">Sun position</span><span class="hint">Drag the time</span></div>
        ${sunPathSVG(info, loc.lat, loc.lng, at)}
        <input type="range" id="sunAt" min="0" max="1439" value="${atMin}" class="rng" data-ro="ok" aria-label="Time of day">
        <div class="sun-at"><b>${f(at)}</b><span>Elevation <b>${sp.el.toFixed(1)}°</b></span><span>Direction <b>${Math.round(sp.az)}° ${compass(sp.az)}</b></span><span>Shadow <b>${shadow}</b> height</span></div>
      </div>
    </div>
    <div class="card"><div class="card-head"><span class="ttl">Weather</span><span class="hint" id="wxNote">Loading forecast…</span>
      ${S.days.some(d => d.date === date) ? `<button class="btn ghost press" data-act="sun-apply" data-ro="ok" style="margin-left:auto">${icon('check')}Put sun and weather on the call sheet</button>` : ''}</div>
      <div id="wxBody"></div></div>
    <div class="hint" style="margin:-4px 4px 14px">Sun times are worked out on this device from the coordinates (NOAA method, accurate to about a minute). Forecast from Open-Meteo, up to 16 days ahead.</div>`;
  },
  init() {
    const q = $('#geoQ'), res = $('#geoRes'); let tm;
    q && q.addEventListener('input', () => { clearTimeout(tm); const v = q.value.trim(); if (v.length < 2) { res.innerHTML = ''; return; } tm = setTimeout(async () => {
      try { const r = await geocode(v); res.innerHTML = r.map((g, i) => `<button class="press" data-i="${i}">${icon('pin')}<span><b>${esc(g.name)}</b> ${esc([g.admin1, g.country].filter(Boolean).join(', '))}</span></button>`).join('') || '<div class="hint" style="padding:10px">No place found</div>';
        $$('button', res).forEach(b => b.onclick = () => { const g = r[+b.dataset.i]; S.opts.sunLoc = { name: [g.name, g.admin1].filter(Boolean).join(', '), lat: g.latitude, lng: g.longitude, tz: g.timezone }; S.opts.sunAt = null; save(true); render(); });
      } catch { res.innerHTML = '<div class="hint" style="padding:10px">Search needs internet</div>'; }
    }, 280); });
    const dt = $('#sunDate'); dt && dt.addEventListener('change', () => { S.opts.sunDate = dt.value; save(true); render(); });
    const rg = $('#sunAt'); rg && rg.addEventListener('input', () => { S.opts.sunAt = +rg.value; const y = scrollY; $('#toolBody').innerHTML = TOOLS.sun.html(); TOOLS.sun.init(true); scrollTo(0, y); const r2 = $('#sunAt'); r2 && r2.focus(); });
    if (!arguments[0]) this.wx(); else this.wxPaint();
  },
  async wx() {
    const loc = sunLoc(); if (!loc || !$('#wxBody')) return;
    try { this.d = await fetchWx(loc.lat, loc.lng); this.k = loc.lat + ',' + loc.lng; this.wxPaint(); } catch { const n = $('#wxNote'); if (n) n.textContent = 'Forecast needs internet'; }
  },
  wxPaint() {
    const d = this.d, loc = sunLoc(), box = $('#wxBody'), note = $('#wxNote'); if (!d || !box || !loc || this.k !== loc.lat + ',' + loc.lng) return;
    const date = sunDate(), i = d.daily.time.indexOf(date);
    const days = d.daily.time.map((t, j) => `<button class="wx-d press ${t === date ? 'on' : ''}" data-act="sun-day" data-v="${t}" data-ro="ok"><span>${fmtDate(t, { weekday: 'short', day: 'numeric' })}</span><b>${Math.round(d.daily.temperature_2m_max[j])}°</b><span class="hint">${Math.round(d.daily.temperature_2m_min[j])}° · ${d.daily.precipitation_probability_max[j] ?? 0}%</span><span class="wx-c">${esc(WMO[d.daily.weather_code[j]] || '')}</span></button>`).join('');
    if (i < 0) { note.textContent = 'This date is beyond the 16 day forecast'; box.innerHTML = `<div class="wx-days">${days}</div>`; return; }
    note.textContent = `${WMO[d.daily.weather_code[i]] || ''}, ${Math.round(d.daily.temperature_2m_min[i])}° to ${Math.round(d.daily.temperature_2m_max[i])}°, rain ${d.daily.precipitation_probability_max[i] ?? 0}%, wind up to ${Math.round(d.daily.wind_speed_10m_max[i])} km/h, UV ${d.daily.uv_index_max[i] ?? '—'}`;
    const hrs = d.hourly.time.map((t, j) => [t, j]).filter(([t]) => t.startsWith(date)).filter((_, k) => k >= 5 && k <= 21);
    box.innerHTML = `<div class="wx-hours">${hrs.map(([t, j]) => `<div class="wx-h"><span>${t.slice(11, 16)}</span><b>${Math.round(d.hourly.temperature_2m[j])}°</b><span class="wx-bar"><i style="height:${d.hourly.cloud_cover[j]}%"></i></span><span class="hint">${d.hourly.cloud_cover[j]}% cloud</span><span class="hint ${d.hourly.precipitation_probability[j] > 40 ? 'warn' : ''}">${d.hourly.precipitation_probability[j]}% rain</span><span class="hint">${Math.round(d.hourly.wind_speed_10m[j])} km/h</span></div>`).join('')}</div><div class="wx-days">${days}</div>`;
    this.summary = note.textContent;
  },
};
A['sun-day'] = b => { S.opts.sunDate = b.dataset.v; S.opts.sunAt = null; };
A['sun-loc'] = async b => {
  const l = rec('locations', b.dataset.id);
  if (!l.lat) {
    toast('Finding ' + (l.address || l.name));
    try { const r = await geocode(l.address || l.name); if (!r.length) { toast('Could not find that place. Search it above instead.'); return; } Object.assign(l, { lat: r[0].latitude, lng: r[0].longitude, tz: r[0].timezone }); }
    catch { toast('Needs internet'); return; }
  }
  S.opts.sunLoc = { name: l.name, lat: +l.lat, lng: +l.lng, tz: l.tz || '', locId: l.id }; S.opts.sunAt = null; save(true); render();
  return false;
};
A['sun-here'] = () => {
  if (!navigator.geolocation) { toast('This device cannot share its location'); return false; }
  toast('Finding where you are');
  navigator.geolocation.getCurrentPosition(p => { S.opts.sunLoc = { name: 'Where I am', lat: p.coords.latitude, lng: p.coords.longitude, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }; S.opts.sunAt = null; save(true); render(); }, () => toast('Location was not shared'), { enableHighAccuracy: true, timeout: 12000 });
  return false;
};
A['sun-apply'] = () => {
  const loc = sunLoc(), date = sunDate(), d = S.days.find(x => x.date === date); if (!loc || !d) return false;
  const info = sunDay(date, loc.lat, loc.lng, loc.tz);
  d.sunrise = fmtT(info.rise, info.off); d.sunset = fmtT(info.set, info.off);
  d.golden = `${fmtT(info.goldStart, info.off)} to ${fmtT(info.blueStart, info.off)}`;
  if (TOOLS.sun.summary) d.weather = TOOLS.sun.summary;
  if (loc.locId && !d.locationId) d.locationId = loc.locId;
  toast(`Call sheet for ${fmtDate(date, { day: 'numeric', month: 'short' })} updated`);
};
/* keep a location's map point when it is picked from search while a location is open */
REMINDER_RULES.push((add, { next, wk }) => {
  if (!next || next.date > wk || next.sunrise) return;
  add('lo', 'Sunrise and sunset are not on the next call sheet yet', 'tools', 'DOP, 1st AD');
});

/* =================== EXPOSURE METER =================== */
const SHUTTERS = ['1/8000', '1/4000', '1/2000', '1/1000', '1/500', '1/250', '1/125', '1/100', '1/60', '1/50', '1/48', '1/30', '1/25', '1/15', '1/8', '1/4', '1/2', '1"', '2"', '4"', '8"', '15"', '30"'];
const STOPS = [0.95, 1, 1.2, 1.4, 1.8, 2, 2.2, 2.8, 3.2, 3.5, 4, 4.5, 5.6, 6.3, 8, 9, 11, 13, 16, 22, 32];
const ISOS = [50, 100, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1280, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 12800];
const LIGHT_PRESETS = [['Snow or sand in bright sun', 16], ['Bright sun, hard shadows', 15], ['Hazy sun, soft shadows', 14], ['Bright overcast', 13], ['Heavy overcast or open shade', 12], ['Sunset, deep shade', 11], ['Just after sunset', 9], ['Bright office or shop', 8], ['Home interior, daytime', 7], ['Home interior, evening lamps', 5], ['Bright street at night', 4], ['Candle light', 2], ['Full moon landscape', -3]];
const parseShutter = s => s.includes('/') ? 1 / n(s.split('/')[1]) : n(s);
const mOpts = () => Object.assign({ iso: 800, fps: 24, angle: 180, mode: 'stop', shutter: '1/50', stop: 2.8, phoneN: 1.8, cal: 0, spot: true, fc: false, ev: null }, S.opts.meter || {});
function meterSolve(ev, o) {
  const evIso = ev + Math.log2(o.iso / 100);
  const t = o.mode === 'angle' || o.mode === 'stop' ? o.angle / 360 / o.fps : parseShutter(o.shutter);
  const N = Math.sqrt(t * Math.pow(2, evIso));
  const ndStops = Math.log2((N * N) / (o.stop * o.stop));
  const tAtStop = o.stop * o.stop / Math.pow(2, evIso);
  return { t, N, ndStops, tAtStop, evIso };
}
const nearestStop = N => STOPS.reduce((a, b) => Math.abs(Math.log2(b / N)) < Math.abs(Math.log2(a / N)) ? b : a);
const fmtShutter = t => t >= 1 ? t.toFixed(t < 10 ? 1 : 0) + ' s' : '1/' + Math.round(1 / t);
const ndName = s => s <= 0.15 ? 'No ND' : `ND ${(Math.round(s * 3) / 10).toFixed(1)} (${(Math.round(s * 3) / 3).toFixed(1).replace('.0', '')} stops)`;
TOOLS.meter = {
  html() {
    const o = mOpts();
    return `<div class="meter-grid">
      <div class="card cam-card">
        <div class="cam-box" id="camBox"><video id="camV" playsinline muted></video><canvas id="camFC" class="cam-ov"></canvas><div class="cam-spot" id="camSpot"></div>
          <div class="cam-off" id="camOff"><button class="btn press" data-act="meter-start" data-ro="ok">Start camera meter <span class="dot">${icon('camera')}</span></button><span class="hint">Point at your subject. Tap the picture to meter a spot.</span></div></div>
        <div class="cam-bar"><canvas id="camHist" width="256" height="60"></canvas><div class="cam-acts">
          <button class="fchip press ${o.spot ? 'on' : ''}" data-act="meter-opt" data-k="spot" data-ro="ok">Spot</button>
          <button class="fchip press ${o.fc ? 'on' : ''}" data-act="meter-opt" data-k="fc" data-ro="ok">False colour</button>
          <button class="fchip press" data-act="cam-flip" data-ro="ok">${icon('undo')}Flip</button></div></div>
        <div class="hint" id="camNote" style="padding:6px 2px 10px">Phones do not measure light like a real meter. Where the browser shares the camera's own exposure (most Android phones in Chrome) this reads within about half a stop. Otherwise pick the light below or calibrate once against a real meter.</div>
      </div>
      <div class="card">
        <div class="ev-read"><span class="sl">Scene brightness</span><b id="evVal">${o.ev != null ? 'EV ' + o.ev.toFixed(1) : 'EV —'}</b><span class="hint" id="evSrc">${o.ev != null ? 'Set by hand' : 'Start the camera or pick the light'}</span></div>
        <div class="mf"><label>Or pick the light</label><select id="evPreset" data-ro="ok"><option value="">Choose…</option>${LIGHT_PRESETS.map(([l, e]) => `<option value="${e}">${l} · EV ${e}</option>`).join('')}</select></div>
        <div class="grid2" style="margin-top:8px">
          <div class="mf"><label>ISO / EI</label><select data-m="iso" data-ro="ok">${ISOS.map(v => `<option ${v === o.iso ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          <div class="mf"><label>Frame rate</label><select data-m="fps" data-ro="ok">${[23.976, 24, 25, 29.97, 30, 48, 50, 60, 100, 120].map(v => `<option ${v === o.fps ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          <div class="mf"><label>Shutter angle</label><select data-m="angle" data-ro="ok">${[45, 90, 144, 172.8, 180, 270, 360].map(v => `<option ${v === o.angle ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          <div class="mf"><label>Your stop (T or f)</label><select data-m="stop" data-ro="ok">${STOPS.map(v => `<option ${v === o.stop ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        </div>
        <div class="m-out" id="mOut"></div>
        <details class="m-adv"><summary>Phone settings and calibration</summary>
          <div class="grid2"><div class="mf"><label>Phone lens aperture</label><input data-m="phoneN" value="${o.phoneN}" inputmode="decimal" data-ro="ok"></div>
          <div class="mf"><label>Calibration (stops)</label><input data-m="cal" value="${o.cal}" inputmode="decimal" data-ro="ok"></div></div>
          <p class="hint">Meter a grey card with a real light meter and with this page. Put the difference here. Saved on this device.</p></details>
      </div></div>`;
  },
  init() {
    const o = mOpts(); this.o = o;
    $$('[data-m]').forEach(el => el.addEventListener('change', () => { const v = parseFloat(el.value); this.o[el.dataset.m] = isFinite(v) ? v : el.value; S.opts.meter = this.o; save(); this.out(); }));
    $('#evPreset').addEventListener('change', e => { if (e.target.value === '') return; this.o.ev = +e.target.value; S.opts.meter = this.o; save(); this.src = 'Picked by hand'; this.out(); });
    $('#camBox').addEventListener('click', e => { if (!Cam.stream) return; const r = e.currentTarget.getBoundingClientRect(); this.fx = (e.clientX - r.left) / r.width; this.fy = (e.clientY - r.top) / r.height; const s = $('#camSpot'); s.style.left = this.fx * 100 + '%'; s.style.top = this.fy * 100 + '%'; });
    this.fx = this.fy = 0.5; this.out();
  },
  out() {
    const o = this.o, box = $('#mOut'); if (!box) return;
    $('#evVal').textContent = o.ev != null ? 'EV ' + o.ev.toFixed(1) : 'EV —';
    if (this.src) $('#evSrc').textContent = this.src;
    if (o.ev == null) { box.innerHTML = '<p class="hint">Needs a brightness reading.</p>'; return; }
    const r = meterSolve(o.ev, o), N = nearestStop(r.N);
    const nd = r.ndStops, under = nd < -0.2;
    box.innerHTML = `<div class="m-res"><div><span class="sl">Shutter</span><b>${fmtShutter(r.t)}</b><span class="hint">${o.angle}° at ${o.fps} fps</span></div>
      <div><span class="sl">Correct stop</span><b>${r.N > 64 ? 'f/64+' : (r.N < 0.7 ? 'wider than f/0.7' : 'T' + N)}</b><span class="hint">exact ${r.N.toFixed(2)}</span></div>
      <div class="${under ? 'warn' : ''}"><span class="sl">${under ? 'Underexposed' : 'ND at T' + o.stop}</span><b>${under ? (-nd).toFixed(1) + ' stops' : ndName(nd)}</b><span class="hint">${under ? 'Add light, open up or raise ISO' : nd > 0.15 ? 'to shoot at T' + o.stop : 'Shoot as it is'}</span></div></div>
      <div class="hint" style="margin-top:8px">Stills: f/${o.stop} at ${fmtShutter(r.tAtStop)}, ISO ${o.iso}.</div>`;
  },
};
A['meter-opt'] = b => { const t = TOOLS.meter; t.o[b.dataset.k] = !t.o[b.dataset.k]; S.opts.meter = t.o; save(); b.classList.toggle('on', t.o[b.dataset.k]); if (b.dataset.k === 'fc' && !t.o.fc) { const c = $('#camFC'); c && c.getContext('2d').clearRect(0, 0, c.width, c.height); } return false; };
A['cam-flip'] = b => { Cam.facing = Cam.facing === 'environment' ? 'user' : 'environment'; const tab = S.opts.toolTab; if (Cam.stream) { camStop(); A[tab === 'meter' ? 'meter-start' : tab === 'wb' ? 'wb-start' : 'vf-start'](b); } return false; };
A['meter-start'] = async () => {
  const v = $('#camV'), t = TOOLS.meter;
  try { await camStart(v); } catch (e) { toast(e.message || 'Camera not available'); return false; }
  Cam.tab = 'meter'; $('#camOff').style.display = 'none';
  const set = camSet(), hasExp = set.exposureTime > 0 && set.iso > 0;
  $('#camNote').textContent = hasExp ? 'Reading the camera\'s own exposure. Accurate to about half a stop.' : 'This browser hides the camera\'s exposure, so the reading is approximate. Calibrate once against a real meter for better numbers.';
  const cv = document.createElement('canvas'), hist = $('#camHist'), hg = hist.getContext('2d'), fc = $('#camFC'), fg = fc.getContext('2d'), small = document.createElement('canvas'), sg = small.getContext('2d', { willReadFrequently: true });
  let last = 0, ema = null;
  const loop = ts => {
    Cam.raf = requestAnimationFrame(loop);
    if (ts - last < 120 || !v.videoWidth) return; last = ts;
    const o = t.o, s = o.spot ? sampleRegion(v, cv, t.fx, t.fy, 0.08) : sampleRegion(v, cv, 0.5, 0.5, 0.9);
    if (!s) return;
    const st = camSet(); let ev;
    if (st.exposureTime > 0 && st.iso > 0) { const tt = st.exposureTime * 1e-4; ev = Math.log2(o.phoneN * o.phoneN / tt) - Math.log2(st.iso / 100) + Math.log2(Math.max(s.Y, 1e-4) / 0.18); t.src = `Camera: 1/${Math.round(1 / tt)} s, ISO ${Math.round(st.iso)}${s.clip > 0.05 ? ', highlights clipping' : ''}`; }
    else { ev = 12 + Math.log2(Math.max(s.Y, 1e-4) / 0.18); t.src = 'Approximate (relative to the phone\'s auto exposure)'; }
    ev += n(o.cal); ema = ema == null ? ev : ema * 0.7 + ev * 0.3; o.ev = Math.round(ema * 10) / 10; t.out();
    /* histogram + false colour from a small frame */
    small.width = 160; small.height = Math.round(160 * v.videoHeight / v.videoWidth); sg.drawImage(v, 0, 0, small.width, small.height);
    const img = sg.getImageData(0, 0, small.width, small.height), d = img.data, h = new Array(64).fill(0);
    for (let i = 0; i < d.length; i += 4) { const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; h[y >> 2]++; if (o.fc) { const c = y < 10 ? [128, 0, 160] : y < 40 ? [30, 80, 220] : y < 100 ? [90, 90, 90] : y < 125 ? [60, 180, 80] : y < 165 ? [140, 140, 140] : y < 200 ? [235, 200, 60] : y < 240 ? [240, 120, 30] : [230, 30, 30]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } }
    const mx = Math.max(...h); hg.clearRect(0, 0, 256, 60); hg.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink');
    h.forEach((c, i) => { const hh = c / mx * 58; hg.fillRect(i * 4, 60 - hh, 3, hh); });
    if (o.fc) { fc.width = small.width; fc.height = small.height; fg.putImageData(img, 0, 0); }
  };
  Cam.raf = requestAnimationFrame(loop);
  return false;
};

/* =================== WHITE BALANCE =================== */
function rgbToCCT(r, g, b) { // linear sRGB
  const X = 0.4124 * r + 0.3576 * g + 0.1805 * b, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = 0.0193 * r + 0.1192 * g + 0.9505 * b, sum = X + Y + Z;
  if (sum <= 0) return null;
  const x = X / sum, y = Y / sum, nn = (x - 0.3320) / (0.1858 - y);
  const cct = 449 * nn ** 3 + 3525 * nn ** 2 + 6823.3 * nn + 5520.33;
  const den = X + 15 * Y + 3 * Z, u = 4 * X / den, v = 6 * Y / den, T = Math.max(1000, Math.min(25000, cct));
  const up = (0.860117757 + 1.54118254e-4 * T + 1.28641212e-7 * T * T) / (1 + 8.42420235e-4 * T + 7.08145163e-7 * T * T);
  const vp = (0.317398726 + 4.22806245e-5 * T + 4.20481691e-8 * T * T) / (1 - 2.89741816e-5 * T + 1.61456053e-7 * T * T);
  const duv = Math.sign(v - vp) * Math.hypot(u - up, v - vp);
  return { cct, duv };
}
const WB_REF = [['Candle', 1900], ['Tungsten household', 2700], ['Tungsten film light', 3200], ['Sunrise / sunset', 3500], ['Fluorescent cool white', 4200], ['Noon daylight', 5600], ['Overcast', 6500], ['Open shade', 7500], ['Blue sky', 10000]];
TOOLS.wb = {
  html() {
    return `<div class="meter-grid">
      <div class="card cam-card">
        <div class="cam-box" id="camBox"><video id="camV" playsinline muted></video><div class="cam-spot big" id="camSpot"></div>
          <div class="cam-off" id="camOff"><button class="btn press" data-act="wb-start" data-ro="ok">Start white balance reader <span class="dot">${icon('camera')}</span></button><span class="hint">Fill the circle with a grey card or white paper in the light you want to read.</span></div></div>
        <div class="cam-bar"><div class="wb-sw" id="wbSw"></div><div class="cam-acts"><button class="fchip press" data-act="cam-flip" data-ro="ok">${icon('undo')}Flip</button></div></div>
        <div class="hint" id="wbNote" style="padding:6px 2px 10px">For a true reading the phone's own white balance must be locked. Most Android phones in Chrome allow this. On other phones the page reads what the camera's auto white balance thinks the light is.</div>
      </div>
      <div class="card">
        <div class="ev-read"><span class="sl">Colour temperature</span><b id="wbK">— K</b><span class="hint" id="wbT">Tint —</span></div>
        <div class="wb-scale"><i id="wbMark"></i></div>
        <div class="m-out" id="wbOut"><p class="hint">Start the reader, then fill the circle with a grey card.</p></div>
        <div class="card-head" style="padding-top:14px"><span class="ttl">Common light sources</span></div>
        ${WB_REF.map(([l, k]) => `<div class="r" style="--cols:1fr auto"><span>${l}</span><b>${k}K</b></div>`).join('')}
      </div></div>`;
  },
  init() { $('#camBox').addEventListener('click', e => { if (!Cam.stream) return; const r = e.currentTarget.getBoundingClientRect(); this.fx = (e.clientX - r.left) / r.width; this.fy = (e.clientY - r.top) / r.height; const s = $('#camSpot'); s.style.left = this.fx * 100 + '%'; s.style.top = this.fy * 100 + '%'; }); this.fx = this.fy = 0.5; },
};
A['wb-start'] = async () => {
  const v = $('#camV'), t = TOOLS.wb;
  try { await camStart(v); } catch (e) { toast(e.message || 'Camera not available'); return false; }
  Cam.tab = 'wb'; $('#camOff').style.display = 'none';
  const caps = camCaps(); let locked = 0;
  if (caps.whiteBalanceMode && caps.whiteBalanceMode.includes('manual') && caps.colorTemperature) {
    const k = Math.max(caps.colorTemperature.min, Math.min(caps.colorTemperature.max, 5500));
    try { await Cam.track.applyConstraints({ advanced: [{ whiteBalanceMode: 'manual', colorTemperature: k }] }); locked = k; } catch {}
  }
  $('#wbNote').textContent = locked ? `Phone white balance locked at ${locked}K, so this is a true reading.` : 'This phone will not lock its white balance. The reading shows what its auto white balance sees, which is still a good guide.';
  const cv = document.createElement('canvas'); let last = 0, ema = null, emaT = null;
  const loop = ts => {
    Cam.raf = requestAnimationFrame(loop);
    if (ts - last < 150) return; last = ts;
    const s = sampleRegion(v, cv, t.fx, t.fy, 0.12); if (!s) return;
    const st = camSet(); let K, duv;
    const c = rgbToCCT(s.r, s.g, s.b); if (!c) return;
    if (locked) { const mired = 1e6 / locked + (1e6 / c.cct - 1e6 / 6504); K = 1e6 / mired; duv = c.duv; }
    else if (st.colorTemperature > 0) { K = st.colorTemperature; duv = c.duv; }
    else { K = 5600 * 6504 / c.cct; duv = c.duv; }
    ema = ema == null ? K : ema * 0.75 + K * 0.25; emaT = emaT == null ? duv : emaT * 0.75 + duv * 0.25;
    const k = Math.round(ema / 50) * 50, tint = Math.round(emaT * 1000) / 2; // ~ camera tint units
    $('#wbK').textContent = k + ' K';
    $('#wbT').textContent = Math.abs(tint) < 1 ? 'Tint neutral' : `Tint ${tint > 0 ? '+' + tint.toFixed(0) + ' green' : tint.toFixed(0) + ' magenta'}`;
    $('#wbMark').style.left = Math.max(0, Math.min(100, (Math.log(k) - Math.log(1800)) / (Math.log(12000) - Math.log(1800)) * 100)) + '%';
    const g = s => Math.round(Math.pow(Math.min(1, s), 1 / 2.2) * 255);
    $('#wbSw').style.background = `rgb(${g(s.r / s.Y * .18 * 2)},${g(s.g / s.Y * .18 * 2)},${g(s.b / s.Y * .18 * 2)})`;
    const near = WB_REF.reduce((a, b) => Math.abs(b[1] - k) < Math.abs(a[1] - k) ? b : a);
    $('#wbOut').innerHTML = `<div class="m-res"><div><span class="sl">Set camera to</span><b>${k}K</b><span class="hint">${Math.abs(tint) >= 1 ? (tint > 0 ? `tint −${Math.abs(tint).toFixed(0)} (towards magenta)` : `tint +${Math.abs(tint).toFixed(0)} (towards green)`) : 'tint 0'}</span></div><div><span class="sl">Looks like</span><b class="sm">${near[0]}</b><span class="hint">${near[1]}K</span></div><div class="${Math.abs(tint) > 8 ? 'warn' : ''}"><span class="sl">Mixed light?</span><b class="sm">${Math.abs(tint) > 8 ? 'Strong ' + (tint > 0 ? 'green' : 'magenta') : 'Clean'}</b><span class="hint">${Math.abs(tint) > 8 ? (tint > 0 ? 'Fluorescent or LED spike, add minus green' : 'Add plus green') : 'Light is close to the daylight / tungsten line'}</span></div></div>`;
  };
  Cam.raf = requestAnimationFrame(loop);
  return false;
};

/* =================== DIGITAL SLATE =================== */
// roll, shot, take and MOS are shared with the team (S.slate, carried by team sync and the live channel);
// camera letter, frame rate and tail slate belong to this device (S.opts.slate)
const SL_SHARED = ['roll', 'shotId', 'take', 'mos', 'night'], SL_LOCAL = ['cam', 'fps', 'tail'];
const slateO = () => Object.assign({ roll: 'A001', shotId: '', take: 1, cam: 'A', fps: 25, mos: false, tail: false, night: false }, S.opts.slate || {}, S.slate || {});
function slPut(o, kind) {
  const sh = {}, lo = {};
  SL_SHARED.forEach(k => { sh[k] = o[k]; }); SL_LOCAL.forEach(k => { lo[k] = o[k]; });
  const changed = JSON.stringify(sh) !== JSON.stringify(Object.fromEntries(SL_SHARED.map(k => [k, (S.slate || {})[k]])));
  if (changed || kind) { S.slate = { ...sh, at: Date.now(), by: SL.sid }; slSend(kind || 'state'); }
  S.opts.slate = lo;
}
function slateShot(o) { return S.shots.find(s => s.id === o.shotId) || null; }
function tcNow(fps) { const d = new Date(), f = Math.floor(d.getMilliseconds() / (1000 / fps)); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}:${pad(f)}`; }
TOOLS.slate = {
  html() {
    const o = slateO(), sh = slateShot(o), sc = sh && sceneById(sh.sceneId);
    const today = typeof curCallDay === 'function' && S.days.length ? curCallDay() : null;
    const ids = today ? new Set(today.sceneIds) : null;
    const shots = S.shots.slice().sort((a, b) => (ids && ids.has(b.sceneId)) - (ids && ids.has(a.sceneId)));
    const dir = namesFor(/^Director$/), dop = namesFor(/^Director of Photography/);
    return `<div class="toolbar" style="margin-bottom:10px">
      <select class="sel" id="slShot" data-ro="ok" aria-label="Shot"><option value="">Pick a shot…</option>${shots.map(s => { const c = sceneById(s.sceneId); return `<option value="${s.id}" ${s.id === o.shotId ? 'selected' : ''}>${c ? 'Sc ' + c.no : ''} · ${esc(s.no || '')} ${esc((s.desc || '').slice(0, 40))}${ids && ids.has(s.sceneId) ? ' · today' : ''}</option>`; }).join('')}</select>
      <input class="sel" id="slRoll" value="${esc(o.roll)}" style="width:90px" aria-label="Roll" data-ro="ok">
      <select class="sel" id="slCam" data-ro="ok" aria-label="Camera">${['A', 'B', 'C', 'D'].map(c => `<option ${c === o.cam ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <select class="sel" id="slFps" data-ro="ok" aria-label="Frame rate">${[23.976, 24, 25, 29.97, 30, 50, 60].map(v => `<option ${v == o.fps ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <button class="fchip press ${o.mos ? 'on' : ''}" data-act="sl-tog" data-k="mos" data-ro="ok">MOS</button>
      <button class="fchip press ${o.tail ? 'on' : ''}" data-act="sl-tog" data-k="tail" data-ro="ok">Tail slate</button>
      <button class="btn ghost press" data-act="sl-full" data-ro="ok">${icon('open')}Full screen</button></div>
    <div class="slate ${o.tail ? 'tail' : ''}" id="slate">
      <div class="sl-sticks"><i></i></div>
      <div class="sl-prod">${esc(S.meta.title || 'Production')}</div>
      <div class="sl-g">
        <div><span>Roll</span><b>${esc(o.roll)}</b></div><div><span>Scene</span><b>${sc ? esc(sc.no) : '—'}</b></div><div><span>Shot</span><b>${sh ? esc(sh.no || '1') : '—'}</b></div><div><span>Take</span><b id="slTake">${o.take}</b></div>
      </div>
      <div class="sl-tc" id="slTC">00:00:00:00</div>
      <div class="sl-foot"><span>${esc(dir || 'Director')}</span><span>${esc(dop || 'DOP')}</span><span>CAM ${o.cam} · ${o.fps} fps</span><span>${sc ? esc(sc.ie + ' ' + (sc.todEff || sc.tod)) : ''}</span><span>${o.mos ? 'MOS' : 'SYNC'}</span><span>${fmtDate(new Date().toISOString().slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
      <div class="sl-flash" id="slFlash"></div>
    </div>
    <div class="sl-ctl">
      <button class="btn ghost press" data-act="sl-take" data-d="-1" data-ro="ok">${icon('down')}Take</button>
      <button class="sl-clap press" data-act="sl-clap" data-ro="ok">${icon('clap')}Clap and log take</button>
      <button class="btn ghost press" data-act="sl-take" data-d="1" data-ro="ok">${icon('up')}Take</button></div>
    <div class="sl-live" id="slLive">${slLiveHtml()}</div>
    <p class="hint" style="text-align:center">Clapping flashes the screen and beeps for sync, logs the take on the shot with roll and timecode, and moves to the next take.</p>`;
  },
  init() {
    const o = slateO();
    const put = () => { slPut(o); save(); };
    $('#slShot').addEventListener('change', e => { o.shotId = e.target.value; const sh = slateShot(o); o.take = sh ? (sh.takes || []).length + 1 : 1; put(); render(); });
    $('#slRoll').addEventListener('input', e => { o.roll = e.target.value; put(); });
    $('#slCam').addEventListener('change', e => { o.cam = e.target.value; put(); render(); });
    $('#slFps').addEventListener('change', e => { o.fps = +e.target.value; put(); render(); });
    const tc = $('#slTC'); const tick = () => { if (!$('#slTC')) return; tc.textContent = tcNow(o.fps); Cam.raf = requestAnimationFrame(tick); };
    cancelAnimationFrame(Cam.raf); Cam.raf = requestAnimationFrame(tick);
    slConnect();
  },
};
A['sl-tog'] = b => { const o = slateO(); o[b.dataset.k] = !o[b.dataset.k]; slPut(o); };
A['sl-take'] = b => { const o = slateO(); o.take = Math.max(1, o.take + n(b.dataset.d)); slPut(o); save(); $('#slTake').textContent = o.take; return false; };
A['sl-full'] = () => { const el = $('#slate'); (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); return false; };
let audioCtx;
function beep(f = 1000, ms = 90, vol = 0.5) { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = f; g.gain.value = vol; o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + ms / 1000); } catch {} }
A['sl-clap'] = () => {
  const o = slateO(), fl = $('#slFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); beep(1000, 100, 0.6);
  if (navigator.vibrate) navigator.vibrate(40);
  const sh = slateShot(o), tc = $('#slTC').textContent;
  if (sh) { sh.takes = sh.takes || []; sh.takes.push({ id: uid(), n: o.take, clip: '', good: false, note: '', roll: o.roll, cam: o.cam, tc, at: Date.now(), mos: o.mos }); toast(`Take ${o.take} logged, ${tc}`); o.take++; }
  else toast('Clap. Pick a shot to log takes');
  slPut(o, 'clap'); save(true); setTimeout(() => { const t = $('#slTake'); if (t) t.textContent = o.take; }, 0);
  return false;
};

/* =================== VIEWFINDER =================== */
const SENSORS = [['Full frame 36×24', 36, 24, 0.030], ['Alexa Mini LF 36.7×25.5', 36.7, 25.5, 0.030], ['Super 35 24.9×18.7', 24.9, 18.7, 0.025], ['Alexa 35 / Mini 28×19', 28, 19.2, 0.025], ['RED Komodo 6K 27×14.3', 27.03, 14.26, 0.025], ['APS-C 23.5×15.6', 23.5, 15.6, 0.020], ['BMPCC 6K 23.1×13', 23.1, 12.99, 0.020], ['Micro Four Thirds 17.3×13', 17.3, 13, 0.015], ['BMPCC 4K 18.96×10', 18.96, 10, 0.015], ['1 inch 13.2×8.8', 13.2, 8.8, 0.011], ['Phone main camera', 9.8, 7.3, 0.005]];
const ASPECTS = [['Full', 0], ['2.39:1', 2.39], ['2:1', 2], ['1.85:1', 1.85], ['16:9', 16 / 9], ['4:3', 4 / 3], ['1:1', 1], ['4:5', 0.8], ['9:16', 9 / 16]];
const vfO = () => Object.assign({ sensor: 0, focal: 35, aspect: 2.39, grid: true, phoneEq: 26 }, S.opts.vf || {});
TOOLS.finder = {
  html() {
    const o = vfO(), sn = SENSORS[o.sensor] || SENSORS[0], eq = o.focal * 43.27 / Math.hypot(sn[1], sn[2]), z = eq / o.phoneEq;
    return `<div class="meter-grid"><div class="card cam-card">
      <div class="cam-box vf" id="camBox"><video id="camV" playsinline muted style="transform:scale(${Math.max(1, z).toFixed(3)})"></video><div class="vf-mask" id="vfMask"></div>${o.grid ? '<div class="vf-grid"></div>' : ''}<div class="vf-lab" id="vfLab">${o.focal}mm on ${esc(sn[0].split(' ').slice(0, 2).join(' '))}</div>
        <div class="cam-off" id="camOff"><button class="btn press" data-act="vf-start" data-ro="ok">Open viewfinder <span class="dot">${icon('camera')}</span></button><span class="hint">See the frame your lens will give, with frame lines.</span></div></div>
      <div class="cam-bar"><div class="cam-acts" style="flex-wrap:wrap">${ASPECTS.map(([l, a]) => `<button class="fchip press ${a === o.aspect ? 'on' : ''}" data-act="vf-asp" data-v="${a}" data-ro="ok">${l}</button>`).join('')}<button class="fchip press ${o.grid ? 'on' : ''}" data-act="vf-grid" data-ro="ok">Thirds</button><button class="fchip press" data-act="cam-flip" data-ro="ok">${icon('undo')}Flip</button></div></div>
      ${z < 1 ? `<p class="hint warn" style="padding:6px 2px">${o.focal}mm is wider than this phone's lens (about ${o.phoneEq}mm). Switch the phone to its 0.5× lens, or this shows the phone's widest view.</p>` : ''}
      </div>
      <div class="card">
        <div class="mf"><label>Camera sensor</label><select data-vf="sensor" data-ro="ok">${SENSORS.map((s, i) => `<option value="${i}" ${i == o.sensor ? 'selected' : ''}>${s[0]}</option>`).join('')}</select></div>
        <div class="mf" style="margin-top:8px"><label>Lens · ${o.focal}mm</label><input type="range" min="8" max="300" value="${o.focal}" data-vf="focal" class="rng" data-ro="ok"></div>
        <div class="chips-row">${[14, 18, 24, 25, 32, 35, 40, 50, 65, 75, 85, 100, 135].map(f => `<button class="fchip press ${f === o.focal ? 'on' : ''}" data-act="vf-focal" data-v="${f}" data-ro="ok">${f}</button>`).join('')}</div>
        <div class="m-res" style="margin-top:10px"><div><span class="sl">Full frame look</span><b>${Math.round(eq)}mm</b><span class="hint">crop ${(43.27 / Math.hypot(sn[1], sn[2])).toFixed(2)}×</span></div><div><span class="sl">Horizontal view</span><b>${deg(2 * Math.atan(sn[1] / 2 / o.focal)).toFixed(0)}°</b><span class="hint">vertical ${deg(2 * Math.atan(sn[2] / 2 / o.focal)).toFixed(0)}°</span></div></div>
        <div class="mf" style="margin-top:10px"><label>This phone's main lens (full frame mm)</label><input data-vf="phoneEq" value="${o.phoneEq}" inputmode="numeric" data-ro="ok"></div>
        <button class="btn ghost press" data-act="vf-grab" data-ro="ok" style="margin-top:10px">${icon('image')}Save frame to a shot's storyboard</button>
      </div></div>`;
  },
  init() {
    const o = vfO(), put = () => { S.opts.vf = o; save(); };
    $$('[data-vf]').forEach(el => el.addEventListener(el.type === 'range' ? 'input' : 'change', () => { o[el.dataset.vf] = +el.value; put(); if (Cam.stream) { const v = $('#camV'); const sn = SENSORS[o.sensor]; const z = o.focal * 43.27 / Math.hypot(sn[1], sn[2]) / o.phoneEq; v.style.transform = `scale(${Math.max(1, z).toFixed(3)})`; $('#vfLab').textContent = `${o.focal}mm`; if (el.type !== 'range') { const keep = Cam.stream; Cam.stream = null; render(); Cam.stream = keep; TOOLS.finder.reattach(); } } else render(); }));
    this.mask();
  },
  reattach() { const v = $('#camV'); if (v && Cam.stream) { v.srcObject = Cam.stream; v.play(); $('#camOff').style.display = 'none'; Cam.tab = 'finder'; } },
  mask() {
    const o = vfO(), m = $('#vfMask'), box = $('#camBox'); if (!m || !box) return;
    const W = box.clientWidth, H = box.clientHeight, a = o.aspect;
    if (!a) { m.style.cssText = ''; return; }
    let w = W, h = W / a; if (h > H) { h = H; w = H * a; }
    m.style.cssText = `--mw:${w}px;--mh:${h}px`;
  },
};
A['vf-start'] = async () => { const v = $('#camV'); try { await camStart(v); } catch (e) { toast(e.message || 'Camera not available'); return false; } Cam.tab = 'finder'; $('#camOff').style.display = 'none'; TOOLS.finder.mask(); return false; };
const vfSet = (k, v) => { const o = vfO(); o[k] = v; S.opts.vf = o; save(); const keep = Cam.stream; if (keep) { Cam.stream = null; render(); Cam.stream = keep; TOOLS.finder.reattach(); } else render(); TOOLS.finder.mask(); };
A['vf-asp'] = b => { vfSet('aspect', +b.dataset.v); return false; };
A['vf-grid'] = () => { vfSet('grid', !vfO().grid); return false; };
A['vf-focal'] = b => { vfSet('focal', +b.dataset.v); return false; };
A['vf-grab'] = () => {
  const v = $('#camV'); if (!Cam.stream || !v.videoWidth) { toast('Open the viewfinder first'); return false; }
  const o = vfO(), sn = SENSORS[o.sensor], z = Math.max(1, o.focal * 43.27 / Math.hypot(sn[1], sn[2]) / o.phoneEq);
  let sw = v.videoWidth / z, sh = v.videoHeight / z; const a = o.aspect || sw / sh; if (sw / sh > a) sw = sh * a; else sh = sw / a;
  const c = document.createElement('canvas'); c.width = Math.min(1600, Math.round(sw)); c.height = Math.round(c.width / a);
  c.getContext('2d').drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height);
  c.toBlob(async blob => {
    const opts = S.shots.map(s => { const sc = sceneById(s.sceneId); return `<button class="cmdk-r press" data-sid="${s.id}">${icon('camera')}<span class="b">${sc ? 'Sc ' + esc(sc.no) + ' · ' : ''}${esc(s.no || '')} ${esc(s.desc || '')}</span>${s.photo ? '<span class="hint">replace</span>' : ''}</button>`; }).join('');
    openDlg(`<h3 style="margin:0 0 10px">Save frame to which shot?</h3><div class="cmdk-res" style="max-height:50vh">${opts || '<p class="hint">Add shots on the Shot list first.</p>'}</div>`);
    $$('#dlgBody [data-sid]').forEach(b => b.onclick = async () => { const sh = rec('shots', b.dataset.sid), key = 'ph-' + uid(); await idb.put(key, blob); sh.photo = key; sh.lens = sh.lens || o.focal + 'mm'; save(true); closeDlg(); toast('Frame saved to the storyboard'); });
  }, 'image/jpeg', 0.85);
  return false;
};

/* =================== CALCULATORS =================== */
const CODECS = [['ProRes 422 HQ, 4K UHD 25p', 737], ['ProRes 422, 4K UHD 25p', 492], ['ProRes 422 LT, 4K UHD 25p', 342], ['ProRes 4444, 4K UHD 25p', 1106], ['ProRes 422 HQ, 1080p 25p', 184], ['ProRes RAW HQ, 4K 25p', 1000], ['Blackmagic RAW 6K 8:1, 25p', 383], ['Blackmagic RAW 6K 12:1, 25p', 255], ['Blackmagic RAW 4K Q5, 25p', 200], ['ARRIRAW 4.5K LF, 25p', 2300], ['ARRIRAW 3.4K Mini, 25p', 1400], ['REDCODE HQ 6K, 25p', 700], ['REDCODE LQ 6K, 25p', 320], ['Sony X-OCN LT 4K, 25p', 640], ['XAVC S-I 4K, 25p', 500], ['XAVC HS 4K H.265, 25p', 150], ['H.264 4K, 100 Mbps', 100], ['H.264 1080p, 50 Mbps', 50], ['Phone 4K HEVC', 60]];
const calcO = () => Object.assign({ tab: 'dof', sensor: 0, focal: 50, N: 2.8, dist: 3, fps: 24, angle: 180, shutter: '1/50', nd: 6, codec: 0, mbps: 737, mins: 120, cards: 512, copies: 3, interval: 5, event: 60, tlFps: 25 }, S.opts.calc || {});
TOOLS.calc = {
  html() {
    const o = calcO(), sub = o.tab;
    const tabs = [['dof', 'Depth of field'], ['fov', 'Field of view'], ['shutter', 'Shutter angle'], ['nd', 'ND filters'], ['data', 'Data & cards'], ['tl', 'Time-lapse'], ['eq', 'Exposure swap']];
    const f = (k, l, v, extra = '') => `<div class="mf"><label>${l}</label><input data-c2="${k}" value="${esc(v)}" inputmode="decimal" data-ro="ok" ${extra}></div>`;
    const sens = `<div class="mf"><label>Sensor</label><select data-c2="sensor" data-ro="ok">${SENSORS.map((s, i) => `<option value="${i}" ${i == o.sensor ? 'selected' : ''}>${s[0]}</option>`).join('')}</select></div>`;
    let body = '';
    if (sub === 'dof') body = `<div class="grid2">${sens}${f('focal', 'Focal length (mm)', o.focal)}${f('N', 'Stop (f or T)', o.N)}${f('dist', 'Focus distance (m)', o.dist)}</div><div class="m-out" id="cOut"></div>`;
    if (sub === 'fov') body = `<div class="grid2">${sens}${f('focal', 'Focal length (mm)', o.focal)}${f('dist', 'Subject distance (m)', o.dist)}</div><div class="m-out" id="cOut"></div>`;
    if (sub === 'shutter') body = `<div class="grid2">${f('fps', 'Frame rate', o.fps)}${f('angle', 'Shutter angle (°)', o.angle)}${f('shutter', 'Or shutter speed', o.shutter)}</div><div class="m-out" id="cOut"></div>`;
    if (sub === 'nd') body = `<div class="grid2">${f('nd', 'Stops of ND', o.nd)}</div><div class="m-out" id="cOut"></div>`;
    if (sub === 'data') body = `<div class="grid2"><div class="mf"><label>Codec</label><select data-c2="codec" data-ro="ok">${CODECS.map((c, i) => `<option value="${i}" ${i == o.codec ? 'selected' : ''}>${c[0]}</option>`).join('')}</select></div>${f('mbps', 'Data rate (Mbps)', o.mbps)}${f('mins', 'Minutes recorded per day', o.mins)}${f('cards', 'Card size (GB)', o.cards)}${f('copies', 'Copies kept (DIT)', o.copies)}${f('days', 'Shoot days', o.days || S.days.length || 1)}</div><div class="m-out" id="cOut"></div>`;
    if (sub === 'tl') body = `<div class="grid2">${f('interval', 'Interval (seconds)', o.interval)}${f('event', 'Event length (minutes)', o.event)}${f('tlFps', 'Playback fps', o.tlFps)}</div><div class="m-out" id="cOut"></div>`;
    if (sub === 'eq') body = `<div class="grid2">${f('eN', 'Stop now', o.eN || 4)}${f('eT', 'Shutter now', o.eT || '1/50')}${f('eI', 'ISO now', o.eI || 800)}${f('eN2', 'New stop', o.eN2 || 2)}${f('eI2', 'New ISO', o.eI2 || 800)}</div><div class="m-out" id="cOut"></div>`;
    return `<div class="seg-row">${segBar('calc-tab', sub, tabs)}</div><div class="card">${body}</div>`;
  },
  init() {
    const o = calcO();
    $$('[data-c2]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { const k = el.dataset.c2; o[k] = el.tagName === 'SELECT' || k === 'shutter' || k === 'eT' ? el.value : el.value; if (k === 'codec') { o.mbps = CODECS[+el.value][1]; const m = $('[data-c2="mbps"]'); if (m) m.value = o.mbps; } S.opts.calc = o; save(); this.out(o); }));
    this.out(o);
  },
  out(o) {
    const box = $('#cOut'); if (!box) return;
    const sn = SENSORS[+o.sensor] || SENSORS[0], res = (rows) => `<div class="m-res">${rows.map(([l, v, h, w]) => `<div class="${w ? 'warn' : ''}"><span class="sl">${l}</span><b>${v}</b><span class="hint">${h || ''}</span></div>`).join('')}</div>`;
    const m = x => !isFinite(x) || x > 1e5 ? '∞' : x >= 10 ? x.toFixed(1) + ' m' : x >= 1 ? x.toFixed(2) + ' m' : Math.round(x * 100) + ' cm';
    if (o.tab === 'dof') {
      const f = n(o.focal), N = n(o.N), s = n(o.dist) * 1000, c = sn[3];
      const H = f * f / (N * c) + f, near = s * (H - f) / (H + s - 2 * f), far = s >= H ? Infinity : s * (H - f) / (H - s);
      box.innerHTML = res([['Near sharp', m(near / 1000)], ['Far sharp', m(far / 1000)], ['Depth of field', m((far - near) / 1000), far === Infinity ? 'to infinity' : ''], ['Hyperfocal', m(H / 1000), 'focus here for near to infinity']]) + `<div class="hint" style="margin-top:8px">Circle of confusion ${c} mm for ${esc(sn[0])}.</div>`;
    }
    if (o.tab === 'fov') {
      const f = n(o.focal), d = n(o.dist), hA = 2 * Math.atan(sn[1] / 2 / f), vA = 2 * Math.atan(sn[2] / 2 / f), dA = 2 * Math.atan(Math.hypot(sn[1], sn[2]) / 2 / f);
      box.innerHTML = res([['Horizontal', deg(hA).toFixed(1) + '°', `${(2 * d * Math.tan(hA / 2)).toFixed(2)} m wide at ${d} m`], ['Vertical', deg(vA).toFixed(1) + '°', `${(2 * d * Math.tan(vA / 2)).toFixed(2)} m tall`], ['Diagonal', deg(dA).toFixed(1) + '°'], ['Full frame look', Math.round(f * 43.27 / Math.hypot(sn[1], sn[2])) + ' mm']]);
    }
    if (o.tab === 'shutter') {
      const fps = n(o.fps), ang = n(o.angle), t = ang / 360 / fps, t2 = parseShutter(String(o.shutter)), ang2 = t2 * 360 * fps;
      box.innerHTML = res([[`${ang}° at ${fps} fps`, fmtShutter(t), `${(t * 1000).toFixed(2)} ms`], [`${o.shutter} at ${fps} fps`, ang2.toFixed(1) + '°', ang2 > 360 ? 'Not possible, slower than the frame' : ''], ['Flicker-safe in 50 Hz', fps % 25 === 0 || fps === 50 ? 'Yes at 180° / 360°' : '172.8° at 24 fps', 'India, Europe, most of Asia'], ['Flicker-safe in 60 Hz', '180° at 24 / 30 fps', 'North America']]);
    }
    if (o.tab === 'nd') {
      const s = n(o.nd), od = (s * 0.3).toFixed(1), fac = Math.pow(2, s);
      box.innerHTML = res([['Optical density', 'ND ' + od], ['Filter factor', 'ND' + Math.round(fac), `lets through ${(100 / fac).toFixed(fac > 100 ? 2 : 1)}% of light`], ['Stops', s]]) + `<div class="r" style="--cols:1fr 1fr 1fr;margin-top:10px"><b>Stops</b><b>Density</b><b>Factor</b></div>${[1, 2, 3, 4, 5, 6, 7, 8, 10].map(k => `<div class="r" style="--cols:1fr 1fr 1fr"><span>${k}</span><span>ND ${(k * 0.3).toFixed(1)}</span><span>ND${Math.pow(2, k)}</span></div>`).join('')}`;
    }
    if (o.tab === 'data') {
      const gbMin = n(o.mbps) * 60 / 8 / 1000, perDay = gbMin * n(o.mins), cardMin = n(o.cards) / gbMin, days = n(o.days || S.days.length || 1);
      box.innerHTML = res([['Per minute', gbMin.toFixed(2) + ' GB'], ['Per hour', (gbMin * 60).toFixed(0) + ' GB'], ['One card holds', Math.floor(cardMin) + ' min', `${n(o.cards)} GB card`], ['Per day', (perDay / 1000).toFixed(2) + ' TB', `${Math.ceil(perDay / n(o.cards))} cards to fill`], ['Whole shoot, all copies', (perDay * days * n(o.copies) / 1000).toFixed(1) + ' TB', `${days} days × ${o.copies} copies`, perDay * days * n(o.copies) > 40000]]);
    }
    if (o.tab === 'tl') {
      const frames = n(o.event) * 60 / n(o.interval), clip = frames / n(o.tlFps);
      box.innerHTML = res([['Photos taken', Math.round(frames)], ['Clip length', clip >= 60 ? `${Math.floor(clip / 60)} min ${Math.round(clip % 60)} s` : clip.toFixed(1) + ' s'], ['Speed up', Math.round(n(o.interval) * n(o.tlFps)) + '×']]);
    }
    if (o.tab === 'eq') {
      const ev = Math.log2(n(o.eN || 4) ** 2 / parseShutter(String(o.eT || '1/50'))) - Math.log2(n(o.eI || 800) / 100);
      const t2 = n(o.eN2 || 2) ** 2 / Math.pow(2, ev + Math.log2(n(o.eI2 || 800) / 100));
      box.innerHTML = res([['Same exposure', fmtShutter(t2), `at f/${o.eN2 || 2}, ISO ${o.eI2 || 800}`], ['Scene', 'EV ' + (ev + Math.log2(n(o.eI || 800) / 100)).toFixed(1), 'at ISO 100']]);
    }
  },
};
A['calc-tab'] = b => { const o = calcO(); o.tab = b.dataset.v; S.opts.calc = o; };

/* =================== STOPWATCH =================== */
const TM = { start: 0, acc: 0, run: false, laps: [], raf: 0 };
function timerStopTick() { cancelAnimationFrame(TM.raf); }
const fmtMs = ms => { const s = ms / 1000, h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = Math.floor(s % 60), cs = Math.floor(ms % 1000 / 10); return `${h ? h + ':' : ''}${pad(m)}:${pad(sec)}.${pad(cs)}`; };
const tmNow = () => TM.acc + (TM.run ? Date.now() - TM.start : 0);
TOOLS.timer = {
  html() {
    return `<div class="card tm-card"><div class="tm-big" id="tmBig">${fmtMs(tmNow())}</div>
      <div class="sl-ctl"><button class="btn ghost press" data-act="tm-reset" data-ro="ok">${icon('undo')}Reset</button><button class="sl-clap press ${TM.run ? 'on' : ''}" data-act="tm-go" data-ro="ok">${TM.run ? 'Stop' : 'Start'}</button><button class="btn ghost press" data-act="tm-lap" data-ro="ok">${icon('plus')}Lap</button></div>
      <div id="tmLaps">${TM.laps.map((l, i) => `<div class="r" style="--cols:60px 1fr 1fr"><span class="hint">Lap ${i + 1}</span><b>${fmtMs(l.split)}</b><span class="hint">${fmtMs(l.at)}</span></div>`).reverse().join('')}</div>
      <p class="hint">Time a scene on a read-through, a rehearsal or a take. Laps split it into beats.</p></div>`;
  },
  init() { const tick = () => { const b = $('#tmBig'); if (!b) return; b.textContent = fmtMs(tmNow()); if (TM.run) TM.raf = requestAnimationFrame(tick); }; timerStopTick(); TM.raf = requestAnimationFrame(tick); },
};
A['tm-go'] = () => { if (TM.run) { TM.acc += Date.now() - TM.start; TM.run = false; } else { TM.start = Date.now(); TM.run = true; } };
A['tm-reset'] = () => { TM.run = false; TM.acc = 0; TM.laps = []; };
A['tm-lap'] = () => { const at = tmNow(), prev = TM.laps.length ? TM.laps[TM.laps.length - 1].at : 0; TM.laps.push({ at, split: at - prev }); };

/* ---------- slate live channel: every phone on the team shows the same scene, shot and take, and flashes on a clap ---------- */
const SL = { ws: null, room: '', joined: false, want: false, sid: Math.random().toString(36).slice(2, 10), ref: 1, hb: 0, retry: 0, peers: {} };
function slLiveHtml() {
  const team = (typeof Acct !== 'undefined' && Acct.project) || (typeof Sync !== 'undefined' && Sync.on) || !!S.opts.wkRoom;
  if (!team) return `<span class="sl-dot off"></span>Only on this phone. Turn on team sync and every phone shows the same slate.`;
  const n = Object.values(SL.peers).filter(t => Date.now() - t < 45000).length;
  return SL.joined ? `<span class="sl-dot on"></span>Live with the team${n ? ` · ${n} other ${n === 1 ? 'phone' : 'phones'} on the slate` : ''}` : `<span class="sl-dot wait"></span>Connecting to the team…`;
}
const slPaint = () => { const el = $('#slLive'); if (el) el.innerHTML = slLiveHtml(); };
function slSend(kind) {
  if (!SL.ws || SL.ws.readyState !== 1 || !SL.joined) return;
  SL.ws.send(JSON.stringify({ topic: 'realtime:' + SL.room, event: 'broadcast', payload: { type: 'broadcast', event: 'slate', payload: { sid: SL.sid, kind, slate: S.slate } }, ref: String(++SL.ref), join_ref: '1' }));
}
async function slConnect() {
  SL.want = true;
  if (typeof wkRoomName !== 'function') return slPaint();
  const base = await wkRoomName(); if (!base) return slPaint();
  const room = 'fds-' + base.slice(4);
  if (SL.ws && SL.room === room && SL.ws.readyState <= 1) return;
  slClose(true); SL.room = room;
  const ws = new WebSocket(`${SB_URL.replace('https', 'wss')}/realtime/v1/websocket?apikey=${SB_KEY}&vsn=1.0.0`);
  SL.ws = ws; SL.joined = false; slPaint();
  ws.onopen = () => {
    ws.send(JSON.stringify({ topic: 'realtime:' + room, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false }, access_token: SB_KEY }, ref: '1', join_ref: '1' }));
    clearInterval(SL.hb); SL.hb = setInterval(() => { if (ws.readyState === 1) { ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++SL.ref) })); slSend('hello'); slPaint(); } }, 20000);
  };
  ws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.event === 'phx_reply' && m.ref === '1') { SL.joined = !!(m.payload && m.payload.status === 'ok'); SL.retry = 0; slSend('hello'); slPaint(); return; }
    if (m.event === 'broadcast' && m.payload && m.payload.event === 'slate') slOnMsg(m.payload.payload || {});
  };
  ws.onclose = () => { if (SL.ws !== ws) return; SL.joined = false; clearInterval(SL.hb); slPaint(); if (SL.want) setTimeout(() => SL.want && slConnect(), Math.min(15000, 1000 * 2 ** SL.retry++)); };
  ws.onerror = () => {};
}
function slClose(keepWant) { if (!keepWant) SL.want = false; clearInterval(SL.hb); if (SL.ws) { const w = SL.ws; SL.ws = null; try { w.close(); } catch {} } SL.joined = false; }
function slOnMsg(p) {
  if (!p || p.sid === SL.sid || typeof p.sid !== 'string') return;
  const fresh = !SL.peers[p.sid]; SL.peers[p.sid] = Date.now();
  if (p.kind === 'hello') { if (fresh) slSend('state'); slPaint(); return; }
  const r = p.slate;
  if (!r || typeof r !== 'object') return;
  const mine = S.slate || {};
  if ((+r.at || 0) < (+mine.at || 0) && p.kind !== 'clap') { slSend('state'); return; } // ours is newer: tell them
  const clean = {};
  SL_SHARED.forEach(k => { if (k in r) clean[k] = r[k]; });
  clean.roll = String(clean.roll == null ? '' : clean.roll).slice(0, 20);
  clean.shotId = String(clean.shotId || '').slice(0, 40);
  clean.take = Math.max(1, Math.min(999, parseInt(clean.take, 10) || 1));
  clean.mos = !!clean.mos; clean.night = !!clean.night;
  const shotMoved = clean.shotId !== mine.shotId;
  S.slate = { ...clean, at: +r.at || Date.now(), by: p.sid };
  save();
  if (route !== 'tools' || !$('#slate')) return;
  if (shotMoved || clean.roll !== mine.roll || clean.mos !== mine.mos) render();
  else { const t = $('#slTake'); if (t) t.textContent = clean.take; }
  if (p.kind === 'clap') { const fl = $('#slFlash'); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); } beep(1000, 100, 0.6); if (navigator.vibrate) navigator.vibrate(40); }
  slPaint();
}
