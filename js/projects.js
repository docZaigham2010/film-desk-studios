'use strict';
/* ============ Projects boot: picks the open project before the app loads. Each project keeps its own saved copy. ============ */
(() => {
  const RK = 'fd.projects';
  let R = null; try { R = JSON.parse(localStorage.getItem(RK)); } catch {}
  if (!R || !Array.isArray(R.list)) R = { list: [], cur: null };
  // the film made before projects existed becomes the first project, untouched
  if (!R.list.length && localStorage.getItem('filmdesk.v2')) {
    let name = 'My film';
    try { const s = JSON.parse(localStorage.getItem('filmdesk.v2')); name = (s && s.meta && s.meta.title) || name; } catch {}
    R.list.push({ id: 'p0', key: 'filmdesk.v2', name, type: 'feature', created: Date.now(), updated: Date.now() });
    R.cur = 'p0';
  }
  if (!R.list.some(p => p.id === R.cur)) R.cur = R.list[0] ? R.list[0].id : null;
  localStorage.setItem(RK, JSON.stringify(R));
  window.FD_PROJECTS = R;
  // with no project yet, the app works on a scratch copy so a visitor never gets a half-made project
  window.FD_PROJECT = R.list.find(p => p.id === R.cur) || { id: '', key: 'fd.scratch' };
  // the app sits behind an account: log in first, then Home, then a project.
  // crew who joined from an invite link (and so have a team copy) can still open their team project
  let signed = false; try { const a = JSON.parse(localStorage.getItem('fd.auth') || 'null'); signed = !!(a && a.refresh_token); } catch {}
  const crew = R.list.some(p => localStorage.getItem(p.key + '.sync'));
  if (!signed && !crew && !/^#join=/.test(location.hash)) {
    const login = location.pathname.endsWith('.html') ? '/login.html' : '/login';
    location.replace(login + '?next=' + encodeURIComponent(location.pathname + location.hash));
    throw new Error('login first');
  }
  // a fresh visit opens on the Projects home; invite links and deep links are left alone
  const h = location.hash, plain = !h || h === '#/' || h === '#/overview';
  if (!/^#join=/.test(h) && (!R.list.length || (plain && !sessionStorage.getItem('fd.home')))) history.replaceState(null, '', location.pathname + location.search + '#/projects');
  sessionStorage.setItem('fd.home', '1');
})();
