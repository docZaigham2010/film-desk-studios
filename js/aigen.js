'use strict';
/* ============ Generate inside the app: connect your own AI keys (Higgsfield, fal.ai, Replicate, Luma, Runway) and make shots ============ */
// Keys stay on this device (localStorage fd.ai.keys). They are never part of the project, team sync or the account backup.
// Each call goes through the fd-gen relay, which needs you to be logged in and only talks to these providers.
const AIKEY = 'fd.ai.keys';
const AIP = {
  higgsfield: { name: 'Higgsfield', two: true, get: 'https://console.higgsfield.ai', line: 'Seedance, Kling, Hailuo and Soul. Key ID and secret from the Higgsfield console.' },
  fal: { name: 'fal.ai', get: 'https://fal.ai/dashboard/keys', line: 'Veo 3, Kling, Flux and hundreds more on one key.' },
  replicate: { name: 'Replicate', get: 'https://replicate.com/account/api-tokens', line: 'Any public model on Replicate, by its owner/name.' },
  luma: { name: 'Luma', get: 'https://lumalabs.ai/api/keys', line: 'Ray 2 video and Photon images.' },
  runway: { name: 'Runway', get: 'https://dev.runwayml.com/', line: 'Gen-4 Turbo, starting from a picture.' },
};
const arOf = a => ({ '2.39:1': '21:9', '4:5': '3:4' }[a] || a || '16:9');
const AIM = [
  { p: 'higgsfield', m: 'bytedance/seedance-2.0/text-to-video', label: 'Seedance 2.0 · text to video', durs: [5, 10], input: o => ({ prompt: o.prompt, resolution: '720p', duration: o.dur, aspect_ratio: arOf(o.aspect), generate_audio: !!o.audio }) },
  { p: 'higgsfield', m: 'kling-video/v2.5-turbo/pro/text-to-video', label: 'Kling 2.5 Turbo Pro · text to video', durs: [5, 10], input: o => ({ prompt: o.prompt, duration: o.dur, ...(o.neg ? { negative_prompt: o.neg } : {}) }) },
  { p: 'higgsfield', m: 'kling-video/v2.5-turbo/pro/image-to-video', label: 'Kling 2.5 Turbo Pro · picture to video', img: true, durs: [5, 10], input: o => ({ prompt: o.prompt, image_url: o.img, duration: o.dur, ...(o.neg ? { negative_prompt: o.neg } : {}) }) },
  { p: 'higgsfield', m: 'minimax/hailuo-2.3/standard/text-to-video', label: 'Hailuo 2.3 · text to video', durs: [6, 10], input: o => ({ prompt: o.prompt, duration: o.dur }) },
  { p: 'higgsfield', m: 'minimax/hailuo-2.3/standard/image-to-video', label: 'Hailuo 2.3 · picture to video', img: true, durs: [6, 10], input: o => ({ prompt: o.prompt, image_url: o.img, duration: o.dur }) },
  { p: 'higgsfield', m: 'higgsfield-ai/soul/standard', label: 'Soul · still frame', kind: 'image', input: o => ({ prompt: o.prompt, aspect_ratio: arOf(o.aspect) }) },
  { p: 'fal', m: 'fal-ai/veo3', label: 'Veo 3 · text to video', durs: [8], input: o => ({ prompt: o.prompt, aspect_ratio: arOf(o.aspect) === '9:16' ? '9:16' : '16:9', duration: '8s', ...(o.neg ? { negative_prompt: o.neg } : {}) }) },
  { p: 'fal', m: 'fal-ai/kling-video/v2.1/master/text-to-video', label: 'Kling 2.1 Master · text to video', durs: [5, 10], input: o => ({ prompt: o.prompt, duration: String(o.dur), aspect_ratio: ['16:9', '9:16', '1:1'].includes(arOf(o.aspect)) ? arOf(o.aspect) : '16:9', ...(o.neg ? { negative_prompt: o.neg } : {}) }) },
  { p: 'fal', m: 'fal-ai/kling-video/v2.1/master/image-to-video', label: 'Kling 2.1 Master · picture to video', img: true, durs: [5, 10], input: o => ({ prompt: o.prompt, image_url: o.img, duration: String(o.dur) }) },
  { p: 'fal', m: 'fal-ai/flux/dev', label: 'Flux dev · still frame', kind: 'image', input: o => ({ prompt: o.prompt, image_size: arOf(o.aspect) === '9:16' ? 'portrait_16_9' : arOf(o.aspect) === '1:1' ? 'square_hd' : 'landscape_16_9' }) },
  { p: 'replicate', m: 'minimax/video-01', label: 'Minimax Video-01', durs: [6], imgOpt: true, input: o => ({ prompt: o.prompt, ...(o.img ? { first_frame_image: o.img } : {}) }) },
  { p: 'replicate', m: 'black-forest-labs/flux-schnell', label: 'Flux Schnell · still frame', kind: 'image', input: o => ({ prompt: o.prompt, aspect_ratio: arOf(o.aspect) }) },
  { p: 'luma', m: 'ray-2', label: 'Ray 2 · video', durs: [5, 9], imgOpt: true, input: o => ({ prompt: o.prompt, aspect_ratio: arOf(o.aspect), duration: o.dur + 's', resolution: '720p', ...(o.img ? { keyframes: { frame0: { type: 'image', url: o.img } } } : {}) }) },
  { p: 'luma', m: 'photon-1', label: 'Photon · still frame', kind: 'image', input: o => ({ prompt: o.prompt, aspect_ratio: arOf(o.aspect) }) },
  { p: 'runway', m: 'gen4_turbo', label: 'Gen-4 Turbo · picture to video', img: true, durs: [5, 10], input: o => ({ promptImage: o.img, promptText: o.prompt.slice(0, 1000), ratio: arOf(o.aspect) === '9:16' ? '720:1280' : '1280:720', duration: o.dur }) },
];
const aiKeys = () => { try { return JSON.parse(localStorage.getItem(AIKEY) || '{}') || {}; } catch { return {}; } };
const aiSetKey = (p, k) => { const o = aiKeys(); if (k) o[p] = k; else delete o[p]; localStorage.setItem(AIKEY, JSON.stringify(o)); };
const aiOn = () => Object.keys(AIP).filter(p => aiKeys()[p]);
const aiMask = k => k ? '•••• ' + String(k).slice(-4) : '';
const aiModelsOn = () => AIM.filter(m => aiKeys()[m.p]);
const httpsUrl = u => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : '';

async function aiCall(provider, body) {
  const key = aiKeys()[provider]; if (!key) throw new Error('Connect ' + AIP[provider].name + ' first');
  const t = await token(); if (!t) throw new Error('Log in again to generate');
  const r = await fetch(`${SB_URL}/functions/v1/fd-gen`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', 'x-provider-key': key }, body: JSON.stringify({ provider, ...body }) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error('Your login has expired. Log out and log in again, then try once more.');
  if (!r.ok) throw new Error(j.error || j.message || ('Could not generate (' + r.status + ')'));
  return j;
}

/* ---------- connect panel + results (the Generate tab) ---------- */
const AIG_ST = { queued: 'Waiting in line', running: 'Making it', done: 'Ready', failed: 'Did not work' };
function aiMakeHtml() {
  const K = aiKeys(), on = aiOn();
  const jobs = S.aiGens.filter(g => g.job).slice().reverse();
  const live = jobs.filter(g => ['queued', 'running'].includes(g.job.state)).length;
  const conn = `<section class="card"><div class="card-head"><span class="ttl">Connect AI</span><span class="hint">Your keys stay on this device. Generations are charged to your own account with each service.</span></div>
    <div class="aic-g">${Object.entries(AIP).map(([p, d]) => `<div class="aic ${K[p] ? 'on' : ''}">
      <div class="aic-h"><b>${d.name}</b>${K[p] ? `<span class="aic-ok">${icon('check')}Connected</span>` : ''}</div><p>${d.line}</p>
      ${K[p] ? `<div class="aic-k"><code>${esc(aiMask(K[p]))}</code><button class="btn ghost press" data-act="aik-del" data-p="${p}">Remove</button></div>`
        : `<form class="aic-f" data-form="aik-save" data-p="${p}" data-ro="ok">${d.two ? `<input class="field" name="kid" placeholder="Key ID" autocomplete="off" spellcheck="false" required><input class="field" name="ksec" type="password" placeholder="Key secret" autocomplete="off" required>` : `<input class="field" name="key" type="password" placeholder="API key" autocomplete="off" spellcheck="false" required>`}
          <div class="aic-b"><button class="btn press">Connect</button><a class="link" href="${d.get}" target="_blank" rel="noopener noreferrer">Get a key ${icon('open')}</a></div></form>`}</div>`).join('')}</div></section>`;
  const list = jobs.length ? `<section class="card"><div class="card-head"><span class="ttl">Made in the app</span><span class="hint">${live ? `${live} still making` : 'Files on the provider expire. Download the ones you keep.'}</span></div>
    <div class="aiv-g">${jobs.map(g => {
      const x = S.shots.find(s => s.id === g.shotId), st = g.job.state, m = AIM.find(a => a.p === g.provider && a.m === g.model), u = httpsUrl(g.url);
      const media = st === 'done' && u ? (g.kind === 'image' ? `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<video src="${esc(u)}" controls playsinline preload="metadata"></video>`)
        : `<div class="aiv-ph ${esc(st)}">${st === 'failed' ? icon('close') : '<span class="aiv-spin"></span>'}<span>${esc(AIG_ST[st] || st)}</span></div>`;
      return `<div class="aiv ${g.kept ? 'kept' : ''}" data-c="aiGens" data-id="${g.id}">${media}
        <div class="aiv-b"><b>${x ? esc(shotLab(x)) : 'Free generation'}</b><span>${esc(AIP[g.provider] ? AIP[g.provider].name : g.provider)} · ${esc(m ? m.label : g.model)}</span>
        ${st === 'failed' && g.job.error ? `<span class="aiv-err">${esc(g.job.error)}</span>` : ''}
        <div class="aiv-a">${st === 'done' && u ? `<button class="btn ghost press ${g.kept ? 'on' : ''}" data-act="aiv-keep" data-id="${g.id}">${icon('check')}${g.kept ? 'Picked' : 'Pick'}</button><a class="btn ghost press" href="${esc(u)}" target="_blank" rel="noopener noreferrer" download>${icon('download')}Open</a>` : ''}
          ${st === 'failed' ? `<button class="btn ghost press" data-act="aig-again" data-id="${g.id}">${icon('spark')}Try again</button>` : ''}
          <button class="ib sm danger press" data-act="aiv-del" data-id="${g.id}" title="Remove">${icon('trash')}</button></div></div></div>`;
    }).join('')}</div></section>` : '';
  const start = on.length ? `<section class="card aig-free"><div class="card-head"><span class="ttl">Make something now</span></div><p class="hint">Pick a shot to use its prompt, or write one here.</p>
    <div class="acc-btns"><button class="btn press" data-act="aig-open">${icon('spark')}New generation <span class="dot">${icon('right')}</span></button></div></section>` : '';
  return conn + start + list;
}
FORMS['aik-save'] = f => {
  const p = f.dataset.p, d = Object.fromEntries(new FormData(f));
  const k = AIP[p].two ? `${(d.kid || '').trim()}:${(d.ksec || '').trim()}` : (d.key || '').trim();
  if (k.length < 8 || /\s/.test(k) || (AIP[p].two && !/^[^:]+:[^:]+$/.test(k))) { toast('That key does not look right'); return false; }
  aiSetKey(p, k); toast(AIP[p].name + ' connected on this device');
};
A['aik-del'] = b => { if (!confirm('Remove the ' + AIP[b.dataset.p].name + ' key from this device?')) return false; aiSetKey(b.dataset.p, ''); };
A['aiv-keep'] = b => { const g = rec('aiGens', b.dataset.id); g.kept = !g.kept; if (g.kept) { const x = S.shots.find(s => s.id === g.shotId); if (x) { x.aiPick = httpsUrl(g.url); x.aiPickKind = g.kind; } } };
A['aiv-del'] = b => { const i = S.aiGens.findIndex(g => g.id === b.dataset.id); if (i > -1) S.aiGens.splice(i, 1); };
['aik-del', 'aiv-keep', 'aiv-del', 'aig-open', 'aig-again'].forEach(a => RO_OK.add(a));

/* ---------- generate dialog ---------- */
function aiDlg(shotId, from) {
  const ms = aiModelsOn();
  if (!ms.length) { S.opts.aiTab = 'make'; go('ai'); toast('Connect an AI service first'); return; }
  const x = shotId ? S.shots.find(s => s.id === shotId) : null;
  const st = { shotId: x ? x.id : '', mi: Math.max(0, ms.findIndex(m => from && m.p === from.provider && m.m === from.model)), prompt: (from && from.prompt) || (x && (x.aiPrompt || (typeof aiBuild === 'function' ? aiBuild(x) : ''))) || '', img: (from && from.img) || '', dur: 0, aspect: S.meta.ai_aspect || '16:9', audio: false, busy: false, err: '' };
  const draw = () => {
    const m = ms[st.mi] || ms[0], durs = m.durs || [];
    if (!durs.includes(st.dur)) st.dur = durs[0] || 0;
    openDlg(`<h3>${x ? 'Generate ' + esc(shotLab(x)) : 'New generation'}</h3><div class="sub">Sent with your ${esc(AIP[m.p].name)} key and charged to your ${esc(AIP[m.p].name)} account.</div>
      <form data-form="aig-go" class="aig-f">
        ${S.shots.length ? `<label><span class="fl">Shot</span><select class="sel field" name="shot" id="aigShot"><option value="">No shot, just this prompt</option>${S.shots.map(s => `<option value="${s.id}" ${s.id === st.shotId ? 'selected' : ''}>${esc(shotLab(s))}</option>`).join('')}</select></label>` : ''}
        <label><span class="fl">Model</span><select class="sel field" name="mi" id="aigModel">${ms.map((a, i) => `<option value="${i}" ${i === st.mi ? 'selected' : ''}>${esc(AIP[a.p].name)} · ${esc(a.label)}</option>`).join('')}</select></label>
        <label><span class="fl">Prompt</span><textarea class="field" name="prompt" rows="5" maxlength="4000" required placeholder="What happens in the shot">${esc(st.prompt)}</textarea></label>
        ${m.img || m.imgOpt ? `<label><span class="fl">Start picture link ${m.img ? '(needed)' : '(optional)'}</span><input class="field" name="img" type="url" inputmode="url" placeholder="https://… a JPG or PNG anyone can open" value="${esc(st.img)}" ${m.img ? 'required' : ''}></label>` : ''}
        <div class="aig-row">${durs.length > 1 ? `<label><span class="fl">Length</span><select class="sel field" name="dur">${durs.map(d => `<option value="${d}" ${d === st.dur ? 'selected' : ''}>${d} seconds</option>`).join('')}</select></label>` : durs.length ? `<label><span class="fl">Length</span><input class="field" value="${durs[0]} seconds" disabled></label>` : ''}
          <label><span class="fl">Frame</span><select class="sel field" name="aspect">${['16:9', '9:16', '1:1', '4:5', '2.39:1'].map(a => `<option ${a === st.aspect ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
          ${m.m.includes('seedance') ? `<label class="ck-l aig-ck"><input type="checkbox" name="audio" ${st.audio ? 'checked' : ''}><span>With sound</span></label>` : ''}</div>
        ${st.err ? `<div class="aig-err">${icon('close')}<span>${esc(st.err)}</span></div>` : ''}
        <button class="btn press aig-go" ${st.busy ? 'disabled' : ''}>${st.busy ? '<span class="aiv-spin sm"></span>Sending' : `${icon('spark')}Generate`}</button>
      </form>`, { rerender: draw });
    const keep = () => { const f = $('#dlg .aig-f'); if (!f) return; const d = new FormData(f); st.prompt = d.get('prompt') || ''; st.img = d.get('img') || st.img; st.aspect = d.get('aspect') || st.aspect; if (d.get('dur')) st.dur = +d.get('dur'); st.audio = !!d.get('audio'); };
    const sm = $('#aigModel'); if (sm) sm.onchange = () => { keep(); st.mi = +sm.value; draw(); };
    const ss = $('#aigShot'); if (ss) ss.onchange = () => { keep(); st.shotId = ss.value; const s2 = S.shots.find(s => s.id === ss.value); if (s2) st.prompt = s2.aiPrompt || (typeof aiBuild === 'function' ? aiBuild(s2) : st.prompt); draw(); };
  };
  FORMS['aig-go'] = f => {
    const d = new FormData(f), m = ms[+d.get('mi')] || ms[0];
    const o = { prompt: String(d.get('prompt') || '').trim(), img: String(d.get('img') || '').trim(), dur: +d.get('dur') || (m.durs || [0])[0], aspect: d.get('aspect') || '16:9', audio: !!d.get('audio'), neg: S.meta.ai_neg || '' };
    st.prompt = o.prompt; st.img = o.img; st.aspect = o.aspect; st.dur = o.dur; st.audio = o.audio; st.shotId = d.get('shot') || '';
    if (!o.prompt) { st.err = 'Write a prompt first'; draw(); return false; }
    if (m.img && !httpsUrl(o.img)) { st.err = 'This model starts from a picture. Paste a https link to a JPG or PNG.'; draw(); return false; }
    if (o.img && !httpsUrl(o.img)) { st.err = 'The picture link must start with https://'; draw(); return false; }
    st.busy = true; st.err = ''; draw();
    aiCall(m.p, { op: 'submit', model: m.m, input: m.input(o) }).then(j => {
      const sid = st.shotId;
      S.aiGens.push({ id: uid(), shotId: sid, modelId: '', n: '1', date: isoDay(0), note: '', kept: false, provider: m.p, model: m.m, prompt: o.prompt, img: o.img, kind: m.kind || 'video', url: '', job: { id: String(j.id), state: j.state || 'queued', at: Date.now() } });
      const x2 = S.shots.find(s => s.id === sid); if (x2 && !x2.aiPrompt) x2.aiPrompt = o.prompt;
      save(true); renderDlg = null; closeDlg(); S.opts.aiTab = 'make'; if (route === 'ai') render(); else go('ai');
      toast('Sent. It shows up here when it is ready.'); aiPollSoon(4000);
    }).catch(e => { st.busy = false; st.err = e.message; draw(); });
    return false;
  };
  draw();
}
A['aig-open'] = b => { aiDlg(b.dataset.id || ''); return false; };
A['aig-again'] = b => { const g = S.aiGens.find(x => x.id === b.dataset.id); if (g) aiDlg(g.shotId, g); return false; };

/* ---------- polling: checks running jobs while the app is open ---------- */
let aiPollT = 0, aiPolling = false;
const aiPollSoon = ms => { clearTimeout(aiPollT); aiPollT = setTimeout(aiPoll, ms); };
async function aiPoll() {
  if (aiPolling) return; aiPolling = true;
  let changed = false;
  const live = S.aiGens.filter(g => g.job && ['queued', 'running'].includes(g.job.state));
  for (const g of live) {
    if (!aiKeys()[g.provider]) continue;
    if (Date.now() - (g.job.at || 0) > 6 * 3600e3) { g.job.state = 'failed'; g.job.error = 'Took too long. Check it on the provider site.'; changed = true; continue; }
    try {
      const j = await aiCall(g.provider, { op: 'status', model: g.model, id: g.job.id });
      const u = httpsUrl(j.url);
      if (j.state !== g.job.state || (u && u !== g.url)) { g.job.state = j.state; g.job.error = j.error || ''; if (u) { g.url = u; g.kind = j.kind === 'image' ? 'image' : 'video'; } changed = true; if (j.state === 'done') toast('A generation is ready'); }
    } catch (e) { if (/key|credits/i.test(e.message)) { g.job.state = 'failed'; g.job.error = e.message; changed = true; } }
  }
  aiPolling = false;
  if (changed) { save(true); if (route === 'ai' && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('#view input, #view textarea')) && !($('#dlg') && $('#dlg').open)) render(); }
  if (S.aiGens.some(g => g.job && ['queued', 'running'].includes(g.job.state))) aiPollSoon(document.visibilityState === 'visible' ? 7000 : 30000);
}
setTimeout(() => { if (S && S.aiGens && S.aiGens.some(g => g.job && ['queued', 'running'].includes(g.job.state))) aiPoll(); }, 2500);
