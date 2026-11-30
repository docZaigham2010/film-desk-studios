'use strict';
/* ============ Admin: the app owner's view of every Film Desk user, their plan, films and payments.
   Every call is checked on the server against fd_owners (fd_admin_* functions). ============ */
const ADM = { owner: null, users: null, pays: null, q: '', err: '' };
async function admLoad() {
  try { ADM.owner = !!(await arpc('fd_is_app_owner')); } catch { ADM.owner = false; }
  if (!ADM.owner) { if (route === 'admin' || route === 'projects') render(); return; }
  try { [ADM.users, ADM.pays] = await Promise.all([arpc('fd_admin_users'), arpc('fd_admin_payments')]); ADM.err = ''; }
  catch (e) { ADM.err = shareErr(e.message); }
  if (route === 'admin' || route === 'projects') render();
}
setTimeout(() => { if (Auth.s) admLoad(); }, 1400);

const inr = p => '₹' + Math.round((p || 0) / 100).toLocaleString('en-IN');
V.admin = {
  title: 'Admin', icon: 'settings',
  render() {
    const back = `<a class="btn ghost press" href="#/projects">${icon('left')}Home</a>`;
    if (ADM.owner === null) return `${hero('Admin', 'Checking your account…', '', back)}`;
    if (!ADM.owner) return `${hero('Admin', 'Only the app owner can open this.', 'Log in with the owner account to see users and payments.', back)}`;
    const U = ADM.users || [], q = ADM.q.trim().toLowerCase(), list = q ? U.filter(u => u.email.toLowerCase().includes(q)) : U;
    const paying = U.filter(u => u.plan !== 'free').length, films = U.reduce((a, u) => a + u.films, 0), rev = U.reduce((a, u) => a + +u.paid_paise, 0);
    const stat = (l, v, s) => `<div class="stat"><span class="sl">${l}</span><span class="sv">${v}</span><span class="ss">${s}</span></div>`;
    const planChip = u => u.plan === 'free' ? '<span class="adm-p">Free</span>' : `<span class="adm-p on">${planName(u.plan)}</span><span class="adm-u">${new Date(u.plan_until).getFullYear() >= 2090 ? 'no end date' : 'until ' + fmtDate(String(u.plan_until).slice(0, 10))}</span>`;
    return `${hero('Admin', 'Everyone on Film Desk, at a glance.', 'Give someone a plan, see who is paying, and keep an eye on payments. Only owner accounts can see this page.', back)}
      ${ADM.err ? `<p class="hint" style="color:var(--accent)">${esc(ADM.err)}</p>` : ''}
      <div class="stats">${stat('People', U.length, 'with a film, plan or share')}${stat('Paying', paying, 'on Pro or Studio')}${stat('Films', films, 'backed up to accounts')}${stat('Earned', inr(rev), 'from paid plans')}</div>
      <section class="card"><div class="card-head"><span class="ttl">Give a plan</span><span class="hint">Free of charge, for friends, crew or testing</span></div>
        <form class="sh-form" data-form="adm-plan" data-ro="ok">
          <label class="sh-f"><span class="fl">Their email</span><input class="field" name="email" type="email" required placeholder="name@gmail.com" id="admEmail"></label>
          <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <label class="sh-f"><span class="fl">Plan</span><select class="sel field" name="plan"><option value="studio">Studio</option><option value="pro">Pro</option><option value="free">Free (take a plan away)</option></select></label>
            <label class="sh-f"><span class="fl">For how long</span><select class="sel field" name="days"><option value="0">No end date</option><option value="30">30 days</option><option value="365">One year</option></select></label></div>
          <div class="sh-foot"><span class="hint">They need an account with this email first.</span><button class="btn press">Save <span class="dot">${icon('right')}</span></button></div>
        </form></section>
      <section class="card"><div class="card-head"><span class="ttl">People</span><input class="field adm-q" data-adm="q" value="${esc(ADM.q)}" placeholder="Search by email" data-ro="ok"></div>
        ${ADM.users === null ? '<p class="hint">Loading…</p>' : list.length ? `<div class="adm-list">${list.map(u => `<div class="adm-row">
          <div class="acc-av sm">${esc(u.email[0].toUpperCase())}</div>
          <div class="acc-id"><b>${esc(u.email)}</b><span>Joined ${fmtDate(String(u.joined).slice(0, 10))}${u.last_seen ? ' · last in ' + fmtDate(String(u.last_seen).slice(0, 10)) : ''}${u.confirmed ? '' : ' · email not confirmed'}</span></div>
          <div class="adm-m"><span>${plural(u.films, 'film')}</span>${u.shared_with ? `<span>shares with ${u.shared_with}</span>` : ''}${+u.paid_paise ? `<span>paid ${inr(u.paid_paise)}</span>` : ''}</div>
          <div class="adm-pl">${planChip(u)}</div>
          <button class="btn ghost sm press" data-act="adm-pick" data-e="${esc(u.email)}">Change plan</button></div>`).join('')}</div>` : '<p class="hint">Nobody matches.</p>'}</section>
      <section class="card"><div class="card-head"><span class="ttl">Payments</span><span class="hint">${(ADM.pays || []).length ? 'Latest first' : ''}</span><button class="btn ghost sm press" data-act="adm-keys">Razorpay keys</button></div>
        ${(ADM.pays || []).length ? `<div class="adm-list">${ADM.pays.map(p => `<div class="adm-row"><div class="acc-id"><b>${esc(p.email)}</b><span>${esc(planName(p.plan))} · ${fmtDate(String(p.created_at).slice(0, 10))} · ${esc(p.order_id)}</span></div><span class="adm-p ${p.status === 'paid' ? 'on' : ''}">${esc(p.status === 'paid' ? 'Paid' : p.status === 'failed' ? 'Failed' : 'Started')}</span><b>${inr(p.amount_paise)}</b></div>`).join('')}</div>` : '<p class="hint">No payments yet. Connect Razorpay to start taking them.</p>'}</section>`;
  },
};
FORMS['adm-plan'] = f => {
  const d = Object.fromEntries(new FormData(f)), b = f.querySelector('button'); b.disabled = true;
  arpc('fd_admin_set_plan', { p_email: d.email.trim(), p_plan: d.plan, p_days: +d.days })
    .then(r => { toast(r.plan === 'free' ? `${d.email} is on the free plan now` : `${d.email} has ${planName(r.plan)}`); f.reset(); return admLoad(); })
    .catch(e => toast(/no_user/.test(e.message) ? 'No account with that email yet' : shareErr(e.message)))
    .finally(() => { b.disabled = false; });
  return false;
};
A['adm-pick'] = b => { const el = $('#admEmail'); if (el) { el.value = b.dataset.e; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); } return false; };
A['adm-keys'] = () => { S.opts.accTab = 'pay'; go('access'); return false; };
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.adm === 'q') { ADM.q = e.target.value; clearTimeout(ADM.t); ADM.t = setTimeout(() => { const pos = e.target.selectionStart; render(); const q = $('[data-adm=q]'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }, 200); } });
['adm-pick', 'adm-keys'].forEach(a => RO_OK.add(a));

/* the owner gets an Admin link in the account menu on Home */
const _projRenderAdm = V.projects.render;
V.projects.render = function () {
  let h = _projRenderAdm.call(this);
  if (ADM.owner) h = h.replace(`data-act="hm-go" data-to="access">`, `data-act="hm-go" data-to="admin">${icon('settings')}Admin</button><button class="press" role="menuitem" data-act="hm-go" data-to="access">`);
  return h;
};
P_ALWAYS.push('admin');
