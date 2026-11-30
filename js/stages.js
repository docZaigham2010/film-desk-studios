'use strict';
/* ============ Stages: the whole app is six stops, in the order a film is made.
   A slim rail on a computer, a bar at the bottom on a phone. Each stage opens a board of cards, one per tool,
   with a live line about where that tool stands. Inside a tool, its neighbours sit in a row of tabs. ============ */
const STAGES = [
  { k: 'home', name: 'Home', ic: 'home', pages: ['overview'] },
  { k: 'write', name: 'Write', ic: 'pen', line: 'The story, before the pages and on them.', pages: ['brief', 'content', 'script', 'beats', 'cards', 'characters', 'moodboard'] },
  { k: 'plan', name: 'Plan', ic: 'layers', line: 'Shots, boards, days and money.', pages: ['breakdown', 'scenes', 'shots', 'storyboard', 'ai', 'interviews', 'plots', 'stripboard', 'schedule', 'dood', 'budget', 'tasks'] },
  { k: 'team', name: 'Team', ic: 'users', line: 'Who is on the film, where you shoot, what you bring.', pages: ['access', 'crew', 'cast', 'casting', 'people', 'locations', 'scout', 'props', 'looks', 'equipment', 'travel'] },
  { k: 'shoot', name: 'Shoot', ic: 'camera', line: 'Everything for the day itself.', pages: ['today', 'callsheets', 'sides', 'tools', 'walkie', 'duties', 'scriptsup', 'camreports', 'dpr', 'hours', 'expenses', 'safety'] },
  { k: 'release', name: 'Release', ic: 'star', line: 'Wrap it up and send it out.', pages: ['wrap', 'festivals', 'reports', 'docs'] },
];
const TOOL_LINE = {
  brief: 'What the client asked for, in one place', content: 'Ideas, hooks and the posting calendar', script: 'Write it or bring it in', beats: 'The spine of the story', cards: 'Scenes on cards you can move', characters: 'Who they are and what they want', moodboard: 'The look, in pictures',
  breakdown: 'Everything each scene needs', scenes: 'Every scene, one list', shots: 'Every shot, lens and move', storyboard: 'The film, frame by frame', ai: 'A prompt for every shot', interviews: 'Subjects, questions, selects', plots: 'Lighting and camera diagrams', stripboard: 'Scenes sorted into days', schedule: 'The shoot, day by day', dood: 'Who works which day', budget: 'What it costs, as you go', tasks: 'What is left to do',
  access: 'Share the film, part by part', crew: 'Your crew and their roles', cast: 'Your actors and their scenes', casting: 'Auditions and choices', people: 'Every contact', locations: 'Where you shoot', scout: 'Photos and notes from recces', props: 'What goes in front of the camera', looks: 'Costume, hair and make-up', equipment: 'Cameras, lights, grip, sound', travel: 'Rooms, rides and meals',
  today: 'The day at a glance', callsheets: 'Who comes when, sent in one tap', sides: 'Today’s pages', tools: 'Slate, timer, camera tools', walkie: 'Press and talk to the crew', duties: 'What each role does today', scriptsup: 'Continuity and takes', camreports: 'Rolls, clips and notes', dpr: 'The daily report', hours: 'Crew hours and overtime', expenses: 'Every receipt', safety: 'Risks and the plan for them',
  wrap: 'Returns, payments, thanks', festivals: 'Where your film can play', reports: 'Numbers worth sharing', docs: 'Contracts and files',
};
const stageOf = r => r && r.startsWith('stage-') ? STAGES.find(s => 'stage-' + s.k === r) : STAGES.find(s => s.pages.includes(r));
const stagePages = s => s.pages.filter(k => V[k] && canView(k) && pageOn(k));
const stageRoute = s => s.k === 'home' ? 'overview' : 'stage-' + s.k;

/* ---------- the rail ---------- */
buildNav = function () {
  const st = stageOf(route);
  const items = STAGES.filter(s => s.k === 'home' || stagePages(s).length);
  $('#nav').innerHTML = `<a class="rail-i rail-films press" href="#/projects" title="All films">${icon('grid')}<span>Films</span></a><div class="rail-sep"></div>`
    + items.map(s => `<a class="rail-i press ${st && st.k === s.k ? 'on' : ''}" href="#/${stageRoute(s)}" data-stage="${s.k}">${icon(s.ic)}<span>${s.name}</span></a>`).join('')
    + `<div class="rail-grow"></div><button class="rail-i press" data-act="cmdk" title="Search everything">${icon('search')}<span>Search</span></button><button class="rail-i press" data-act="rail-more">${icon('menu')}<span>More</span></button>`;
};
function railActive() {
  const st = stageOf(route);
  $$('#nav [data-stage]').forEach(a => a.classList.toggle('on', !!st && a.dataset.stage === st.k));
}

/* ---------- stage boards ---------- */
STAGES.filter(s => s.k !== 'home').forEach(s => {
  V['stage-' + s.k] = {
    title: s.name, icon: s.ic,
    render() {
      const list = stagePages(s), g = s.k === 'release' ? 'wrap' : s.k, p = PHASE_NO[g] ? phaseProgress(g) : null;
      const cards = list.map((k, i) => {
        let b = ''; try { b = V[k].badge ? V[k].badge() : ''; } catch {}
        return `<a class="tool-card press" href="#/${k}" style="--d:${i * 35}ms"><span class="tc-ic">${icon(V[k].icon)}</span>
          <span class="tc-t"><b>${V[k].title}</b><span>${TOOL_LINE[k] || ''}</span></span>${b !== '' && b != null ? `<span class="tc-b">${esc(String(b))}</span>` : ''}<span class="tc-go">${icon('right')}</span></a>`;
      }).join('');
      return `<section class="stage-hero"><div><span class="eyebrow"><i></i>${esc(S.meta.title || 'Your film')}</span><h1 class="stage-t">${s.name}</h1><p class="stage-l">${s.line}</p></div>
        ${p !== null ? `<div class="stage-ring" style="--p:${p}"><b>${p}%</b><span>done</span></div>` : ''}</section>
        <div class="tool-grid">${cards || empty('Nothing here for this kind of project', 'Change the project type in its settings to see more pages.')}</div>`;
    },
  };
  P_ALWAYS.push('stage-' + s.k);
});

/* ---------- tabs across the top of a tool ---------- */
function stageTabs() {
  const old = $('#view > .stage-tabs'); if (old) old.remove();
  const s = stageOf(route); if (!s || s.k === 'home' || route.startsWith('stage-')) return;
  const list = stagePages(s); if (list.length < 2) return;
  $('#view').insertAdjacentHTML('afterbegin', `<nav class="stage-tabs"><a class="st-home press" href="#/stage-${s.k}">${icon(s.ic)}${s.name}</a>${list.map(k => `<a class="st-t press ${k === route ? 'on' : ''}" href="#/${k}">${V[k].title}</a>`).join('')}</nav>`);
  const on = $('#view .st-t.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const _renderStages = render;
render = function () { _renderStages(); railActive(); stageTabs(); };

/* ---------- More: the rest, in one sheet ---------- */
A['rail-more'] = () => {
  const dark = document.documentElement.dataset.theme === 'dark';
  const it = (attr, ic, t, s) => `<button class="more-i press" ${attr}><span class="tc-ic">${icon(ic)}</span><span class="tc-t"><b>${t}</b><span>${s}</span></span></button>`;
  openDlg(`<h3>More</h3><div class="sub">${esc(S.meta.title || 'This film')}</div><div class="more-g">
    ${it('data-act="more-go" data-to="projects"', 'grid', 'All films', 'Back to your films')}
    ${it('data-act="more-go" data-to="psettings"', 'settings', 'Film settings', 'Name, type, who works on it')}
    ${canView('access') ? it('data-act="more-go" data-to="access"', 'lock', 'Team and sharing', 'Share by email, plans') : ''}
    ${canView('print') ? it('data-act="more-go" data-to="print"', 'print', 'Print and PDFs', 'Call sheets, lists, reports') : ''}
    ${canView('archive') ? it('data-act="more-go" data-to="archive"', 'archive', 'Archive', 'Things you deleted') : ''}
    ${it('data-top="export"', 'download', 'Save a backup', 'A file with the whole film')}
    ${it('data-top="import"', 'upload', 'Open a backup', 'Bring a film back from a file')}
    ${it('data-top="sync"', 'users', 'Team sync', 'The older passcode way to share')}
    ${it('data-top="theme" data-act="close-dlg"', dark ? 'sun' : 'moon', dark ? 'Light mode' : 'Dark mode', 'Easier on the eyes at night')}
  </div>`);
  return false;
};
A['more-go'] = b => { closeDlg(); go(b.dataset.to); return false; };
['rail-more', 'more-go'].forEach(a => RO_OK.add(a));
CMDK_SRC.push(items => STAGES.filter(s => s.k !== 'home').forEach(s => items.push({ t: s.name, s: 'Stage', ic: s.ic, to: 'stage-' + s.k })));
document.body.classList.add('stages');

/* stage boards are open to anyone who can open the film; what is inside still follows their access */
const _permOfStages = permOf;
permOf = k => (k && k.startsWith('stage-') ? 'view' : _permOfStages(k));
RO_OK.add('cmdk');
