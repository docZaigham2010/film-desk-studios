'use strict';
/* ============ Walkie-talkie: push to talk by department over Supabase Realtime broadcast ============ */
/* Audio: mic -> 16 kHz mono -> mu-law bytes -> base64, sent about 5 times a second. Nothing is stored on a server. */
const WK = { ws: null, room: '', joined: false, ref: 1, hb: 0, sid: uid(), ctx: null, mic: null, proc: null, src: null, talking: false, seq: 0, buf: [], play: {}, online: {}, log: [], talkers: {}, retry: 0, wantOn: false };
const WK_RATE = 16000;
const WK_QUICK = ['Rolling', 'Cut', 'Quiet on set', 'Back to one', 'Reset', 'Moving on', 'Checking the gate', 'Copy that', 'Standing by', 'Going again', 'Lunch, back in 30', 'That\'s a wrap'];
const wkChannels = () => [['all', 'All call'], ...S.depts.filter(d => d.name).map(d => [slug(d.name), d.name])];
const wkMe = () => ({ name: ACCESS.name || (typeof Sync !== 'undefined' && Sync.cfg && Sync.cfg.who) || S.opts.wkName || '', role: ACCESS.role ? ACCESS.role.split('|')[0] : (S.opts.wkRole || '') });
const wkTalkCh = () => S.opts.wkCh || 'all';
const wkListen = () => S.opts.wkListen || wkChannels().map(c => c[0]);
async function sha(s) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function wkRoomName() {
  if (typeof Acct !== 'undefined' && Acct.project) return 'fdw-' + (await sha('proj:' + Acct.project.code + ':' + Acct.project.id)).slice(0, 24);
  if (typeof Sync !== 'undefined' && Sync.on) return 'fdw-' + (await sha(Sync.cfg.code + ':' + Sync.cfg.pass)).slice(0, 24);
  if (S.opts.wkRoom) return 'fdw-' + (await sha('code:' + S.opts.wkRoom.trim().toUpperCase())).slice(0, 24);
  return '';
}
/* ---------- mu-law ---------- */
function muEnc(x) { let s = Math.max(-1, Math.min(1, x)) * 32635, sign = s < 0 ? 0x80 : 0; if (sign) s = -s; s += 132; let e = 7; for (let m = 0x4000; (s & m) === 0 && e > 0; e--, m >>= 1); const mant = (s >> (e + 3)) & 0x0f; return ~(sign | (e << 4) | mant) & 0xff; }
const MU_DEC = new Float32Array(256).map((_, u) => { u = ~u & 0xff; const sign = u & 0x80, e = (u >> 4) & 7, m = u & 0x0f; let s = ((m << 3) + 132) << e; s -= 132; return (sign ? -s : s) / 32768; });
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

/* ---------- connection ---------- */
function wkSend(event, payload) {
  if (!WK.ws || WK.ws.readyState !== 1 || !WK.joined) return false;
  WK.ws.send(JSON.stringify({ topic: 'realtime:' + WK.room, event: 'broadcast', payload: { type: 'broadcast', event, payload }, ref: String(++WK.ref), join_ref: '1' }));
  return true;
}
async function wkConnect() {
  WK.wantOn = true;
  const room = await wkRoomName(); if (!room) { wkPaint(); return; }
  if (WK.ws && WK.room === room && WK.ws.readyState <= 1) return;
  wkClose(true); WK.room = room;
  try { WK.ctx = WK.ctx || new (window.AudioContext || window.webkitAudioContext)(); await WK.ctx.resume(); } catch {}
  const ws = new WebSocket(`${SB_URL.replace('https', 'wss')}/realtime/v1/websocket?apikey=${SB_KEY}&vsn=1.0.0`);
  WK.ws = ws; WK.joined = false; wkPaint();
  ws.onopen = () => {
    ws.send(JSON.stringify({ topic: 'realtime:' + room, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false }, access_token: SB_KEY }, ref: '1', join_ref: '1' }));
    clearInterval(WK.hb); WK.hb = setInterval(() => { if (ws.readyState === 1) { ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++WK.ref) })); wkHello(); } }, 20000);
  };
  ws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.event === 'phx_reply' && m.ref === '1') { WK.joined = m.payload && m.payload.status === 'ok'; WK.retry = 0; wkHello(); wkPaint(); return; }
    if (m.event === 'broadcast' && m.payload) wkOnMsg(m.payload.event, m.payload.payload || {});
  };
  ws.onclose = () => { if (WK.ws !== ws) return; WK.joined = false; clearInterval(WK.hb); wkPaint(); if (WK.wantOn) setTimeout(() => WK.wantOn && wkConnect(), Math.min(15000, 1000 * 2 ** WK.retry++)); };
  ws.onerror = () => {};
}
function wkClose(keepWant) { if (!keepWant) WK.wantOn = false; clearInterval(WK.hb); if (WK.ws) { const w = WK.ws; WK.ws = null; try { w.close(); } catch {} } WK.joined = false; wkTalkStop(); }
function wkHello() { const me = wkMe(); wkSend('hello', { sid: WK.sid, from: me.name || 'Someone', role: me.role, ch: wkTalkCh(), at: Date.now() }); }
function wkLog(x) { WK.log.unshift({ at: Date.now(), ...x }); WK.log = WK.log.slice(0, 80); }

/* ---------- receive ---------- */
function wkOnMsg(ev, p) {
  if (!p || p.sid === WK.sid) return;
  if (ev === 'hello') { const isNew = !WK.online[p.sid]; WK.online[p.sid] = { ...p, seen: Date.now() }; if (isNew && !p.reply) { const me = wkMe(); wkSend('hello', { sid: WK.sid, from: me.name || 'Someone', role: me.role, ch: wkTalkCh(), at: Date.now(), reply: true }); } wkPaintPeople(); return; }
  if (ev === 'bye') { delete WK.online[p.sid]; wkPaintPeople(); return; }
  WK.online[p.sid] = { ...(WK.online[p.sid] || {}), sid: p.sid, from: p.from, role: p.role, seen: Date.now() };
  const hear = p.ch === 'all' || wkListen().includes(p.ch);
  if (ev === 'start') { if (!hear) return; WK.talkers[p.sid] = { from: p.from, role: p.role, ch: p.ch, at: Date.now() }; beepRx(true); wkPaintTalk(); return; }
  if (ev === 'end') { const t = WK.talkers[p.sid]; if (t) { wkLog({ kind: 'voice', from: t.from, role: t.role, ch: t.ch, secs: Math.round((Date.now() - t.at) / 1000) }); delete WK.talkers[p.sid]; beepRx(false); wkPaintTalk(); wkPaintLog(); } return; }
  if (ev === 'audio') { if (!hear || !WK.ctx) return; wkPlay(p.sid, unb64(p.a)); if (!WK.talkers[p.sid]) { WK.talkers[p.sid] = { from: p.from, role: p.role, ch: p.ch, at: Date.now() }; wkPaintTalk(); } return; }
  if (ev === 'text') {
    if (!hear) return;
    wkLog({ kind: 'text', from: p.from, role: p.role, ch: p.ch, text: p.text });
    wkBanner(`${p.from || 'Someone'}: ${p.text}`, p.ch);
    if (S.opts.wkSpeak !== false && 'speechSynthesis' in window) { try { const u = new SpeechSynthesisUtterance(p.text); u.rate = 1.05; speechSynthesis.speak(u); } catch {} }
    beepRx(true); wkPaintLog();
  }
}
function wkPlay(sid, bytes) {
  const ctx = WK.ctx, f = new Float32Array(bytes.length); for (let i = 0; i < bytes.length; i++) f[i] = MU_DEC[bytes[i]];
  const buf = ctx.createBuffer(1, f.length, WK_RATE); buf.copyToChannel(f, 0);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const g = WK.gain || (WK.gain = (() => { const c = ctx.createDynamicsCompressor(); const gn = ctx.createGain(); gn.gain.value = 1.4; c.connect(gn).connect(ctx.destination); return c; })());
  s.connect(g);
  const st = WK.play[sid] || (WK.play[sid] = { t: 0 }); const now = ctx.currentTime;
  if (st.t < now + 0.05 || st.t > now + 1.2) st.t = now + 0.18; // jitter buffer, reset if drifting
  s.start(st.t); st.t += buf.duration;
}
function beepRx(open) { if (!WK.ctx || S.opts.wkChirp === false) return; try { const o = WK.ctx.createOscillator(), g = WK.ctx.createGain(); o.frequency.value = open ? 1400 : 900; g.gain.value = 0.08; o.connect(g).connect(WK.ctx.destination); o.start(); o.stop(WK.ctx.currentTime + 0.06); } catch {} }

/* ---------- talk ---------- */
async function wkTalkStart() {
  if (WK.talking) return;
  if (!WK.joined) { toast('Walkie is not connected yet'); return; }
  try {
    WK.ctx = WK.ctx || new (window.AudioContext || window.webkitAudioContext)(); await WK.ctx.resume();
    if (!WK.mic) WK.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  } catch { toast('Microphone permission is needed to talk'); return; }
  const ctx = WK.ctx, me = wkMe(), ch = wkTalkCh();
  WK.talking = true; WK.buf = []; WK.t0 = Date.now(); beepRx(true);
  wkSend('start', { sid: WK.sid, from: me.name, role: me.role, ch });
  WK.src = ctx.createMediaStreamSource(WK.mic);
  WK.proc = ctx.createScriptProcessor(2048, 1, 1);
  const ratio = ctx.sampleRate / WK_RATE; let pos = 0, carry = new Float32Array(0);
  WK.proc.onaudioprocess = e => {
    if (!WK.talking) return;
    const inp = e.inputBuffer.getChannelData(0), data = new Float32Array(carry.length + inp.length); data.set(carry); data.set(inp, carry.length);
    const outLen = Math.floor((data.length - pos) / ratio), out = new Uint8Array(outLen);
    for (let i = 0; i < outLen; i++) { const a = pos + i * ratio, i0 = Math.floor(a); let s = 0, k = 0; for (let j = i0; j < Math.min(data.length, i0 + Math.ceil(ratio)); j++) { s += data[j]; k++; } out[i] = muEnc(k ? s / k : 0); }
    const used = pos + outLen * ratio, keep = Math.floor(used); carry = data.slice(keep); pos = used - keep;
    WK.buf.push(out);
    const total = WK.buf.reduce((a, b) => a + b.length, 0);
    if (total >= WK_RATE * 0.2) { const all = new Uint8Array(total); let o = 0; WK.buf.forEach(b => { all.set(b, o); o += b.length; }); WK.buf = []; wkSend('audio', { sid: WK.sid, from: me.name, role: me.role, ch, seq: ++WK.seq, a: b64(all) }); }
    const lv = Math.min(1, Math.sqrt(inp.reduce((a, x) => a + x * x, 0) / inp.length) * 6), m = $('#wkLvl'); if (m) m.style.transform = `scale(${1 + lv * 0.35})`;
  };
  const mute = ctx.createGain(); mute.gain.value = 0;
  WK.src.connect(WK.proc); WK.proc.connect(mute).connect(ctx.destination);
  wkPaintTalk();
}
function wkTalkStop() {
  if (!WK.talking) return;
  WK.talking = false;
  try { WK.proc && WK.proc.disconnect(); WK.src && WK.src.disconnect(); } catch {}
  if (WK.buf.length) { const total = WK.buf.reduce((a, b) => a + b.length, 0), all = new Uint8Array(total); let o = 0; WK.buf.forEach(b => { all.set(b, o); o += b.length; }); const me = wkMe(); wkSend('audio', { sid: WK.sid, from: me.name, role: me.role, ch: wkTalkCh(), seq: ++WK.seq, a: b64(all) }); WK.buf = []; }
  const me = wkMe(); wkSend('end', { sid: WK.sid, from: me.name, role: me.role, ch: wkTalkCh() });
  wkLog({ kind: 'voice', from: 'You', ch: wkTalkCh(), secs: Math.round((Date.now() - WK.t0) / 1000) });
  beepRx(false); wkPaintTalk(); wkPaintLog();
  if (S.opts.wkKeepMic !== true && WK.mic) { WK.mic.getTracks().forEach(t => t.stop()); WK.mic = null; }
}

/* ---------- page ---------- */
const chName = k => (wkChannels().find(c => c[0] === k) || [k, k])[1];
V.walkie = {
  title: 'Walkie-talkie', icon: 'megaphone',
  badge: () => WK.joined ? '●' : '',
  render() {
    const me = wkMe(), roomless = !(typeof Acct !== 'undefined' && Acct.project) && !(typeof Sync !== 'undefined' && Sync.on);
    const chans = wkChannels(), talk = wkTalkCh(), listen = wkListen();
    return `${hero('Walkie-talkie', 'Push to talk, by department.', 'Everyone on this film can hear the All call. Departments talk on their own channel. Works on any phone with the app open and internet on.', `<span class="wk-st ${WK.joined ? 'on' : WK.ws ? 'busy' : ''}" id="wkSt"><i></i>${WK.joined ? 'Connected' : WK.ws ? 'Connecting' : 'Off'}</span>`)}
    ${roomless ? `<div class="card" style="padding:16px 20px"><div class="card-head"><span class="ttl">Join a walkie group</span></div><p class="hint" style="margin:0 0 10px">Turn on Team sync (or sign in) and everyone on the film shares the walkie automatically. Or agree one walkie code with the crew and type it here.</p>
      <div class="toolbar"><input class="field" id="wkRoom" placeholder="Walkie code, e.g. SHOOT-DAL" value="${esc(S.opts.wkRoom || '')}" style="max-width:280px" data-ro="ok" autocomplete="off"><button class="btn press" data-act="wk-room" data-ro="ok">Use this code <span class="dot">${icon('check')}</span></button></div></div>` : ''}
    <div class="wk-grid">
      <div class="card wk-main">
        <div class="wk-me"><div class="mf"><label>Your name</label><input id="wkName" value="${esc(me.name)}" placeholder="Name on air" data-ro="ok" ${ACCESS.signedIn ? 'disabled' : ''}></div>
          <div class="mf"><label>Your role</label><input id="wkRole" value="${esc(me.role)}" placeholder="e.g. 1st AC" list="wkRoles" data-ro="ok" ${ACCESS.role ? 'disabled' : ''}><datalist id="wkRoles">${allRoles().map(r => `<option value="${esc(r.name)}">`).join('')}</datalist></div></div>
        <div class="wk-ch-lab">Talk on</div>
        <div class="wk-chs">${chans.map(([k, l]) => `<button class="wk-ch press ${k === talk ? 'on' : ''}" data-act="wk-ch" data-v="${k}" data-ro="ok">${esc(l)}</button>`).join('')}</div>
        <div class="wk-ptt-wrap"><div class="wk-talk" id="wkTalk"></div>
          <button class="wk-ptt press ${WK.talking ? 'on' : ''}" id="wkPTT" data-ro="ok" aria-label="Hold to talk" ${WK.joined ? '' : 'disabled'}><span class="wk-lvl" id="wkLvl"></span>${icon('megaphone')}<b>${WK.joined ? 'Hold to talk' : 'Turn walkie on'}</b><span>${esc(chName(talk))}${WK.joined ? ' · or hold Space' : ''}</span></button>
          <div class="wk-on">${WK.wantOn ? `<button class="btn ghost press" data-act="wk-off" data-ro="ok">${icon('x')}Turn off</button>` : `<button class="btn press" data-act="wk-on" data-ro="ok" ${roomless && !S.opts.wkRoom ? 'disabled' : ''}>Turn walkie on <span class="dot">${icon('megaphone')}</span></button>`}</div></div>
        <div class="wk-ch-lab">Quick calls, sent as text and read out loud</div>
        <div class="wk-quick">${WK_QUICK.map(q => `<button class="fchip press" data-act="wk-quick" data-v="${esc(q)}" data-ro="ok" ${WK.joined ? '' : 'disabled'}>${esc(q)}</button>`).join('')}</div>
        <form class="wk-say" data-form="wk-say" data-ro="ok"><input name="t" placeholder="Type a message to ${esc(chName(talk))}" autocomplete="off" ${WK.joined ? '' : 'disabled'}><button class="ib press" ${WK.joined ? '' : 'disabled'}>${icon('right')}</button></form>
      </div>
      <div class="wk-side">
        <div class="card"><div class="card-head"><span class="ttl">Listening to</span><span class="hint">All call always comes through</span></div>
          ${chans.filter(c => c[0] !== 'all').map(([k, l]) => `<label class="wk-li" data-ro="ok"><span>${esc(l)}</span><input type="checkbox" data-wkl="${k}" ${listen.includes(k) ? 'checked' : ''}></label>`).join('')}
          <label class="wk-li" data-ro="ok"><span>Read text calls out loud</span><input type="checkbox" data-wko="wkSpeak" ${S.opts.wkSpeak !== false ? 'checked' : ''}></label>
          <label class="wk-li" data-ro="ok"><span>Roger beep</span><input type="checkbox" data-wko="wkChirp" ${S.opts.wkChirp !== false ? 'checked' : ''}></label>
        </div>
        <div class="card"><div class="card-head"><span class="ttl">On air now</span><span class="hint" id="wkCount"></span></div><div id="wkPeople"></div></div>
        <div class="card"><div class="card-head"><span class="ttl">Log</span><span class="hint">This device only, not saved</span></div><div id="wkLog"></div></div>
      </div></div>
    <p class="hint" style="margin:0 4px 16px">Keep the screen on while you work: phones stop the microphone and speaker when locked. Use a wired or Bluetooth earpiece on set. Voice is sent live and never recorded.</p>`;
  },
  after() {
    const nm = $('#wkName'), rl = $('#wkRole');
    nm && nm.addEventListener('input', () => { S.opts.wkName = nm.value; save(); });
    rl && rl.addEventListener('input', () => { S.opts.wkRole = rl.value; save(); });
    $$('[data-wkl]').forEach(c => c.addEventListener('change', () => { const l = new Set(wkListen()); c.checked ? l.add(c.dataset.wkl) : l.delete(c.dataset.wkl); S.opts.wkListen = [...l]; save(); }));
    $$('[data-wko]').forEach(c => c.addEventListener('change', () => { S.opts[c.dataset.wko] = c.checked; save(); }));
    const p = $('#wkPTT');
    if (p) {
      p.addEventListener('pointerdown', e => { e.preventDefault(); p.setPointerCapture(e.pointerId); wkTalkStart(); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => p.addEventListener(ev, () => wkTalkStop()));
      p.addEventListener('contextmenu', e => e.preventDefault());
    }
    wkPaintPeople(); wkPaintLog(); wkPaintTalk();
  },
};
A['wk-on'] = () => { wkConnect(); };
A['wk-off'] = () => { wkSend('bye', { sid: WK.sid }); wkClose(); };
A['wk-ch'] = b => { S.opts.wkCh = b.dataset.v; wkHello(); };
A['wk-room'] = () => { const v = $('#wkRoom').value.trim(); if (!v) return false; S.opts.wkRoom = v; save(true); wkConnect(); };
A['wk-quick'] = b => { wkText(b.dataset.v); return false; };
FORMS['wk-say'] = f => { const t = f.t.value.trim(); if (!t) return false; wkText(t); f.t.value = ''; return false; };
function wkText(t) { const me = wkMe(), ch = wkTalkCh(); if (!wkSend('text', { sid: WK.sid, from: me.name, role: me.role, ch, text: t })) { toast('Walkie is not connected'); return; } wkLog({ kind: 'text', from: 'You', ch, text: t }); wkPaintLog(); toast(`Sent to ${chName(ch)}`); }
document.addEventListener('keydown', e => { if (e.code === 'Space' && route === 'walkie' && WK.joined && !e.repeat && !e.target.closest('input,textarea,[contenteditable="true"]')) { e.preventDefault(); wkTalkStart(); } });
document.addEventListener('keyup', e => { if (e.code === 'Space' && WK.talking) wkTalkStop(); });

function wkPaint() {
  const st = $('#wkSt'); if (st) { st.className = `wk-st ${WK.joined ? 'on' : WK.ws ? 'busy' : ''}`; st.innerHTML = `<i></i>${WK.joined ? 'Connected' : WK.ws ? 'Connecting' : 'Off'}`; }
  if (route === 'walkie' && !WK.talking && !$('#dlg').open) { const a = document.activeElement; if (!a || !a.closest('#view input')) render(); }
  wkFab(); navState();
}
function wkPaintTalk() {
  const box = $('#wkTalk'), ts = Object.values(WK.talkers);
  if (box) box.innerHTML = WK.talking ? `<span class="wk-live">${icon('megaphone')} You are on air · ${esc(chName(wkTalkCh()))}</span>` : ts.map(t => `<span class="wk-live rx">${icon('megaphone')} ${esc(t.from || 'Someone')}${t.role ? ' · ' + esc(t.role) : ''} on ${esc(chName(t.ch))}</span>`).join('');
  const p = $('#wkPTT'); if (p) p.classList.toggle('on', WK.talking);
  wkFab();
}
function wkPaintPeople() {
  const box = $('#wkPeople'); if (!box) return;
  const now = Date.now(); Object.keys(WK.online).forEach(k => { if (now - WK.online[k].seen > 50000) delete WK.online[k]; });
  const ps = Object.values(WK.online);
  $('#wkCount').textContent = WK.joined ? plural(ps.length + 1, 'person', 'people') : '';
  box.innerHTML = WK.joined ? `<div class="wk-p"><span class="av">${esc(initials(wkMe().name || 'Me'))}</span><span class="b">You${wkMe().role ? ' · ' + esc(wkMe().role) : ''}</span><span class="hint">${esc(chName(wkTalkCh()))}</span></div>` + ps.map(p => `<div class="wk-p"><span class="av">${esc(initials(p.from || '?'))}</span><span class="b">${esc(p.from || 'Someone')}${p.role ? ' · ' + esc(p.role) : ''}</span><span class="hint">${esc(chName(p.ch || 'all'))}</span></div>`).join('') : '<p class="hint">Turn the walkie on to see who is on air.</p>';
}
function wkPaintLog() {
  const box = $('#wkLog'); if (!box) return;
  box.innerHTML = WK.log.length ? WK.log.slice(0, 30).map(l => `<div class="wk-l"><span class="hint">${new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span class="b"><b>${esc(l.from || 'Someone')}</b> ${l.kind === 'text' ? '“' + esc(l.text) + '”' : `talked ${l.secs || 1}s`}</span><span class="pill">${esc(chName(l.ch))}</span></div>`).join('') : '<p class="hint">Nothing yet.</p>';
}
function wkBanner(text, ch) {
  let b = $('#wkBanner'); if (!b) { b = document.createElement('div'); b.id = 'wkBanner'; document.body.appendChild(b); }
  b.innerHTML = `${icon('megaphone')}<span><b>${esc(chName(ch))}</b> ${esc(text)}</span>`; b.className = 'show';
  clearTimeout(b._t); b._t = setTimeout(() => (b.className = ''), 5000);
}
/* floating talk button on every page while the walkie is on */
function wkFab() {
  let f = $('#wkFab');
  if (!WK.wantOn || route === 'walkie') { if (f) f.remove(); return; }
  if (!f) {
    f = document.createElement('button'); f.id = 'wkFab'; f.className = 'press'; f.setAttribute('aria-label', 'Hold to talk');
    document.body.appendChild(f);
    f.addEventListener('pointerdown', e => { e.preventDefault(); f.setPointerCapture(e.pointerId); wkTalkStart(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => f.addEventListener(ev, () => wkTalkStop()));
    f.addEventListener('contextmenu', e => e.preventDefault());
  }
  const ts = Object.values(WK.talkers);
  f.className = `press ${WK.talking ? 'on' : ''} ${ts.length ? 'rx' : ''} ${WK.joined ? '' : 'off'}`;
  f.innerHTML = `${icon('megaphone')}<span>${WK.talking ? 'On air' : ts.length ? esc(ts[0].from || 'Incoming') : esc(chName(wkTalkCh()))}</span>`;
}
window.addEventListener('hashchange', () => setTimeout(wkFab, 0));
setInterval(() => { if (WK.joined && route === 'walkie') wkPaintPeople(); }, 10000);
window.addEventListener('pagehide', () => { if (WK.joined) wkSend('bye', { sid: WK.sid }); });
