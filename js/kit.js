/* Film Desk Studios toolkit, part two: the things crews reach for every day.
   Teleprompter, sound meter, lighting maths, timecode and runtime, lens and framing, rates and GST,
   crew call message, department checklists, colour palette from an image, set glossary. */

/* ---------- shared bits ---------- */
const KIT_DEF = {
  lmath: { sub: 'falloff', e1: 1000, d1: 2, d2: 4, iso: 800, sh: '1/50', src: 5600, dst: 3200, volt: 230, bWatts: 150, bWh: 150, bCount: 4, bHours: 12 },
  frames: { sub: 'tc', fps: '25', a: '01:00:00:00', b: '00:00:10:00', op: '+', fr: 1000, pages: '', mpp: 1, shootFps: 120, playFps: 25, real: 4, ratio: 10, run: 15, mbps: 492, hours: 11, setup: 40, lunch: 60, moves: 1 },
  lens: { sub: 'equiv', sA: 2, sB: 0, focal: 35, N: 2.8, size: '0.7', dist: 3, resW: 3840, resH: 2160, asp: '2.39', squeeze: '2', sensAsp: '1.33' },
  money: { sub: 'gst', amt: 10000, rate: 18, mode: 'add', day: 6000, std: 12, worked: 14, ot: 1.5, night: 0, rent: 3000, rdays: 5, sub2: 500000, cont: 10, ins: 2, fee: 5 },
  prompter: { src: '', text: 'Paste or type your lines here.\n\nThe prompter scrolls them at the speed you choose. Tap the text to pause.', speed: 40, size: 44, mirror: false },
  calltext: { day: '', extra: '', reply: true },
  checks: { dept: 'camera', done: {}, mine: {} },
  palette: { n: 6 },
  glossary: { q: '' },
  sound: {},
};
const KO = k => { S.opts.kit = S.opts.kit || {}; return (S.opts.kit[k] = Object.assign({}, KIT_DEF[k] || {}, S.opts.kit[k] || {})); };
const kf = (k, l, v, num = true, extra = '') => `<div class="mf"><label>${l}</label><input data-kv="${k}" value="${esc(v)}" ${num ? 'inputmode="decimal"' : ''} data-ro="ok" ${extra}></div>`;
const ksel = (k, l, v, opts) => `<div class="mf"><label>${l}</label><select data-kv="${k}" data-ro="ok">${opts.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('')}</select></div>`;
const kres = rows => `<div class="m-res">${rows.map(([l, v, h, w]) => `<div class="${w ? 'warn' : ''}"><span class="sl">${l}</span><b>${v}</b><span class="hint">${h || ''}</span></div>`).join('')}</div>`;
const kseg = (cur, list) => `<div class="seg-row">${segBar('kit-sub', cur, list)}</div>`;
const kn = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : 0; };
const kt = v => { const s = String(v).trim(), m = s.match(/^1\/(\d+(?:\.\d+)?)$/); return m ? 1 / kn(m[1]) : kn(s) || 1 / 50; };
function kitBind(key, out) {
  const o = KO(key);
  $$('#toolBody [data-kv]').forEach(el => el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', () => { o[el.dataset.kv] = el.type === 'checkbox' ? el.checked : el.value; S.opts.kit[key] = o; save(); out(o); }));
  out(o);
}
A['kit-sub'] = b => { const k = S.opts.toolTab, o = KO(k); o.sub = b.dataset.v; S.opts.kit[k] = o; };
A['kit-copy'] = b => { const el = $(b.dataset.from); const t = el ? (el.value !== undefined ? el.value : el.innerText) : b.dataset.text; navigator.clipboard && navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast('Could not copy')); return false; };
RO_OK && RO_OK.add && ['kit-sub', 'kit-copy', 'tp-go', 'tp-reset', 'tp-full', 'tp-mirror', 'snd-start', 'snd-tone', 'snd-room', 'ct-share', 'chk-dept', 'chk-tick', 'chk-reset', 'chk-add', 'chk-rm', 'pal-pick', 'pal-mb'].forEach(a => RO_OK.add(a));

/* ---------- grouped tool tabs ---------- */
const KIT_GROUPS = [['Light & camera', ['sun', 'meter', 'wb', 'lmath', 'lens', 'finder', 'palette']], ['Sound & sync', ['slate', 'sound', 'frames', 'timer']], ['On the day', ['calltext', 'prompter', 'checks']], ['Money & maths', ['money', 'calc']], ['Reference', ['glossary']]];
TOOL_TABS.push(['lmath', 'Lighting maths', 'sun'], ['lens', 'Lens & framing', 'focus'], ['palette', 'Colour palette', 'image'], ['sound', 'Sound meter', 'megaphone'], ['frames', 'Timecode & runtime', 'film'], ['calltext', 'Crew call message', 'users'], ['prompter', 'Teleprompter', 'script'], ['checks', 'Checklists', 'check'], ['money', 'Rates & GST', 'wallet'], ['glossary', 'Set glossary', 'book']);
V.tools.render = function () {
  const tab = S.opts.toolTab || 'sun', byK = Object.fromEntries(TOOL_TABS.map(t => [t[0], t]));
  return `${hero('Toolkit', 'Everything you reach for on set.', `${TOOL_TABS.length} tools: light, lenses, sound, timecode, the call message, a teleprompter, checklists for every department, rates and GST, and the words people shout on set.`)}
    <div class="kit-groups">${KIT_GROUPS.map(([g, ks]) => `<div class="kit-g"><span class="kit-gl">${g}</span><div class="kit-gt">${ks.filter(k => byK[k]).map(k => { const [, l, ic] = byK[k]; return `<button class="tt press ${k === tab ? 'on' : ''}" data-act="tool-tab" data-v="${k}" data-ro="ok">${icon(ic)}<span>${l}</span></button>`; }).join('')}</div></div>`).join('')}</div>
    <div id="toolBody">${(TOOLS[tab] || TOOLS.sun).html()}</div>`;
};
const _toolTab = A['tool-tab'];
A['tool-tab'] = b => { kitStop(); return _toolTab(b); };
function kitStop() { tpStop(); sndStop(); }
window.addEventListener('hashchange', () => { if (!/#\/tools/.test(location.hash)) kitStop(); });

/* =================== LIGHTING MATHS =================== */
const GELS = [['Full CTO', 159, 0.67], ['1/2 CTO', 81, 0.5], ['1/4 CTO', 42, 0.33], ['1/8 CTO', 20, 0.17], ['Full CTB', -131, 1.5], ['1/2 CTB', -68, 0.8], ['1/4 CTB', -30, 0.5], ['1/8 CTB', -12, 0.25]];
const FIXT = [['LED 1200 W COB', 1350], ['LED 600 W COB', 720], ['LED 300 W COB', 350], ['LED 150 W', 170], ['LED panel 1×1', 100], ['SkyPanel S60 class', 450], ['LED tube 4 ft', 40], ['Tungsten 2K', 2000], ['Tungsten 1K', 1000], ['Tungsten 650', 650], ['HMI 1.8K / M18', 2000], ['HMI 800 Joker', 1000], ['Practical bulbs', 60], ['Monitor / village', 300], ['DIT cart', 600], ['Kettle and urn', 2000]];
const GEN_SIZES = [2, 3, 5, 7.5, 10, 15, 20, 25, 40, 62.5, 100, 125];
TOOLS.lmath = {
  html() {
    const o = KO('lmath'), s = o.sub; let b = '';
    if (s === 'falloff') b = `<p class="hint">Light falls off with the square of distance. Double the distance and you lose two stops.</p><div class="grid2">${kf('e1', 'Light now (lux)', o.e1)}${kf('d1', 'Distance now (m)', o.d1)}${kf('d2', 'New distance (m)', o.d2)}${kf('iso', 'ISO', o.iso)}${kf('sh', 'Shutter', o.sh, false)}</div>`;
    if (s === 'gels') b = `<p class="hint">Gels shift colour in mireds. Pick the light you have and the colour you want.</p><div class="grid2">${kf('src', 'Light source (K)', o.src)}${kf('dst', 'Want it to read as (K)', o.dst)}</div>`;
    if (s === 'power') b = `<p class="hint">How many of each light. Add everything that plugs in, including the monitors and the kettle.</p><div class="kit-fx">${FIXT.map(([l, w], i) => `<label class="kit-q"><span>${l}<i>${w} W</i></span><input data-kv="q${i}" value="${esc(o['q' + i] || '')}" inputmode="numeric" placeholder="0" data-ro="ok"></label>`).join('')}</div><div class="grid2">${ksel('volt', 'Mains', o.volt, [[230, '230 V (India, UK, EU)'], [120, '120 V (US)']])}</div>`;
    if (s === 'battery') b = `<div class="grid2">${kf('bWatts', 'What it draws (W)', o.bWatts)}${kf('bWh', 'Battery size (Wh)', o.bWh)}${kf('bCount', 'Batteries you have', o.bCount)}${kf('bHours', 'Hours of shooting', o.bHours)}</div><p class="hint">Typical draw: mirrorless body 10 to 15 W, cinema body 50 to 90 W, wireless video 10 W, 7 inch monitor 12 W, LED panel 50 to 100 W.</p>`;
    return `${kseg(s, [['falloff', 'Distance & stops'], ['gels', 'Gels & colour'], ['power', 'Power & generator'], ['battery', 'Battery runtime']])}<div class="card">${b}<div class="m-out" id="kOut"></div></div>`;
  },
  init() { kitBind('lmath', o => this.out(o)); },
  out(o) {
    const box = $('#kOut'); if (!box) return;
    if (o.sub === 'falloff') {
      const e1 = kn(o.e1), d1 = kn(o.d1) || 1, d2 = kn(o.d2) || 1, e2 = e1 * (d1 / d2) ** 2, stops = 2 * Math.log2(d2 / d1), t = kt(o.sh), iso = kn(o.iso) || 100;
      const fst = e => Math.sqrt(e * iso * t / 250), nice = N => { const L = [1, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32]; const best = L.reduce((a, b) => Math.abs(Math.log2(b / N)) < Math.abs(Math.log2(a / N)) ? b : a); return 'f/' + best; };
      box.innerHTML = kres([['Light at new distance', Math.round(e2) + ' lux', (e2 / 10.764).toFixed(0) + ' foot-candles'], ['Change', (stops > 0 ? '−' : '+') + Math.abs(stops).toFixed(1) + ' stops', stops > 0 ? 'darker' : 'brighter'], ['Exposure now', nice(fst(e1)), `at ISO ${iso}, ${o.sh}`], ['Exposure there', nice(fst(e2)), `T ${fst(e2).toFixed(1)}`]]);
    }
    if (o.sub === 'gels') {
      const src = kn(o.src) || 5600, dst = kn(o.dst) || 3200, need = 1e6 / dst - 1e6 / src;
      const singles = GELS.map(g => ({ n: g[0], m: g[1], loss: g[2] })), pairs = [];
      singles.forEach((a, i) => singles.slice(i).forEach(b => { if (Math.sign(a.m) === Math.sign(b.m)) pairs.push({ n: `${a.n} + ${b.n}`, m: a.m + b.m, loss: a.loss + b.loss }); }));
      const all = [...singles, ...pairs].sort((a, b) => Math.abs(a.m - need) - Math.abs(b.m - need)).slice(0, 3);
      const res = m => Math.round(1e6 / (1e6 / src + m));
      box.innerHTML = kres([['Shift needed', (need > 0 ? '+' : '') + Math.round(need) + ' mired', need > 0 ? 'warmer, use CTO' : 'cooler, use CTB'], ...all.map((g, i) => [i ? 'Or' : 'Best gel', g.n, `reads ${res(g.m)} K, costs ${g.loss.toFixed(1)} stops`])]) + `<p class="hint" style="margin-top:10px">Green spike from fluorescent or cheap LED: add minus green (magenta) to your lights, or plus green to match them. A quarter step is usually enough.</p>`;
    }
    if (o.sub === 'power') {
      const v = kn(o.volt) || 230, w = FIXT.reduce((a, [, ww], i) => a + ww * kn(o['q' + i]), 0), amps = w / v, kva = w / 1000 / 0.8, gen = GEN_SIZES.find(g => g >= kva * 1.25) || '125+', circ = Math.ceil(amps / (16 * 0.8)) || 0;
      box.innerHTML = kres([['Total load', w.toLocaleString() + ' W', ''], ['Current', amps.toFixed(1) + ' A', `at ${v} V`], ['16 A circuits', circ, 'loaded to 80% each, keep the heavy lights apart', circ > 2], ['Generator', w ? gen + ' kVA' : '—', `load is ${kva.toFixed(1)} kVA, sized with 25% spare`], ['Diesel', (w / 1000 * 0.3).toFixed(1) + ' L/hour', 'rough figure at this load'], ['Over a 12 hour day', (w / 1000 * 0.3 * 12).toFixed(0) + ' L', '']]);
    }
    if (o.sub === 'battery') {
      const w = kn(o.bWatts) || 1, wh = kn(o.bWh), c = kn(o.bCount), h = kn(o.bHours), each = wh * 0.85 / w, total = each * c, need = Math.ceil(h / each);
      box.innerHTML = kres([['One battery lasts', each >= 1 ? each.toFixed(1) + ' h' : Math.round(each * 60) + ' min', 'at 85% usable'], ['All of them', total.toFixed(1) + ' h', `${c} batteries`], ['For the day you need', need + ' batteries', h + ' hours with no charging', need > c], ['Or charge', need > c ? Math.ceil((need - c)) + ' swaps' : 'none', 'charge as you go']]);
    }
  },
};

/* =================== LENS & FRAMING =================== */
const SHOT_H = [['0.12', 'Extreme close up (eyes)'], ['0.3', 'Close up (face)'], ['0.45', 'Medium close up'], ['0.7', 'Medium shot (waist up)'], ['1.2', 'Medium long (knees up)'], ['2', 'Full shot (head to toe)'], ['4', 'Wide shot'], ['10', 'Very wide']];
TOOLS.lens = {
  html() {
    const o = KO('lens'), s = o.sub, sens = k => ksel(k, k === 'sB' ? 'Compare with sensor' : 'Sensor', o[k], SENSORS.map((x, i) => [i, x[0]])); let b = '';
    if (s === 'equiv') b = `<div class="grid2">${sens('sA')}${kf('focal', 'Focal length (mm)', o.focal)}${kf('N', 'Stop', o.N)}${sens('sB')}</div>`;
    if (s === 'framing') b = `<div class="grid2">${sens('sA')}${ksel('size', 'Shot size', o.size, SHOT_H)}${kf('dist', 'Camera to actor (m)', o.dist)}${kf('focal', 'Or the lens you have (mm)', o.focal)}</div>`;
    if (s === 'aspect') b = `<div class="grid2">${kf('resW', 'Recording width (px)', o.resW)}${kf('resH', 'Recording height (px)', o.resH)}${ksel('asp', 'Deliver as', o.asp, [['2.39', '2.39:1 scope'], ['2', '2:1'], ['1.85', '1.85:1 flat'], ['1.78', '16:9'], ['1.66', '1.66:1'], ['1.33', '4:3'], ['1', '1:1 square'], ['0.8', '4:5 portrait'], ['0.5625', '9:16 vertical']])}</div>`;
    if (s === 'ana') b = `<div class="grid2">${ksel('squeeze', 'Anamorphic squeeze', o.squeeze, [['1.33', '1.33×'], ['1.5', '1.5×'], ['1.6', '1.6×'], ['1.8', '1.8×'], ['2', '2×']])}${ksel('sensAsp', 'Sensor area used', o.sensAsp, [['1.33', '4:3 (open gate 4:3)'], ['1.5', '3:2 (open gate)'], ['1.78', '16:9'], ['1.9', '17:9 DCI']])}${kf('resW', 'Recording width (px)', o.resW)}${kf('resH', 'Recording height (px)', o.resH)}</div>`;
    return `${kseg(s, [['equiv', 'Equivalent lens'], ['framing', 'Lens for a shot'], ['aspect', 'Aspect crop'], ['ana', 'Anamorphic']])}<div class="card">${b}<div class="m-out" id="kOut"></div></div>`;
  },
  init() { kitBind('lens', o => this.out(o)); },
  out(o) {
    const box = $('#kOut'); if (!box) return; const A_ = SENSORS[+o.sA] || SENSORS[0], B_ = SENSORS[+o.sB] || SENSORS[0], diag = s => Math.hypot(s[1], s[2]), ff = Math.hypot(36, 24);
    if (o.sub === 'equiv') {
      const f = kn(o.focal), cA = ff / diag(A_), cB = ff / diag(B_), fB = f * cA / cB, N = kn(o.N);
      box.innerHTML = kres([['Crop factor', cA.toFixed(2) + '×', 'against full frame'], ['Full frame look', Math.round(f * cA) + ' mm', `f/${(N * cA).toFixed(1)} for the same depth`], ['On the other sensor', Math.round(fB) + ' mm', `f/${(N * cA / cB).toFixed(1)} for the same depth`], ['Horizontal view', (2 * Math.atan(A_[1] / 2 / f) * 180 / Math.PI).toFixed(1) + '°', '']]);
    }
    if (o.sub === 'framing') {
      const h = kn(o.size) || 0.7, d = kn(o.dist) || 1, need = A_[2] * d / h, f = kn(o.focal), dNeed = f ? f * h / A_[2] : 0;
      box.innerHTML = kres([['Lens for this framing', Math.round(need) + ' mm', `at ${d} m on ${A_[0].replace(/\s[\d.×]+$/, '')}`], ['With your lens', f ? dNeed.toFixed(1) + ' m away' : '—', f ? `stand here with a ${f} mm` : ''], ['Frame height', h + ' m', 'what fits top to bottom'], ['Frame width', (h * A_[1] / A_[2]).toFixed(2) + ' m', '']]);
    }
    if (o.sub === 'aspect') {
      const W = kn(o.resW), H = kn(o.resH), a = kn(o.asp), src = W / H; let cw = W, ch = H;
      if (a > src) ch = Math.round(W / a / 2) * 2; else cw = Math.round(H * a / 2) * 2;
      box.innerHTML = kres([['Active picture', `${cw} × ${ch}`, `${o.asp}:1 inside ${W} × ${H}`], [a > src ? 'Bars top and bottom' : 'Bars left and right', a > src ? ((H - ch) / 2) + ' px each' : ((W - cw) / 2) + ' px each', ''], ['Sensor used', Math.round(cw * ch / (W * H) * 100) + '%', 'the rest is cropped'], ['Frame lines', a > src ? `${((H - ch) / 2 / H * 100).toFixed(1)}% from top` : `${((W - cw) / 2 / W * 100).toFixed(1)}% from side`, 'set these in the monitor']]);
    }
    if (o.sub === 'ana') {
      const sq = kn(o.squeeze), sa = kn(o.sensAsp), out = sa * sq, W = kn(o.resW), H = kn(o.resH), dW = Math.round(H * out / 2) * 2;
      box.innerHTML = kres([['Desqueezed aspect', out.toFixed(2) + ':1', out > 2.5 ? 'wider than scope, crop the sides' : out < 2.2 ? 'narrower than scope' : 'close to scope'], ['Desqueezed size', `${dW} × ${H}`, 'stretch the width in post'], ['For 2.39 delivery', out > 2.39 ? `crop to ${Math.round(H * 2.39)} wide` : `crop to ${Math.round(dW / 2.39)} tall`, ''], ['Monitor', `de-squeeze ${sq}×`, 'turn it on in the monitor or the camera']]);
    }
  },
};

/* =================== TIMECODE & RUNTIME =================== */
const FPS_L = [['23.976', '23.976'], ['24', '24'], ['25', '25'], ['29.97', '29.97 non-drop'], ['29.97df', '29.97 drop frame'], ['30', '30'], ['48', '48'], ['50', '50'], ['59.94', '59.94'], ['60', '60']];
const fpsInfo = f => { const df = /df$/.test(f), v = parseFloat(f); return { df, v, nom: Math.round(v) }; };
function tc2f(tc, f) { const { df, nom } = fpsInfo(f), p = String(tc).split(/[:;.]/).map(x => parseInt(x, 10) || 0); while (p.length < 4) p.unshift(0); const [h, m, s, fr] = p; let t = ((h * 3600 + m * 60 + s) * nom) + fr; if (df) { const D = Math.round(nom / 15), tm = h * 60 + m; t -= D * (tm - Math.floor(tm / 10)); } return t; }
function f2tc(t, f) { const { df, nom } = fpsInfo(f), neg = t < 0; t = Math.abs(Math.round(t)); if (df) { const D = Math.round(nom / 15), per10 = nom * 600 - D * 9, perMin = nom * 60 - D, d = Math.floor(t / per10), m = t % per10; t += D * 9 * d + (m > D ? D * Math.floor((m - D) / perMin) : 0); } const fr = t % nom, s = Math.floor(t / nom) % 60, mi = Math.floor(t / nom / 60) % 60, h = Math.floor(t / nom / 3600); return `${neg ? '−' : ''}${pad(h)}:${pad(mi)}:${pad(s)}${df ? ';' : ':'}${pad(fr)}`; }
const durTxt = sec => sec >= 3600 ? `${Math.floor(sec / 3600)} h ${Math.round(sec % 3600 / 60)} min` : sec >= 60 ? `${Math.floor(sec / 60)} min ${Math.round(sec % 60)} s` : sec.toFixed(1) + ' s';
TOOLS.frames = {
  html() {
    const o = KO('frames'), s = o.sub; let b = '';
    if (s === 'tc') b = `<div class="grid2">${ksel('fps', 'Frame rate', o.fps, FPS_L)}${kf('a', 'Timecode', o.a, false)}${ksel('op', 'Do', o.op, [['+', 'Add'], ['-', 'Subtract']])}${kf('b', 'Timecode or duration', o.b, false)}${kf('fr', 'Frames to timecode', o.fr)}</div>`;
    if (s === 'runtime') b = `<div class="grid2">${kf('pages', 'Pages (leave empty to use your script)', o.pages, false, 'placeholder="e.g. 92 3/8"')}${kf('mpp', 'Minutes per page', o.mpp)}</div><p class="hint">One page is about a minute. Dialogue-heavy pages run faster, action and silence run longer. Compare with your cut and set your own figure.</p>`;
    if (s === 'slowmo') b = `<div class="grid2">${kf('shootFps', 'Shoot at (fps)', o.shootFps)}${kf('playFps', 'Timeline (fps)', o.playFps)}${kf('real', 'Action lasts (seconds)', o.real)}</div>`;
    if (s === 'ratio') b = `<div class="grid2">${kf('run', 'Final runtime (minutes)', o.run)}${kf('ratio', 'Shooting ratio (x:1)', o.ratio)}${kf('mbps', 'Data rate (Mb/s)', o.mbps)}</div><p class="hint">Shorts often run 8:1 to 15:1, features 20:1 or more, documentary far more.</p>`;
    if (s === 'setups') b = `<div class="grid2">${kf('hours', 'Shooting hours in the day', o.hours)}${kf('setup', 'Minutes per setup', o.setup)}${kf('lunch', 'Lunch (minutes)', o.lunch)}${kf('moves', 'Company moves', o.moves)}</div><p class="hint">A setup is a new camera position or lighting change. 30 to 45 minutes each is normal for a small crew.</p>`;
    return `${kseg(s, [['tc', 'Timecode'], ['runtime', 'Script runtime'], ['slowmo', 'Slow motion'], ['ratio', 'Footage & ratio'], ['setups', 'Setups per day']])}<div class="card">${b}<div class="m-out" id="kOut"></div></div>`;
  },
  init() { kitBind('frames', o => this.out(o)); },
  out(o) {
    const box = $('#kOut'); if (!box) return;
    if (o.sub === 'tc') {
      const fa = tc2f(o.a, o.fps), fb = tc2f(o.b, o.fps), r = o.op === '-' ? fa - fb : fa + fb, v = fpsInfo(o.fps).v;
      box.innerHTML = kres([['Result', f2tc(r, o.fps), `${r.toLocaleString()} frames`], ['Real time', durTxt(Math.abs(r) / v), ''], ['Frames to timecode', f2tc(kn(o.fr), o.fps), `${kn(o.fr)} frames at ${o.fps.replace('df', ' DF')}`], ['Difference', f2tc(Math.abs(fa - fb), o.fps), 'between the two']]);
    }
    if (o.sub === 'runtime') {
      const scr = S.scenes.reduce((a, s) => a + eighths(s.pages), 0), p = String(o.pages).trim() ? eighths(o.pages) / 8 : scr / 8, min = p * (kn(o.mpp) || 1);
      box.innerHTML = kres([['Pages', fmtPages(Math.round(p * 8)) || '0', String(o.pages).trim() ? 'as typed' : `from your ${plural(S.scenes.length, 'scene')}`], ['Screen time', durTxt(min * 60), `at ${o.mpp} min a page`], ['Category', min <= 40 ? 'Short film' : min < 70 ? 'Mid-length' : 'Feature', min <= 40 ? '40 min or less for most festivals' : ''], ['Shoot days', `${Math.ceil(p / 5)} to ${Math.ceil(p / 3)}`, '3 to 5 pages a day']]);
    }
    if (o.sub === 'slowmo') {
      const sf = kn(o.shootFps) || 1, pf = kn(o.playFps) || 1, r = kn(o.real), screen = r * sf / pf;
      box.innerHTML = kres([['Plays for', durTxt(screen), `from ${r} s of action`], ['Speed', Math.round(pf / sf * 100) + '%', `${(sf / pf).toFixed(1)}× slower`], ['Frames recorded', Math.round(r * sf).toLocaleString(), ''], ['Shutter at 180°', '1/' + Math.round(sf * 2), 'needs more light: ' + Math.log2(sf / pf).toFixed(1) + ' stops more than normal', sf / pf > 2]]);
    }
    if (o.sub === 'ratio') {
      const foot = kn(o.run) * kn(o.ratio), gb = foot * 60 * kn(o.mbps) / 8 / 1000;
      box.innerHTML = kres([['Footage to shoot', durTxt(foot * 60), `${o.ratio}:1 for ${o.run} min`], ['Storage', gb >= 1000 ? (gb / 1000).toFixed(2) + ' TB' : Math.round(gb) + ' GB', 'one copy'], ['With 3 copies', (gb * 3 / 1000).toFixed(2) + ' TB', 'camera card, shuttle, backup'], ['Logging time', durTxt(foot * 60 * 1.5), 'to watch and log once']]);
    }
    if (o.sub === 'setups') {
      const mins = kn(o.hours) * 60 - kn(o.lunch) - kn(o.moves) * 60, n = Math.max(0, Math.floor(mins / (kn(o.setup) || 1)));
      const d = typeof curCallDay === 'function' && S.days.length ? (S.days.find(x => x.date >= isoDay(0)) || S.days[0]) : null, planned = d ? d.sceneIds.flatMap(id => sceneShots(id)).length : 0;
      box.innerHTML = kres([['Setups that fit', n, `${Math.round(mins / 60 * 10) / 10} h of real shooting`], ['Planned next day', d ? planned + ' shots' : '—', d ? dayLabel(d) : 'no shoot days yet', d && planned > n], ['Per setup', o.setup + ' min', 'light, rehearse, shoot, reset'], ['If you are behind', planned > n ? `cut or combine ${planned - n}` : 'on track', planned > n ? 'merge shots into one setup' : '']]);
    }
  },
};

/* =================== RATES & GST =================== */
TOOLS.money = {
  html() {
    const o = KO('money'), s = o.sub; let b = '';
    if (s === 'gst') b = `<div class="grid2">${kf('amt', 'Amount', o.amt)}${ksel('rate', 'GST rate', o.rate, [[5, '5%'], [12, '12%'], [18, '18% (most film services)'], [28, '28%']])}${ksel('mode', 'The amount is', o.mode, [['add', 'Before GST, add it'], ['remove', 'Including GST, take it out']])}</div>`;
    if (s === 'ot') b = `<div class="grid2">${kf('day', 'Day rate', o.day)}${kf('std', 'Standard day (hours)', o.std)}${kf('worked', 'Hours worked', o.worked)}${kf('ot', 'Overtime multiplier', o.ot)}${kf('night', 'Night premium (%)', o.night)}</div>`;
    if (s === 'rental') b = `<div class="grid2">${kf('rent', 'Day rate of the kit', o.rent)}${kf('rdays', 'Days you need it', o.rdays)}</div><p class="hint">Rental houses often charge a week as 3 or 4 day rates. Ask before you book day by day.</p>`;
    if (s === 'top') b = `<div class="grid2">${kf('sub2', 'Budget before extras', o.sub2)}${kf('cont', 'Contingency (%)', o.cont)}${kf('ins', 'Insurance (%)', o.ins)}${kf('fee', 'Production fee (%)', o.fee)}</div>`;
    return `${kseg(s, [['gst', 'GST'], ['ot', 'Overtime pay'], ['rental', 'Rental deals'], ['top', 'Budget top line']])}<div class="card">${b}<div class="m-out" id="kOut"></div></div>`;
  },
  init() { kitBind('money', o => this.out(o)); },
  out(o) {
    const box = $('#kOut'); if (!box) return;
    if (o.sub === 'gst') {
      const a = kn(o.amt), r = kn(o.rate) / 100, base = o.mode === 'add' ? a : a / (1 + r), g = base * r;
      box.innerHTML = kres([['Before GST', money(base)], ['GST ' + o.rate + '%', money(g), `CGST ${money(g / 2)} + SGST ${money(g / 2)} in state, or IGST across states`], ['Total', money(base + g)]]);
    }
    if (o.sub === 'ot') {
      const d = kn(o.day), std = kn(o.std) || 12, w = kn(o.worked), hr = d / std, ot = Math.max(0, w - std), otPay = ot * hr * (kn(o.ot) || 1.5), night = (d + otPay) * kn(o.night) / 100;
      box.innerHTML = kres([['Hourly', money(hr), `${money(d)} over ${std} h`], ['Overtime', ot + ' h', `at ${o.ot}×`, ot > 2], ['Overtime pay', money(otPay)], ['Night premium', money(night)], ['Pay for the day', money(d + otPay + night), '']]);
    }
    if (o.sub === 'rental') {
      const r = kn(o.rent), d = kn(o.rdays), daily = r * d, w3 = Math.ceil(d / 7) * 3 * r, w4 = Math.ceil(d / 7) * 4 * r, best = Math.min(daily, w3);
      box.innerHTML = kres([['Day by day', money(daily), `${d} days`], ['3-day week', money(w3), `${Math.ceil(d / 7)} week${d > 7 ? 's' : ''}`], ['4-day week', money(w4), ''], ['Saving', money(daily - best), daily > best ? 'ask for the weekly rate' : 'day rate is cheaper', daily > best]]);
    }
    if (o.sub === 'top') {
      const s = kn(o.sub2), c = s * kn(o.cont) / 100, i = s * kn(o.ins) / 100, f = (s + c) * kn(o.fee) / 100;
      box.innerHTML = kres([['Budget', money(s)], ['Contingency', money(c), o.cont + '%'], ['Insurance', money(i), o.ins + '%'], ['Production fee', money(f), o.fee + '% on budget and contingency'], ['Grand total', money(s + c + i + f), '']]);
    }
  },
};

/* =================== TELEPROMPTER =================== */
const TP = { raf: 0, run: false, y: 0, last: 0 };
const tpO = () => (S.opts.kit && S.opts.kit.prompter) || KIT_DEF.prompter;
function tpStop() { cancelAnimationFrame(TP.raf); TP.run = false; }
function tpScenes() { const out = []; let cur = null; (S.sp ? S.sp.blocks : []).forEach(b => { if (b.t === 'scene') { cur = { id: b.id, h: plain(b.x), lines: [] }; out.push(cur); } else if (cur) cur.lines.push(b); }); return out; }
function tpText(o) {
  if (!o.src) return esc(o.text || '').replace(/\n/g, '<br>');
  const sc = tpScenes().find(x => x.id === o.src); if (!sc) return '';
  return `<p class="tp-h">${esc(sc.h.toUpperCase())}</p>` + sc.lines.map(b => { const t = esc(plain(b.x)); if (!t) return ''; if (b.t === 'character') return `<p class="tp-c">${t.toUpperCase()}</p>`; if (b.t === 'parenthetical') return `<p class="tp-p">${t}</p>`; if (b.t === 'dialogue') return `<p class="tp-d">${t}</p>`; return `<p class="tp-a">${t}</p>`; }).join('');
}
TOOLS.prompter = {
  html() {
    const o = KO('prompter'), sc = tpScenes();
    return `<div class="card"><div class="grid2">${ksel('src', 'What to read', o.src, [['', 'My own text'], ...sc.map((s, i) => [s.id, s.h.slice(0, 60) || 'Scene ' + (i + 1)])])}<div class="mf"><label>Speed</label><input type="range" min="5" max="160" data-kv="speed" value="${o.speed}" data-ro="ok"></div><div class="mf"><label>Text size</label><input type="range" min="22" max="96" data-kv="size" value="${o.size}" data-ro="ok"></div></div>
      ${o.src ? '' : `<div class="mf"><label>Text</label><textarea data-kv="text" rows="4" data-ro="ok">${esc(o.text)}</textarea></div>`}
      <div class="tp-bar"><button class="btn plain press" data-act="tp-go" id="tpGo">${icon('right')}Start</button><button class="btn ghost press" data-act="tp-reset">${icon('undo')}Back to top</button><button class="btn ghost press ${o.mirror ? 'on' : ''}" data-act="tp-mirror">Mirror for glass</button><button class="btn ghost press" data-act="tp-full">${icon('open')}Full screen</button></div></div>
      <div class="tp" id="tp" data-act="tp-go"><div class="tp-mark"></div><div class="tp-t" id="tpT" style="font-size:${o.size}px;${o.mirror ? 'transform:scaleX(-1)' : ''}">${tpText(o)}</div></div>`;
  },
  init() {
    TP.y = 0; tpStop();
    kitBind('prompter', o => { const t = $('#tpT'); if (!t) return; t.style.fontSize = o.size + 'px'; if (document.activeElement && document.activeElement.dataset.kv === 'text') t.innerHTML = tpText(o); });
    $$('#toolBody select[data-kv="src"]').forEach(el => el.addEventListener('change', () => { TP.y = 0; render(); }));
  },
};
function tpTick(t) {
  const el = $('#tpT'), box = $('#tp'); if (!el || !box) return tpStop();
  const dt = TP.last ? (t - TP.last) / 1000 : 0; TP.last = t; TP.y += dt * kn(tpO().speed);
  const max = el.scrollHeight - box.clientHeight * 0.35; if (TP.y > max) { TP.y = max; tpStop(); tpBtn(); return; }
  el.style.transform = `translateY(${-TP.y}px)${tpO().mirror ? ' scaleX(-1)' : ''}`; TP.raf = requestAnimationFrame(tpTick);
}
const tpBtn = () => { const b = $('#tpGo'); if (b) b.innerHTML = TP.run ? `${icon('x')}Pause` : `${icon('right')}${TP.y ? 'Carry on' : 'Start'}`; };
A['tp-go'] = () => { if (TP.run) tpStop(); else { TP.run = true; TP.last = 0; TP.raf = requestAnimationFrame(tpTick); } tpBtn(); return false; };
A['tp-reset'] = () => { tpStop(); TP.y = 0; const el = $('#tpT'); if (el) el.style.transform = KO('prompter').mirror ? 'scaleX(-1)' : ''; tpBtn(); return false; };
A['tp-mirror'] = () => { const o = KO('prompter'); o.mirror = !o.mirror; S.opts.kit.prompter = o; };
A['tp-full'] = () => { const el = $('#tp'); (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); return false; };

/* =================== SOUND METER =================== */
const SND = { stream: null, ctx: null, an: null, raf: 0, peak: -90, peakAt: 0, clips: 0, tone: null, room: 0 };
function sndStop() { cancelAnimationFrame(SND.raf); if (SND.stream) SND.stream.getTracks().forEach(t => t.stop()); SND.stream = null; if (SND.tone) { try { SND.tone.stop(); } catch {} SND.tone = null; } if (SND.ctx) { SND.ctx.close().catch(() => {}); SND.ctx = null; } SND.room = 0; }
TOOLS.sound = {
  html() {
    return `<div class="card"><p class="hint">Reads the phone or laptop microphone in dBFS (0 is the loudest it can record). Use it to check a room, find the quiet spot, time room tone and send a reference tone. It is not a calibrated SPL meter.</p>
      <div class="snd"><div class="snd-m"><div class="snd-f" id="sndF"></div><div class="snd-pk" id="sndP"></div>${[-60, -40, -30, -20, -12, -6, 0].map(d => `<i style="left:${(d + 60) / 60 * 100}%"><span>${d}</span></i>`).join('')}</div>
      <div class="m-res" style="margin-top:12px"><div><span class="sl">Level</span><b id="sndL">—</b><span class="hint">average</span></div><div><span class="sl">Peak</span><b id="sndK">—</b><span class="hint">held 2 s</span></div><div><span class="sl">Room</span><b id="sndR" class="sm">—</b><span class="hint" id="sndRh"></span></div><div class="" id="sndCw"><span class="sl">Clipping</span><b id="sndC">0</b><span class="hint">times it hit the top</span></div></div></div>
      <div class="tp-bar"><button class="btn plain press" data-act="snd-start" id="sndGo">${icon('megaphone')}Start listening</button><button class="btn ghost press" data-act="snd-room" id="sndRoom">${icon('clock')}Record 30 s room tone</button><button class="btn ghost press" data-act="snd-tone" id="sndTone">Play 1 kHz tone</button></div></div>`;
  },
  init() { if (SND.stream) sndLoop(); },
};
function sndLoop() {
  const buf = new Float32Array(SND.an.fftSize);
  const tick = () => {
    if (!SND.an || !$('#sndF')) return; SND.an.getFloatTimeDomainData(buf);
    let sum = 0, pk = 0; for (const v of buf) { sum += v * v; const a = Math.abs(v); if (a > pk) pk = a; }
    const rms = 20 * Math.log10(Math.sqrt(sum / buf.length) || 1e-9), pdb = 20 * Math.log10(pk || 1e-9), now = performance.now();
    if (pdb > SND.peak || now - SND.peakAt > 2000) { SND.peak = pdb; SND.peakAt = now; } if (pk >= 0.99) { SND.clips++; }
    const pct = d => Math.max(0, Math.min(100, (d + 60) / 60 * 100));
    $('#sndF').style.width = pct(rms) + '%'; $('#sndF').className = 'snd-f ' + (rms > -6 ? 'hot' : rms > -18 ? 'warm' : '');
    $('#sndP').style.left = pct(SND.peak) + '%'; $('#sndL').textContent = Math.max(-90, rms).toFixed(0) + ' dB'; $('#sndK').textContent = Math.max(-90, SND.peak).toFixed(0) + ' dB'; $('#sndC').textContent = SND.clips; $('#sndCw').className = SND.clips ? 'warn' : '';
    $('#sndR').textContent = rms < -55 ? 'Very quiet' : rms < -45 ? 'Quiet, good' : rms < -35 ? 'Some noise' : 'Noisy, find another spot';
    if (SND.room) { const left = Math.ceil((SND.room - Date.now()) / 1000); if (left <= 0) { SND.room = 0; beep(880, 300, .4); toast('Room tone done'); $('#sndRh').textContent = 'done'; } else $('#sndRh').textContent = `room tone, ${left} s left. Nobody move.`; }
    SND.raf = requestAnimationFrame(tick);
  };
  tick();
}
A['snd-start'] = async b => {
  if (SND.stream) { sndStop(); b.innerHTML = `${icon('megaphone')}Start listening`; return false; }
  try { SND.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { toast('Microphone not allowed'); return false; }
  SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); SND.an = SND.ctx.createAnalyser(); SND.an.fftSize = 2048; SND.ctx.createMediaStreamSource(SND.stream).connect(SND.an); SND.clips = 0;
  b.innerHTML = `${icon('x')}Stop`; sndLoop(); return false;
};
A['snd-room'] = () => { if (!SND.stream) { toast('Start listening first'); return false; } beep(880, 300, .4); SND.room = Date.now() + 30000; toast('Room tone: 30 seconds, quiet please'); return false; };
A['snd-tone'] = b => {
  if (SND.tone) { try { SND.tone.stop(); } catch {} SND.tone = null; b.textContent = 'Play 1 kHz tone'; return false; }
  const ctx = SND.ctx || (SND.ctx = new (window.AudioContext || window.webkitAudioContext)()), o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 1000; g.gain.value = 0.1; o.connect(g).connect(ctx.destination); o.start(); SND.tone = o; b.textContent = 'Stop tone (−20 dBFS)'; return false;
};

/* =================== CREW CALL MESSAGE =================== */
function callText(o) {
  const d = S.days.find(x => x.id === o.day) || S.days.find(x => x.date >= isoDay(0)) || S.days[0]; if (!d) return '';
  const st = dayStats(d), loc = S.locations.find(l => l.id === d.locationId) || st.sc.map(s => S.locations.find(l => l.id === s.locationId)).find(Boolean), ll = loc && locLatLng(loc);
  let sun = null; if (ll && d.date) { try { sun = sunDay(d.date, ll.lat, ll.lng, loc.tz); } catch {} }
  const cast = castOfDay(d), pages = d.sceneIds.map(sceneById).filter(Boolean).reduce((a, s) => a + eighths(s.pages), 0);
  const L = [`${(S.meta.title || 'Our film').toUpperCase()}`, `Day ${S.days.indexOf(d) + 1} of ${S.days.length}${d.date ? ' · ' + fmtDate(d.date, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}`, '',
    `Crew call: ${d.call || 'TBC'}${d.shootCall ? `  ·  Shooting call: ${d.shootCall}` : ''}`, `Wrap (estimated): ${d.wrapAt || d.wrap || 'TBC'}`, '',
    `Location: ${loc ? loc.name : 'TBC'}${loc && loc.address && !/^https?:/.test(loc.address) ? ', ' + loc.address : ''}`, loc && mapsUrl(loc) ? `Map: ${mapsUrl(loc)}` : '', loc && loc.parking ? `Parking: ${loc.parking}` : '', '',
    `Scenes: ${d.sceneIds.map(sceneById).filter(Boolean).map(s => s.no).join(', ') || 'TBC'} (${fmtPages(pages) || 0} pages)`, cast.length ? `Cast: ${cast.map(c => c.character).join(', ')}` : '',
    sun ? `Sunrise ${fmtT(sun.rise, sun.off)}  ·  Sunset ${fmtT(sun.set, sun.off)}  ·  Golden hour from ${fmtT(sun.goldStart, sun.off)}` : '',
    o.extra ? '' : '', o.extra || '', '', o.reply ? 'Please reply "confirmed" once you have read this.' : ''];
  return L.filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i > 0)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
TOOLS.calltext = {
  html() {
    const o = KO('calltext');
    if (!S.days.length) return `<div class="card">${empty('No shoot days yet', 'Add shoot days on the Schedule and this writes the call message for the group chat.', btn('Open schedule', 'go', 'data-to="schedule"', 'cal'))}</div>`;
    return `<div class="card"><div class="grid2">${ksel('day', 'Shoot day', o.day, [['', 'Next shoot day'], ...S.days.map(d => [d.id, dayLabel(d)])])}<label class="fe-elig" style="align-self:end"><input type="checkbox" data-kv="reply" ${o.reply ? 'checked' : ''} data-ro="ok"><span>Ask people to confirm</span></label></div>
      <div class="mf"><label>Anything else (bring, wear, notes)</label><textarea data-kv="extra" rows="2" data-ro="ok" placeholder="Bring warm layers. Rain cover for the camera. Lunch on location.">${esc(o.extra)}</textarea></div>
      <div class="mf"><label>Message (edit before you send)</label><textarea id="ctOut" rows="14" class="ct-out" data-ro="ok"></textarea></div>
      <div class="tp-bar"><button class="btn plain press" data-act="kit-copy" data-from="#ctOut">${icon('paste')}Copy</button><button class="btn ghost press" data-act="ct-share">${icon('open')}Share</button><a class="btn ghost press" id="ctWa" target="_blank" rel="noopener">WhatsApp</a></div></div>`;
  },
  init() { kitBind('calltext', o => { const t = $('#ctOut'); if (!t) return; t.value = callText(o); const w = $('#ctWa'); if (w) w.href = 'https://wa.me/?text=' + encodeURIComponent(t.value); }); $('#ctOut') && $('#ctOut').addEventListener('input', e => { const w = $('#ctWa'); if (w) w.href = 'https://wa.me/?text=' + encodeURIComponent(e.target.value); }); },
};
A['ct-share'] = () => { const t = ($('#ctOut') || {}).value || ''; if (navigator.share) navigator.share({ text: t }).catch(() => {}); else navigator.clipboard.writeText(t).then(() => toast('Copied, paste it in the group')); return false; };

/* =================== DEPARTMENT CHECKLISTS =================== */
const CHECKS = {
  camera: ['Camera', ['Sensor clean, lens mount checked', 'Batteries charged and labelled', 'Cards formatted in camera, numbered', 'Lens set cleaned, caps on', 'Back focus and flange checked', 'Timecode jammed with sound', 'Project settings: fps, shutter, ISO, codec, LUT', 'Monitors and wireless video paired', 'Tripod, head, plate and quick release', 'Matte box, filters, ND set', 'Rain cover and sun shade', 'Camera report sheets ready']],
  sound: ['Sound', ['Recorder batteries and spare AAs', 'Timecode synced to camera', 'Lavs and windjammers, tape and Rycote stickies', 'Boom pole, cable or wireless checked', 'Sample rate and bit depth set (48 kHz, 24 bit)', 'Track names and scene/take metadata', 'Headphones and IFB for director', 'Room tone recorded at each location', 'Wild lines list', 'Sound report started']],
  light: ['Lighting & grip', ['Power plan and distro checked', 'Generator fuel and spare', 'Cable runs taped and safe', 'Stands bagged, sandbags placed', 'Gels, diffusion, blackwrap', 'C-stands, flags, frames, clamps', 'Ladders and safety chains', 'Gloves and fire extinguisher', 'Spare bulbs and fuses', 'Dimmers and DMX app tested']],
  art: ['Art & props', ['Hero props on set, duplicates ready', 'Continuity photos of the set', 'Picture vehicles parked', 'Brand names covered', 'Set dressing list ticked', 'Breakaways and safety props checked', 'Cleaning and touch-up kit', 'Props returned to the truck at wrap']],
  costume: ['Costume, hair & make-up', ['Change plot for today', 'Continuity photos from last time', 'Doubles and spares for stunts and rain', 'Steamer, iron, lint roller', 'Make-up kit cleaned, skin tests done', 'Blood, sweat, dirt effects', 'Touch-up kit on set', 'Actors comfortable: warm layers, umbrellas']],
  dit: ['Data (DIT)', ['Two copies before a card is wiped', 'Checksums verified', 'Drive names and folder structure', 'Card log updated', 'LUTs applied for dailies', 'Proxies exported for edit', 'Drives stored apart overnight', 'Report sent to production']],
  ad: ['Assistant director', ['Call sheet sent and confirmed', 'Safety meeting at call', 'Walkies charged, channels agreed', 'Background briefed', 'Rehearsal, then lock up the set', 'Track shots against the schedule', 'Meal break on time', 'Next day call announced at wrap', 'Production report filled in']],
  location: ['Leaving a location', ['Rubbish collected and taken away', 'Tape and marks removed from floors and walls', 'Furniture back where it was (use the photos)', 'Nothing left behind: check every room', 'Owner walked through and happy', 'Keys returned', 'Neighbours thanked']],
  safety: ['Safety', ['First aid kit and a trained person', 'Nearest hospital known by everyone', 'Fire extinguishers placed', 'Water, sun and rain cover', 'Vehicles and roads controlled', 'Height, water and stunt work briefed', 'Emergency contacts on the call sheet', 'Nobody works more than 14 hours without a break']],
};
TOOLS.checks = {
  html() {
    const o = KO('checks'), k = CHECKS[o.dept] ? o.dept : 'camera', [name, items] = CHECKS[k], mine = (o.mine[k] || []), all = [...items, ...mine], done = o.done[k] || {}, n = all.filter(t => done[t]).length;
    return `<div class="fchips">${Object.entries(CHECKS).map(([kk, [l, it]]) => { const dd = o.done[kk] || {}, c = [...it, ...(o.mine[kk] || [])].filter(t => dd[t]).length; return `<button class="fchip press ${kk === k ? 'on' : ''}" data-act="chk-dept" data-v="${kk}">${l}${c ? ` <b>${c}</b>` : ''}</button>`; }).join('')}</div>
      <div class="card"><div class="card-head"><span class="ttl">${name}</span><span class="hint">${n} of ${all.length} done</span></div><div class="chk-bar"><i style="width:${all.length ? n / all.length * 100 : 0}%"></i></div>
      ${all.map(t => `<label class="chk ${done[t] ? 'on' : ''}"><input type="checkbox" data-act="chk-tick" data-t="${esc(t)}" ${done[t] ? 'checked' : ''}><span>${esc(t)}</span>${mine.includes(t) ? `<button class="ib sm press" data-act="chk-rm" data-t="${esc(t)}" title="Remove">${icon('x')}</button>` : ''}</label>`).join('')}
      <form class="chk-add" data-form="chk-add"><input class="field" name="t" placeholder="Add your own item" autocomplete="off"><button class="btn ghost press">${icon('plus')}Add</button></form>
      <div class="tp-bar"><button class="btn ghost press" data-act="chk-reset">${icon('undo')}Start fresh for the next day</button></div></div>`;
  },
};
const chkO = () => KO('checks');
A['chk-dept'] = b => { const o = chkO(); o.dept = b.dataset.v; S.opts.kit.checks = o; };
A['chk-tick'] = b => { const o = chkO(), k = o.dept, d = o.done[k] = o.done[k] || {}; d[b.dataset.t] = !d[b.dataset.t]; S.opts.kit.checks = o; };
A['chk-reset'] = () => { const o = chkO(); o.done[o.dept] = {}; S.opts.kit.checks = o; toast('Checklist cleared'); };
A['chk-rm'] = b => { const o = chkO(); o.mine[o.dept] = (o.mine[o.dept] || []).filter(t => t !== b.dataset.t); S.opts.kit.checks = o; };
FORMS['chk-add'] = f => { const t = f.t.value.trim(); if (!t) return false; const o = chkO(); (o.mine[o.dept] = o.mine[o.dept] || []).push(t); S.opts.kit.checks = o; };

/* =================== COLOUR PALETTE =================== */
TOOLS.palette = {
  html() {
    return `<div class="card"><p class="hint">Pull the main colours out of any frame: a reference still, a location photo, a costume. Tap a colour to copy its code for the art department, the colourist or the poster.</p>
      <div class="tp-bar"><button class="btn plain press" data-act="pal-pick">${icon('upload')}Choose an image</button>${S.refs && S.refs.length ? `<button class="btn ghost press" data-act="pal-mb">${icon('layers')}From the moodboard</button>` : ''}</div>
      <div class="pal" id="pal"><div class="pal-img" id="palImg"></div><div class="pal-sw" id="palSw"><p class="hint">No image yet.</p></div></div></div>`;
  },
};
function palRun(blob) {
  const u = URL.createObjectURL(blob), im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas'), k = 80 / Math.max(im.width, im.height); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data, px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2]]);
    let cs = Array.from({ length: 6 }, (_, i) => px[Math.floor((i + 0.5) * px.length / 6)] || [0, 0, 0]);
    for (let it = 0; it < 10; it++) { const sum = cs.map(() => [0, 0, 0, 0]); px.forEach(p => { let bi = 0, bd = 1e9; cs.forEach((q, j) => { const dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (dd < bd) { bd = dd; bi = j; } }); const s = sum[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }); cs = sum.map((s, j) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3], s[3]] : [...cs[j].slice(0, 3), 0]); }
    cs.sort((a, b) => (b[3] || 0) - (a[3] || 0));
    const hex = c2 => '#' + c2.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase(), tot = cs.reduce((a, q) => a + (q[3] || 0), 0) || 1;
    const warm = q => q[0] > q[2] + 12 ? 'warm' : q[2] > q[0] + 12 ? 'cool' : 'neutral';
    $('#palImg').innerHTML = `<img src="${u}" alt="">`;
    $('#palSw').innerHTML = `<div class="pal-strip">${cs.map(q => `<i style="background:${hex(q)};flex:${Math.max(4, (q[3] || 0) / tot * 100)}"></i>`).join('')}</div>` + cs.map(q => `<button class="pal-c press" data-act="kit-copy" data-text="${hex(q)}"><i style="background:${hex(q)}"></i><b>${hex(q)}</b><span>rgb ${q.slice(0, 3).map(Math.round).join(', ')} · ${warm(q)} · ${Math.round((q[3] || 0) / tot * 100)}%</span></button>`).join('') + `<button class="btn ghost press" data-act="kit-copy" data-text="${cs.map(hex).join(' ')}">${icon('paste')}Copy all</button>`;
  };
  im.src = u;
}
A['pal-pick'] = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => i.files[0] && palRun(i.files[0]); i.click(); return false; };
A['pal-mb'] = () => { openDlg(`<h3>Pick a moodboard image</h3><div class="rf-grid pick">${S.refs.map(r => `<button class="press" data-act="pal-mbp" data-key="${r.photo}"><img data-img="${r.photo}" alt=""></button>`).join('')}</div><div class="dlg-foot"><span></span><button class="btn plain press" data-act="close-dlg">Cancel</button></div>`, { wide: true }); hydrateImgs($('#dlg')); return false; };
A['pal-mbp'] = async b => { const bl = await idb.get(b.dataset.key); closeDlg(); if (bl) palRun(bl); return false; };
RO_OK && RO_OK.add && RO_OK.add('pal-mbp');

/* =================== SET GLOSSARY =================== */
const GLOSS = [
  ['Abby Singer', 'The second-to-last shot of the day.'], ['Martini', 'The last shot of the day.'], ['Back to one', 'Everyone go back to your first position for another take.'], ['Checking the gate', 'Making sure the lens or sensor is clean before moving on.'], ['Moving on', 'The shot is done, we go to the next setup.'], ['Reset', 'Put everything back for another take.'], ['Rolling', 'Camera and sound are recording.'], ['Speed', 'Sound is recording at the right speed.'], ['Mark it', 'Clap the slate now.'], ['Tail slate', 'Slate held upside down at the end of the take.'], ['Second sticks', 'The clap missed, clap again.'], ['MOS', 'Shot without sound.'], ['Hold the roll', 'Wait, do not start yet.'], ['Cut', 'Stop the take.'], ['Print it', 'A good take, mark it as a keeper.'], ['Check the gate', 'See Checking the gate.'], ['Picture up', 'Get ready, we are about to shoot.'], ['Lock it up', 'Nobody walks through, quiet on set.'], ['Flying in', 'Bringing something to set right now.'], ['Points', 'Watch out, something sharp or heavy is coming through.'], ['Striking', 'Turning on a light, or taking down a set.'], ['Hot points', 'Same as Points.'], ['Eyes', 'Look away, a bright light is turning on.'], ['Talent', 'The actors.'], ['First team', 'The real actors.'], ['Second team', 'Stand-ins used while lighting.'], ['Background', 'Extras.'], ['Blocking', 'Working out where actors and camera move.'], ['Coverage', 'All the angles shot for a scene.'], ['Master', 'A wide shot of the whole scene.'], ['Insert', 'A close shot of a detail, like a hand or a phone.'], ['Cutaway', 'A shot away from the main action used in the edit.'], ['Plate', 'Background footage for visual effects.'], ['Pick-up', 'Shooting only part of a take again.'], ['Wild line', 'Dialogue recorded on its own without picture.'], ['Room tone', 'Silence recorded in the location for the edit.'], ['Walla', 'Background crowd murmur.'], ['Golden hour', 'Soft warm light just after sunrise and before sunset.'], ['Blue hour', 'Deep blue light just before sunrise and after sunset.'], ['Magic hour', 'Golden and blue hour together.'], ['Day for night', 'Shooting in daylight and grading it to look like night.'], ['Practical', 'A light that is seen in the shot, like a lamp.'], ['Key light', 'The main light on the subject.'], ['Fill', 'Light that softens the shadows from the key.'], ['Back light', 'Light from behind that separates the subject.'], ['Negative fill', 'Black flags that take light away.'], ['Bounce', 'Light reflected off a white surface.'], ['Flag', 'A black panel that blocks light.'], ['Scrim', 'A net that cuts light without changing its quality.'], ['Diffusion', 'Material that makes light softer.'], ['C-stand', 'The all-purpose metal stand on every set.'], ['Apple box', 'Wooden box in full, half, quarter and pancake sizes.'], ['Sandbag', 'Weight to keep stands safe. Always one on each stand.'], ['Gaffer', 'Head of the lighting department.'], ['Best boy', 'The gaffer or key grip\'s second in command.'], ['Grip', 'Crew who rig and move camera support and shape light.'], ['Dolly', 'A wheeled platform the camera moves on.'], ['Slider', 'A short rail for small camera moves.'], ['Gimbal', 'A stabiliser that keeps the camera level by hand.'], ['Focus puller', '1st AC, keeps the shot sharp.'], ['Clapper loader', '2nd AC, slates and handles cards.'], ['DIT', 'Digital imaging technician, copies and checks the footage.'], ['Boom op', 'Holds the microphone on the pole.'], ['Lav', 'A small microphone hidden on an actor.'], ['Continuity', 'Keeping details the same between takes and shots.'], ['Call sheet', 'The plan for one shoot day sent to everyone.'], ['DPR', 'Daily production report: what was shot and when.'], ['Day out of days', 'Chart of which actor works on which day.'], ['Stripboard', 'The schedule as coloured strips, one per scene.'], ['Eighths', 'Script pages are counted in eighths of a page.'], ['Company move', 'The whole unit moves to a new location.'], ['Turnaround', 'Rest time between wrap and the next call.'], ['Wrap', 'The shoot day, or the whole shoot, is over.'], ['Dailies', 'Footage from the day, watched to check it.'], ['Crossing the line', 'Breaking the 180 degree rule so screen direction flips.'], ['Dutch angle', 'A tilted camera.'], ['Rack focus', 'Moving focus from one subject to another during the shot.'], ['Shutter angle', 'How long each frame is exposed. 180 degrees is normal motion blur.'], ['ND', 'Neutral density filter, cuts light without changing colour.'], ['LUT', 'A look applied to the image on the monitor or in the grade.'], ['Log', 'A flat recording that keeps more detail for grading.'], ['Timecode', 'Hours:minutes:seconds:frames stamped on every frame.'], ['Jam sync', 'Setting the same timecode on camera and sound.'], ['Slate', 'The clapperboard with scene, shot and take.'], ['Frame line', 'Marks on the monitor showing the delivered crop.'],
];
TOOLS.glossary = {
  html() { return `<div class="card"><div class="fe-search" style="margin-bottom:12px">${icon('search')}<input id="glQ" placeholder="Search ${GLOSS.length} words heard on set" autocomplete="off" data-ro="ok"></div><div class="gl" id="gl">${GLOSS.slice().sort((a, b) => a[0].localeCompare(b[0])).map(([t, d]) => `<div class="gl-i"><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('')}</div></div>`; },
  init() { const q = $('#glQ'); q && q.addEventListener('input', () => { const v = q.value.trim().toLowerCase(); $$('#gl .gl-i').forEach(el => { el.hidden = v && !el.innerText.toLowerCase().includes(v); }); }); },
};
