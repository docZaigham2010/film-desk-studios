'use strict';
/* ============ Studio: projects home, project types (solo first), client brief + quote, content planner, AI film desk, interviews, creator tools ============ */

/* ---------- project types: each shows only the pages it needs. Crew pages appear when "working with a crew" is on. ---------- */
const P_ALWAYS = ['projects', 'psettings', 'overview', 'tasks', 'tools', 'access', 'print', 'archive', 'docs', 'reports'];
const P_CREW = ['crew', 'people', 'duties', 'callsheets', 'dpr', 'hours', 'travel', 'walkie', 'dood'];
const PTYPES = {
  feature: { label: 'Feature film', icon: 'film', line: 'Long-form fiction, from first draft to festivals.', aspect: '2.39:1', pages: 'script beats cards characters moodboard breakdown scenes shots storyboard plots stripboard schedule budget cast casting locations scout props looks equipment today sides scriptsup camreports expenses safety wrap festivals' },
  short: { label: 'Short film', icon: 'clap', line: 'A short you write, shoot and send out yourself.', aspect: '2.39:1', pages: 'script beats cards characters moodboard breakdown scenes shots storyboard plots stripboard schedule budget cast casting locations scout props looks equipment today sides scriptsup camreports expenses safety wrap festivals' },
  commercial: { label: 'Ad or brand film', icon: 'brief', line: 'Client brief, deliverables, approvals and the quote.', aspect: '16:9', pages: 'brief script moodboard scenes shots storyboard plots schedule budget cast casting locations scout props looks equipment today expenses safety wrap' },
  music: { label: 'Music video', icon: 'play', line: 'Treatment, performance and story shots, cut to the track.', aspect: '16:9', pages: 'brief script cards moodboard scenes shots storyboard plots schedule budget cast casting locations scout props looks equipment today expenses safety wrap festivals content' },
  reel: { label: 'Reels and shorts', icon: 'phone', line: 'Vertical content: hooks, scripts, posting calendar, results.', aspect: '9:16', pages: 'content brief script moodboard shots storyboard locations props equipment expenses' },
  youtube: { label: 'YouTube channel', icon: 'camera', line: 'Videos from idea to upload, with sponsors and numbers.', aspect: '16:9', pages: 'content brief script beats moodboard scenes shots storyboard locations props equipment expenses schedule' },
  doc: { label: 'Documentary', icon: 'mic', line: 'Subjects, interviews, selects and the paper edit.', aspect: '16:9', pages: 'interviews script beats cards moodboard scenes shots locations scout schedule budget equipment expenses safety wrap festivals' },
  ai: { label: 'AI film', icon: 'spark', line: 'A prompt for every shot, a style bible, credits tracked.', aspect: '16:9', pages: 'ai script beats cards characters moodboard scenes shots storyboard budget festivals content wrap' },
};
const PTYPE_TASKS = {
  commercial: [['Pre-production', 'Read the brief and list questions for the client'], ['Pre-production', 'Send the treatment and moodboard'], ['Pre-production', 'Send the quote and get the advance'], ['Pre-production', 'Lock the script and deliverables'], ['Shoot', 'Book talent and location, collect releases'], ['Post', 'Send the first cut'], ['Post', 'Apply round 1 feedback'], ['Post', 'Deliver every format and send the invoice']],
  music: [['Pre-production', 'Listen and mark the song structure'], ['Pre-production', 'Write the treatment'], ['Pre-production', 'Plan performance and story setups'], ['Shoot', 'Play-back speaker and the track at the right speed'], ['Post', 'Cut to the beat, then grade'], ['Post', 'Deliver the master and a vertical cut']],
  reel: [['Plan', 'Pick three content pillars'], ['Plan', 'Write ten hooks'], ['Plan', 'Batch-script this week\'s reels'], ['Shoot', 'Batch-shoot on one day'], ['Post', 'Edit with captions on screen'], ['Post', 'Schedule, then log the numbers after 48 hours']],
  youtube: [['Plan', 'Pick the topic and the title'], ['Plan', 'Write the hook for the first 30 seconds'], ['Plan', 'Script or bullet the video'], ['Shoot', 'Record A-roll, then B-roll'], ['Post', 'Edit, music, captions'], ['Post', 'Thumbnail and description'], ['Post', 'Upload, end screen, pinned comment']],
  doc: [['Research', 'List the people to interview'], ['Research', 'Write questions for each subject'], ['Shoot', 'Collect releases at every interview'], ['Shoot', 'Shoot B-roll for each theme'], ['Post', 'Transcribe and mark selects'], ['Post', 'Build the paper edit']],
  ai: [['Write', 'Write the script or the beat sheet'], ['Plan', 'Write the style bible and character looks'], ['Plan', 'Break into shots'], ['Make', 'Prompt and generate every shot'], ['Make', 'Fix continuity between shots'], ['Post', 'Edit, voice, music, sound design']],
};
const ptypeOf = () => PTYPES[S.meta.ptype] ? S.meta.ptype : 'feature';
const projectCrew = () => S.meta.crew === undefined ? !S.meta.ptype : !!S.meta.crew; // the film from before projects keeps its crew pages
pageOn = k => {
  if (S.meta.allPages || P_ALWAYS.includes(k)) return true;
  if (P_CREW.includes(k)) return projectCrew();
  return PTYPES[ptypeOf()].pages.split(' ').includes(k);
};

/* ---------- the project list (lives in localStorage fd.projects, read by projects.js before the app starts) ---------- */
const PR = window.FD_PROJECTS || { list: [], cur: null };
const prStore = () => localStorage.setItem('fd.projects', JSON.stringify(PR));
const prCur = () => PR.list.find(p => p.id === PR.cur && p.id);
const prPeek = p => { try { return JSON.parse(localStorage.getItem(p.key)) || null; } catch { return null; } };
function prOpen(id) { PR.cur = id; prStore(); sessionStorage.setItem('fd.home', '1'); location.hash = '#/overview'; location.reload(); }
function prCreate(type, name, crew) {
  const id = 'p' + uid(), f = freshState(), T = PTYPES[type];
  f.equipment = []; f.cast = []; f.trash = []; f.opts.eqRev = 2;
  if (PTYPE_TASKS[type]) f.tasks = PTYPE_TASKS[type].map(([phase, title]) => ({ id: uid(), phase, title, owner: '', due: '', done: false }));
  Object.assign(f.meta, { title: name, format: T.label, ptype: type, crew: !!crew, aspect: T.aspect });
  const key = 'filmdesk.p.' + id;
  localStorage.setItem(key, JSON.stringify(f));
  PR.list.push({ id, key, name, type, created: Date.now(), updated: Date.now() });
  return id;
}

/* keep the list's name and date fresh, and back the project up to the account */
const _saveP = save;
let prTouchT;
save = function (now) {
  _saveP(now);
  clearTimeout(prTouchT);
  prTouchT = setTimeout(() => {
    const p = prCur(); if (!p) return;
    p.name = S.meta.title || p.name; p.type = ptypeOf(); p.updated = Date.now(); prStore();
    cloudPush();
  }, 1500);
};

/* ---------- account backup: one row per project in fd_user_projects (photos and files stay on the device) ---------- */
let cloudT, cloudList = null, cloudErr = '';
function cloudPush() {
  clearTimeout(cloudT);
  cloudT = setTimeout(async () => {
    const t = await token(), p = prCur(); if (!t || !p || !Auth.s) return;
    try {
      const r = await fetch(`${SB_URL}/rest/v1/fd_user_projects?on_conflict=user_id,project_id`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: Auth.s.id, project_id: p.id, name: p.name, ptype: p.type, state: S, updated_at: new Date().toISOString() }) });
      if (!r.ok) throw new Error(await r.text()); p.cloud = Date.now(); prStore(); cloudErr = '';
    } catch (e) { cloudErr = 'Backup paused'; }
  }, 6000);
}
async function cloudLoad() {
  const t = await token(); if (!t) { cloudList = null; return; }
  const r = await fetch(`${SB_URL}/rest/v1/fd_user_projects?select=project_id,name,ptype,updated_at&order=updated_at.desc`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` } }).catch(() => null);
  cloudList = r && r.ok ? await r.json() : [];
  if (route === 'projects') render();
}
async function cloudPushAll() {
  const t = await token(); if (!t || !Auth.s) return;
  for (const p of PR.list) {
    const s = p.id === PR.cur ? S : prPeek(p); if (!s) continue;
    await fetch(`${SB_URL}/rest/v1/fd_user_projects?on_conflict=user_id,project_id`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: Auth.s.id, project_id: p.id, name: p.name, ptype: p.type, state: s, updated_at: new Date(p.updated || Date.now()).toISOString() }) }).then(r => { if (r.ok) p.cloud = Date.now(); }).catch(() => {});
  }
  prStore();
}
/* the owner's own film (the budget, kit and plan made with them) is attached to their account the first time they sign in */
async function ownerStarter() {
  const t = await token(); if (!t || !Auth.s) return;
  const flag = 'fd.starter.' + Auth.s.id; if (localStorage.getItem(flag)) return;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/fd_is_owner`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: '{}' }).catch(() => null);
  if (!r || !r.ok || !(await r.json())) return;
  localStorage.setItem(flag, '1');
  if (PR.list.some(p => p.key === 'filmdesk.v2')) return; // this device already has the film; it uploads with the rest
  await cloudLoad(); if ((cloudList || []).some(c => c.ptype === 'feature')) return;
  const f = freshState(); PATCHES.forEach(fn => fn(f));
  Object.assign(f.meta, { title: f.meta.title || 'My film', ptype: 'feature', crew: true });
  const id = 'p' + uid(), key = 'filmdesk.p.' + id;
  localStorage.setItem(key, JSON.stringify(f));
  PR.list.push({ id, key, name: f.meta.title, type: 'feature', created: Date.now(), updated: Date.now() }); prStore();
  toast('Your film is in your projects');
}
async function afterSignIn() { await ownerStarter(); await cloudPushAll(); await cloudLoad(); if (route === 'projects') render(); }
setTimeout(() => { cloudLoad(); if (Auth.s) afterSignIn(); }, 900);

/* ---------- Projects home ---------- */
const ago2 = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
function prStats(s, type) {
  if (!s) return '';
  const n = k => (s[k] || []).length;
  if (type === 'reel' || type === 'youtube') return `${plural(n('posts'), 'post')} · ${(s.posts || []).filter(p => p.status === 'posted').length} posted`;
  if (type === 'ai') return `${plural(n('shots'), 'shot')} · ${(s.shots || []).filter(x => x.aiPrompt).length} prompted`;
  if (type === 'commercial') return `${plural(n('deliv'), 'deliverable')} · ${plural(n('shots'), 'shot')}`;
  if (type === 'doc') return `${plural(n('subjects'), 'subject')} · ${plural(n('selects'), 'select')}`;
  return `${plural(n('scenes'), 'scene')} · ${plural(n('shots'), 'shot')}`;
}
V.projects = {
  title: 'Projects', icon: 'grid',
  render() {
    const signed = !!Auth.s, mine = new Set(PR.list.map(p => p.id));
    const away = (cloudList || []).filter(c => !mine.has(c.project_id));
    const cards = [...PR.list].sort((a, b) => b.updated - a.updated).map(p => {
      const T = PTYPES[p.type] || PTYPES.feature, s = p.id === PR.cur ? S : prPeek(p);
      return `<div class="pj ${p.id === PR.cur ? 'cur' : ''}">
        <button class="pj-main press" data-act="pj-open" data-id="${p.id}"><span class="pj-ic t-${p.type}">${icon(T.icon)}</span>
          <span class="pj-t"><b>${esc((s && s.meta && s.meta.title) || p.name || 'Untitled')}</b><span>${T.label}${s && s.meta && s.meta.crew ? ' · with crew' : ''}</span></span></button>
        <div class="pj-s">${prStats(s, p.type)}</div>
        <div class="pj-f"><span>${p.id === PR.cur ? '<i class="pj-dot"></i>Open now' : 'Edited ' + ago2(p.updated)}${signed && p.cloud ? ' · backed up' : ''}</span>
          <span class="pj-a"><button class="ib sm press" data-act="pj-dup" data-id="${p.id}" title="Duplicate">${icon('paste')}</button><button class="ib sm danger press" data-act="pj-del" data-id="${p.id}" title="Delete">${icon('trash')}</button></span></div></div>`;
    }).join('');
    const em = (Auth.s && Auth.s.email) || '', hr = new Date().getHours();
    const greet = hr < 5 ? 'Up late' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const name = em ? em.split('@')[0].replace(/[._\d]+/g, ' ').trim().split(' ')[0] : '';
    const status = signed ? (cloudErr || (PR.list.some(p => p.cloud) ? 'Backed up to your account' : 'Backing up to your account')) : 'Only on this device';
    return `<header class="hm-top"><a class="hm-logo" href="/"><img class="mark-img" src="/assets/icon.svg" alt=""><span>Film Desk <em>Studios</em></span></a>
        <div class="hm-r"><button class="ib press" data-top="theme" aria-label="Switch theme">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
        <div class="hm-me"><button class="hm-av press" data-act="hm-menu" aria-haspopup="menu" aria-label="Account">${esc((em || '?')[0].toUpperCase())}</button>
          <div class="hm-menu" role="menu"><div class="hm-mh"><b>${esc(em || 'Not logged in')}</b><span>${Auth.plan ? planName(Auth.plan.plan) + ' plan' : 'Free plan'}</span></div>
          <button class="press" role="menuitem" data-act="hm-go" data-to="access">${icon('user')}Account and plans</button>
          ${signed ? `<button class="press" role="menuitem" data-act="hm-out">${icon('logout')}Log out</button>` : `<a class="press" role="menuitem" href="/login">${icon('user')}Log in</a>`}</div></div></div></header>
      <div class="hm-hi"><div><span class="hm-eb">${greet}${name ? ', ' + esc(name[0].toUpperCase() + name.slice(1)) : ''}</span><h1>Your projects</h1><p>${PR.list.length ? `${plural(PR.list.length, 'project')} · ${status}` : 'Start your first project. Pick what you are making and it opens with the pages it needs.'}</p></div>
      </div>
      <div class="pj-grid"><button class="pj pj-new press" data-act="pj-new"><span class="pj-ic">${icon('plus')}</span><b>New project</b><span>Pick what you are making</span></button>${cards}</div>
      ${away.length ? `<section class="card"><div class="card-head"><span class="ttl">In your account, not on this device</span></div>${away.map(c => `<div class="mem"><span class="pj-ic sm t-${c.ptype}">${icon((PTYPES[c.ptype] || PTYPES.feature).icon)}</span><div class="acc-id"><b>${esc(c.name || 'Untitled')}</b><span>${(PTYPES[c.ptype] || PTYPES.feature).label} · saved ${fmtDate(c.updated_at.slice(0, 10))}</span></div><button class="btn ghost press" data-act="pj-restore" data-id="${esc(c.project_id)}">${icon('download')}Bring here</button></div>`).join('')}</section>` : ''}
`;
  },
};
V.psettings = {
  title: 'Project settings', icon: 'settings',
  render() {
    return `${hero('Project settings', esc(S.meta.title || 'Untitled'), 'Name, type and who works on it. The type decides which pages show.')}
      <section class="card"><div class="card-head"><span class="ttl">This project</span><span class="hint">${esc(S.meta.title || 'Untitled')}</span></div><div class="pj-set" data-ro="ok">
        <label><span class="fl">Name</span><input class="field" data-meta="title" value="${esc(S.meta.title || '')}" placeholder="Project name"></label>
        <label><span class="fl">Type</span><select class="sel field" data-meta="ptype">${Object.entries(PTYPES).map(([k, t]) => `<option value="${k}" ${k === ptypeOf() ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label>
        <div class="pj-tg">${segBar('pj-crew', projectCrew() ? 'crew' : 'solo', [['solo', 'Just me'], ['crew', 'With a crew']])}<label class="ck-l">${ck('', S.meta.allPages, 'Show every page')}<span>Show every page</span></label></div></div></section>`;
  },
};
A['pj-open'] = b => { if (b.dataset.id === PR.cur) { go('overview'); return false; } prOpen(b.dataset.id); return false; };
A['pj-crew'] = b => { S.meta.crew = b.dataset.v === 'crew'; buildNav(); };
document.addEventListener('change', e => { const t = e.target; if ((route === 'projects' || route === 'psettings') && t.type === 'checkbox' && t.closest('.pj-tg')) { S.meta.allPages = t.checked; save(true); buildNav(); render(); } if (t.dataset && t.dataset.meta === 'ptype') buildNav(); });
A['pj-new'] = () => {
  let pick = 'short', crew = false;
  const draw = () => openDlg(`<h3>What are you making?</h3><div class="sub">You can change this later. It decides which pages the project opens with.</div>
    <div class="pt-grid">${Object.entries(PTYPES).map(([k, t]) => `<button class="pt-c press ${k === pick ? 'on' : ''}" data-act="pt-pick" data-k="${k}"><span class="pj-ic t-${k}">${icon(t.icon)}</span><b>${t.label}</b><span>${t.line}</span></button>`).join('')}</div>
    <div class="pt-form"><span class="fl">Who is working on it?</span>${segBar('pt-crew', crew ? 'crew' : 'solo', [['solo', 'Just me'], ['crew', 'With a crew']])}</div>
    <form data-form="pj-create" class="pt-form" style="margin-top:10px"><input class="field" name="name" placeholder="Project name" required autocomplete="off">
      <button class="btn press">Create <span class="dot">${icon('right')}</span></button></form>`, { wide: true, rerender: draw });
  A['pt-pick'] = b => { pick = b.dataset.k; const nm = $('#dlg [name=name]').value; draw(); $('#dlg [name=name]').value = nm; return false; };
  A['pt-crew'] = b => { crew = b.dataset.v === 'crew'; const nm = $('#dlg [name=name]').value; draw(); $('#dlg [name=name]').value = nm; return false; };
  FORMS['pj-create'] = f => { const id = prCreate(pick, new FormData(f).get('name').trim() || 'Untitled', crew); prOpen(id); return false; };
  draw(); setTimeout(() => $('#dlg [name=name]')?.focus(), 50); return false;
};
A['pj-dup'] = b => {
  const p = PR.list.find(x => x.id === b.dataset.id); if (!p) return false;
  const s = p.id === PR.cur ? JSON.parse(JSON.stringify(S)) : prPeek(p); if (!s) return false;
  const id = 'p' + uid(), key = 'filmdesk.p.' + id; s.meta.title = (s.meta.title || p.name) + ' copy';
  try { localStorage.setItem(key, JSON.stringify(s)); } catch { toast('Browser storage is full'); return false; }
  PR.list.push({ id, key, name: s.meta.title, type: p.type, created: Date.now(), updated: Date.now() }); prStore(); toast('Duplicated. Photos and files are shared with the original.');
};
A['pj-del'] = b => {
  const p = PR.list.find(x => x.id === b.dataset.id); if (!p) return false;
  const nm = (p.id === PR.cur ? S.meta.title : p.name) || 'Untitled';
  openDlg(`<h3>Delete “${esc(nm)}”?</h3><div class="sub">This removes the project from this device${Auth.s ? ' and from your account' : ''}. It cannot be undone. Save a backup first if you might want it again.</div>
    <div class="dlg-foot"><button class="btn ghost press" data-act="close-dlg">Keep it</button><button class="btn danger press" data-act="pj-del-yes" data-id="${p.id}">Delete project</button></div>`);
  return false;
};
A['pj-del-yes'] = b => { prDelete(b.dataset.id); return false; };
async function prDelete(id) {
  const p = PR.list.find(x => x.id === id); if (!p) return;
  if (id === PR.cur) { save = () => {}; clearTimeout(saveT); clearTimeout(prTouchT); clearTimeout(cloudT); }
  const t = await token();
  if (t) fetch(`${SB_URL}/rest/v1/fd_user_projects?project_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` } }).catch(() => {});
  PR.list = PR.list.filter(x => x.id !== id); window.FD_PROJECTS.list = PR.list;
  if (id === PR.cur) {
    // stop autosave writing the deleted project back
    [p.key, p.key + '.sync', p.key + '.access'].forEach(k => localStorage.removeItem(k));
    PR.cur = PR.list[0] ? PR.list[0].id : null; prStore(); location.hash = '#/projects'; location.reload(); return;
  }
  [p.key, p.key + '.sync', p.key + '.access'].forEach(k => localStorage.removeItem(k));
  prStore(); closeDlg(); toast('Project deleted'); render();
}
A['pj-restore'] = b => { prRestore(b); return false; };
async function prRestore(b) {
  const id = b.dataset.id, t = await token(); if (!t) return;
  b.disabled = true;
  const r = await fetch(`${SB_URL}/rest/v1/fd_user_projects?project_id=eq.${encodeURIComponent(id)}&select=name,ptype,state`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` } }).catch(() => null);
  const row = r && r.ok ? (await r.json())[0] : null;
  if (!row) { b.disabled = false; toast('Could not bring it here'); return; }
  const key = 'filmdesk.p.' + id;
  try { localStorage.setItem(key, JSON.stringify(row.state)); } catch { toast('Browser storage is full'); return; }
  PR.list.push({ id, key, name: row.name, type: row.ptype, created: Date.now(), updated: Date.now(), cloud: Date.now() }); prStore();
  toast('Project is on this device now. Photos and files stay on the device they were added on.'); render();
}
RO_OK.add('pj-open'); RO_OK.add('pj-new');

/* the menu shows which project is open */
const _buildNavP = buildNav;
buildNav = function () {
  _buildNavP();
  const T = PTYPES[ptypeOf()];
  $('#nav').insertAdjacentHTML('afterbegin', `<a class="pj-back press" href="#/projects">${icon('left')}All projects</a><a class="pj-now press ${route === 'psettings' ? 'on' : ''}" href="#/psettings" title="Project settings"><span class="pj-ic sm t-${ptypeOf()}">${icon(T.icon)}</span><span class="pj-t"><b>${esc(S.meta.title || 'Untitled project')}</b><span>${T.label}</span></span>${icon('settings')}</a>`);
};

/* ---------- Client brief, deliverables, approval rounds, quote ---------- */
SEEDS.push(s => { s.deliv = []; s.rounds = []; s.qitems = []; s.posts = []; s.hooks = []; s.aiGens = []; s.aiModels = AI_MODELS(); s.subjects = []; s.selects = []; });
PATCHES.push(s => { ['deliv', 'rounds', 'qitems', 'posts', 'hooks', 'aiGens', 'subjects', 'selects'].forEach(k => { s[k] = s[k] || []; }); s.aiModels = s.aiModels || AI_MODELS(); });
function AI_MODELS() { return [['Veo', 0], ['Kling', 0], ['Runway', 0], ['Wan (on my computer)', 0], ['Midjourney', 0]].map(([name, cost]) => ({ id: uid(), name, cost, unit: '₹ per generation' })); }
Object.assign(TYPE, { deliv: 'Deliverable', rounds: 'Feedback round', qitems: 'Quote line', posts: 'Post', aiGens: 'Generation', aiModels: 'AI model', subjects: 'Interview subject', selects: 'Select' });
NEW.deliv = () => ({ id: uid(), name: '', platform: '', aspect: '16:9', dur: '', due: '', status: 'To do', notes: '' });
NEW.rounds = () => ({ id: uid(), round: String(S.rounds.length + 1), date: isoDay(0), from: '', notes: '', status: 'Changes asked' });
NEW.qitems = () => ({ id: uid(), label: '', qty: '1', unit: 'day', rate: '' });

const DELIV_PRESETS = [['Hero film', 'YouTube / web', '16:9', '60 s'], ['TV commercial', 'TV', '16:9', '30 s'], ['Cut-down', 'TV / web', '16:9', '15 s'], ['Bumper', 'YouTube', '16:9', '6 s'], ['Reel', 'Instagram', '9:16', '30 s'], ['Story', 'Instagram', '9:16', '15 s'], ['Feed video', 'Instagram', '4:5', '30 s'], ['Short', 'YouTube Shorts', '9:16', '45 s'], ['Square', 'Facebook', '1:1', '20 s'], ['Stills', 'Print / web', '3:2', '10 photos']];
const Q_PRESETS = [['Concept and treatment', 1, 'job'], ['Pre-production', 1, 'day'], ['Shoot day, director and camera', 1, 'day'], ['Camera and lens kit', 1, 'day'], ['Lighting kit', 1, 'day'], ['Sound recordist and kit', 1, 'day'], ['Edit', 2, 'day'], ['Colour grade', 1, 'day'], ['Sound mix and music licence', 1, 'job'], ['Motion graphics', 1, 'job'], ['Extra revision round', 1, 'round'], ['Talent', 1, 'day'], ['Location', 1, 'day'], ['Travel', 1, 'job'], ['AI generation credits', 1, 'job'], ['Reel, shot and edited', 1, 'piece']];
const qCalc = () => {
  const sub = S.qitems.reduce((a, q) => a + kn(q.qty) * kn(q.rate), 0), m = S.meta;
  const usage = sub * kn(m.q_usage) / 100, rush = sub * kn(m.q_rush) / 100, disc = (sub + usage + rush) * kn(m.q_disc) / 100;
  const taxable = sub + usage + rush - disc, gst = taxable * kn(m.q_gst ?? 18) / 100, total = taxable + gst;
  return { sub, usage, rush, disc, taxable, gst, total, adv: total * kn(m.q_adv ?? 50) / 100 };
};
const mInp = (k, ph, extra = '') => `<input class="field" data-meta="${k}" value="${esc(S.meta[k] ?? '')}" placeholder="${esc(ph)}" ${extra}>`;
const mArea = (k, ph, rows = 2) => `<textarea class="field" data-meta="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(S.meta[k] || '')}</textarea>`;
const lab = (l, x) => `<label class="bf"><span class="fl">${l}</span>${x}</label>`;

V.brief = {
  title: 'Client & brief', icon: 'brief',
  badge() { const n = S.deliv.filter(d => d.status !== 'Delivered').length; return n || ''; },
  render() {
    const tab = S.opts.brTab || 'brief', q = qCalc();
    const tabs = segBar('br-tab', tab, [['brief', 'Brief'], ['deliv', `Deliverables (${S.deliv.length})`], ['rounds', `Feedback (${S.rounds.length})`], ['quote', 'Quote']]);
    let body = '';
    if (tab === 'brief') body = `<section class="card"><div class="card-head"><span class="ttl">The client</span></div><div class="bf-g">
        ${lab('Client', mInp('b_client', 'Company'))}${lab('Brand or product', mInp('b_brand', 'What we are selling'))}${lab('Contact', mInp('b_contact', 'Name'))}${lab('Phone or email', mInp('b_reach', 'How to reach them'))}</div></section>
      <section class="card"><div class="card-head"><span class="ttl">The brief</span><span class="hint">Get these answered before you quote</span></div><div class="bf-g c1">
        ${lab('What should this film do?', mArea('b_objective', 'Sell, launch, explain, make people feel something. One sentence.'))}
        ${lab('Who is it for?', mArea('b_audience', 'Age, city, what they care about, where they will watch it'))}
        ${lab('The one thing they must remember', mArea('b_message', 'A single line'))}
        ${lab('Must include', mArea('b_mandatory', 'Logo, pack shot, offer, disclaimer, website, music'))}
        ${lab('Tone and references', mArea('b_tone', 'Three words, and links to films they like'))}</div>
        <div class="bf-g">${lab('Budget range', mInp('b_budget', 'What they can spend'))}${lab('Final delivery', mInp('b_deadline', '', 'type="date"'))}</div></section>
      <section class="card"><div class="card-head"><span class="ttl">Usage rights</span><span class="hint">Usage is priced separately. TV and outdoor cost more than social.</span></div><div class="bf-g">
        ${lab('Media', mInp('b_media', 'Social, digital ads, TV, cinema, outdoor'))}${lab('Territory', mInp('b_territory', 'India, worldwide'))}${lab('Term', mInp('b_term', '1 year'))}</div></section>`;
    if (tab === 'deliv') body = `<section class="card"><div class="card-head"><span class="ttl">Deliverables</span>${btn('Add', 'add', 'data-c="deliv"')}</div>
      <div class="fchips">${DELIV_PRESETS.map((d, i) => fchip(false, `${icon('plus')}${d[0]} <span class="c">${d[2]}</span>`, 'dv-pre', `data-i="${i}"`)).join('')}</div>
      ${S.deliv.length ? `<div class="dv-list">${S.deliv.map(d => `<div class="dv ${d.status === 'Delivered' ? 'done' : ''}" data-c="deliv" data-id="${d.id}">
        <input class="bare b" data-k="name" value="${esc(d.name)}" placeholder="Name">
        <input class="field" data-k="platform" value="${esc(d.platform)}" placeholder="Platform">
        ${sel('aspect', d.aspect, ['16:9', '9:16', '4:5', '1:1', '2.39:1', '3:2', '4:3'])}
        <input class="field" data-k="dur" value="${esc(d.dur)}" placeholder="Length">
        <input class="field" type="date" data-k="due" value="${esc(d.due)}">
        ${sel('status', d.status, ['To do', 'In edit', 'Sent', 'Approved', 'Delivered'])}${acts(S.deliv, d)}</div>`).join('')}</div>` : empty('No deliverables yet', 'Tap a format above. Every version the client gets is one line: the hero film, cut-downs, verticals, stills.')}</section>`;
    if (tab === 'rounds') body = `<section class="card"><div class="card-head"><span class="ttl">Feedback rounds</span>${btn('Add a round', 'add', 'data-c="rounds"')}</div>
      <p class="hint">Write how many revision rounds the quote includes (${esc(S.meta.q_rounds || '2')}). Rounds past that are billed.</p>
      ${S.rounds.length ? S.rounds.map((r, i) => `<div class="rd ${i >= kn(S.meta.q_rounds || 2) ? 'over' : ''}" data-c="rounds" data-id="${r.id}">
        <span class="rd-n">R${esc(r.round)}</span><div class="rd-b"><div class="rd-top"><input class="field" type="date" data-k="date" value="${esc(r.date)}"><input class="field" data-k="from" value="${esc(r.from)}" placeholder="Who sent it">${sel('status', r.status, ['Sent to client', 'Changes asked', 'Approved'])}${acts(S.rounds, r)}</div>
        <textarea class="field" data-k="notes" rows="3" placeholder="Paste their notes. One change per line makes it easy to tick off.">${esc(r.notes)}</textarea>${i >= kn(S.meta.q_rounds || 2) ? '<span class="rd-warn">Past the included rounds: bill this one</span>' : ''}</div></div>`).join('') : empty('No feedback yet', 'Log each round of client notes so nobody argues later about what was asked.')}</section>`;
    if (tab === 'quote') body = `<section class="card"><div class="card-head"><span class="ttl">Quote lines</span><div style="display:flex;gap:8px">${btn('Add a line', 'add', 'data-c="qitems"')}</div></div>
      <div class="fchips">${Q_PRESETS.map((p, i) => fchip(false, `${icon('plus')}${p[0]}`, 'q-pre', `data-i="${i}"`)).join('')}</div>
      ${S.qitems.length ? `<div class="qt-list"><div class="qt head"><span>Item</span><span>Qty</span><span>Unit</span><span>Rate</span><span>Amount</span><span></span></div>${S.qitems.map(x => `<div class="qt" data-c="qitems" data-id="${x.id}"><input class="field" data-k="label" value="${esc(x.label)}" placeholder="What"><input class="field" data-k="qty" value="${esc(x.qty)}" inputmode="decimal"><input class="field" data-k="unit" value="${esc(x.unit)}"><input class="field" data-k="rate" value="${esc(x.rate)}" inputmode="decimal" placeholder="0"><b class="qt-amt">${money(kn(x.qty) * kn(x.rate))}</b>${acts(S.qitems, x)}</div>`).join('')}</div>` : empty('No lines yet', 'Tap the items above, then put in your rates.')}</section>
      <section class="card"><div class="card-head"><span class="ttl">Totals and terms</span><button class="btn ghost press" data-act="print-doc" data-doc="quote">${icon('print')}Print ${S.meta.q_kind === 'invoice' ? 'invoice' : 'quote'}</button></div>
        <div class="bf-g">${lab('Document', `<select class="sel field" data-meta="q_kind"><option value="quote">Quote</option><option value="invoice" ${S.meta.q_kind === 'invoice' ? 'selected' : ''}>Invoice</option></select>`)}${lab('Number', mInp('q_no', 'Q-001'))}${lab('Usage fee (%)', mInp('q_usage', '0', 'inputmode="decimal"'))}${lab('Rush fee (%)', mInp('q_rush', '0', 'inputmode="decimal"'))}${lab('Discount (%)', mInp('q_disc', '0', 'inputmode="decimal"'))}${lab('GST (%)', mInp('q_gst', '18', 'inputmode="decimal"'))}${lab('Advance (%)', mInp('q_adv', '50', 'inputmode="decimal"'))}${lab('Revision rounds included', mInp('q_rounds', '2', 'inputmode="numeric"'))}</div>
        <div class="m-res qt-res"><div><span class="sl">Subtotal</span><b>${money(q.sub)}</b></div><div><span class="sl">Usage + rush</span><b>${money(q.usage + q.rush)}</b></div><div><span class="sl">GST</span><b>${money(q.gst)}</b></div><div class="warn"><span class="sl">Total</span><b>${money(q.total)}</b><span class="hint">Advance ${money(q.adv)}</span></div></div>
        ${lab('Terms', mArea('q_terms', 'Validity, payment terms, what counts as a revision, who owns the raw footage', 3))}${lab('Payment details', mArea('q_pay', 'UPI ID or bank details for the client', 2))}</section>`;
    return `${hero('Client & brief', S.meta.b_client ? esc(S.meta.b_client) + (S.meta.b_brand ? ' · ' + esc(S.meta.b_brand) : '') : 'Who it is for and what they need.', 'The brief, every deliverable, each round of feedback, and a quote or invoice that adds itself up.')}<div data-ro="ok">${tabs}</div>${body}`;
  },
  live(t) { if (t.dataset.meta && /^q_/.test(t.dataset.meta) || t.dataset.k === 'qty' || t.dataset.k === 'rate') { clearTimeout(this._t); this._t = setTimeout(() => render(), 500); } },
};
A['br-tab'] = b => { S.opts.brTab = b.dataset.v; };
A['dv-pre'] = b => { const [name, platform, aspect, dur] = DELIV_PRESETS[b.dataset.i]; S.deliv.push(Object.assign(NEW.deliv(), { name, platform, aspect, dur })); };
A['q-pre'] = b => { const [label, qty, unit] = Q_PRESETS[b.dataset.i]; S.qitems.push(Object.assign(NEW.qitems(), { label, qty: String(qty), unit })); };
DOCS.quote = () => {
  const q = qCalc(), m = S.meta, inv = m.q_kind === 'invoice';
  return `<div class="paper">${head(inv ? 'Invoice' : 'Quote', esc(m.q_no || ''), [['From', esc(m.company || m.title || '')], ['For', esc(m.b_client || '')], ['Date', fmtDate(isoDay(0))], ['Project', esc(m.title || '')]])}
    <table class="pt"><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th style="text-align:right">Rate</th><th style="text-align:right">Amount</th></tr></thead><tbody>
    ${S.qitems.map(x => `<tr><td>${esc(x.label)}</td><td>${esc(x.qty)}</td><td>${esc(x.unit)}</td><td style="text-align:right">${money(kn(x.rate))}</td><td style="text-align:right">${money(kn(x.qty) * kn(x.rate))}</td></tr>`).join('')}
    <tr><td colspan="4" style="text-align:right">Subtotal</td><td style="text-align:right">${money(q.sub)}</td></tr>
    ${q.usage ? `<tr><td colspan="4" style="text-align:right">Usage (${esc(m.b_media || '')} ${esc(m.b_territory || '')} ${esc(m.b_term || '')})</td><td style="text-align:right">${money(q.usage)}</td></tr>` : ''}
    ${q.rush ? `<tr><td colspan="4" style="text-align:right">Rush</td><td style="text-align:right">${money(q.rush)}</td></tr>` : ''}
    ${q.disc ? `<tr><td colspan="4" style="text-align:right">Discount</td><td style="text-align:right">-${money(q.disc)}</td></tr>` : ''}
    <tr><td colspan="4" style="text-align:right">GST ${esc(m.q_gst ?? 18)}%</td><td style="text-align:right">${money(q.gst)}</td></tr>
    <tr><td colspan="4" style="text-align:right"><b>Total</b></td><td style="text-align:right"><b>${money(q.total)}</b></td></tr>
    ${inv ? '' : `<tr><td colspan="4" style="text-align:right">Advance to start (${esc(m.q_adv ?? 50)}%)</td><td style="text-align:right">${money(q.adv)}</td></tr>`}</tbody></table>
    <p style="font-size:12px;margin-top:18px">Includes ${esc(m.q_rounds || '2')} revision rounds. Deliverables: ${S.deliv.map(d => esc(`${d.name} ${d.aspect} ${d.dur}`)).join(', ') || 'as agreed'}.</p>
    ${m.q_terms ? `<p style="font-size:12px;white-space:pre-wrap">${esc(m.q_terms)}</p>` : ''}${m.q_pay ? `<p style="font-size:12px;white-space:pre-wrap"><b>Payment</b><br>${esc(m.q_pay)}</p>` : ''}</div>`;
};

/* ---------- Content planner: reels, shorts, YouTube ---------- */
const PC_STATUS = [['idea', 'Ideas'], ['script', 'Scripting'], ['ready', 'Ready to shoot'], ['shot', 'Shot'], ['edit', 'Editing'], ['sched', 'Scheduled'], ['posted', 'Posted']];
const PC_PLAT = ['Instagram', 'YouTube', 'YouTube Shorts', 'TikTok', 'Facebook', 'LinkedIn', 'X', 'Snapchat'];
const PC_FORMAT = ['Reel', 'Short', 'Long video', 'Carousel', 'Story', 'Post', 'Live', 'Podcast clip'];
const CAP_LIMIT = { Instagram: 2200, TikTok: 4000, 'YouTube Shorts': 100, YouTube: 100, Facebook: 2200, LinkedIn: 3000, X: 280, Snapchat: 250 };
NEW.posts = () => ({ id: uid(), title: '', platform: 'Instagram', format: 'Reel', pillar: '', status: 'idea', date: '', hook: '', caption: '', tags: '', cta: '', link: '', views: '', likes: '', comments: '', shares: '', saves: '', follows: '', beats: [{ t: '0', vis: '', txt: '', vo: '' }, { t: '3', vis: '', txt: '', vo: '' }, { t: '15', vis: '', txt: '', vo: '' }, { t: '25', vis: '', txt: 'Call to action', vo: '' }] });
const pcER = p => { const v = kn(p.views); return v ? (kn(p.likes) + kn(p.comments) + kn(p.shares) + kn(p.saves)) / v * 100 : 0; };
const pcPillars = () => (S.meta.pillars || '').split(',').map(x => x.trim()).filter(Boolean);
const kfmt = v => { v = kn(v); return v >= 1e6 ? (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : String(Math.round(v)); };

V.content = {
  title: 'Content planner', icon: 'phone',
  badge() { const t0 = isoDay(0), n = S.posts.filter(p => p.status !== 'posted' && p.date && p.date <= t0).length; return n || ''; },
  render() {
    const tab = S.opts.pcTab || 'board', P = S.posts;
    const tabs = segBar('pc-tab', tab, [['board', 'Board'], ['cal', 'Calendar'], ['hooks', `Hooks (${S.hooks.length})`], ['results', 'Results']]);
    let body = '';
    if (tab === 'board') body = `<form class="pc-quick" data-form="pc-quick"><input class="field" name="t" placeholder="New idea, then Enter" autocomplete="off"><button class="btn press">Add <span class="dot">${icon('plus')}</span></button></form>
      <div class="pc-pill">${lab('Content pillars, comma separated', mInp('pillars', 'Behind the scenes, gear tips, client work, tutorials'))}</div>
      <div class="pc-board">${PC_STATUS.map(([k, l], ci) => { const L = P.filter(p => p.status === k); return `<div class="pc-col"><div class="pc-ch"><b>${l}</b><span>${L.length}</span></div>
        ${L.map(p => `<div class="pc-card"><button class="pc-open press" data-act="pc-open" data-id="${p.id}"><b>${esc(p.title || p.hook || 'Untitled')}</b><span>${esc(p.platform)} · ${esc(p.format)}${p.date ? ' · ' + fmtDate(p.date) : ''}</span>${p.pillar ? `<i>${esc(p.pillar)}</i>` : ''}${k === 'posted' && p.views ? `<em>${kfmt(p.views)} views</em>` : ''}</button>
          <div class="pc-mv">${ci ? `<button class="ib sm press" data-act="pc-mv" data-id="${p.id}" data-d="-1" title="Back" style="transform:scaleX(-1)">${icon('right')}</button>` : '<span></span>'}${ci < PC_STATUS.length - 1 ? `<button class="ib sm press" data-act="pc-mv" data-id="${p.id}" data-d="1" title="Next stage">${icon('right')}</button>` : ''}</div></div>`).join('')}</div>`; }).join('')}</div>`;
    if (tab === 'cal') {
      const off = S.opts.pcMon || 0, d0 = new Date(); d0.setDate(1); d0.setMonth(d0.getMonth() + off);
      const y = d0.getFullYear(), mo = d0.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate(), t0 = isoDay(0);
      const cells = []; for (let i = 0; i < first; i++) cells.push('<div class="pcd x"></div>');
      for (let d = 1; d <= days; d++) { const iso = `${y}-${pad(mo + 1)}-${pad(d)}`, L = P.filter(p => p.date === iso); cells.push(`<div class="pcd ${iso === t0 ? 'today' : ''}"><span class="pcd-n">${d}</span>${L.map(p => `<button class="pcd-p press s-${p.status}" data-act="pc-open" data-id="${p.id}">${esc(p.title || p.hook || 'Post')}</button>`).join('')}</div>`); }
      const und = P.filter(p => !p.date && p.status !== 'posted');
      body = `<section class="card"><div class="card-head"><span class="ttl">${d0.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</span><div style="display:flex;gap:6px"><button class="ib press" data-act="pc-mon" data-d="-1" title="Previous month" style="transform:scaleX(-1)">${icon('right')}</button><button class="btn ghost press" data-act="pc-mon" data-d="0">Today</button><button class="ib press" data-act="pc-mon" data-d="1" title="Next month">${icon('right')}</button></div></div>
        <div class="pc-cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="pcd-h">${d}</div>`).join('')}${cells.join('')}</div></section>
        ${und.length ? `<section class="card"><div class="card-head"><span class="ttl">No date yet</span></div><div class="fchips">${und.map(p => `<button class="fchip press" data-act="pc-open" data-id="${p.id}">${esc(p.title || p.hook || 'Untitled')}</button>`).join('')}</div></section>` : ''}`;
    }
    if (tab === 'hooks') body = `<section class="card"><div class="card-head"><span class="ttl">Hook bank</span><a class="btn ghost press" href="#/tools" data-act="pc-hooktool">${icon('spark')}Hook writer</a></div>
      <form class="pc-quick" data-form="pc-hook"><input class="field" name="t" placeholder="Save a hook you liked, then Enter" autocomplete="off"><button class="btn press">Save <span class="dot">${icon('plus')}</span></button></form>
      ${S.hooks.length ? S.hooks.map(h => `<div class="hk"><span>${esc(h.t)}</span><button class="btn ghost press" data-act="hk-use" data-id="${h.id}">${icon('plus')}New post</button><button class="ib sm danger press" data-act="hk-del" data-id="${h.id}" title="Remove">${icon('x')}</button></div>`).join('') : empty('No hooks saved', 'The first two seconds decide everything. Keep every good opening line here, and turn one into a post when you need it.')}</section>`;
    if (tab === 'results') {
      const done = P.filter(p => p.status === 'posted'), tv = done.reduce((a, p) => a + kn(p.views), 0), withV = done.filter(p => kn(p.views));
      const er = withV.length ? withV.reduce((a, p) => a + pcER(p), 0) / withV.length : 0, best = [...withV].sort((a, b) => kn(b.views) - kn(a.views))[0], bestEr = [...withV].sort((a, b) => pcER(b) - pcER(a))[0];
      const byP = pcPillars().map(pl => { const L = withV.filter(p => p.pillar === pl); return [pl, L.length, L.length ? L.reduce((a, p) => a + kn(p.views), 0) / L.length : 0]; }).filter(x => x[1]);
      body = `<div class="wr-s"><div><b>${done.length}</b><span>posted</span></div><div><b>${kfmt(tv)}</b><span>total views</span></div><div><b>${er.toFixed(1)}%</b><span>average engagement</span></div><div><b>${kfmt(done.reduce((a, p) => a + kn(p.follows), 0))}</b><span>new followers</span></div></div>
        ${best ? `<section class="card"><div class="card-head"><span class="ttl">What worked</span></div><div class="pc-best"><button class="press" data-act="pc-open" data-id="${best.id}"><span class="sl">Most views</span><b>${esc(best.title || best.hook)}</b><span>${kfmt(best.views)} views</span></button>${bestEr ? `<button class="press" data-act="pc-open" data-id="${bestEr.id}"><span class="sl">Best engagement</span><b>${esc(bestEr.title || bestEr.hook)}</b><span>${pcER(bestEr).toFixed(1)}%</span></button>` : ''}</div>
          ${byP.length ? `<div class="pc-bars">${byP.map(([pl, c, av]) => `<div><span>${esc(pl)} <i>${plural(c, 'post')}</i></span><span class="cr-bar"><i style="width:${av / Math.max(...byP.map(x => x[2])) * 100}%"></i></span><b>${kfmt(av)}</b></div>`).join('')}</div><p class="hint">Average views per post by pillar. Make more of the top one.</p>` : ''}</section>` : ''}
        <section class="card"><div class="card-head"><span class="ttl">Every posted piece</span><span class="hint">Log the numbers 48 hours after posting</span></div>
        ${done.length ? `<div class="pc-res"><div class="pr head"><span>Post</span><span>Views</span><span>Likes</span><span>Comments</span><span>Shares</span><span>Saves</span><span>Follows</span><span>Eng.</span></div>${done.map(p => `<div class="pr" data-c="posts" data-id="${p.id}"><button class="link press" data-act="pc-open" data-id="${p.id}">${esc(p.title || p.hook || 'Untitled')}</button>${['views', 'likes', 'comments', 'shares', 'saves', 'follows'].map(k => `<input class="field" data-k="${k}" value="${esc(p[k])}" inputmode="numeric">`).join('')}<b>${pcER(p).toFixed(1)}%</b></div>`).join('')}</div>` : empty('Nothing posted yet', 'Move a post to Posted on the board, then log its numbers here.')}</section>`;
    }
    return `${hero('Content planner', `${plural(P.filter(p => p.status !== 'posted').length, 'post')} in the pipeline, ${P.filter(p => p.status === 'posted').length} posted.`, 'Ideas to posted: a hook and a second-by-second script for each piece, a calendar, and the numbers that tell you what to make next.')}<div data-ro="ok">${tabs}</div>${body}`;
  },
  live(t) { if (t.closest('.pc-res')) { clearTimeout(this._t); this._t = setTimeout(render, 800); } },
};
A['pc-tab'] = b => { S.opts.pcTab = b.dataset.v; };
A['pc-mon'] = b => { const d = +b.dataset.d; S.opts.pcMon = d ? (S.opts.pcMon || 0) + d : 0; };
A['pc-mv'] = b => { const p = rec('posts', b.dataset.id), i = PC_STATUS.findIndex(s => s[0] === p.status); p.status = PC_STATUS[Math.max(0, Math.min(PC_STATUS.length - 1, i + +b.dataset.d))][0]; if (p.status === 'posted' && !p.date) p.date = isoDay(0); };
FORMS['pc-quick'] = f => { const t = new FormData(f).get('t').trim(); if (!t) return false; S.posts.push(Object.assign(NEW.posts(), { title: t })); };
FORMS['pc-hook'] = f => { const t = new FormData(f).get('t').trim(); if (!t) return false; S.hooks.push({ id: uid(), t }); };
A['hk-use'] = b => { const h = S.hooks.find(x => x.id === b.dataset.id); const p = Object.assign(NEW.posts(), { hook: h.t, title: h.t.slice(0, 60) }); p.beats[0].txt = h.t; S.posts.push(p); save(true); pcEdit(p.id); return false; };
A['hk-del'] = b => { S.hooks = S.hooks.filter(x => x.id !== b.dataset.id); };
A['pc-hooktool'] = () => { S.opts.toolTab = 'hooks'; save(true); go('tools'); return false; };
A['pc-open'] = b => { pcEdit(b.dataset.id); return false; };
function pcEdit(id) {
  const draw = () => {
    const p = rec('posts', id); if (!p) return closeDlg();
    const lim = CAP_LIMIT[p.platform] || 2200, tags = (p.tags.match(/#\w+/g) || []).length;
    openDlg(`<div data-c="posts" data-id="${p.id}" class="pce">
      <div class="pce-top"><input class="bare pce-t" data-k="title" value="${esc(p.title)}" placeholder="Working title"><button class="ib danger press" data-act="pc-del" data-id="${p.id}" title="Delete post">${icon('trash')}</button></div>
      <div class="pce-meta">${sel('platform', p.platform, PC_PLAT)}${sel('format', p.format, PC_FORMAT)}${sel('status', p.status, PC_STATUS)}${pcPillars().length ? sel('pillar', p.pillar, [['', 'No pillar'], ...pcPillars()]) : ''}<input class="field" type="date" data-k="date" value="${esc(p.date)}" aria-label="Post date"></div>
      <label class="bf"><span class="fl">Hook: the first two seconds</span><textarea class="field pce-hook" data-k="hook" rows="2" placeholder="Say the payoff first. Make them need the next line.">${esc(p.hook)}</textarea></label>
      <div class="pce-sh"><span class="fl">Script, second by second</span><button class="btn ghost press" data-act="pb-add" data-id="${p.id}">${icon('plus')}Beat</button></div>
      <div class="pce-beats"><div class="pbr head"><span>Sec</span><span>What we see</span><span>Text on screen</span><span>Voice or line</span><span></span></div>${(p.beats || []).map((x, i) => `<div class="pbr"><input class="field" data-pb="${i}" data-f="t" value="${esc(x.t)}" inputmode="decimal"><textarea class="field" data-pb="${i}" data-f="vis" rows="1" placeholder="Shot">${esc(x.vis)}</textarea><textarea class="field" data-pb="${i}" data-f="txt" rows="1" placeholder="Caption on screen">${esc(x.txt)}</textarea><textarea class="field" data-pb="${i}" data-f="vo" rows="1" placeholder="What is said">${esc(x.vo)}</textarea><button class="ib sm danger press" data-act="pb-del" data-id="${p.id}" data-i="${i}" title="Remove">${icon('x')}</button></div>`).join('')}</div>
      <p class="hint">Runs about ${kn((p.beats || []).slice(-1)[0]?.t) + 5} seconds. Keep text in the middle of the frame, away from the buttons.</p>
      <label class="bf"><span class="fl">Caption <i class="pce-cnt" id="pcCnt">${p.caption.length} / ${lim}</i></span><textarea class="field" id="pcCap" data-k="caption" rows="4" placeholder="First line shows before “more”. Make it count.">${esc(p.caption)}</textarea></label>
      <div class="bf-g"><label class="bf"><span class="fl">Hashtags <i id="pcTags">${tags}</i></span><input class="field" id="pcTagIn" data-k="tags" value="${esc(p.tags)}" placeholder="#filmmaking #bts"></label><label class="bf"><span class="fl">Call to action</span><input class="field" data-k="cta" value="${esc(p.cta)}" placeholder="Save this for your next shoot"></label><label class="bf"><span class="fl">Link once posted</span><input class="field" data-k="link" value="${esc(p.link)}" placeholder="https://"></label></div>
      <div class="dlg-foot"><button class="btn ghost press" data-act="kit-copy" data-text="${esc([p.caption, p.tags].filter(Boolean).join('\n\n'))}">${icon('paste')}Copy caption</button><button class="btn press" data-act="close-dlg">Done</button></div></div>`, { wide: true, rerender: draw, onClose: () => render() });
    const cap = $('#pcCap'), cnt = $('#pcCnt'), ti = $('#pcTagIn'), tn = $('#pcTags');
    cap && cap.addEventListener('input', () => { cnt.textContent = `${cap.value.length} / ${lim}`; cnt.classList.toggle('neg', cap.value.length > lim); });
    ti && ti.addEventListener('input', () => { const n2 = (ti.value.match(/#\w+/g) || []).length; tn.textContent = n2; tn.classList.toggle('neg', n2 > 30); });
  };
  draw();
}
document.addEventListener('input', e => { const t = e.target; if (t.dataset.pb === undefined) return; const p = rec('posts', t.closest('[data-id]').dataset.id); if (!p) return; p.beats[+t.dataset.pb][t.dataset.f] = t.value; save(); });
A['pb-add'] = b => { const p = rec('posts', b.dataset.id); const last = p.beats.slice(-1)[0]; p.beats.push({ t: String(last ? kn(last.t) + 5 : 0), vis: '', txt: '', vo: '' }); };
A['pb-del'] = b => { const p = rec('posts', b.dataset.id); p.beats.splice(+b.dataset.i, 1); };
A['pc-del'] = b => { S.posts = S.posts.filter(p => p.id !== b.dataset.id); closeDlg(); toast('Post deleted'); };
RO_OK.add('pc-tab'); RO_OK.add('pc-open'); RO_OK.add('pc-mon');

/* ---------- AI film desk ---------- */
const SIZE_W = { WS: 'wide shot', EWS: 'extreme wide shot', FS: 'full shot', MS: 'medium shot', MCU: 'medium close-up', CU: 'close-up', ECU: 'extreme close-up', OTS: 'over-the-shoulder shot', POV: 'point-of-view shot', 'Two-shot': 'two-shot', Insert: 'insert shot', Aerial: 'aerial shot' };
const MOVE_W = { Static: 'locked-off camera', Pan: 'slow pan', Tilt: 'slow tilt', 'Push in': 'slow push in', 'Pull out': 'slow pull out', Dolly: 'dolly move', Tracking: 'tracking shot', Slider: 'gentle slider move', Handheld: 'handheld camera', Gimbal: 'smooth gimbal move', 'Crane / Jib': 'crane move', Drone: 'drone shot', Zoom: 'slow zoom' };
const PB_VOCAB = [
  ['Shot', ['extreme wide shot', 'wide shot', 'medium shot', 'close-up', 'extreme close-up', 'over-the-shoulder', 'low angle', 'high angle', 'top-down', 'dutch angle']],
  ['Camera', ['locked-off', 'slow push in', 'dolly left', 'tracking shot', 'handheld', 'crane up', 'orbit around subject', 'whip pan', 'rack focus']],
  ['Lens', ['14mm wide lens', '24mm', '35mm', '50mm', '85mm portrait lens', 'anamorphic lens', 'shallow depth of field', 'deep focus', 'lens flare']],
  ['Light', ['golden hour', 'blue hour', 'overcast soft light', 'hard noon sun', 'neon light', 'practical lamps', 'candlelight', 'moonlight', 'rim light', 'volumetric haze', 'low-key', 'high-key']],
  ['Look', ['35mm film grain', '16mm film', 'Kodak Vision3 500T', 'teal and orange', 'desaturated', 'pastel palette', 'black and white', 'documentary realism', 'anime', 'claymation', 'oil painting']],
  ['Weather', ['light rain', 'snow falling', 'fog', 'dust in the air', 'wind in the trees', 'storm clouds']],
  ['Mood', ['quiet and tense', 'dreamlike', 'joyful', 'melancholy', 'eerie', 'epic']],
];
const shotLab = x => { const sc = sceneById(x.sceneId); return `${sc ? 'Sc ' + sc.no + ' · ' : ''}${x.no || ''} ${x.size || ''}`; };
function aiBuild(x) {
  const sc = sceneById(x.sceneId), m = S.meta;
  const who = sc ? (sc.castIds || []).map(id => S.cast.find(c => c.id === id)).filter(c => c && c.aiLook).map(c => `${c.character}: ${c.aiLook}`) : [];
  const loc = sc && sc.locationId ? S.locations.find(l => l.id === sc.locationId) : null;
  return [[SIZE_W[x.size] || x.size, x.lens ? `${x.lens} lens` : '', MOVE_W[x.move] || ''].filter(Boolean).join(', '),
    x.desc, sc ? `${sc.ie === 'EXT' ? 'exterior' : 'interior'}, ${sc.set || ''}, ${(sc.tod || '').toLowerCase()}` : '', loc && loc.aiLook ? loc.aiLook : '',
    ...who, m.ai_style, m.ai_light, m.ai_palette, `aspect ratio ${m.ai_aspect || '16:9'}`].filter(s => s && String(s).trim()).join('. ') + '.';
}
const aiCost = g => { const md = S.aiModels.find(m => m.id === g.modelId); return kn(g.n || 1) * (md ? kn(md.cost) : 0); };
V.ai = {
  title: 'AI film desk', icon: 'spark',
  badge() { return S.shots.length ? `${S.shots.filter(x => x.aiPrompt).length}/${S.shots.length}` : ''; },
  render() {
    const tab = S.opts.aiTab || 'shots';
    const tabs = segBar('ai-tab', tab, [['shots', 'Shots'], ['make', 'Generate'], ['bible', 'Style bible'], ['build', 'Prompt builder'], ['log', 'Generations and credits']]);
    let body = '';
    if (tab === 'shots') {
      const byScene = S.scenes.map(sc => [sc, sceneShots(sc.id)]).filter(([, l]) => l.length);
      body = byScene.length ? byScene.map(([sc, L]) => `<section class="card"><div class="card-head"><span class="ttl">Scene ${esc(sc.no)} ${esc(sc.set || '')}</span><span class="hint">${L.filter(x => x.aiPrompt).length} of ${L.length} prompted</span></div>
        ${L.map(x => { const gens = S.aiGens.filter(g => g.shotId === x.id), kept = gens.some(g => g.kept); return `<div class="ais ${kept ? 'kept' : ''}" data-c="shots" data-id="${x.id}">
          <div class="ais-f">${x.aiPick && /^https:\/\//.test(x.aiPick) ? (x.aiPickKind === 'image' ? `<img src="${esc(x.aiPick)}" alt="" referrerpolicy="no-referrer">` : `<video src="${esc(x.aiPick)}" muted playsinline preload="metadata"></video>`) : x.photo ? `<img data-img="${x.photo}" alt="">` : `<span>${esc(x.no || '')}</span>`}</div>
          <div class="ais-b"><div class="ais-top"><b>${esc(shotLab(x))}</b><span class="hint">${esc(x.desc || '')}</span></div>
            <textarea class="field" data-k="aiPrompt" rows="3" placeholder="Prompt for this shot. Tap Build to write one from the shot, the scene and the style bible.">${esc(x.aiPrompt || '')}</textarea>
            <div class="ais-a">${sel('aiModel', x.aiModel || '', [['', 'Model'], ...S.aiModels.map(m => [m.id, m.name])])}<input class="field" data-k="aiSeed" value="${esc(x.aiSeed || '')}" placeholder="Seed" style="width:110px">
              <button class="btn ghost press" data-act="ai-build" data-id="${x.id}">${icon('spark')}Build</button><button class="btn ghost press" data-act="kit-copy" data-text="${esc(x.aiPrompt || '')}">${icon('paste')}Copy</button>
              <button class="btn press" data-act="aig-open" data-id="${x.id}">${icon('spark')}Generate</button><button class="btn ghost press" data-act="ai-gen" data-id="${x.id}">${icon('plus')}Log one made elsewhere</button><span class="ais-n">${plural(gens.length, 'try', 'tries')}${kept ? ' · picked' : ''}</span></div></div></div>`; }).join('')}</section>`).join('')
        : `<section class="card">${empty('No shots yet', 'Write the script or add scenes, then break them into shots. Every shot gets its own prompt here.', `<a class="btn press" href="#/shots">Open the shot list <span class="dot">${icon('right')}</span></a>`)}</section>`;
    }
    if (tab === 'make') body = typeof aiMakeHtml === 'function' ? aiMakeHtml() : '';
    if (tab === 'bible') body = `<section class="card"><div class="card-head"><span class="ttl">The look of the whole film</span><span class="hint">Added to every prompt, so shots match</span></div><div class="bf-g c1">
        ${lab('Style', mArea('ai_style', 'Cinematic, 35mm film grain, naturalistic, muted colours'))}${lab('Light', mArea('ai_light', 'Soft window light, warm practicals'))}${lab('Palette', mInp('ai_palette', 'Deep greens, rust, cream'))}${lab('Never show (negative prompt)', mArea('ai_neg', 'Text, watermarks, extra fingers, warped faces'))}</div>
        <div class="bf-g">${lab('Aspect ratio', `<select class="sel field" data-meta="ai_aspect">${['16:9', '9:16', '2.39:1', '1:1', '4:5'].map(a => `<option ${a === (S.meta.ai_aspect || '16:9') ? 'selected' : ''}>${a}</option>`).join('')}</select>`)}</div></section>
      <section class="card"><div class="card-head"><span class="ttl">Characters</span><span class="hint">The same words every time keep a face consistent</span></div>
        ${S.cast.length ? S.cast.map(c => `<div class="aib" data-c="cast" data-id="${c.id}"><b>${esc(c.character || 'Character')}</b><textarea class="field" data-k="aiLook" rows="2" placeholder="Age, face, hair, build, clothes, one detail that never changes">${esc(c.aiLook || '')}</textarea></div>`).join('') : empty('No characters yet', 'Characters come from the script, or add them on the Characters page.')}</section>
      <section class="card"><div class="card-head"><span class="ttl">Places</span></div>
        ${S.locations.length ? S.locations.map(l => `<div class="aib" data-c="locations" data-id="${l.id}"><b>${esc(l.name || 'Location')}</b><textarea class="field" data-k="aiLook" rows="2" placeholder="What it looks like: era, materials, light, the one thing that makes it this place">${esc(l.aiLook || '')}</textarea></div>`).join('') : empty('No places yet', 'Add locations and describe each one once.')}</section>`;
    if (tab === 'build') {
      const on = S.opts.pb || [], out = on.join(', ');
      body = `<section class="card"><div class="card-head"><span class="ttl">Tap to build a prompt</span><button class="link press" data-act="pb-clear">Clear</button></div>
        ${PB_VOCAB.map(([g, list]) => `<div class="pbv"><span class="kit-gl">${g}</span><div class="fchips">${list.map(w => fchip(on.includes(w), esc(w), 'pb-tog', `data-w="${esc(w)}" data-ro="ok"`)).join('')}</div></div>`).join('')}
        <textarea class="field pb-out" id="pbOut" rows="3" readonly placeholder="Your prompt shows here">${esc(out)}</textarea>
        <div class="acc-btns"><button class="btn press" data-act="kit-copy" data-from="#pbOut">Copy <span class="dot">${icon('paste')}</span></button>${S.shots.length ? `<select class="sel field" id="pbShot" style="width:auto">${S.shots.map(x => `<option value="${x.id}">${esc(shotLab(x))}</option>`).join('')}</select><button class="btn ghost press" data-act="pb-send">${icon('right')}Add to that shot's prompt</button>` : ''}</div></section>`;
    }
    if (tab === 'log') {
      const tot = S.aiGens.reduce((a, g) => a + aiCost(g), 0), tries = S.aiGens.reduce((a, g) => a + kn(g.n || 1), 0), picked = new Set(S.aiGens.filter(g => g.kept).map(g => g.shotId)).size;
      body = `<div class="wr-s"><div><b>${tries}</b><span>generations</span></div><div><b>${money(tot)}</b><span>spent on generations</span></div><div><b>${picked}/${S.shots.length}</b><span>shots with a pick</span></div><div><b>${picked ? (tries / picked).toFixed(1) : '—'}</b><span>tries per picked shot</span></div></div>
        <section class="card"><div class="card-head"><span class="ttl">Models and what they cost you</span>${btn('Add a model', 'add', 'data-c="aiModels"')}</div>
          ${S.aiModels.map(m => `<div class="aim" data-c="aiModels" data-id="${m.id}"><input class="field" data-k="name" value="${esc(m.name)}" placeholder="Model"><label class="aim-c">${cur()}<input class="field" data-k="cost" value="${esc(m.cost)}" inputmode="decimal"></label><span class="hint">per generation</span><span>${money(S.aiGens.filter(g => g.modelId === m.id).reduce((a, g) => a + aiCost(g), 0))}</span>${acts(S.aiModels, m)}</div>`).join('')}</section>
        <section class="card"><div class="card-head"><span class="ttl">Every generation</span></div>
          ${S.aiGens.length ? `<div class="aig-l">${[...S.aiGens].reverse().map(g => { const x = S.shots.find(s => s.id === g.shotId); return `<div class="aig ${g.kept ? 'kept' : ''}" data-c="aiGens" data-id="${g.id}"><span>${fmtDate(g.date)}</span><b>${x ? esc(shotLab(x)) : 'Shot removed'}</b>${sel('modelId', g.modelId, [['', 'Model'], ...S.aiModels.map(m => [m.id, m.name])])}<input class="field" data-k="n" value="${esc(g.n || 1)}" inputmode="numeric" title="How many"><input class="field" data-k="note" value="${esc(g.note || '')}" placeholder="What went wrong or right"><label class="ck-l">${ck('kept', g.kept, 'Picked')}<span>Picked</span></label><span>${money(aiCost(g))}</span><button class="ib sm danger press" data-act="del" title="Remove">${icon('trash')}</button></div>`; }).join('')}</div>` : empty('Nothing logged yet', 'Tap “Log a generation” on a shot each time you run it. You will see what the film really costs and which model works.')}</section>`;
    }
    return `${hero('AI film desk', S.shots.length ? `${S.shots.filter(x => x.aiPrompt).length} of ${plural(S.shots.length, 'shot')} have a prompt.` : 'Direct the film shot by shot.', 'A prompt for every shot built from your script, one style bible so the shots match, and a log of every generation and what it cost.')}<div data-ro="ok">${tabs}</div>${body}`;
  },
};
A['ai-tab'] = b => { S.opts.aiTab = b.dataset.v; };
A['ai-build'] = b => { const x = rec('shots', b.dataset.id); x.aiPrompt = aiBuild(x); toast('Prompt written. Change it as you like.'); };
A['ai-gen'] = b => { const x = rec('shots', b.dataset.id); S.aiGens.push({ id: uid(), shotId: x.id, modelId: x.aiModel || (S.aiModels[0] || {}).id || '', n: '1', date: isoDay(0), note: '', kept: false }); toast('Logged. Tick Picked in Generations when you keep one.'); };
A['pb-tog'] = b => { const w = b.dataset.w, on = S.opts.pb = S.opts.pb || []; S.opts.pb = on.includes(w) ? on.filter(x => x !== w) : [...on, w]; };
A['pb-clear'] = () => { S.opts.pb = []; };
A['pb-send'] = () => { const x = rec('shots', $('#pbShot').value), t = (S.opts.pb || []).join(', '); if (!x || !t) return false; x.aiPrompt = [x.aiPrompt, t].filter(Boolean).join(x.aiPrompt ? '. ' : ''); toast('Added to ' + shotLab(x)); };
RO_OK.add('ai-tab'); RO_OK.add('pb-tog'); RO_OK.add('pb-clear');

/* ---------- Interviews: subjects, questions, selects, paper edit ---------- */
NEW.subjects = () => ({ id: uid(), name: '', role: '', phone: '', status: 'To ask', date: '', place: '', questions: '', notes: '' });
NEW.selects = () => ({ id: uid(), subjectId: (S.subjects[0] || {}).id || '', clip: '', tin: '', tout: '', quote: '', theme: '', use: true });
V.interviews = {
  title: 'Interviews', icon: 'mic',
  badge() { return S.subjects.filter(s => s.status === 'Agreed').length || ''; },
  render() {
    const tab = S.opts.ivTab || 'subjects';
    const tabs = segBar('iv-tab', tab, [['subjects', `Subjects (${S.subjects.length})`], ['selects', `Selects (${S.selects.length})`]]);
    const subName = id => (S.subjects.find(s => s.id === id) || {}).name || 'Unknown';
    let body = '';
    if (tab === 'subjects') body = `<section class="card"><div class="card-head"><span class="ttl">People to interview</span>${btn('Add someone', 'add', 'data-c="subjects"')}</div>
      ${S.subjects.length ? S.subjects.map(s => { const rel = (S.releases || []).some(r => (r.name || '').trim().toLowerCase() === (s.name || '').trim().toLowerCase() && r.photo); return `<div class="iv" data-c="subjects" data-id="${s.id}">
        <div class="iv-top"><input class="bare b" data-k="name" value="${esc(s.name)}" placeholder="Name"><input class="field" data-k="role" value="${esc(s.role)}" placeholder="Who they are in the story">${sel('status', s.status, ['To ask', 'Agreed', 'Filmed', 'Said no'])}${acts(S.subjects, s)}</div>
        <div class="iv-f"><input class="field" data-k="phone" value="${esc(s.phone)}" placeholder="Phone"><input class="field" type="date" data-k="date" value="${esc(s.date)}"><input class="field" data-k="place" value="${esc(s.place)}" placeholder="Where"><span class="iv-rel ${rel ? 'ok' : ''}">${icon(rel ? 'check' : 'lock')}${rel ? 'Release signed' : '<a href="#/safety">Release needed</a>'}</span></div>
        <textarea class="field" data-k="questions" rows="4" placeholder="Questions, one per line. Open ones: “Tell me about the day…”, “What did that feel like?”">${esc(s.questions)}</textarea></div>`; }).join('') : empty('Nobody yet', 'List everyone whose voice the film needs, with questions for each.')}</section>`;
    if (tab === 'selects') {
      const themes = [...new Set(S.selects.map(x => x.theme).filter(Boolean))];
      body = `<section class="card"><div class="card-head"><span class="ttl">Selects: the lines worth using</span><div style="display:flex;gap:8px">${S.selects.length ? `<button class="btn ghost press" data-act="print-doc" data-doc="paperedit">${icon('print')}Paper edit</button>` : ''}${S.subjects.length ? btn('Add a select', 'add', 'data-c="selects"') : ''}</div></div>
        ${!S.subjects.length ? empty('Add subjects first', 'Selects belong to the person who said them.') : S.selects.length ? `<div class="sel-l">${S.selects.map(x => `<div class="slc ${x.use ? '' : 'off'}" data-c="selects" data-id="${x.id}">
          <div class="slc-top">${sel('subjectId', x.subjectId, S.subjects.map(s => [s.id, s.name || 'Unnamed']))}<input class="field" data-k="clip" value="${esc(x.clip)}" placeholder="Clip / file"><input class="field" data-k="tin" value="${esc(x.tin)}" placeholder="In 00:00:00"><input class="field" data-k="tout" value="${esc(x.tout)}" placeholder="Out"><input class="field" data-k="theme" value="${esc(x.theme)}" placeholder="Theme" list="ivThemes"><label class="ck-l">${ck('use', x.use, 'Use it')}<span>Use</span></label>${acts(S.selects, x)}</div>
          <textarea class="field" data-k="quote" rows="2" placeholder="What they said, word for word">${esc(x.quote)}</textarea></div>`).join('')}</div><datalist id="ivThemes">${themes.map(t => `<option>${esc(t)}</option>`).join('')}</datalist>` : empty('No selects yet', 'While you watch the footage, log every line you might use with its timecode and a theme. The paper edit builds itself from these.')}</section>`;
    }
    return `${hero('Interviews', `${S.subjects.filter(s => s.status === 'Filmed').length} of ${plural(S.subjects.length, 'person', 'people')} filmed.`, 'Who to talk to, what to ask, the releases, and the lines worth keeping, sorted into a paper edit.')}<div data-ro="ok">${tabs}</div>${body}`;
  },
};
A['iv-tab'] = b => { S.opts.ivTab = b.dataset.v; };
RO_OK.add('iv-tab');
DOCS.paperedit = () => {
  const use = S.selects.filter(x => x.use), themes = [...new Set(use.map(x => x.theme || 'No theme'))];
  const nm = id => (S.subjects.find(s => s.id === id) || {}).name || '';
  return `<div class="paper">${head('Paper edit', esc(S.meta.title || ''), [['Selects', use.length]])}${themes.map(t => `<h3 style="margin:22px 0 8px">${esc(t)}</h3>${use.filter(x => (x.theme || 'No theme') === t).map(x => `<p style="margin:0 0 10px"><b>${esc(nm(x.subjectId))}</b> <span style="color:#777;font-size:11px">${esc(x.clip)} ${esc(x.tin)}${x.tout ? '–' + esc(x.tout) : ''}</span><br>“${esc(x.quote)}”</p>`).join('')}`).join('')}</div>`;
};

/* ---------- Creator tools in the toolkit ---------- */
Object.assign(KIT_DEF, { specs: { pf: 'igreel' }, hooks: { topic: 'filmmaking on a budget', kind: 'all' }, caption: { text: '' }, rates: { sub: 'day', income: 80000, costs: 15000, days: 12, buffer: 30, shootH: 3, editH: 5, hourly: 1500, usage: 0, revs: 1 } });
const SPECS = {
  igreel: ['Instagram Reel', '1080 × 1920', '9:16', 'Up to 3 minutes', 'Caption 2,200 characters. Up to 30 hashtags; 3 to 5 is usual now.', [0.13, 0.2]],
  igfeed: ['Instagram feed', '1080 × 1350', '4:5', 'Up to 60 minutes as a video post', 'The grid shows the middle 3:4 of the cover.', [0, 0]],
  igstory: ['Instagram Story', '1080 × 1920', '9:16', '60 seconds per story', 'Keep text off the top 250 px and bottom 250 px.', [0.13, 0.13]],
  ytlong: ['YouTube video', '3840 × 2160 or 1920 × 1080', '16:9', 'Any length', 'Title 100 characters, description 5,000. Thumbnail 1280 × 720, under 2 MB.', [0, 0.1]],
  ytshort: ['YouTube Shorts', '1080 × 1920', '9:16', 'Up to 3 minutes', 'Title 100 characters. The bottom fifth is covered by the title and buttons.', [0.08, 0.2]],
  tiktok: ['TikTok', '1080 × 1920', '9:16', 'Up to 10 minutes from the app', 'Caption 4,000 characters. Keep text clear of the right-side buttons.', [0.08, 0.22]],
  fbreel: ['Facebook Reel', '1080 × 1920', '9:16', 'Up to 90 seconds', 'Caption shows two lines before “more”.', [0.13, 0.2]],
  linkedin: ['LinkedIn video', '1920 × 1080 or 1080 × 1350', '16:9 or 4:5', 'Up to 10 minutes', 'Most people watch muted: burn in captions.', [0, 0]],
  tvc: ['TV commercial (India)', '1920 × 1080, 25 fps', '16:9', '10, 15, 20, 30 or 60 seconds', 'Ask the channel or agency for their delivery spec and loudness target before you mix.', [0.05, 0.05]],
  dcp: ['Cinema (DCP)', '2K flat 1998 × 1080, scope 2048 × 858', '1.85 or 2.39', 'Any length, 24 fps', 'Made by a DCP mastering house or DCP-o-matic. Check the festival’s own spec.', [0, 0]],
};
const HOOKS = {
  curiosity: ['Nobody tells you this about {t}.', 'I tried {t} for 30 days. Here is what happened.', 'This is the one thing that changed my {t}.', 'Stop scrolling if you care about {t}.', 'The {t} secret I wish I knew sooner.'],
  mistake: ['You are doing {t} wrong. Here is why.', '3 mistakes everyone makes with {t}.', 'Don’t start {t} before you watch this.', 'I wasted a year on {t} so you don’t have to.'],
  list: ['3 {t} tricks that look expensive but cost nothing.', '5 things I’d tell myself before {t}.', 'The only 3 rules of {t} you need.', '{t} in 30 seconds.'],
  story: ['The day {t} almost ruined everything.', 'This is how I got my first paid job in {t}.', 'A client asked for {t}. This is what we made.', 'Behind the scenes of {t} nobody saw.'],
  contrast: ['{t} with a phone vs a cinema camera.', 'Cheap vs expensive {t}: can you tell?', 'What {t} looks like on paper vs on the day.', 'Before and after: {t}.'],
};
TOOL_TABS.push(['specs', 'Platform specs', 'phone'], ['hooks', 'Hook writer', 'spark'], ['caption', 'Caption check', 'note'], ['rates', 'What to charge', 'wallet']);
KIT_GROUPS.unshift(['Creator', ['specs', 'hooks', 'caption', 'rates']]);
TOOLS.specs = {
  html() {
    const o = KO('specs');
    return `<div class="card">${ksel('pf', 'Where it goes', o.pf, Object.entries(SPECS).map(([k, v]) => [k, v[0]]))}<div id="kOut"></div><p class="hint">Platforms change these often. Check their help page before a big delivery.</p></div>`;
  },
  init() { kitBind('specs', o => this.out(o)); },
  out(o) {
    const s = SPECS[o.pf] || SPECS.igreel, [w, h] = (s[2].split(' ')[0].split(':').map(Number)), vert = h > w, top = s[5][0], bot = s[5][1];
    const W = vert ? 120 : 220, H = vert ? 213 : Math.round(220 * (h / w || 9 / 16));
    $('#kOut').innerHTML = `<div class="sp-w"><svg class="sp-f" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect width="${W}" height="${H}" rx="10" fill="var(--soft)"/>${top ? `<rect width="${W}" height="${H * top}" rx="10" fill="var(--accent-soft)"/>` : ''}${bot ? `<rect y="${H * (1 - bot)}" width="${W}" height="${H * bot}" rx="10" fill="var(--accent-soft)"/>` : ''}<rect x="${W * 0.08}" y="${H * (top + 0.04)}" width="${W * 0.84}" height="${H * (1 - top - bot - 0.08)}" rx="6" fill="none" stroke="var(--ok)" stroke-dasharray="4 3"/></svg>
      <div>${kres([['Size', s[1]], ['Shape', s[2]], ['Length', s[3]]])}<p class="hint">${s[4]}</p><p class="hint"><span style="color:var(--accent)">Red</span>: covered by the app's buttons and text. <span style="color:var(--ok)">Green box</span>: safe for titles and captions.</p></div></div>`;
  },
};
TOOLS.hooks = {
  html() {
    const o = KO('hooks');
    return `<div class="card"><div class="grid2">${kf('topic', 'Your topic', o.topic, false)}${ksel('kind', 'Kind of hook', o.kind, [['all', 'All kinds'], ['curiosity', 'Curiosity'], ['mistake', 'Mistakes'], ['list', 'Lists'], ['story', 'Story'], ['contrast', 'Contrast']])}</div><div id="kOut"></div></div>`;
  },
  init() { kitBind('hooks', o => this.out(o)); },
  out(o) {
    const t = (o.topic || 'your topic').trim(), list = (o.kind === 'all' ? Object.values(HOOKS).flat() : HOOKS[o.kind] || []).map(x => x.replace(/\{t\}/g, t));
    $('#kOut').innerHTML = `<div class="hk-l">${list.map(h => `<div class="hk"><span>${esc(h.charAt(0).toUpperCase() + h.slice(1))}</span><button class="btn ghost press" data-act="kit-copy" data-text="${esc(h)}" data-ro="ok">${icon('paste')}Copy</button><button class="btn ghost press" data-act="hk-save" data-t="${esc(h)}" data-ro="ok">${icon('plus')}Save</button></div>`).join('')}</div><p class="hint">Saved hooks go to the hook bank in the Content planner.</p>`;
  },
};
A['hk-save'] = b => { const t = b.dataset.t.charAt(0).toUpperCase() + b.dataset.t.slice(1); if (!S.hooks.some(h => h.t === t)) S.hooks.push({ id: uid(), t }); save(true); toast('Saved to the hook bank'); return false; };
TOOLS.caption = {
  html() { const o = KO('caption'); return `<div class="card"><textarea class="field" data-kv="text" data-ro="ok" rows="7" placeholder="Paste a caption to check it for every platform">${esc(o.text || '')}</textarea><div id="kOut"></div></div>`; },
  init() { kitBind('caption', o => this.out(o)); },
  out(o) {
    const t = o.text || '', tags = (t.match(/#\w+/g) || []).length, first = t.split('\n')[0];
    $('#kOut').innerHTML = `${kres([['Characters', t.length], ['Hashtags', tags, tags > 30 ? 'Instagram allows 30' : '', tags > 30], ['Words', (t.trim().match(/\S+/g) || []).length]])}
      <div class="cap-p">${Object.entries(CAP_LIMIT).map(([p, l]) => `<div class="${t.length > l ? 'neg' : ''}"><span>${p}</span><b>${t.length > l ? `${t.length - l} over` : 'fits'}</b></div>`).join('')}</div>
      <div class="cap-prev"><span class="kit-gl">What shows before “more” on Instagram</span><p>${esc(first.slice(0, 125))}${first.length > 125 || t.includes('\n') ? '<i> … more</i>' : ''}</p></div>`;
  },
};
TOOLS.rates = {
  html() {
    const o = KO('rates'), s = o.sub; let b = '';
    if (s === 'day') b = `<div class="grid2">${kf('income', 'What you want to take home a month', o.income)}${kf('costs', 'Monthly costs: gear EMI, software, phone, travel', o.costs)}${kf('days', 'Paid days you can book a month', o.days)}${kf('buffer', 'Buffer for tax and slow months (%)', o.buffer)}</div>`;
    if (s === 'piece') b = `<div class="grid2">${kf('hourly', 'Your hourly rate', o.hourly)}${kf('shootH', 'Hours to shoot', o.shootH)}${kf('editH', 'Hours to edit', o.editH)}${kf('revs', 'Revision rounds included', o.revs)}${kf('usage', 'Usage fee if it runs as an ad (%)', o.usage)}</div>`;
    return `${kseg(s, [['day', 'My day rate'], ['piece', 'Price a piece']])}<div class="card">${b}<div class="m-out" id="kOut"></div></div>`;
  },
  init() { kitBind('rates', o => this.out(o)); },
  out(o) {
    const box = $('#kOut'); if (!box) return;
    if (o.sub === 'day') { const need = (kn(o.income) + kn(o.costs)) * (1 + kn(o.buffer) / 100), d = kn(o.days) || 1, day = need / d; box.innerHTML = kres([['You need a month', money(need)], ['Your day rate', money(Math.ceil(day / 500) * 500), `over ${d} paid days`], ['Half day', money(Math.ceil(day * 0.6 / 500) * 500), 'half days usually cost 60%'], ['Hourly', money(day / 8)]]); }
    else { const h = kn(o.hourly), base = (kn(o.shootH) + kn(o.editH)) * h, rev = kn(o.revs) * h * 1.5, use = (base + rev) * kn(o.usage) / 100, tot = base + rev + use; box.innerHTML = kres([['Shoot and edit', money(base)], ['Revisions', money(rev), `${o.revs} round(s) at 1.5 h each`], ['Usage', money(use)], ['Price', money(Math.ceil(tot / 500) * 500), 'before GST']]); }
  },
};

/* ---------- home steps for the new pages, search, links ---------- */
JOURNEY.push(
  ['write', 'Write the brief', 'brief', () => !!(S.meta.b_objective && S.meta.b_client), 'Client, objective, audience, must-haves and usage.'],
  ['write', 'Plan your content', 'content', () => S.posts.length > 2, 'Add ideas, pick pillars, and give each post a hook.'],
  ['plan', 'Prompt every shot', 'ai', () => S.shots.length > 0 && S.shots.every(x => x.aiPrompt), 'Write the style bible, then build a prompt for each shot.'],
  ['plan', 'Line up your interviews', 'interviews', () => S.subjects.length > 0, 'Who to talk to and what to ask.'],
  ['wrap', 'Send the quote', 'brief', () => S.qitems.length > 0, 'Lines, usage, GST and the advance.'],
);
CMDK_SRC.push(items => {
  items.push({ t: 'All projects', s: 'Switch or start a project', ic: 'grid', to: 'projects' });
  PR.list.filter(p => p.id !== PR.cur).forEach(p => items.push({ t: p.name || 'Untitled', s: 'Open project · ' + (PTYPES[p.type] || PTYPES.feature).label, ic: (PTYPES[p.type] || PTYPES.feature).icon, to: 'projects' }));
  S.posts.forEach(p => items.push({ t: p.title || p.hook || 'Post', s: 'Content · ' + p.platform, ic: 'phone', to: 'content' }));
  S.subjects.forEach(s => items.push({ t: s.name || 'Subject', s: 'Interview', ic: 'mic', to: 'interviews' }));
});
if (typeof linksFor === 'function') {
  const _lfS = linksFor;
  linksFor = function (kind, id) {
    const out = _lfS(kind, id);
    if (kind === 'shots' && out && out.groups) { const x = rec('shots', id); if (x && x.aiPrompt) out.groups.push(['AI prompt', [lkItem(x.aiPrompt.slice(0, 50) + (x.aiPrompt.length > 50 ? '…' : ''), `${S.aiGens.filter(g => g.shotId === id).length} generations`, 'spark', 'ai', 'shots', id)], '']); }
    return out;
  };
}

/* ============ Home: log in, then Home (all projects), then into a project ============ */
const _render0 = render;
render = function () {
  document.body.classList.toggle('home', route === 'projects');
  _render0();
};
const hmClose = () => $$('.hm-me.open').forEach(m => m.classList.toggle('open', false));
A['hm-menu'] = b => { b.parentElement.classList.toggle('open'); return false; };
document.addEventListener('click', e => { if (!e.target.closest('.hm-me')) hmClose(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hmClose(); });
A['hm-go'] = b => { go(b.dataset.to); return false; };
A['hm-out'] = () => {
  const t = Auth.s && Auth.s.access_token;
  const done = () => { Auth.put(null); location.replace('/login'); };
  if (t) authCall('logout', {}, t).then(done, done); else done();
  return false;
};
A['acc-out'] = A['hm-out'];
['hm-menu', 'hm-go', 'hm-out'].forEach(a => RO_OK.add(a));
const _theme0 = TOP.theme;
TOP.theme = (t, e) => { _theme0(t, e); if (route === 'projects') render(); };

/* ============ Touch feedback: a soft ripple from where you press, on every button-like control ============ */
(() => {
  const SEL = '.btn,.ib,.fchip,.sb,.nl,.pj-main,.pj-new,.pt-c,.hm-av,.seg button,.segbar button,.sl-clap,.aiv-a .btn,.hm-menu button,.hm-menu a,.pj-back,.pj-now';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('pointerdown', e => {
    if (still.matches || e.button > 0) return;
    const el = e.target.closest(SEL); if (!el || el.disabled) return;
    const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement('span');
    s.className = 'rpl';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    el.appendChild(s);
    const end = () => { s.classList.add('out'); setTimeout(() => s.parentNode && s.parentNode.removeChild(s), 450); };
    el.addEventListener('pointerup', end, { once: true }); el.addEventListener('pointerleave', end, { once: true }); setTimeout(end, 900);
  }, { passive: true });
  // a little pop when a checkbox or switch changes
  document.addEventListener('change', e => {
    const t = e.target; if (still.matches || !(t.type === 'checkbox' || t.type === 'radio')) return;
    const box = t.closest('.ck,.ck-l,.sw,label') || t; box.classList.remove('popped'); void box.offsetWidth; box.classList.add('popped');
  });
})();

/* ============ Safety: data that comes from a team member or a backup file can never run code here ============ */
// script lines keep only bold, italic and underline; every other tag is shown as text
const safeMarks = x => typeof x === 'string' ? x.replace(/<(?!\/?(b|i|u)>)/gi, '&lt;') : '';
const numOr = (v, d) => { const n = +v; return Number.isFinite(n) ? n : d; };
PATCHES.push(s => {
  if (s.sp && Array.isArray(s.sp.blocks)) s.sp.blocks.forEach(b => { if (b) b.x = safeMarks(b.x); });
  if (s.sp && Array.isArray(s.sp.drafts)) s.sp.drafts.forEach(d => { if (d && Array.isArray(d.blocks)) d.blocks.forEach(b => { if (b) b.x = safeMarks(b.x); }); });
  if (Array.isArray(s.plots)) s.plots.forEach(p => { if (!p) return; p.w = numOr(p.w, 900); p.h = numOr(p.h, 650); (p.items || []).forEach(it => { if (!it) return; it.x = numOr(it.x, 0); it.y = numOr(it.y, 0); it.r = numOr(it.r, 0); if (it.s != null) it.s = numOr(it.s, 1); }); });
});
// links typed by anyone (casting, festivals, references) only open web, mail and phone addresses
['click', 'auxclick'].forEach(ev => document.addEventListener(ev, e => {
  const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
  const h = (a.getAttribute('href') || '').trim();
  if (/^(javascript|data|vbscript|file):/i.test(h.replace(/[\s\u0000-\u001f]/g, ''))) { e.preventDefault(); e.stopImmediatePropagation(); toast('That link was blocked because it is not a web address'); }
}, true));
