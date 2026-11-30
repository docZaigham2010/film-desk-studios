'use strict';
/* ============ Simple menu: the pages people use every day sit in one short list.
   Every other page lives under "All tools", folded away until someone opens it. ============ */
const EVERYDAY = ['overview', 'script', 'shots', 'storyboard', 'schedule', 'budget', 'crew', 'cast', 'locations', 'equipment', 'callsheets', 'festivals', 'access'];
const LEAD = { commercial: 'brief', music: 'brief', reel: 'content', youtube: 'content', doc: 'interviews', ai: 'ai' }; // the first page each kind of project starts from
const NAV_NAME = { overview: 'Home', shots: 'Shot list', access: 'Team and sharing', callsheets: 'Call sheets' };

const _buildNavSimple = buildNav;
buildNav = function () {
  _buildNavSimple();
  const nav = $('#nav'), keep = [...nav.querySelectorAll(':scope > .pj-back, :scope > .pj-now, :scope > .cmdk-btn')];
  const rest = [...nav.children].filter(el => !keep.includes(el));
  const lead = LEAD[ptypeOf()];
  const list = (lead ? ['overview', lead, ...EVERYDAY.slice(1)] : EVERYDAY).filter((k, i, a) => a.indexOf(k) === i && V[k] && canView(k) && pageOn(k));
  const open = !!S.opts.moreNav || (!list.includes(route) && route !== 'projects' && route !== 'psettings' && !!V[route]);
  nav.innerHTML = '';
  keep.forEach(el => nav.appendChild(el));
  nav.insertAdjacentHTML('beforeend', `<div class="nav-ess">${list.map(k => `<a class="nl press" href="#/${k}" data-nav="${k}">${icon(V[k].icon)}<span>${NAV_NAME[k] || V[k].title}</span><span class="badge" data-badge="${k}"></span></a>`).join('')}</div>
    <button class="more-t press ${open ? 'open' : ''}" data-act="more-nav" aria-expanded="${open}">${icon('grid')}<span>All tools</span>${icon('down')}</button><div class="more-nav ${open ? 'open' : ''}"></div>`);
  const box = nav.querySelector('.more-nav');
  rest.forEach(el => box.appendChild(el));
  box.querySelectorAll('a.nl').forEach(a => { if (list.includes(a.dataset.nav)) a.remove(); });
  box.querySelectorAll('.ngrp').forEach(g => { if (!g.querySelector('a.nl')) g.remove(); });
  box.querySelectorAll(':scope > div[style]').forEach(d => d.remove());
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === route));
};
A['more-nav'] = b => { S.opts.moreNav = !b.classList.contains('open'); save(); buildNav(); return false; };
RO_OK.add('more-nav');
