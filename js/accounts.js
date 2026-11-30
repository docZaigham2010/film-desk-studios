'use strict';
/* ============ Accounts: sign in, plans + Razorpay, crew invites with roles, role permissions. Beat sheet. ============ */
/* Role limits are applied on each device (the team copy is shared by passcode). Payments run through the fd-pay function. */

/* ---------- invite link: #join=CODE&role=Role&who=Name ---------- */
const AKEY = KEY + '.access';
const Acc = JSON.parse(localStorage.getItem(AKEY) || 'null') || {}; // {role, who, code, owner, logged}
const storeAcc = () => localStorage.setItem(AKEY, JSON.stringify(Acc));
(() => {
  const h = location.hash; if (!/^#join=/.test(h)) return;
  const q = new URLSearchParams(h.slice(1)), code = (q.get('join') || '').toUpperCase(), role = q.get('role') || '', who = q.get('who') || '';
  if (role && !Acc.owner) { Object.assign(Acc, { role, who, code, logged: false }); storeAcc(); }
  if (who) setTimeout(() => { const f = document.querySelector('#dlg input[name="who"]'); if (f && !f.value) f.value = who; }, 60);
})();

function applyAccess(s) {
  if (Acc.owner || !Acc.role) { ACCESS.admin = true; ACCESS.role = ''; ACCESS.perms = null; return; }
  ACCESS.admin = false; ACCESS.role = Acc.role; ACCESS.name = Acc.who || ACCESS.name;
  const base = rolePerms(Acc.role) || {}, over = (s.rolePerms || {})[Acc.role] || {};
  ACCESS.perms = { ...base, ...over, access: 'view' };
  if (!rolePerms(Acc.role) && !Object.keys(over).length) { ACCESS.admin = true; ACCESS.perms = null; } // full-access roles
}
SEEDS.push(s => { s.members = []; s.rolePerms = {}; s.beats = []; });
PATCHES.push(s => { s.members = s.members || []; s.rolePerms = s.rolePerms || {}; s.beats = s.beats || []; applyAccess(s); });
TYPE.members = 'Team member'; TYPE.beats = 'Beat';
['acc-tab', 'acc-in', 'acc-out', 'acc-owner', 'acc-plan', 'acc-sync', 'acc-copy'].forEach(a => RO_OK.add(a));

/* a crew member who joined from an invite writes themself into the team list once */
setInterval(() => {
  if (Acc.logged || !Acc.role || typeof Sync === 'undefined' || !Sync.on || Sync.cfg.code !== Acc.code) return;
  const who = Sync.cfg.who || Acc.who || 'Crew';
  if (!S.members.some(m => m.who === who && m.role === Acc.role)) S.members.push({ id: uid(), who, role: Acc.role, at: new Date().toISOString() });
  Acc.logged = true; storeAcc(); save(true);
}, 4000);

/* ---------- Supabase Auth (GoTrue REST) ---------- */
const AUTHKEY = 'fd.auth'; // one sign-in for every project
const Auth = {
  s: JSON.parse(localStorage.getItem(AUTHKEY) || 'null'), plan: null, pay: null,
  put(x) { this.s = x; x ? localStorage.setItem(AUTHKEY, JSON.stringify(x)) : localStorage.removeItem(AUTHKEY); },
};
async function authCall(path, body, token) {
  const r = await fetch(`${SB_URL}/auth/v1/${path}`, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'Could not sign in');
  return j;
}
const keepSession = j => Auth.put({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, email: j.user && j.user.email, id: j.user && j.user.id });
async function token() {
  if (!Auth.s) return null;
  if (Date.now() < Auth.s.expires_at - 60e3) return Auth.s.access_token;
  try { keepSession(await authCall('token?grant_type=refresh_token', { refresh_token: Auth.s.refresh_token })); return Auth.s.access_token; }
  catch { Auth.put(null); return null; }
}
async function payCall(body) {
  const t = await token();
  const r = await fetch(`${SB_URL}/functions/v1/fd-pay`, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json', Authorization: `Bearer ${t || SB_KEY}` }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'failed'); return j;
}
async function loadPlan() {
  ACCESS.signedIn = !!Auth.s; ACCESS.email = Auth.s ? Auth.s.email : '';
  payCall({ action: 'status' }).then(j => { Auth.pay = j; if (route === 'access') render(); }).catch(() => { Auth.pay = { configured: false }; });
  const t = await token(); if (!t) { Auth.plan = null; return; }
  const r = await fetch(`${SB_URL}/rest/v1/fd_plans?select=plan,until`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` } }).catch(() => null);
  const rows = r && r.ok ? await r.json() : [];
  const p = rows[0]; Auth.plan = p && new Date(p.until) > new Date() ? p : null;
  if (route === 'access') render();
}
setTimeout(loadPlan, 300);

const PLANS = [
  ['free', 'Free', 0, 'For one film on one device', ['Every page and tool', 'Prints and PDFs', 'Backups to a file']],
  ['pro', 'Pro', 499, 'For a working crew', ['Team sync with invite links', 'Crew roles and permissions', 'Photos and files shared with the team', 'Festival tracker reminders']],
  ['studio', 'Studio', 1499, 'For a production house', ['Everything in Pro', 'Many films at once', 'Priority help on shoot days', 'Early access to new tools']],
];
const PLAN_RANK = { free: 0, pro: 1, studio: 2 };
const planName = k => (PLANS.find(p => p[0] === k) || PLANS[0])[1];

/* ---------- the page ---------- */
V.access = {
  title: 'Team & access', icon: 'lock',
  render() {
    const tab = S.opts.accTab || 'account';
    const crew = !ACCESS.admin;
    const tabs = segBar('acc-tab', tab, crew ? [['account', 'Account'], ['me', 'My access']] : [['account', 'Account & plan'], ['invite', 'Invite crew'], ['roles', 'Role permissions'], ['members', `Team (${S.members.length})`]]);
    let body = '';
    if (tab === 'account') body = accAccount();
    else if (tab === 'me' || (crew && tab !== 'account')) body = accMe();
    else if (tab === 'invite') body = accInvite();
    else if (tab === 'roles') body = accRoles();
    else body = accMembers();
    return `${hero('Team & access', crew ? `You are in as ${esc(Acc.role)}.` : 'Accounts, plans and who can do what.', 'Sign in to keep your plan, invite crew with a role, and choose what each role can see and change.')}
      <div data-ro="ok">${tabs}${body}</div>`;
  },
};
A['acc-tab'] = b => { S.opts.accTab = b.dataset.v; };

function accAccount() {
  const s = Auth.s, p = Auth.plan, cur = p ? p.plan : 'free', pay = Auth.pay;
  const who = s ? `<section class="card acc-me"><div class="acc-av">${icon('user')}</div><div class="acc-id"><b>${esc(s.email || 'Signed in')}</b><span>${p ? `${planName(p.plan)} until ${fmtDate(p.until.slice(0, 10))}` : 'Free plan'}</span></div><button class="btn ghost press" data-act="acc-out">Sign out</button></section>`
    : `<section class="card"><div class="card-head"><span class="ttl">Your account</span><span class="hint">Your film stays on this device either way</span></div>
      <div class="acc-gate"><p>Log in to back up your projects and open them on any device.</p><div class="acc-btns"><a class="btn press" href="/login?next=%2Fapp%23%2Faccess">Log in <span class="dot">${icon('right')}</span></a><a class="btn ghost press" href="/signup?next=%2Fapp%23%2Faccess">${icon('plus')}Create account</a></div></div></section>`;
  const cards = PLANS.map(([k, name, price, line, feats]) => `<div class="plan ${k === cur ? 'cur' : ''} ${k === 'pro' && cur === 'free' ? 'pick' : ''} ${PLAN_RANK[k] < PLAN_RANK[cur] ? 'below' : ''}">
      <div class="plan-h"><b>${name}</b>${k === cur ? '<span class="plan-tag">Your plan</span>' : k === 'pro' && cur === 'free' ? '<span class="plan-tag hot">Most crews</span>' : ''}</div>
      <div class="plan-p">${price ? `₹${price.toLocaleString('en-IN')}<span>/month</span>` : 'Free'}</div><p>${line}</p>
      <ul>${feats.map(f => `<li>${icon('check')}${f}</li>`).join('')}</ul>
      ${k === cur ? '' : PLAN_RANK[k] < PLAN_RANK[cur] ? `<span class="plan-inc">${icon('check')}Included in your ${planName(cur)} plan</span>` : `<button class="btn press" data-act="acc-plan" data-plan="${k}">${s ? `Get ${name}` : `Sign in to get ${name}`} <span class="dot">${icon('right')}</span></button>`}</div>`).join('');
  return `${who}<section class="card"><div class="card-head"><span class="ttl">Plans</span><span class="hint">${pay && pay.configured === false ? 'Payments switch on soon. Everything works on the free plan meanwhile.' : 'Paid in rupees through Razorpay: UPI, cards or netbanking'}</span></div><div class="plans">${cards}</div></section>`;
}
FORMS['acc-auth'] = (f, e) => {
  const d = Object.fromEntries(new FormData(f)), mode = (document.activeElement && document.activeElement.value) || 'in';
  const bs = f.querySelectorAll('button'); bs.forEach(b => b.disabled = true);
  const p = mode === 'up' ? authCall('signup', { email: d.email.trim(), password: d.pass }) : authCall('token?grant_type=password', { email: d.email.trim(), password: d.pass });
  p.then(j => {
    if (!j.access_token) { toast('Check your email to confirm the account, then sign in'); bs.forEach(b => b.disabled = false); return; }
    keepSession(j); toast(mode === 'up' ? 'Account created' : 'Signed in'); loadPlan().then(render); if (typeof afterSignIn === 'function') afterSignIn();
  }).catch(err => { bs.forEach(b => b.disabled = false); toast(/Invalid login/i.test(err.message) ? 'Email or password is wrong' : err.message); });
  return false;
};
A['acc-out'] = () => { const t = Auth.s && Auth.s.access_token; if (t) authCall('logout', {}, t).catch(() => {}); Auth.put(null); Auth.plan = null; ACCESS.signedIn = false; toast('Signed out'); };

A['acc-plan'] = b => {
  const plan = b.dataset.plan;
  if (!Auth.s) { toast('Sign in or create an account first'); $('.acc-form input')?.focus(); return false; }
  if (Auth.pay && Auth.pay.configured === false) { toast('Payments are not switched on yet'); return false; }
  b.disabled = true;
  payCall({ action: 'order', plan }).then(o => new Promise((ok, bad) => {
    const go = () => new window.Razorpay({
      key: o.key, order_id: o.order_id, amount: o.amount, currency: o.currency, name: 'Film Desk Studios', description: o.name, prefill: { email: o.email || '' }, theme: { color: '#9B3423' },
      handler: r => payCall({ action: 'verify', plan, order_id: r.razorpay_order_id, payment_id: r.razorpay_payment_id, signature: r.razorpay_signature }).then(ok, bad),
      modal: { ondismiss: () => bad(new Error('closed')) },
    }).open();
    if (window.Razorpay) go(); else { const sc = document.createElement('script'); sc.src = 'https://checkout.razorpay.com/v1/checkout.js'; sc.onload = go; sc.onerror = () => bad(new Error('Could not load the payment window')); document.head.appendChild(sc); }
  })).then(r => { toast(`${planName(r.plan)} is on until ${fmtDate(r.until.slice(0, 10))}`); loadPlan(); })
    .catch(e => toast(e.message === 'not_configured' ? 'Payments are not switched on yet' : e.message === 'closed' ? 'Payment cancelled' : e.message === 'sign_in' ? 'Sign in again' : 'Payment did not go through: ' + e.message))
    .finally(() => { b.disabled = false; });
  return false;
};

function accMe() {
  const perms = ACCESS.perms || {}, pages = Object.keys(V).filter(k => PHASES_NAV.some(g => g[2].includes(k)));
  const by = l => pages.filter(k => permOf(k) === l).map(k => `<span class="fchip">${V[k].title}</span>`).join('') || '<span class="hint">None</span>';
  return `<section class="card"><div class="card-head"><span class="ttl">You joined as ${esc(Acc.role)}</span><span class="hint">${esc(Acc.who || '')}</span></div>
    <div class="acc-lv"><b>You can change</b><div class="fchips">${by('edit')}</div><b>You can look at</b><div class="fchips">${by('view')}</div></div></section>
    <section class="card"><div class="card-head"><span class="ttl">Are you the producer?</span></div>
      <form class="acc-form" data-form="acc-owner" data-ro="ok"><p class="hint">Type the team passcode to get full access on this device.</p>
      <input class="field" name="pass" type="password" autocomplete="current-password" placeholder="Team passcode" required>
      <div class="acc-btns"><button class="btn press">Unlock full access <span class="dot">${icon('unlock')}</span></button></div></form></section>`;
}
FORMS['acc-owner'] = f => {
  const pass = new FormData(f).get('pass');
  if (typeof Sync === 'undefined' || !Sync.on) { Acc.owner = true; storeAcc(); applyAccess(S); buildNav(); toast('Full access on this device'); return; }
  rpc('fd_pull', { p_code: Sync.cfg.code, p_pass: pass }).then(() => { Acc.owner = true; storeAcc(); applyAccess(S); buildNav(); render(); toast('Full access on this device'); })
    .catch(() => toast('That passcode is not right'));
  return false;
};

function accInvite() {
  if (typeof Sync === 'undefined' || !Sync.on) return `<section class="card">${empty('Turn on team sync first', 'Invites join people to your team space. Create one, then come back here to send each person a link with their role.', btn('Set up team sync', 'acc-sync', '', 'users'))}</section>`;
  const roles = Object.keys(ROLE_KITS), r = S.opts.invRole || roles[0], who = S.opts.invWho || '';
  const link = `${location.origin}/app#join=${Sync.cfg.code}&role=${encodeURIComponent(r)}${who ? '&who=' + encodeURIComponent(who) : ''}`;
  const msg = `${who ? 'Hi ' + who + ', you' : 'You'} are on ${S.meta.title || 'our film'} as ${r}. Open this on your phone: ${link}\nI will send the team passcode separately.`;
  const crew = allRoles().filter(x => x.people.length).flatMap(x => x.people.map(pid => [person(pid), x.name.trim()])).filter(([p]) => p);
  return `<section class="card"><div class="card-head"><span class="ttl">Invite someone</span><span class="hint">Team code ${esc(Sync.cfg.code)}</span></div>
    <div class="inv">
      <label><span class="fl">Their name</span><input class="field" data-opt="invWho" value="${esc(who)}" placeholder="Name"></label>
      <label><span class="fl">Role</span><select class="sel field" data-opt="invRole">${roles.map(x => `<option ${x === r ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    </div>
    <div class="inv-out"><code>${esc(link)}</code></div>
    <div class="acc-btns"><button class="btn press" data-act="acc-copy" data-copy="${esc(link)}">Copy link <span class="dot">${icon('paste')}</span></button>
      <a class="btn ghost press" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${icon('megaphone')}Send on WhatsApp</a>
      <button class="btn ghost press" data-act="acc-copy" data-copy="${esc(msg)}">${icon('note')}Copy message</button></div>
    <p class="hint">The link carries the team code and the role, never the passcode. Tell them the passcode on a call or in person.</p></section>
    ${crew.length ? `<section class="card"><div class="card-head"><span class="ttl">Quick invites from your crew list</span></div><div class="inv-q">${crew.slice(0, 40).map(([p, role]) => `<button class="fchip press" data-act="inv-pick" data-who="${esc(p.name)}" data-role="${esc(role)}">${esc(p.name)} <span class="c">${esc(role)}</span></button>`).join('')}</div></section>` : ''}`;
}
A['inv-pick'] = b => { S.opts.invWho = b.dataset.who; S.opts.invRole = ROLE_KITS[b.dataset.role] ? b.dataset.role : S.opts.invRole; };
A['acc-sync'] = () => { syncDlg(); return false; };
A['acc-copy'] = b => { navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Copied'), () => toast(b.dataset.copy)); return false; };

function accRoles() {
  const roles = Object.keys(ROLE_KITS), r = S.opts.permRole && ROLE_KITS[S.opts.permRole] ? S.opts.permRole : roles[1] || roles[0];
  const base = rolePerms(r), over = S.rolePerms[r] || {};
  const rows = PHASES_NAV.filter(g => g[1]).map(([, lab, items]) => {
    const list = items.filter(k => V[k]); if (!list.length) return '';
    return `<div class="pm-g">${lab}</div>` + list.map(k => {
      const v = over[k] || (base ? base[k] || 'none' : 'edit');
      return `<div class="pm-r"><span>${icon(V[k].icon)}${V[k].title}</span>${['none', 'view', 'edit'].map(l => `<button class="pm-b press ${v === l ? 'on ' + l : ''}" data-act="pm-set" data-k="${k}" data-l="${l}">${({ none: 'Hidden', view: 'View', edit: 'Edit' })[l]}</button>`).join('')}</div>`;
    }).join('');
  }).join('');
  return `<section class="card"><div class="card-head"><span class="ttl">What each role can do</span><span class="hint">${Object.keys(over).length ? `${plural(Object.keys(over).length, 'change')} from the default · <button class="link press" data-act="pm-reset">Reset</button>` : 'Default for this role'}</span></div>
    <label class="pm-role"><span class="fl">Role</span><select class="sel field" data-opt="permRole">${roles.map(x => `<option ${x === r ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    <div class="pm">${rows}</div>
    <p class="hint">These limits apply on each crew member's device. Anyone with the passcode can unlock full access, so share it only with the people who should have it.</p></section>`;
}
A['pm-set'] = b => { const r = S.opts.permRole && ROLE_KITS[S.opts.permRole] ? S.opts.permRole : Object.keys(ROLE_KITS)[1]; (S.rolePerms[r] = S.rolePerms[r] || {})[b.dataset.k] = b.dataset.l; };
A['pm-reset'] = () => { const r = S.opts.permRole && ROLE_KITS[S.opts.permRole] ? S.opts.permRole : Object.keys(ROLE_KITS)[1]; delete S.rolePerms[r]; };

function accMembers() {
  const m = [...S.members].sort((a, b) => b.at.localeCompare(a.at));
  return `<section class="card"><div class="card-head"><span class="ttl">People who joined from an invite</span></div>
    ${m.length ? m.map(x => `<div class="mem" data-c="members" data-id="${x.id}"><div class="acc-av sm">${esc((x.who || '?').slice(0, 1).toUpperCase())}</div><div class="acc-id"><b>${esc(x.who)}</b><span>${esc(x.role)} · joined ${fmtDate(x.at.slice(0, 10))}</span></div>${acts(S.members, x)}</div>`).join('')
      : empty('Nobody has joined yet', 'When someone opens their invite link and joins, they show up here with their role.')}</section>`;
}

/* ---------- Beat sheet ---------- */
const BEAT_TPL = {
  three: ['Three acts', [['Opening image', 0], ['Inciting incident', 10], ['Plot point one', 25], ['Rising action', 37], ['Midpoint', 50], ['Things fall apart', 62], ['Plot point two', 75], ['Climax', 88], ['Resolution', 97]]],
  cat: ['Save the Cat', [['Opening image', 0], ['Theme stated', 5], ['Set-up', 1], ['Catalyst', 10], ['Debate', 12], ['Break into two', 20], ['B story', 22], ['Fun and games', 30], ['Midpoint', 50], ['Bad guys close in', 55], ['All is lost', 75], ['Dark night of the soul', 77], ['Break into three', 80], ['Finale', 85], ['Final image', 99]]],
  hero: ['Hero’s journey', [['Ordinary world', 0], ['Call to adventure', 8], ['Refusal of the call', 12], ['Meeting the mentor', 17], ['Crossing the threshold', 25], ['Tests, allies, enemies', 35], ['Approach', 45], ['The ordeal', 50], ['Reward', 60], ['The road back', 75], ['Resurrection', 88], ['Return with the elixir', 97]]],
  short: ['Short film', [['Hook', 0], ['Want', 15], ['Turn', 45], ['Crisis', 75], ['Image that stays', 95]]],
};
const scriptPagesTotal = () => S.scenes.reduce((a, s) => a + eighths(s.pages), 0) / 8;
V.beats = {
  title: 'Beat sheet', icon: 'layers',
  badge() { return S.beats.length ? `${S.beats.filter(b => b.text).length}/${S.beats.length}` : ''; },
  render() {
    const pg = scriptPagesTotal(), B = [...S.beats].sort((a, b) => a.pct - b.pct);
    const tpl = Object.entries(BEAT_TPL).map(([k, [lab, list]]) => `<button class="fchip press" data-act="bt-tpl" data-t="${k}">${lab}<span class="c">${list.length}</span></button>`).join('');
    const bar = B.length ? `<div class="bt-bar">${B.map(b => `<a class="bt-tick ${b.text ? 'on' : ''}" href="#bt-${b.id}" style="left:${b.pct}%" title="${esc(b.name)}"><i></i><span>${esc(b.name)}</span></a>`).join('')}</div>` : '';
    return `${hero('Beat sheet', S.beats.length ? `${S.beats.filter(b => b.text).length} of ${plural(S.beats.length, 'beat')} written` : 'The spine of the story, before the pages.', 'Pick a structure, write each beat, then tie it to the scenes that carry it. Page targets come from your script length.')}
      <section class="card"><div class="card-head"><span class="ttl">Logline</span></div><textarea class="field" data-meta="logline" rows="2" placeholder="Who wants what, and what stands in the way.">${esc(S.meta.logline || '')}</textarea></section>
      <section class="card"><div class="card-head"><span class="ttl">Structure</span><span class="hint">${pg ? `${pg.toFixed(1)} pages in the script` : 'No script pages yet, so targets show as a percent'}</span></div>
        <div class="fchips">${tpl}${btn('Add a beat', 'bt-add')}</div>${bar}</section>
      ${B.length ? `<section class="card">${B.map((b, i) => {
        const sc = (b.sceneIds || []).map(sceneById).filter(Boolean);
        return `<div class="bt" id="bt-${b.id}" data-c="beats" data-id="${b.id}">
          <div class="bt-n">${i + 1}</div>
          <div class="bt-b"><div class="bt-top"><input class="bare b" data-k="name" value="${esc(b.name)}" aria-label="Beat name"><label class="bt-pct"><input data-k="pct" type="number" min="0" max="100" value="${b.pct}" aria-label="Where in the story, percent">%</label><span class="bt-pg">${pg ? `page ${Math.max(1, Math.round(pg * b.pct / 100))}` : ''}</span>${acts(S.beats, b)}</div>
            <textarea class="field" data-k="text" rows="2" placeholder="What happens here?">${esc(b.text || '')}</textarea>
            <div class="bt-sc">${sc.map(s => `<span class="fchip on">Sc ${esc(scLabel(s))}</span>`).join('')}<button class="fchip press" data-act="bt-scenes" data-id="${b.id}">${icon('scenes')}${sc.length ? 'Change scenes' : 'Link scenes'}</button></div></div></div>`;
      }).join('')}</section>` : `<section class="card">${empty('No beats yet', 'Start from a structure above or add beats one by one.')}</section>`}
      <section class="card"><div class="card-head"><span class="ttl">Treatment</span><span class="hint">The story in prose, present tense</span></div><textarea class="field bt-tr" data-meta="treatment" rows="8" placeholder="Write the film as a short story.">${esc(S.meta.treatment || '')}</textarea></section>`;
  },
};
A['bt-tpl'] = b => {
  const [, list] = BEAT_TPL[b.dataset.t];
  if (S.beats.some(x => x.text) && !confirm('Add these beats to the ones you have? Your written beats stay.')) return false;
  const have = new Set(S.beats.map(x => x.name.toLowerCase()));
  list.forEach(([name, pct]) => { if (!have.has(name.toLowerCase())) S.beats.push({ id: uid(), name, pct, text: '', sceneIds: [] }); });
  toast('Structure added');
};
A['bt-add'] = () => { S.beats.push({ id: uid(), name: 'New beat', pct: 50, text: '', sceneIds: [] }); };
A['bt-scenes'] = b => {
  const id = b.dataset.id;
  const draw = () => {
    const bt = rec('beats', id); if (!bt) return closeDlg();
    openDlg(`<h3>Scenes for “${esc(bt.name)}”</h3><div class="sub">Tap the scenes that carry this beat.</div>
      <div class="fchips" style="max-height:50vh;overflow:auto">${S.scenes.map(s => fchip((bt.sceneIds || []).includes(s.id), `Sc ${esc(scLabel(s))}`, 'bt-sc', `data-b="${id}" data-s="${s.id}"`)).join('') || '<span class="hint">No scenes yet</span>'}</div>
      <div class="dlg-foot"><span></span><button class="btn press" data-act="close-dlg">Done</button></div>`, { rerender: draw, onClose: () => render() });
  };
  draw(); return false;
};
A['bt-sc'] = b => { const bt = rec('beats', b.dataset.b), s = b.dataset.s; bt.sceneIds = bt.sceneIds || []; bt.sceneIds = bt.sceneIds.includes(s) ? bt.sceneIds.filter(x => x !== s) : [...bt.sceneIds, s]; };

/* scenes show the beat they carry */
if (typeof linksFor === 'function') {
  const _lfBeats = linksFor;
  linksFor = function (kind, id) {
    const out = _lfBeats(kind, id);
    if (kind === 'scenes' && out && out.groups) {
      const bs = (S.beats || []).filter(b => (b.sceneIds || []).includes(id));
      if (bs.length) out.groups.push(['Story beat', bs.map(b => lkItem(b.name, `${b.pct}% · ${(b.text || '').slice(0, 60)}`, 'layers', 'beats', 'beats', b.id)), '']);
    }
    return out;
  };
}
CMDK_SRC.push(items => { items.push({ t: 'Team & access', s: 'Accounts, plans, invites', ic: 'lock', to: 'access' }); (S.beats || []).forEach(b => items.push({ t: b.name, s: 'Story beat', ic: 'layers', to: 'beats' })); });
