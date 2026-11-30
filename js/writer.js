'use strict';
/* ============ Script: screenplay editor ============
   The script is S.sp.blocks, one block per paragraph: {id, t (element type), x (text, limited HTML b/i/u/br), no (scene number), rev (revision id), dual, cmt (comment)}.
   Scene headings and character cues feed S.scenes and S.cast automatically (spSync). */

const SP_TYPES = [['scene', 'Scene heading', '1'], ['action', 'Action', '2'], ['character', 'Character', '3'], ['paren', 'Parenthetical', '4'], ['dialogue', 'Dialogue', '5'], ['transition', 'Transition', '6'], ['shot', 'Shot', '7'], ['centered', 'Centered', '8'], ['note', 'Note (not printed)', '9'], ['section', 'Act / section (not printed)', '0']];
const SP_NAME = Object.fromEntries(SP_TYPES.map(([k, l]) => [k, l]));
const SP_ENTER = { scene: 'action', action: 'action', character: 'dialogue', paren: 'dialogue', dialogue: 'action', transition: 'scene', shot: 'action', centered: 'action', note: 'action', section: 'scene' };
const SP_TAB = { action: 'character', character: 'transition', transition: 'scene', scene: 'action', paren: 'dialogue', dialogue: 'paren', shot: 'action', centered: 'action', note: 'action', section: 'action' };
const SP_STAB = { action: 'scene', character: 'action', transition: 'character', scene: 'transition', paren: 'dialogue', dialogue: 'paren', shot: 'action', centered: 'action', note: 'action', section: 'action' };
const SP_EMPTY_ENTER = { character: 'action', dialogue: 'action', paren: 'dialogue', transition: 'scene', scene: 'action', shot: 'action', centered: 'action', note: 'action', section: 'action' };
/* layout in characters (Courier 12pt = 10 chars per inch). Text area is 60 chars wide (1.5in left, 1in right margin). */
const SP_FMT = {
  scene: { ml: 0, w: 60, gap: 1, caps: 1 }, action: { ml: 0, w: 60, gap: 1 }, character: { ml: 22, w: 38, gap: 1, caps: 1 },
  paren: { ml: 16, w: 25, gap: 0 }, dialogue: { ml: 10, w: 35, gap: 0 }, transition: { ml: 0, w: 60, gap: 1, caps: 1, right: 1 },
  shot: { ml: 0, w: 60, gap: 1, caps: 1 }, centered: { ml: 0, w: 60, gap: 1, center: 1 },
};
const SP_PAPER = { letter: { name: 'US Letter', w: '8.5in', h: '11in', lines: 54 }, a4: { name: 'A4', w: '210mm', h: '297mm', lines: 58 } };
const REV_COLORS = [['White', '#ffffff'], ['Blue', '#cfe0ff'], ['Pink', '#ffd3e2'], ['Yellow', '#fff1a8'], ['Green', '#d2f2cc'], ['Goldenrod', '#f3d77f'], ['Buff', '#f1e3c4'], ['Salmon', '#ffc6b0'], ['Cherry', '#ffadb5'], ['Tan', '#e3cdb0']];
const SP_TIMES = ['DAY', 'NIGHT', 'MORNING', 'AFTERNOON', 'EVENING', 'DAWN', 'DUSK', 'CONTINUOUS', 'LATER', 'MOMENTS LATER', 'SAME TIME'];
const SP_EXT = ['(V.O.)', '(O.S.)', '(O.C.)', "(CONT'D)", '(PRE-LAP)', '(ON PHONE)', '(INTO PHONE)', '(SUBTITLED)'];
const SP_TRANS = ['CUT TO:', 'FADE OUT.', 'FADE IN:', 'FADE TO BLACK.', 'DISSOLVE TO:', 'SMASH CUT TO:', 'MATCH CUT TO:', 'JUMP CUT TO:', 'CUT TO BLACK.', 'INTERCUT WITH:', 'BACK TO:'];
const SP_PREFIX = ['INT. ', 'EXT. ', 'INT./EXT. ', 'EST. '];

const spFresh = () => ({
  title: { title: '', credit: 'Written by', author: '', source: '', draft: '', date: '', contact: '', notes: '' },
  blocks: [{ id: uid(), t: 'scene', x: '' }], locked: false, revs: [], rev: '', drafts: [],
  set: { paper: 'letter', sceneNos: 'both', zoom: 100, nav: true, contd: true, more: true, titlePage: true, revColor: true },
});
SEEDS.push(s => { s.sp = spFresh(); });
PATCHES.push(s => {
  if (!s.sp) s.sp = spFresh();
  const f = spFresh(); s.sp.set = Object.assign(f.set, s.sp.set); s.sp.title = Object.assign(f.title, s.sp.title);
  ['revs', 'drafts'].forEach(k => { if (!Array.isArray(s.sp[k])) s.sp[k] = []; });
  if (!Array.isArray(s.sp.blocks) || !s.sp.blocks.length) s.sp.blocks = f.blocks;
});
FLUSH.push(() => spRead());

/* ---------- text helpers ---------- */
const _plainCache = new Map();
function plain(html) {
  if (!html) return '';
  let p = _plainCache.get(html); if (p !== undefined) return p;
  const d = document.createElement('div'); d.innerHTML = html.replace(/<br\s*\/?>/gi, '\n'); p = d.textContent.replace(/ /g, ' ');
  if (_plainCache.size > 4000) _plainCache.clear(); _plainCache.set(html, p); return p;
}
/* keep only b / i / u / br; everything else becomes text */
function cleanHTML(html) {
  const tpl = document.createElement('template'); tpl.innerHTML = html; let out = '';
  const walk = (node, marks) => node.childNodes.forEach(c => {
    if (c.nodeType === 3) { let t = esc(c.textContent.replace(/ /g, ' ')); if (!t) return; marks.slice().reverse().forEach(m => { t = `<${m}>${t}</${m}>`; }); out += t; return; }
    if (c.nodeType !== 1) return;
    const tag = c.tagName.toLowerCase();
    if (tag === 'br') { out += '<br>'; return; }
    const st = c.getAttribute && (c.getAttribute('style') || '');
    const m = marks.slice();
    if ((tag === 'b' || tag === 'strong' || /font-weight:\s*(bold|[6-9]00)/.test(st)) && !m.includes('b')) m.push('b');
    if ((tag === 'i' || tag === 'em' || /font-style:\s*italic/.test(st)) && !m.includes('i')) m.push('i');
    if ((tag === 'u' || /underline/.test(st)) && !m.includes('u')) m.push('u');
    if ((tag === 'div' || tag === 'p') && out && !out.endsWith('<br>')) out += '<br>';
    walk(c, m);
  });
  walk(tpl.content, []);
  return out.replace(/(<br>)+$/, '').replace(/<\/(b|i|u)><\1>/g, '');
}
/* greedy word wrap, same as a browser does with a monospace font */
function wrapText(text, w) {
  const out = [];
  String(text).split('\n').forEach(par => {
    if (!par.length) { out.push(''); return; }
    let line = '';
    par.split(/(\s+)/).forEach(tok => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) { if (line.length + tok.length <= w) line += tok; else { out.push(line); line = ''; } return; }
      while (tok.length > w) { if (line) { out.push(line); line = ''; } out.push(tok.slice(0, w)); tok = tok.slice(w); }
      if ((line + tok).length > w && line.trim()) { out.push(line.replace(/\s+$/, '')); line = tok; } else line += tok;
    });
    out.push(line.replace(/\s+$/, ''));
  });
  return out.length ? out : [''];
}
const cueName = x => plain(x).replace(/\^\s*$/, '').replace(/\s*\(.*?\)\s*/g, ' ').trim().toUpperCase();
function parseHeading(x) {
  const t = plain(x).trim().toUpperCase();
  const m = t.match(/^(INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\s*\/\s*E\.?|INT\.?|EXT\.?|EST\.?)\s*(.*)$/);
  let ie = 'INT', rest = t;
  if (m) { ie = /\//.test(m[1]) ? 'INT/EXT' : /^EXT/.test(m[1]) ? 'EXT' : /^EST/.test(m[1]) ? 'EXT' : 'INT'; rest = m[2]; }
  const parts = rest.split(/\s+[-–—]\s+/);
  let tod = '';
  if (parts.length > 1) tod = parts.pop().trim();
  return { ie, set: parts.join(' - ').trim(), tod, prefixed: !!m };
}
const spIsHeading = s => /^(INT|EXT|EST|I\/E)[\.\s/]/i.test(s);

/* ---------- numbering, analysis, pagination ---------- */
function nextLetter(no, used) {
  let base = no || '0', cand;
  const m = base.match(/^(\d+)([A-Z]*)$/);
  const num = m ? m[1] : base, suf = m ? m[2] : '';
  let i = suf ? suf.charCodeAt(suf.length - 1) - 64 : 0;
  do { i++; cand = num + (suf.length > 1 ? suf.slice(0, -1) : '') + String.fromCharCode(64 + Math.min(i, 26)); if (i > 26) cand = num + suf + 'A'; } while (used.has(cand) && i < 60);
  return cand;
}
function spNumber() {
  const sp = S.sp, heads = sp.blocks.filter(b => b.t === 'scene');
  if (!sp.locked) { heads.forEach((b, i) => { b.no = String(i + 1); }); return; }
  const used = new Set(heads.map(b => b.no).filter(Boolean)); let last = '';
  heads.forEach(b => { if (!b.no) { b.no = nextLetter(last, used); used.add(b.no); } last = b.no; });
}
/* who speaks, CONT'D, per-scene groups */
function spAnalyze(blocks = S.sp.blocks) {
  const scenes = [], contd = new Set(), chars = new Map(); let cur = null, last = null;
  blocks.forEach((b, i) => {
    if (b.t === 'scene') { cur = { b, idx: i, blocks: [], chars: new Map(), words: 0 }; scenes.push(cur); last = null; }
    else if (cur) cur.blocks.push(b);
    if (b.t === 'transition') last = null;
    if (b.t === 'character') {
      const nm = cueName(b.x); if (!nm) return;
      if (last === nm && !/\(CONT'?D\)/i.test(plain(b.x))) contd.add(b.id);
      last = nm;
      const c = chars.get(nm) || { name: nm, cues: 0, words: 0, scenes: new Set(), first: null }; c.cues++;
      if (cur) { c.scenes.add(cur.b.id); cur.chars.set(nm, (cur.chars.get(nm) || 0) + 1); if (!c.first) c.first = cur.b; }
      chars.set(nm, c);
      // dialogue words that follow
      for (let j = i + 1; j < blocks.length && (blocks[j].t === 'dialogue' || blocks[j].t === 'paren'); j++) if (blocks[j].t === 'dialogue') { const w = plain(blocks[j].x).split(/\s+/).filter(Boolean).length; c.words += w; }
    }
    if (cur && b.t !== 'scene') cur.words += plain(b.x).split(/\s+/).filter(Boolean).length;
  });
  return { scenes, contd, chars };
}
/* lines a block takes on the page */
function blockLines(b, w = null, extra = '') {
  const f = SP_FMT[b.t]; if (!f) return [];
  let t = plain(b.x) + extra; if (f.caps) t = t.toUpperCase();
  return wrapText(t, w || f.w);
}
/* split HTML at a plain-text offset, keeping tags balanced */
function splitHTML(html, at) {
  const d = document.createElement('div'); d.innerHTML = html.replace(/<br\s*\/?>/gi, '\n');
  let n = 0, node = null, off = 0; const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const l = w.currentNode.textContent.length; if (n + l >= at) { node = w.currentNode; off = at - n; break; } n += l; }
  if (!node) return [html, ''];
  const r = document.createRange(); r.setStart(node, off); r.setEnd(d, d.childNodes.length);
  const tail = document.createElement('div'); tail.append(r.extractContents());
  const fix = s => s.replace(/\n/g, '<br>').replace(/^\s+/, '');
  return [fix(d.innerHTML), fix(tail.innerHTML)];
}
/* full pagination: pages of segments {b, html, lines, gap, more, contd, cont} plus per-block line counts */
function spPaginate(blocks = S.sp.blocks, set = S.sp.set) {
  const L = (SP_PAPER[set.paper] || SP_PAPER.letter).lines, an = spAnalyze(blocks);
  const pages = [[]], lineCount = {}, pageOf = {};
  let used = 0;
  const pb = blocks.filter(b => SP_FMT[b.t]); // printable
  const newPage = () => { pages.push([]); used = 0; };
  const put = (seg, n) => { pages[pages.length - 1].push(seg); used += n; };
  for (let i = 0; i < pb.length; i++) {
    const b = pb[i];
    const gap = used === 0 ? 0 : SP_FMT[b.t].gap;
    if (b.t === 'character') {
      // dialogue unit: character + paren/dialogue that follow; dual dialogue pairs with the next unit marked dual
      const unit = [b]; let j = i + 1;
      while (j < pb.length && (pb[j].t === 'paren' || pb[j].t === 'dialogue')) unit.push(pb[j++]);
      let dual = null;
      if (j < pb.length && pb[j].t === 'character' && pb[j].dual) { dual = [pb[j]]; let k = j + 1; while (k < pb.length && (pb[k].t === 'paren' || pb[k].t === 'dialogue')) dual.push(pb[k++]); j = k; }
      const cont = an.contd.has(b.id) && set.contd ? " (CONT'D)" : '';
      if (dual) {
        const hl = u => u.reduce((a, x, ix) => a + blockLines(x, x.t === 'dialogue' ? 28 : x.t === 'paren' ? 22 : 28, ix === 0 && an.contd.has(x.id) && set.contd ? " (CONT'D)" : '').length, 0);
        const h = Math.max(hl(unit), hl(dual));
        if (used + gap + h > L && used) newPage();
        const g = used === 0 ? 0 : 1;
        put({ dual: [unit, dual], gap: g, lines: h, contdIds: an.contd }, g + h);
        [...unit, ...dual].forEach(x => { lineCount[x.id] = 0; pageOf[x.id] = pages.length; }); lineCount[b.id] = g + h;
        i = j - 1; continue;
      }
      const flat = []; // {b, li, total}
      unit.forEach((x, ix) => { const ls = blockLines(x, null, ix === 0 ? cont : ''); ls.forEach((_, li) => flat.push({ b: x, li, n: ls.length })); });
      const total = flat.length;
      if (used + gap + total <= L) {
        put({ b, html: b.x, lines: blockLines(b, null, cont).length, gap, contd: cont }, gap + blockLines(b, null, cont).length);
        unit.slice(1).forEach(x => { const n = blockLines(x).length; put({ b: x, html: x.x, lines: n, gap: 0 }, n); });
        unit.forEach(x => { pageOf[x.id] = pages.length; lineCount[x.id] = blockLines(x, null, x === b ? cont : '').length; }); lineCount[b.id] += gap;
      } else {
        // split: cue + at least 2 lines here + (MORE), at least 2 lines on the next page
        const room = L - used - gap - 1; const cueN = blockLines(b, null, cont).length;
        let cut = -1;
        for (let k = Math.min(room, total - 2); k >= cueN + 2; k--) { const at = flat[k]; if (at && at.b.t !== 'character' && (at.li > 0 || at.b.t === 'dialogue' || at.b.t === 'paren')) { cut = k; break; } }
        if (cut < 0 || !set.more) {
          if (used) newPage();
          const g = 0; put({ b, html: b.x, lines: cueN, gap: g, contd: cont }, cueN);
          unit.slice(1).forEach(x => { const n = blockLines(x).length; put({ b: x, html: x.x, lines: n, gap: 0 }, n); });
          unit.forEach(x => { pageOf[x.id] = pages.length; lineCount[x.id] = blockLines(x, null, x === b ? cont : '').length; });
        } else {
          put({ b, html: b.x, lines: cueN, gap, contd: cont }, gap + cueN); pageOf[b.id] = pages.length; lineCount[b.id] = gap + cueN;
          let k = cueN; const name = cueName(b.x);
          const rest = [];
          for (let ui = 1; ui < unit.length; ui++) {
            const x = unit[ui], ls = blockLines(x); lineCount[x.id] = ls.length;
            const startK = k, endK = k + ls.length;
            if (endK <= cut) { put({ b: x, html: x.x, lines: ls.length, gap: 0 }, ls.length); pageOf[x.id] = pages.length; }
            else if (startK >= cut) rest.push({ b: x, html: x.x, lines: ls.length });
            else { const at = ls.slice(0, cut - startK).join(' ').length + 1; const [a, z] = splitHTML(x.x, at); put({ b: x, html: a, lines: cut - startK, gap: 0 }, cut - startK); pageOf[x.id] = pages.length; rest.push({ b: x, html: z, lines: endK - cut, part: 1 }); }
            k = endK;
          }
          put({ more: true, lines: 1, gap: 0 }, 1);
          newPage();
          put({ cue: name + " (CONT'D)", b, lines: 1, gap: 0 }, 1);
          rest.forEach(r => put(Object.assign({ gap: 0 }, r), r.lines));
        }
      }
      i = j - 1; continue;
    }
    const ls = blockLines(b), n = ls.length;
    lineCount[b.id] = gap + n;
    if (b.t === 'scene') {
      // keep a heading with at least two lines of what follows
      const nx = pb[i + 1], need = nx ? Math.min(2, blockLines(nx).length) + (SP_FMT[nx.t] ? SP_FMT[nx.t].gap : 0) : 0;
      if (used && used + gap + n + need > L) { newPage(); lineCount[b.id] = n; put({ b, html: b.x, lines: n, gap: 0 }, n); }
      else put({ b, html: b.x, lines: n, gap }, gap + n);
      pageOf[b.id] = pages.length; continue;
    }
    if (used + gap + n <= L) { put({ b, html: b.x, lines: n, gap }, gap + n); pageOf[b.id] = pages.length; continue; }
    const room = L - used - gap;
    if (b.t === 'action' && room >= 2 && n - room >= 2) {
      const at = ls.slice(0, room).join(' ').length + 1; const [a, z] = splitHTML(b.x, at);
      put({ b, html: a, lines: room, gap }, gap + room); pageOf[b.id] = pages.length; newPage(); put({ b, html: z, lines: n - room, gap: 0, part: 1 }, n - room);
    } else { newPage(); lineCount[b.id] = n; put({ b, html: b.x, lines: n, gap: 0 }, n); pageOf[b.id] = pages.length; }
  }
  // per scene lines -> eighths
  const sceneLines = {}; let cur = null;
  blocks.forEach(b => { if (b.t === 'scene') cur = b.id; if (cur) sceneLines[cur] = (sceneLines[cur] || 0) + (lineCount[b.id] || 0); });
  const eighthsOf = id => Math.max(1, Math.round((sceneLines[id] || 0) / L * 8));
  if (pages.length > 1 && !pages[pages.length - 1].length) pages.pop();
  return { pages, pageOf, lineCount, sceneLines, eighthsOf, L, an };
}

/* ---------- script -> production data ---------- */
const titleCase = s => s.toLowerCase().replace(/(^|[\s\-])\p{L}/gu, m => m.toUpperCase());
function spSync() {
  spNumber();
  const P = spPaginate(), an = P.an, seen = new Set();
  const castBy = name => S.cast.find(c => (c.character || '').trim().toUpperCase() === name);
  // characters -> cast
  an.chars.forEach((c, name) => {
    let r = castBy(name);
    if (!r) { const blank = S.cast.find(x => !x.character.trim() && !x.people.length && !x.fromScript); if (blank) { blank.character = titleCase(name); blank.fromScript = true; r = blank; } else { r = Object.assign(NEW.cast(), { character: titleCase(name), fromScript: true }); S.cast.push(r); } }
    r.scriptName = name;
  });
  S.cast.forEach(r => { if (r.fromScript) r.inScript = an.chars.has((r.character || '').trim().toUpperCase()); });
  /* names that were only half typed: auto-made, never touched, no longer in the script */
  const untouched = r => r.fromScript && !r.inScript && !r.people.length && !['desc', 'age', 'gender', 'arc', 'look'].some(k => (r[k] || '').trim());
  const gone = new Set(S.cast.filter(untouched).map(r => r.id));
  if (gone.size) { S.cast = S.cast.filter(r => !gone.has(r.id)); S.scenes.forEach(x => { x.castIds = (x.castIds || []).filter(id => !gone.has(id)); if (x.castExtra) x.castExtra = x.castExtra.filter(id => !gone.has(id)); }); }
  // scenes
  const order = []; let prevTod = 'DAY';
  an.scenes.forEach(sc => {
    const b = sc.b, h = parseHeading(b.x);
    let s = b.sceneId && S.scenes.find(x => x.id === b.sceneId);
    if (!s || seen.has(s.id)) { s = Object.assign(NEW.scenes(), { fromScript: true }); S.scenes.push(s); b.sceneId = s.id; }
    seen.add(s.id);
    s.fromScript = true; s.orphan = false; s.no = b.no || s.no; s.ie = h.ie; s.set = titleCase(h.set || ''); s.tod = h.tod || ''; s.todEff = /CONTINUOUS|LATER|SAME|MOMENTS/.test(s.tod) || !s.tod ? prevTod : s.tod; prevTod = s.todEff; s.heading = plain(b.x).toUpperCase();
    s.pages = fmtPages(P.eighthsOf(b.id)); s.page = P.pageOf[b.id] || 1;
    const ids = [...sc.chars.keys()].map(nm => castBy(nm)).filter(Boolean).map(c => c.id);
    s.castScript = ids; s.castIds = [...new Set([...ids, ...(s.castExtra || [])])];
    if (!s.synopsis || s.autoSyn) { const a = sc.blocks.find(x => x.t === 'action' && plain(x.x).trim()); s.synopsis = a ? plain(a.x).replace(/\s+/g, ' ').slice(0, 140) : ''; s.autoSyn = true; }
    order.push(s);
  });
  S.scenes.forEach(s => { if (s.fromScript && !seen.has(s.id)) s.orphan = true; });
  /* a deleted heading with nothing planned on it just goes; one with shots, days or notes stays, marked */
  const planned = s => sceneShots(s.id).length || S.days.some(d => d.sceneIds.includes(s.id)) || s.locationId || (s.notes || '').trim() || (s.castExtra || []).length;
  S.scenes = S.scenes.filter(s => !(s.orphan && !planned(s)));
  S.scenes = [...order, ...S.scenes.filter(s => !order.includes(s))];
  save();
}
let spSyncT;
const spSyncSoon = () => { clearTimeout(spSyncT); spSyncT = setTimeout(() => { spSync(); spDecorate(); }, 700); };

/* ---------- editor DOM ---------- */
const spEd = () => $('#spEd');
let spLast = '', spDirty = false;
const spObs = new MutationObserver(() => { spDirty = true; });
const blockEl = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement); return e && e.closest('.sp-el'); };
const elHTML = b => `<div class="sp-el" data-t="${b.t}" data-id="${b.id}"${b.cmt ? ' data-cmt' : ''}${b.dual ? ' data-dual' : ''}>${b.x || '<br>'}</div>`;
function spRead() {
  const root = spEd(); if (!root || !S.sp) return false;
  if (spObs.takeRecords().length) spDirty = true;
  if (!spDirty) return false;
  spDirty = false;
  // stray nodes the browser may create
  [...root.childNodes].forEach(n => {
    if (n.nodeType === 1 && n.classList.contains('sp-el')) return;
    if (n.nodeType === 3 && !n.textContent.trim()) { n.remove(); return; }
    const d = document.createElement('div'); d.className = 'sp-el'; d.dataset.t = 'action'; n.replaceWith(d); d.append(n);
  });
  if (!root.children.length) root.innerHTML = elHTML({ id: uid(), t: 'action', x: '' });
  const old = new Map(S.sp.blocks.map(b => [b.id, b])), ids = new Set(), out = []; let changed = false;
  [...root.children].forEach(el => {
    let id = el.dataset.id; if (!id || ids.has(id)) { id = uid(); el.dataset.id = id; }
    ids.add(id);
    $$('.sp-el', el).forEach(inner => { inner.replaceWith(...inner.childNodes); });
    const t = el.dataset.t || 'action', x = cleanHTML(el.innerHTML), o = old.get(id);
    if (o) { if (o.x !== x || o.t !== t) { changed = true; if (S.sp.rev && o.x !== x) o.rev = S.sp.rev; o.x = x; o.t = t; } out.push(o); }
    else { changed = true; const b = { id, t, x }; if (S.sp.rev) b.rev = S.sp.rev; out.push(b); }
  });
  if (out.length !== S.sp.blocks.length || out.some((b, i) => S.sp.blocks[i] !== b)) changed = true;
  S.sp.blocks = out; spLast = JSON.stringify(out);
  if (changed) { save(); spSyncSoon(); }
  return changed;
}
function spDecorate(P) {
  const root = spEd(); if (!root) return;
  P = P || spPaginate();
  const set = S.sp.set, showNo = set.sceneNos !== 'none';
  const rev = new Map(S.sp.revs.map(r => [r.id, r]));
  let lastPage = 1;
  [...root.children].forEach(el => {
    const b = S.sp.blocks.find(x => x.id === el.dataset.id); if (!b) return;
    if (b.t === 'scene' && showNo && b.no) el.dataset.no = b.no; else delete el.dataset.no;
    el.dataset.nos = set.sceneNos;
    const pg = P.pageOf[b.id];
    if (pg && pg > lastPage) { el.dataset.pg = pg; lastPage = pg; } else delete el.dataset.pg;
    if (P.an.contd.has(b.id) && set.contd) el.dataset.contd = ''; else delete el.dataset.contd;
    const r = b.rev && rev.get(b.rev);
    if (r) { el.dataset.rev = ''; el.style.setProperty('--revc', r.color === '#ffffff' ? '#999' : r.color); } else { delete el.dataset.rev; el.style.removeProperty('--revc'); }
    el.toggleAttribute('data-cmt', !!b.cmt); el.toggleAttribute('data-dual', !!b.dual);
  });
  /* page breaks as an overlay layer, so the editable text is never touched */
  const layer = $('#spPgs');
  if (layer) requestAnimationFrame(() => {
    layer.innerHTML = [...root.querySelectorAll('[data-pg]')].map(el => { const mt = parseFloat(getComputedStyle(el).marginTop) || 0; return `<div class="sp-pg" style="top:${el.offsetTop - mt / 2}px"><span>${el.dataset.pg}.</span></div>`; }).join('');
  });
  const st = $('#spStats'); if (st) st.innerHTML = spStatsHTML(P);
  spNavPaint(P); spTags && spTags();
}
function spStatsHTML(P) {
  const pages = P.pages.length, scenes = P.an.scenes.length, words = S.sp.blocks.reduce((a, b) => a + (SP_FMT[b.t] ? plain(b.x).split(/\s+/).filter(Boolean).length : 0), 0);
  return `<span><b>${pages}</b> ${pages === 1 ? 'page' : 'pages'}</span><span><b>${scenes}</b> scenes</span><span><b>${P.an.chars.size}</b> characters</span><span><b>${words.toLocaleString('en-IN')}</b> words</span><span>about <b>${fmtMin(pages)}</b></span>`;
}

/* caret helpers */
function caretIn(el) {
  const s = getSelection(); if (!s.rangeCount) return 0;
  const r = s.getRangeAt(0), pre = document.createRange(); pre.selectNodeContents(el);
  try { pre.setEnd(r.startContainer, r.startOffset); } catch { return 0; }
  return pre.toString().length;
}
function setCaret(el, off = 0) {
  if (!el) return; el.focus({ preventScroll: true });
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n = 0, node = null, o = 0;
  while (w.nextNode()) { const l = w.currentNode.textContent.length; if (n + l >= off) { node = w.currentNode; o = off - n; break; } n += l; }
  const r = document.createRange();
  if (node) r.setStart(node, o); else { r.selectNodeContents(el); r.collapse(off > 0 ? false : true); if (off === Infinity) r.collapse(false); }
  r.collapse(true);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  const rect = el.getBoundingClientRect(); if (rect.top < 90 || rect.bottom > innerHeight - 40) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
const textLen = el => el.textContent.length;
function curEl() { const s = getSelection(); return s.rangeCount ? blockEl(s.getRangeAt(0).startContainer) : null; }
function makeEl(t, html = '') { const d = document.createElement('div'); d.className = 'sp-el'; d.dataset.t = t; d.dataset.id = uid(); d.innerHTML = html || '<br>'; return d; }

/* undo / redo (snapshots of blocks + caret) */
const spHist = { stack: [], i: -1, t: 0 };
function spSnap(force) {
  const now = Date.now(), el = curEl();
  const snapNow = { blocks: JSON.stringify(S.sp.blocks), caret: el ? [el.dataset.id, caretIn(el)] : null };
  const top = spHist.stack[spHist.i];
  if (top && top.blocks === snapNow.blocks) return;
  if (!force && top && now - spHist.t < 700) { spHist.stack[spHist.i] = snapNow; }
  else { spHist.stack = spHist.stack.slice(0, spHist.i + 1); spHist.stack.push(snapNow); if (spHist.stack.length > 300) spHist.stack.shift(); spHist.i = spHist.stack.length - 1; }
  spHist.t = now;
}
function spUndo(dir) {
  spRead(); spSnap(true);
  const j = spHist.i + dir; if (j < 0 || j >= spHist.stack.length) return toast(dir < 0 ? 'Nothing to undo' : 'Nothing to redo');
  spHist.i = j; const s = spHist.stack[j];
  S.sp.blocks = JSON.parse(s.blocks); save(); spPaint(); spSync(); spDecorate();
  const c = s.caret; if (c) { const el = $(`.sp-el[data-id="${c[0]}"]`); if (el) setCaret(el, c[1]); }
}

/* element type */
function setType(el, t, keepCaret = true) {
  if (!el) return;
  const off = caretIn(el);
  el.dataset.t = t;
  if (t === 'paren') { const p = el.textContent; if (!p.startsWith('(')) { el.innerHTML = `(${el.innerHTML === '<br>' ? '' : el.innerHTML})`; } if (!el.textContent.endsWith(')')) el.insertAdjacentText('beforeend', ')'); setCaret(el, Math.max(1, Math.min(off + 1, textLen(el) - 1))); }
  else if (keepCaret) setCaret(el, off);
  spAfterEdit(true);
}
function spAfterEdit(force) { spRead(); spSnap(force); spDecorate(); spToolbar(); spSuggest(); }
let spInputT;

/* ---------- autocomplete ---------- */
const spAC = { list: [], i: 0, el: null };
function spSuggestions(el) {
  const t = el.dataset.t, txt = el.textContent.replace(/ /g, ' '), up = txt.toUpperCase();
  if (caretIn(el) < txt.length) return [];
  if (t === 'scene') {
    if (!spIsHeading(up)) return SP_PREFIX.filter(p => p.startsWith(up) && p.trim() !== up.trim());
    const m = up.match(/^(INT\.\/EXT\.|INT\.|EXT\.|EST\.|I\/E\.?)\s*(.*)$/);
    if (!m) return [];
    const rest = m[2];
    if (/\s[-–—]\s/.test(rest) || / -$/.test(rest)) { const typed = rest.split(/\s[-–—]\s?/).pop().trim(); return SP_TIMES.filter(x => x.startsWith(typed) && x !== typed).map(x => `${m[1]} ${rest.replace(/[-–—]\s*[^-–—]*$/, '- ')}${x}`.replace(/\s+/g, ' ')); }
    const sets = [...new Set(S.sp.blocks.filter(b => b.t === 'scene' && b !== null).map(b => parseHeading(b.x).set).filter(Boolean))];
    return sets.filter(x => x.startsWith(rest) && x !== rest).slice(0, 8).map(x => `${m[1]} ${x} - `);
  }
  if (t === 'character') {
    if (up.includes('(')) { const base = up.slice(0, up.lastIndexOf('(')).trim(), typed = up.slice(up.lastIndexOf('(')); return SP_EXT.filter(x => x.startsWith(typed) && x !== typed).map(x => `${base} ${x}`); }
    if (!up.trim()) return [];
    const cnt = new Map(); S.sp.blocks.forEach(b => { if (b.t === 'character' && b.id !== el.dataset.id) { const nm = cueName(b.x); if (nm) cnt.set(nm, (cnt.get(nm) || 0) + 1); } });
    S.cast.forEach(c => { const nm = (c.character || '').trim().toUpperCase(); if (nm && !cnt.has(nm)) cnt.set(nm, 0); });
    return [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(nm => nm.startsWith(up.trim()) && nm !== up.trim()).slice(0, 8);
  }
  if (t === 'transition') return SP_TRANS.filter(x => x.startsWith(up.trim()) && x !== up.trim()).slice(0, 8);
  return [];
}
function spSuggest() {
  const box = $('#spAC'), el = curEl(); if (!box) return;
  const list = el && document.activeElement === spEd() ? spSuggestions(el) : [];
  spAC.list = list; spAC.el = el; spAC.i = 0;
  if (!list.length) { box.hidden = true; return; }
  box.innerHTML = list.map((x, i) => `<button class="press ${i === 0 ? 'on' : ''}" data-act="sp-ac" data-i="${i}">${esc(x)}</button>`).join('') + '<span class="hint">Tab or Enter to pick</span>';
  const r = el.getBoundingClientRect(), wr = $('#spWrap').getBoundingClientRect();
  box.style.top = (r.bottom - wr.top + 4) + 'px'; box.style.left = Math.max(0, r.left - wr.left) + 'px'; box.hidden = false;
}
function spAccept(i = spAC.i) {
  const v = spAC.list[i], el = spAC.el; if (!v || !el) return;
  el.textContent = v; setCaret(el, v.length); $('#spAC').hidden = true; spAfterEdit(true);
}
A['sp-ac'] = b => { spAccept(+b.dataset.i); return false; };

/* ---------- keyboard ---------- */
function spKey(e) {
  const el = curEl(); if (!el) return;
  const t = el.dataset.t, mod = e.ctrlKey || e.metaKey, box = $('#spAC');
  if (box && !box.hidden && spAC.list.length) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); spAC.i = (spAC.i + (e.key === 'ArrowDown' ? 1 : -1) + spAC.list.length) % spAC.list.length; $$('button', box).forEach((x, i) => x.classList.toggle('on', i === spAC.i)); return; }
    if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); spAccept(); return; }
    if (e.key === 'Escape') { box.hidden = true; return; }
  }
  if (mod && /^[0-9]$/.test(e.key)) { const ty = SP_TYPES.find(x => x[2] === e.key); if (ty) { e.preventDefault(); setType(el, ty[0]); } return; }
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); spUndo(e.shiftKey ? 1 : -1); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); spUndo(1); return; }
  if (mod && e.key.toLowerCase() === 'f') { e.preventDefault(); spFind(); return; }
  if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); spRead(); save(true); toast('Saved'); return; }
  if (mod && ['b', 'i', 'u'].includes(e.key.toLowerCase())) { e.preventDefault(); document.execCommand({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()]); spAfterEdit(true); return; }
  if (e.key === 'Tab') {
    e.preventDefault();
    const empty = !el.textContent.trim();
    let nt = e.shiftKey ? SP_STAB[t] : SP_TAB[t];
    if (!e.shiftKey && t === 'action' && !empty) nt = 'character';
    if (!e.shiftKey && t === 'character' && !empty) nt = 'paren';
    if (nt === 'paren' && !empty && t === 'character') { const p = makeEl('paren', '()'); el.after(p); setCaret(p, 1); spAfterEdit(true); return; }
    setType(el, nt); return;
  }
  if (e.key === 'Enter') {
    e.preventDefault();
    const s = getSelection(), r = s.getRangeAt(0);
    if (!r.collapsed) r.deleteContents();
    if (e.shiftKey) { document.execCommand('insertLineBreak'); spAfterEdit(); return; }
    if (!el.textContent.trim() && SP_EMPTY_ENTER[t] && t !== 'action') { setType(el, SP_EMPTY_ENTER[t]); return; }
    if (t === 'paren' && caretIn(el) >= textLen(el) - 1 && el.textContent.endsWith(')')) { const d = makeEl('dialogue'); el.after(d); setCaret(d, 0); spAfterEdit(true); return; }
    const tail = document.createRange(); tail.setStart(r.startContainer, r.startOffset); tail.setEnd(el, el.childNodes.length);
    const frag = tail.extractContents(), tmp = document.createElement('div'); tmp.append(frag);
    const atEnd = !tmp.textContent.length;
    const nt = atEnd ? SP_ENTER[t] : (['scene', 'character', 'transition', 'paren'].includes(t) ? SP_ENTER[t] : t);
    const d = makeEl(nt, atEnd ? '' : tmp.innerHTML);
    if (!el.textContent.length) el.innerHTML = '<br>';
    el.after(d);
    if (nt === 'paren' && atEnd) { d.textContent = '()'; setCaret(d, 1); } else setCaret(d, 0);
    spAfterEdit(true); return;
  }
  if (e.key === 'Backspace' && getSelection().isCollapsed && caretIn(el) === 0) {
    const prev = el.previousElementSibling; if (!prev) { if (!el.textContent.length && t !== 'action') { e.preventDefault(); setType(el, 'action'); } return; }
    e.preventDefault();
    if (!el.textContent.length) { el.remove(); setCaret(prev, Infinity); }
    else if (!prev.textContent.length) { prev.remove(); setCaret(el, 0); }
    else { const off = textLen(prev); if (prev.lastChild && prev.lastChild.nodeName === 'BR') prev.lastChild.remove(); prev.append(...el.childNodes); el.remove(); setCaret(prev, off); }
    spAfterEdit(true); return;
  }
  if (e.key === 'Delete' && getSelection().isCollapsed && caretIn(el) >= textLen(el)) {
    const next = el.nextElementSibling; if (!next) return; e.preventDefault();
    const off = textLen(el); if (el.lastChild && el.lastChild.nodeName === 'BR') el.lastChild.remove(); el.append(...next.childNodes); next.remove(); setCaret(el, off); spAfterEdit(true);
  }
}
function spInput() {
  const el = curEl();
  if (el) {
    const t = el.dataset.t, txt = el.textContent;
    if (t === 'action' && spIsHeading(txt) && txt.length <= 8) { el.dataset.t = 'scene'; }
    else if (t === 'action' && /^[A-Z][A-Z .'-]* TO:$/.test(txt.trim())) el.dataset.t = 'transition';
    else if (t === 'dialogue' && txt === '(') { el.dataset.t = 'paren'; el.textContent = '()'; setCaret(el, 1); }
  }
  spToolbar(); spSuggest();
  clearTimeout(spInputT); spInputT = setTimeout(() => { spRead(); spSnap(); spDecorate(); }, 160);
}
function spPaste(e) {
  e.preventDefault();
  const txt = (e.clipboardData || window.clipboardData).getData('text/plain'); if (!txt) return;
  if (!/\n/.test(txt.trim())) { document.execCommand('insertText', false, txt.replace(/\s+/g, ' ')); spAfterEdit(true); return; }
  spRead();
  const el = curEl(), blocks = /\n\s*\n/.test(txt) || /^(INT|EXT)/m.test(txt) ? parseFountain(txt).blocks : txt.split(/\r?\n/).filter(Boolean).map(x => ({ id: uid(), t: 'action', x: esc(x) }));
  const idx = el ? S.sp.blocks.findIndex(b => b.id === el.dataset.id) : S.sp.blocks.length - 1;
  const cur = S.sp.blocks[idx], insertAt = cur && !plain(cur.x).trim() ? idx : idx + 1;
  if (cur && !plain(cur.x).trim()) S.sp.blocks.splice(idx, 1);
  S.sp.blocks.splice(insertAt, 0, ...blocks);
  spPaint(); spSync(); spDecorate(); spSnap(true);
  const last = $(`.sp-el[data-id="${blocks[blocks.length - 1].id}"]`); setCaret(last, Infinity);
  toast(`Pasted ${plural(blocks.length, 'paragraph')}`);
}

/* ---------- toolbar, navigator ---------- */
function spToolbar() {
  const el = curEl(), s = $('#spType'); if (!s) return;
  if (el) s.value = el.dataset.t;
  $$('[data-fmt]').forEach(b => { try { b.classList.toggle('on', document.queryCommandState(b.dataset.fmt)); } catch {} });
}
function spNavPaint(P) {
  const nav = $('#spNav'); if (!nav || !S.sp.set.nav) return;
  const tab = S.opts.spTab || 'scenes';
  let html = '';
  if (tab === 'scenes') {
    html = P.an.scenes.map(sc => { const h = parseHeading(sc.b.x); const col = sceneColor(h.ie, h.tod);
      return `<button class="sp-nv press" draggable="true" data-act="sp-goto" data-bid="${sc.b.id}" style="--sc:${col}"><span class="n">${esc(sc.b.no || '')}</span><span class="h">${esc(plain(sc.b.x).toUpperCase() || 'Untitled scene')}</span><span class="pg">${fmtPages(P.eighthsOf(sc.b.id))}</span></button>`; }).join('') || '<div class="hint" style="padding:10px">Scenes appear here as you write scene headings.</div>';
  } else if (tab === 'chars') {
    html = [...P.an.chars.values()].sort((a, b) => b.cues - a.cues).map(c => `<button class="sp-nv press ${S.opts.spHi === c.name ? 'on' : ''}" data-act="sp-hi" data-name="${esc(c.name)}"><span class="h">${esc(c.name)}</span><span class="pg">${c.scenes.size} sc · ${c.cues} lines</span></button>`).join('') || '<div class="hint" style="padding:10px">Characters appear when you write their names as cues.</div>';
    html += P.an.chars.size ? `<div class="hint" style="padding:8px 10px">Click a name to highlight their dialogue. Rename a character in <a href="#/characters">Characters</a>.</div>` : '';
  } else {
    const c = S.sp.blocks.filter(b => b.cmt);
    html = c.map(b => `<button class="sp-nv press" data-act="sp-goto" data-bid="${b.id}"><span class="h" style="white-space:normal">${esc(b.cmt)}</span><span class="pg">${esc(plain(b.x).slice(0, 40))}</span></button>`).join('') || '<div class="hint" style="padding:10px">Select a paragraph and use Comment to leave a note for the team.</div>';
  }
  $('#spNavList').innerHTML = html;
  spHilite();
}
function spHilite() {
  const nm = S.opts.spHi, root = spEd(); if (!root) return;
  let on = false;
  [...root.children].forEach(el => {
    if (el.dataset.t === 'character') on = !!nm && cueName(el.innerHTML) === nm;
    else if (el.dataset.t !== 'paren' && el.dataset.t !== 'dialogue') on = false;
    el.classList.toggle('hi', on && (el.dataset.t === 'dialogue' || el.dataset.t === 'paren' || el.dataset.t === 'character'));
  });
}
const sceneColor = (ie, tod) => { const night = /NIGHT|DUSK|EVENING/.test(tod || ''); return ie === 'EXT' ? (night ? '#3f9a54' : '#e8c341') : (night ? '#4a78d0' : '#d8d4ca'); };
A['sp-tab'] = b => { S.opts.spTab = b.dataset.tab; $$('[data-act="sp-tab"]').forEach(x => x.classList.toggle('on', x === b)); spNavPaint(spPaginate()); save(); return false; };
A['sp-goto'] = b => { const el = $(`.sp-el[data-id="${b.dataset.bid}"]`); if (el) { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); setTimeout(() => setCaret(el, Infinity), 250); } return false; };
A['sp-hi'] = b => { S.opts.spHi = S.opts.spHi === b.dataset.name ? '' : b.dataset.name; spNavPaint(spPaginate()); save(); return false; };
A['sp-type'] = () => false;
A['sp-fmt'] = b => { spEd().focus(); document.execCommand(b.dataset.fmt); spAfterEdit(true); return false; };
A['sp-undo'] = b => { spUndo(+b.dataset.dir); return false; };
A['sp-nav'] = () => { S.sp.set.nav = !S.sp.set.nav; save(); spPaint(true); return false; };
A['sp-zoom'] = b => { S.sp.set.zoom = Math.max(60, Math.min(160, (S.sp.set.zoom || 100) + +b.dataset.d)); $('#spWrap').style.setProperty('--z', S.sp.set.zoom / 100); $('#spZ').textContent = S.sp.set.zoom + '%'; save(); return false; };
A['sp-focus'] = () => { document.body.classList.toggle('sp-focus'); return false; };
A['sp-dual'] = () => {
  const el = curEl(); if (!el) return toast('Put the cursor in a character cue first'), false;
  let c = el; while (c && c.dataset.t !== 'character') c = c.previousElementSibling;
  if (!c) return toast('Put the cursor in a character cue first'), false;
  const b = S.sp.blocks.find(x => x.id === c.dataset.id); b.dual = !b.dual; c.toggleAttribute('data-dual', b.dual); save(); spDecorate(); toast(b.dual ? 'Dual dialogue: this speaker prints beside the one before' : 'Dual dialogue off'); return false;
};
A['sp-cmt'] = () => {
  const el = curEl(); if (!el) return toast('Click in a paragraph first'), false;
  spRead(); const b = S.sp.blocks.find(x => x.id === el.dataset.id);
  openDlg(`<div class="dlg"><h3>Comment</h3><div class="sub">${esc(plain(b.x).slice(0, 90) || SP_NAME[b.t])}</div><textarea class="field" id="spCmt" rows="4" placeholder="A note for the team. Comments never print.">${esc(b.cmt || '')}</textarea>
    <div class="dlg-foot">${b.cmt ? '<button class="link press" data-act="sp-cmt-del">Delete comment</button>' : '<span></span>'}<button class="btn plain press" data-act="sp-cmt-save" data-bid="${b.id}">Save</button></div></div>`);
  setTimeout(() => $('#spCmt').focus(), 50); return false;
};
A['sp-cmt-save'] = b => { const r = S.sp.blocks.find(x => x.id === b.dataset.bid); if (r) r.cmt = $('#spCmt').value.trim(); closeDlg(); return false; };
A['sp-cmt-del'] = () => { const el = $('#spCmt'); el.value = ''; $('[data-act="sp-cmt-save"]').click(); return false; };

/* ---------- find & replace ---------- */
function spFind() {
  const p = $('#spFindBar'); if (!p) return; p.hidden = false; const q = $('#spQ'); q.focus(); q.select();
  const s = getSelection(); if (s && !s.isCollapsed && s.toString().length < 60) { q.value = s.toString(); }
}
let spFindI = -1;
function spMatches() {
  const q = ($('#spQ') || {}).value; if (!q) return [];
  const out = [], re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $('#spCase') && $('#spCase').checked ? 'g' : 'gi');
  [...spEd().children].forEach(el => { const t = el.textContent; let m; while ((m = re.exec(t))) { out.push({ el, at: m.index, len: m[0].length }); if (!m[0].length) break; } });
  return out;
}
function selectRange(el, at, len) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n = 0; const r = document.createRange(); let started = false;
  while (w.nextNode()) { const node = w.currentNode, l = node.textContent.length;
    if (!started && n + l >= at) { r.setStart(node, at - n); started = true; }
    if (started && n + l >= at + len) { r.setEnd(node, at + len - n); break; }
    n += l; }
  const s = getSelection(); s.removeAllRanges(); s.addRange(r); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return r;
}
A['sp-find-next'] = b => {
  const m = spMatches(); const info = $('#spFindInfo');
  if (!m.length) { info.textContent = 'No matches'; return false; }
  spFindI = (spFindI + (+b.dataset.d || 1) + m.length) % m.length; const x = m[spFindI];
  spEd().focus({ preventScroll: true }); selectRange(x.el, x.at, x.len); info.textContent = `${spFindI + 1} of ${m.length}`; return false;
};
A['sp-replace'] = () => {
  const s = getSelection(), q = $('#spQ').value; if (!q) return false;
  if (!s.isCollapsed && s.toString().toLowerCase() === q.toLowerCase()) { spEd().focus(); document.execCommand('insertText', false, $('#spR').value); spAfterEdit(true); }
  return A['sp-find-next']({ dataset: { d: 1 } });
};
A['sp-replace-all'] = () => {
  const m = spMatches(); if (!m.length) { $('#spFindInfo').textContent = 'No matches'; return false; }
  const rep = $('#spR').value;
  m.reverse().forEach(x => { const r = selectRange(x.el, x.at, x.len); r.deleteContents(); r.insertNode(document.createTextNode(rep)); });
  spAfterEdit(true); $('#spFindInfo').textContent = `Replaced ${m.length}`; return false;
};
A['sp-find-close'] = () => { $('#spFindBar').hidden = true; spEd().focus(); return false; };

/* ---------- scene reorder (navigator drag, index cards) ---------- */
function spSceneRange(bid) {
  const i = S.sp.blocks.findIndex(b => b.id === bid); if (i < 0) return null;
  let j = i + 1; while (j < S.sp.blocks.length && S.sp.blocks[j].t !== 'scene') j++;
  return [i, j];
}
function spMoveScene(bid, beforeBid) {
  spRead();
  const r = spSceneRange(bid); if (!r) return;
  const chunk = S.sp.blocks.splice(r[0], r[1] - r[0]);
  let at = beforeBid ? S.sp.blocks.findIndex(b => b.id === beforeBid) : S.sp.blocks.length; if (at < 0) at = S.sp.blocks.length;
  S.sp.blocks.splice(at, 0, ...chunk);
  spSnap(true); spSync(); save(true);
}

/* ---------- revisions, drafts, title page, settings ---------- */
A['sp-revs'] = () => { spRead(); spRevDlg(); return false; };
function spRevDlg() {
  const sp = S.sp, curR = sp.revs.find(r => r.id === sp.rev);
  openDlg(`<div class="dlg"><h3>Revisions</h3><div class="sub">Start a revision set before you change a locked draft. Every paragraph you change gets a coloured mark and an asterisk in the right margin when printed, and the pages carry the colour name.</div>
    <div class="cmp">${curR ? `Revising now: <b>${esc(curR.name)}</b> <span class="rev-dot" style="background:${curR.color}"></span>` : 'Not revising. Changes are not marked.'}${curR ? '<button class="btn ghost press" data-act="sp-rev-stop" style="margin-left:auto">Stop marking</button>' : ''}</div>
    ${sp.revs.map(r => `<div class="file-row"><span class="rev-dot lg" style="background:${r.color}"></span><span class="fn"><b>${esc(r.name)}</b><span>${esc(r.date)} · ${sp.blocks.filter(b => b.rev === r.id).length} changed paragraphs</span></span>${r.id !== sp.rev ? `<button class="btn ghost press" data-act="sp-rev-use" data-id="${r.id}" style="height:34px">Resume</button>` : ''}<button class="ib sm danger press" data-act="sp-rev-clear" data-id="${r.id}" title="Clear these marks">${icon('x')}</button></div>`).join('')}
    <label class="fl">Start a new revision</label>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${REV_COLORS.map(([nm, col], i) => `<button class="rev-pick press ${i === sp.revs.length % REV_COLORS.length ? 'on' : ''}" data-act="sp-rev-pick" data-c="${nm}" data-col="${col}" style="--c:${col}">${nm}</button>`).join('')}</div>
    <div class="dlg-foot"><label class="sw"><input type="checkbox" ${sp.locked ? 'checked' : ''} id="spLock"><span class="t"></span>Lock scene numbers</label><button class="btn plain press" data-act="sp-rev-new">Start revision</button></div>
    <div class="hint">With scene numbers locked, a new scene between 12 and 13 becomes 12A, and deleted scenes keep their numbers free.</div></div>`, { rerender: spRevDlg });
  $('#spLock').onchange = e => { sp.locked = e.target.checked; spSync(); save(true); toast(sp.locked ? 'Scene numbers locked' : 'Scene numbers unlocked and renumbered'); };
}
A['sp-rev-pick'] = b => { $$('.rev-pick').forEach(x => x.classList.toggle('on', x === b)); return false; };
A['sp-rev-new'] = () => { const p = $('.rev-pick.on'); const r = { id: uid(), name: `${p.dataset.c} revision`, color: p.dataset.col, date: today() }; S.sp.revs.push(r); S.sp.rev = r.id; if (!S.sp.locked) { S.sp.locked = true; spSync(); } toast(`${r.name} started. Scene numbers are locked.`); };
A['sp-rev-use'] = b => { S.sp.rev = b.dataset.id; };
A['sp-rev-stop'] = () => { S.sp.rev = ''; };
A['sp-rev-clear'] = b => { const id = b.dataset.id; S.sp.blocks.forEach(x => { if (x.rev === id) delete x.rev; }); S.sp.revs = S.sp.revs.filter(r => r.id !== id); if (S.sp.rev === id) S.sp.rev = ''; };

A['sp-drafts'] = () => { spRead(); spDraftDlg(); return false; };
function spDraftDlg() {
  const d = S.sp.drafts;
  openDlg(`<div class="dlg"><h3>Drafts</h3><div class="sub">Save a copy of the script as it is now. You can go back to any saved draft; the current text is saved first, so nothing is lost.</div>
    <form class="add-form" data-form="sp-draft" style="margin-bottom:10px"><input class="field" name="name" placeholder="Draft name, e.g. Production draft" value="${esc(S.meta.version || '')}" autocomplete="off"><button class="btn plain press">Save draft</button></form>
    ${d.slice().reverse().map(x => `<div class="file-row"><span class="fi">${icon('save')}</span><span class="fn"><b>${esc(x.name)}</b><span>${new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${x.pages || '?'} pages</span></span><button class="btn ghost press" data-act="sp-draft-open" data-id="${x.id}" style="height:34px">Restore</button><button class="ib sm danger press" data-act="sp-draft-del" data-id="${x.id}" title="Delete draft">${icon('trash')}</button></div>`).join('') || '<div class="hint">No saved drafts yet.</div>'}</div>`, { rerender: spDraftDlg });
}
FORMS['sp-draft'] = f => { spRead(); const nm = f.name.value.trim() || `Draft ${S.sp.drafts.length + 1}`; S.sp.drafts.push({ id: uid(), name: nm, at: Date.now(), pages: spPaginate().pages.length, blocks: JSON.parse(JSON.stringify(S.sp.blocks)), title: { ...S.sp.title } }); toast(`Saved "${nm}"`); };
A['sp-draft-open'] = b => {
  const d = S.sp.drafts.find(x => x.id === b.dataset.id); if (!d) return;
  S.sp.drafts.push({ id: uid(), name: `Before restoring ${d.name}`, at: Date.now(), pages: spPaginate().pages.length, blocks: JSON.parse(JSON.stringify(S.sp.blocks)), title: { ...S.sp.title } });
  S.sp.blocks = JSON.parse(JSON.stringify(d.blocks)); spSync(); closeDlg(); toast(`Restored ${d.name}. The previous text was saved as a draft.`);
};
A['sp-draft-del'] = b => { const i = S.sp.drafts.findIndex(x => x.id === b.dataset.id); if (i >= 0) { const d = S.sp.drafts.splice(i, 1)[0]; toast(`Deleted ${d.name}`, () => { S.sp.drafts.splice(i, 0, d); save(true); renderDlg && renderDlg(); }); } };

A['sp-title'] = () => {
  const t = S.sp.title, f = (k, l, ph, area) => area ? `<label class="fl">${l}</label><textarea class="field" data-tp="${k}" rows="3" placeholder="${esc(ph)}">${esc(t[k])}</textarea>` : `<label class="fl">${l}</label><input class="field" data-tp="${k}" value="${esc(t[k])}" placeholder="${esc(ph)}" autocomplete="off">`;
  openDlg(`<div class="dlg"><h3>Title page</h3><div class="sub">Prints as the first page of the script.</div>
    ${f('title', 'Title', S.meta.title || 'Title')}<div class="grid2 c2"><div>${f('credit', 'Credit', 'Written by')}</div><div>${f('author', 'Author(s)', 'Names')}</div></div>
    ${f('source', 'Based on', 'Based on the novel by…')}<div class="grid2 c2"><div>${f('draft', 'Draft', 'First draft')}</div><div>${f('date', 'Date', today())}</div></div>
    ${f('contact', 'Contact', 'Name, phone, email, agent', 1)}
    <div class="dlg-foot"><label class="sw"><input type="checkbox" ${S.sp.set.titlePage ? 'checked' : ''} id="spTP"><span class="t"></span>Print the title page</label><button class="btn plain press" data-act="close-dlg">Done</button></div></div>`, { wide: true });
  $$('[data-tp]').forEach(i => i.addEventListener('input', () => { t[i.dataset.tp] = i.value; if (i.dataset.tp === 'title' && i.value) S.meta.title = i.value; save(); }));
  $('#spTP').onchange = e => { S.sp.set.titlePage = e.target.checked; save(); };
  return false;
};
A['sp-settings'] = () => {
  const s = S.sp.set;
  const opt = (k, v, l) => `<option value="${v}" ${s[k] === v ? 'selected' : ''}>${l}</option>`;
  openDlg(`<div class="dlg"><h3>Script settings</h3>
    <label class="fl">Paper</label><select class="field" data-ss="paper">${opt('paper', 'letter', 'US Letter, 54 lines (industry standard)')}${opt('paper', 'a4', 'A4, 58 lines')}</select>
    <label class="fl">Scene numbers</label><select class="field" data-ss="sceneNos">${opt('sceneNos', 'both', 'Both margins')}${opt('sceneNos', 'left', 'Left margin')}${opt('sceneNos', 'none', 'Hidden')}</select>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:16px">
      <label class="sw"><input type="checkbox" data-sc="contd" ${s.contd ? 'checked' : ''}><span class="t"></span>Add (CONT'D) when a character keeps talking after action</label>
      <label class="sw"><input type="checkbox" data-sc="more" ${s.more ? 'checked' : ''}><span class="t"></span>Split long speeches across pages with (MORE)</label>
      <label class="sw"><input type="checkbox" data-sc="revColor" ${s.revColor ? 'checked' : ''}><span class="t"></span>Tint revised pages in their revision colour when printing</label></div>
    <div class="dlg-foot"><span class="hint">Keyboard: Ctrl+1 to Ctrl+0 picks an element, Tab and Enter move between them.</span><button class="btn plain press" data-act="close-dlg">Done</button></div></div>`);
  $$('[data-ss]').forEach(i => i.onchange = () => { s[i.dataset.ss] = i.value; save(); });
  $$('[data-sc]').forEach(i => i.onchange = () => { s[i.dataset.sc] = i.checked; save(); });
  return false;
};
A['sp-keys'] = () => {
  openDlg(`<div class="dlg"><h3>Keyboard</h3><div class="sub">Write without touching the mouse.</div><table class="keys">
    ${SP_TYPES.map(([k, l, n]) => `<tr><td><kbd>Ctrl</kbd> <kbd>${n}</kbd></td><td>${l}</td></tr>`).join('')}
    <tr><td><kbd>Enter</kbd></td><td>Next element: heading → action, character → dialogue, dialogue → action</td></tr>
    <tr><td><kbd>Tab</kbd></td><td>Action → character → transition → heading. In dialogue, Tab adds a parenthetical</td></tr>
    <tr><td><kbd>Shift</kbd> <kbd>Enter</kbd></td><td>Line break inside a paragraph</td></tr>
    <tr><td><kbd>Ctrl</kbd> <kbd>Z</kbd> / <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>Z</kbd></td><td>Undo / redo</td></tr>
    <tr><td><kbd>Ctrl</kbd> <kbd>F</kbd></td><td>Find and replace</td></tr>
    <tr><td><kbd>Ctrl</kbd> <kbd>B</kbd> <kbd>I</kbd> <kbd>U</kbd></td><td>Bold, italic, underline</td></tr>
    <tr><td>Type <b>int.</b> or <b>ext.</b></td><td>Turns the line into a scene heading, then suggests sets and times</td></tr></table>
    <div class="dlg-foot"><span></span><button class="btn plain press" data-act="close-dlg">Done</button></div></div>`);
  return false;
};

/* ---------- Fountain / FDX / PDF import, export ---------- */
function fountainInline(s) {
  return esc(s).replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/_(.+?)_/g, '<u>$1</u>');
}
function parseFountain(src) {
  const lines = src.replace(/\r\n?/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '').split('\n');
  const title = {}; let i = 0;
  if (/^[A-Za-z ]+:/.test(lines[0] || '') && !spIsHeading(lines[0])) {
    let key = null;
    for (; i < lines.length && lines[i].trim() !== ''; i++) {
      const m = lines[i].match(/^([A-Za-z ]+):\s*(.*)$/);
      if (m && !/^\s/.test(lines[i])) { key = m[1].toLowerCase(); title[key] = m[2]; } else if (key) title[key] = (title[key] ? title[key] + '\n' : '') + lines[i].trim();
    }
  }
  const blocks = []; const push = (t, x, extra = {}) => blocks.push(Object.assign({ id: uid(), t, x }, extra));
  const blank = k => k < 0 || k >= lines.length || !lines[k].trim();
  for (; i < lines.length; i++) {
    const raw = lines[i], l = raw.trim();
    if (!l) continue;
    if (/^===+$/.test(l)) continue;
    if (/^\[\[.*\]\]$/.test(l)) { push('note', esc(l.slice(2, -2).trim())); continue; }
    if (l.startsWith('#')) { push('section', esc(l.replace(/^#+\s*/, ''))); continue; }
    if (l.startsWith('=') && !/^==/.test(l)) continue; // synopsis
    if (/^>.*<$/.test(l)) { push('centered', fountainInline(l.slice(1, -1).trim())); continue; }
    if (l.startsWith('>')) { push('transition', fountainInline(l.slice(1).trim())); continue; }
    if ((l.startsWith('.') && !l.startsWith('..')) || (blank(i - 1) && spIsHeading(l))) {
      let h = l.startsWith('.') ? l.slice(1) : l, no = ''; const m = h.match(/\s*#([\w.-]+)#\s*$/); if (m) { no = m[1]; h = h.slice(0, m.index); }
      push('scene', esc(h.trim()), no ? { no } : {}); continue;
    }
    if (blank(i - 1) && blank(i + 1) && /^[A-Z0-9 .'\-]+TO:$/.test(l)) { push('transition', esc(l)); continue; }
    const isCue = (l.startsWith('@') || (/^[^a-z]*[A-Z][^a-z]*$/.test(l.replace(/\(.*?\)/g, '')) && !/^[\d\s.]+$/.test(l))) && blank(i - 1) && !blank(i + 1);
    if (isCue) {
      let cue = l.replace(/^@/, ''), dual = false; if (/\^\s*$/.test(cue)) { dual = true; cue = cue.replace(/\s*\^\s*$/, ''); }
      push('character', esc(cue), dual ? { dual: true } : {});
      for (i++; i < lines.length && lines[i].trim(); i++) {
        const d = lines[i].trim();
        if (/^\(.*\)$/.test(d)) push('paren', esc(d));
        else { const prev = blocks[blocks.length - 1]; if (prev.t === 'dialogue') prev.x += '<br>' + fountainInline(d); else push('dialogue', fountainInline(d)); }
      }
      continue;
    }
    // action paragraph: consecutive lines
    let x = fountainInline(l.replace(/^!/, ''));
    while (i + 1 < lines.length && lines[i + 1].trim()) { i++; x += '<br>' + fountainInline(lines[i].trim()); }
    push('action', x);
  }
  return { title, blocks };
}
function toFountain() {
  const t = S.sp.title, out = [];
  const tp = [['Title', t.title || S.meta.title], ['Credit', t.credit], ['Author', t.author], ['Source', t.source], ['Draft date', t.date], ['Contact', t.contact]].filter(x => x[1]);
  if (tp.length) { tp.forEach(([k, v]) => out.push(`${k}: ${String(v).replace(/\n/g, '\n    ')}`)); out.push(''); }
  const inl = h => h.replace(/<br>/g, '\n').replace(/<b><i>(.*?)<\/i><\/b>/g, '***$1***').replace(/<b>(.*?)<\/b>/g, '**$1**').replace(/<i>(.*?)<\/i>/g, '*$1*').replace(/<u>(.*?)<\/u>/g, '_$1_').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  S.sp.blocks.forEach((b, i) => {
    const x = inl(b.x), prev = S.sp.blocks[i - 1];
    const tight = (b.t === 'dialogue' || b.t === 'paren') && prev && ['character', 'dialogue', 'paren'].includes(prev.t);
    if (!tight && out.length) out.push('');
    if (b.t === 'scene') out.push((spIsHeading(x) ? '' : '.') + x.toUpperCase() + (b.no ? ` #${b.no}#` : ''));
    else if (b.t === 'character') out.push(x.toUpperCase() + (b.dual ? ' ^' : ''));
    else if (b.t === 'transition') out.push(/TO:$/.test(x.toUpperCase()) ? x.toUpperCase() : '> ' + x.toUpperCase());
    else if (b.t === 'centered') out.push(`> ${x} <`);
    else if (b.t === 'note') out.push(`[[${x}]]`);
    else if (b.t === 'section') out.push(`# ${x}`);
    else if (b.t === 'shot') out.push(x.toUpperCase());
    else out.push(x);
  });
  return out.join('\n') + '\n';
}
const FDX_T = { 'Scene Heading': 'scene', Action: 'action', Character: 'character', Parenthetical: 'paren', Dialogue: 'dialogue', Transition: 'transition', Shot: 'shot', General: 'action', 'Cast List': 'action' };
function parseFDX(xml) {
  const d = new DOMParser().parseFromString(xml, 'application/xml'); const blocks = [];
  const content = d.querySelector('Content'); if (!content) throw new Error('Not a Final Draft file');
  const para = (p, dual) => {
    const t = FDX_T[p.getAttribute('Type')] || 'action';
    const x = [...p.querySelectorAll(':scope > Text')].map(tx => { let s = esc(tx.textContent).replace(/\n/g, '<br>'); const st = tx.getAttribute('Style') || ''; if (/Underline/.test(st)) s = `<u>${s}</u>`; if (/Italic/.test(st)) s = `<i>${s}</i>`; if (/Bold/.test(st)) s = `<b>${s}</b>`; return s; }).join('');
    const b = { id: uid(), t, x }; const no = p.getAttribute('Number'); if (no && t === 'scene') b.no = no; if (dual && t === 'character') b.dual = true; blocks.push(b);
  };
  [...content.children].forEach(p => {
    if (p.tagName !== 'Paragraph') return;
    const dd = p.querySelector('DualDialogue');
    if (dd) { let firstChar = true; [...dd.querySelectorAll('Paragraph')].forEach(q => { const isC = q.getAttribute('Type') === 'Character'; para(q, isC && !firstChar); if (isC) firstChar = false; }); return; }
    para(p);
  });
  const title = {}; const tp = d.querySelector('TitlePage'); if (tp) { const ls = [...tp.querySelectorAll('Paragraph')].map(p => p.textContent.trim()).filter(Boolean); if (ls[0]) title.title = ls[0]; }
  return { title, blocks };
}
function toFDX() {
  const map = Object.fromEntries(Object.entries(FDX_T).filter(([k]) => !['General', 'Cast List'].includes(k)).map(([k, v]) => [v, k]));
  const tx = h => { const d = document.createElement('div'); d.innerHTML = h.replace(/<br>/g, '\n'); const out = []; const walk = (n, st) => n.childNodes.forEach(c => { if (c.nodeType === 3) out.push(`<Text${st.length ? ` Style="${st.join('+')}"` : ''}>${esc(c.textContent)}</Text>`); else walk(c, [...st, ...({ B: ['Bold'], I: ['Italic'], U: ['Underline'] }[c.tagName] || [])]); }); walk(d, []); return out.join('') || '<Text></Text>'; };
  const ps = S.sp.blocks.filter(b => b.t !== 'section').map(b => b.t === 'note' ? `<Paragraph Type="Action"><Text>[[${esc(plain(b.x))}]]</Text></Paragraph>` : `<Paragraph Type="${map[b.t] || 'Action'}"${b.t === 'scene' && b.no ? ` Number="${esc(b.no)}"` : ''}>${tx(b.x)}</Paragraph>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>\n<FinalDraft DocumentType="Script" Template="No" Version="5">\n<Content>\n${ps}\n</Content>\n</FinalDraft>\n`;
}
/* PDF: read text with positions and rebuild elements from indentation */
async function parsePDF(file) {
  const pdfjs = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs';
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const rows = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p), vp = page.getViewport({ scale: 1 }), tc = await page.getTextContent();
    const lines = new Map();
    tc.items.forEach(it => { if (!it.str || !it.str.trim()) return; const y = Math.round(vp.height - it.transform[5]); const key = [...lines.keys()].find(k => Math.abs(k - y) < 3) ?? y; const l = lines.get(key) || []; l.push({ x: it.transform[4], s: it.str, w: it.width }); lines.set(key, l); });
    [...lines.entries()].sort((a, b) => a[0] - b[0]).forEach(([y, items]) => {
      items.sort((a, b) => a.x - b.x);
      let s = '', end = null; items.forEach(it => { if (end !== null && it.x - end > 3 && !s.endsWith(' ')) s += ' '; s += it.s; end = it.x + it.w; });
      rows.push({ page: p, y, x: items[0].x, xr: end, s: s.replace(/\s+/g, ' ').trim(), h: vp.height, pw: vp.width });
    });
  }
  if (!rows.length) throw new Error('This PDF has no text layer (it may be a scan)');
  // body left margin: most common x among long lines
  const hist = {}; rows.filter(r => r.s.length > 30).forEach(r => { const k = Math.round(r.x / 4) * 4; hist[k] = (hist[k] || 0) + 1; });
  const left = +Object.entries(hist).sort((a, b) => b[1] - a[1])[0]?.[0] || Math.min(...rows.map(r => r.x));
  const ch = 7.2, blocks = []; let prev = null;
  rows.forEach(r => {
    let s = r.s;
    // drop page numbers, headers, (MORE), (CONT'D) page carries, scene numbers in the margins
    if (r.y < 60 || r.y > r.h - 40) { if (/^\d+[A-Z]?\.?$/.test(s) || s.length < 40) return; }
    if (/^\(MORE\)$/i.test(s)) return;
    if (r.x < left - 15) s = s.replace(/^\d+[A-Z]*\.?\s+/, '');
    s = s.replace(/\s+\d+[A-Z]*\.?$/, m => (r.xr > r.pw - 60 ? '' : m)).trim();
    if (!s) return;
    const ind = Math.round((r.x - left) / ch);
    let t;
    if (spIsHeading(s) && ind < 5) t = 'scene';
    else if (ind >= 30 && /[A-Z].*(:|\.)$/.test(s) && s === s.toUpperCase()) t = 'transition';
    else if (ind >= 18 && ind < 32 && s === s.toUpperCase() && /[A-Z]/.test(s)) t = 'character';
    else if (ind >= 13 && ind < 20 && s.startsWith('(')) t = 'paren';
    else if (ind >= 7 && ind < 18) t = prev && prev.t === 'paren' && !prev.closed ? 'paren' : 'dialogue';
    else t = 'action';
    const gapLines = prev ? Math.round((r.y - prev.y) / 12) - 1 : 1;
    const joins = prev && prev.page === r.page && gapLines === 0 && prev.t === t && t !== 'scene' && t !== 'character' && !(t === 'paren' && prev.closed);
    if (t === 'character') s = s.replace(/\s*\(CONT'?D\)\s*$/i, '');
    if (joins) { const b = blocks[blocks.length - 1]; b.x += (t === 'action' ? ' ' : ' ') + esc(s); }
    else if (prev && prev.page !== r.page && prev.t === t && (t === 'dialogue' || t === 'action') && gapLines <= 0 && blocks.length) { blocks[blocks.length - 1].x += ' ' + esc(s); }
    else blocks.push({ id: uid(), t, x: esc(s) });
    prev = { y: r.y, page: r.page, t, closed: t === 'paren' ? s.endsWith(')') : false };
  });
  // a character cue after a page break that just continues the same speaker is a "CONT'D" carry: merge it
  for (let k = blocks.length - 1; k > 1; k--) { const b = blocks[k], p = blocks[k - 1], pp = blocks[k - 2]; if (b.t === 'character' && p.t === 'dialogue' && pp && false) blocks.splice(k, 1); }
  const title = {}; const firstScene = blocks.findIndex(b => b.t === 'scene');
  if (firstScene > 0 && firstScene < 12) { const pre = blocks.splice(0, firstScene); const tl = pre.find(b => plain(b.x).trim()); if (tl) title.title = plain(tl.x); }
  return { title, blocks };
}
function download(name, text, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const fileBase = () => (S.sp.title.title || S.meta.title || 'Screenplay').replace(/[^\w\- ]+/g, '').trim() || 'Screenplay';
A['sp-export'] = b => {
  spRead();
  const k = b.dataset.fmt;
  if (k === 'fountain') download(fileBase() + '.fountain', toFountain());
  if (k === 'fdx') download(fileBase() + '.fdx', toFDX(), 'application/xml');
  if (k === 'txt') download(fileBase() + '.txt', spPlainText());
  if (k === 'pdf') { printScreenplay(); }
  return false;
};
A['sp-import'] = () => { const f = $('#spFile'); f.value = ''; f.click(); return false; };
async function spImportFile(file) {
  try {
    let r;
    if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') { toast('Reading the PDF…'); r = await parsePDF(file); }
    else { const txt = await file.text(); r = /\.fdx$/i.test(file.name) || /<FinalDraft/i.test(txt) ? parseFDX(txt) : parseFountain(txt); }
    if (!r.blocks.length) return toast('No script text found in that file');
    spRead();
    const had = S.sp.blocks.some(b => plain(b.x).trim());
    if (had) S.sp.drafts.push({ id: uid(), name: 'Before import', at: Date.now(), pages: spPaginate().pages.length, blocks: JSON.parse(JSON.stringify(S.sp.blocks)), title: { ...S.sp.title } });
    S.sp.blocks = r.blocks;
    if (r.title && r.title.title) S.sp.title.title = plain(fountainInline(r.title.title)); if (r.title && r.title.author) S.sp.title.author = r.title.author; if (r.title && r.title.credit) S.sp.title.credit = r.title.credit;
    if (r.title && r.title.contact) S.sp.title.contact = r.title.contact;
    if (S.sp.title.title && !S.meta.title) S.meta.title = S.sp.title.title;
    if (r.blocks.some(b => b.t === 'scene' && b.no)) S.sp.locked = true;
    spSync(); save(true); render();
    toast(`Imported ${plural(r.blocks.filter(b => b.t === 'scene').length, 'scene')} from ${file.name}${had ? '. The old text is saved in Drafts.' : ''}`);
  } catch (e) { toast('Could not read that file: ' + (e.message || e)); }
}
function spPlainText(blocks = S.sp.blocks) {
  const P = spPaginate(blocks), out = [];
  P.pages.forEach((pg, pi) => { if (pi) out.push('\f'); out.push(' '.repeat(70) + (pi ? `${pi + 1}.` : ''), ''); pg.forEach(sg => {
    for (let g = 0; g < sg.gap; g++) out.push('');
    if (sg.more) { out.push(' '.repeat(22) + '(MORE)'); return; }
    if (sg.cue) { out.push(' '.repeat(22) + sg.cue); return; }
    if (sg.dual) { sg.dual.flat().forEach(b => blockLines(b).forEach(l => out.push(' '.repeat(SP_FMT[b.t].ml) + l))); return; }
    const f = SP_FMT[sg.b.t]; let t = plain(sg.html) + (sg.contd || ''); if (f.caps) t = t.toUpperCase();
    wrapText(t, f.w).forEach(l => out.push(f.right ? l.padStart(60) : f.center ? ' '.repeat(Math.max(0, Math.floor((60 - l.length) / 2))) + l : ' '.repeat(f.ml) + l));
  }); });
  return out.join('\n');
}

/* ---------- print: industry format ---------- */
function spPagesHTML(blocks, o = {}) {
  const set = S.sp.set, P = spPaginate(blocks, set), paper = SP_PAPER[set.paper] || SP_PAPER.letter;
  const revs = new Map(S.sp.revs.map(r => [r.id, r])), nos = set.sceneNos;
  const segHTML = sg => {
    const gap = sg.gap ? `margin-top:${sg.gap}em;` : '';
    if (sg.more) return `<div class="spl t-character" style="${gap}">(MORE)</div>`;
    if (sg.cue) return `<div class="spl t-character">${esc(sg.cue)}</div>`;
    if (sg.dual) {
      const col = u => u.map((b, i) => `<div class="spl d-${b.t}${o.hi && cueOwner(blocks, b) === o.hi ? ' hl' : ''}">${b.t === 'character' ? esc(plain(b.x).toUpperCase()) + (i === 0 && sg.contdIds.has(b.id) && set.contd ? " (CONT'D)" : '') : b.x}</div>`).join('');
      return `<div class="spl-dual" style="${gap}"><div>${col(sg.dual[0])}</div><div>${col(sg.dual[1])}</div></div>`;
    }
    const b = sg.b, r = b.rev && revs.get(b.rev);
    const no = b.t === 'scene' && !sg.part && b.no && nos !== 'none' ? `<span class="sno l">${esc(b.no)}</span>${nos === 'both' ? `<span class="sno r">${esc(b.no)}</span>` : ''}` : '';
    const hl = o.hi && (b.t === 'dialogue' || b.t === 'paren' || b.t === 'character') && cueOwner(blocks, b) === o.hi ? ' hl' : '';
    return `<div class="spl t-${b.t}${hl}" style="${gap}">${no}${r && !o.noRev ? '<span class="rev">*</span>' : ''}${sg.html}${sg.contd || ''}</div>`;
  };
  const pageRev = pg => { let best = null; pg.forEach(sg => { const b = sg.b; const r = b && b.rev && revs.get(b.rev); if (r) best = r; }); return best; };
  const t = S.sp.title;
  const title = o.title && set.titlePage ? `<div class="spp-page spp-title" style="width:${paper.w};height:${paper.h}"><div class="tp-main"><div class="tp-t">${esc((t.title || S.meta.title || 'Untitled').toUpperCase())}</div><div>${esc(t.credit || 'Written by')}</div><div>${esc(t.author || '')}</div>${t.source ? `<div class="tp-src">${esc(t.source)}</div>` : ''}</div><div class="tp-foot"><div class="tp-c">${esc(t.contact || '').replace(/\n/g, '<br>')}</div><div class="tp-d">${esc(t.draft || '')}${t.date ? '<br>' + esc(t.date) : ''}</div></div></div>` : '';
  const pages = P.pages.map((pg, i) => {
    const r = pageRev(pg), tint = r && set.revColor && !o.noRev && r.color !== '#ffffff' ? `background:${r.color};` : '';
    return `<div class="spp-page" style="width:${paper.w};height:${paper.h};${tint}">
      <div class="spp-head">${o.header ? `<span>${esc(o.header)}</span>` : r && !o.noRev ? `<span>${esc(r.name)} · ${esc(r.date)}</span>` : '<span></span>'}<span>${i > 0 || o.pageOne ? `${i + 1}.` : ''}</span></div>
      ${o.watermark ? `<div class="wm">${esc(o.watermark)}</div>` : ''}
      <div class="spp-body">${pg.map(segHTML).join('')}</div></div>`;
  }).join('');
  return `<div class="spp">${title}${pages}</div>`;
}
function cueOwner(blocks, b) {
  if (b.t === 'character') return cueName(b.x);
  const i = blocks.indexOf(b); for (let j = i - 1; j >= 0; j--) { if (blocks[j].t === 'character') return cueName(blocks[j].x); if (blocks[j].t !== 'dialogue' && blocks[j].t !== 'paren') return ''; }
  return '';
}
function printScreenplay(blocks = S.sp.blocks, o = { title: true }) {
  spRead(); spNumber();
  const paper = SP_PAPER[S.sp.set.paper] || SP_PAPER.letter;
  let st = $('#spPageStyle'); if (!st) { st = document.createElement('style'); st.id = 'spPageStyle'; document.head.append(st); }
  st.textContent = `@media print{@page{size:${paper.w} ${paper.h};margin:0}}`;
  printHTML(spPagesHTML(blocks, o));
}
window.addEventListener('afterprint', () => { const st = $('#spPageStyle'); if (st) st.textContent = ''; });
DOCS.screenplay = () => spPagesHTML(S.sp.blocks, { title: true });

/* ---------- the view ---------- */
function spPills() {
  const curR = S.sp.revs.find(r => r.id === S.sp.rev);
  return `${curR ? `<button class="pill press" data-act="sp-revs" style="background:${curR.color};color:#222">${esc(curR.name)}</button>` : ''}${S.sp.locked ? `<button class="pill press" data-act="sp-revs" title="Scene numbers are locked">${icon('lock')}Locked</button>` : ''}`;
}
function spPaint(keepScroll) {
  const root = spEd(); if (!root) return;
  const y = scrollY;
  root.innerHTML = S.sp.blocks.map(elHTML).join('');
  spObs.takeRecords(); spDirty = false;
  spLast = JSON.stringify(S.sp.blocks);
  spDecorate();
  if (keepScroll) scrollTo(0, y);
}
V.script = {
  title: 'Script', icon: 'script',
  badge: () => { const n = S.sp.blocks.filter(b => b.t === 'scene').length; return n ? `${n} sc` : ''; },
  render() {
    const s = S.sp.set, tab = S.opts.spTab || 'scenes';
    const tb = (act, ic, tip, attrs = '') => `<button class="ib sm press" data-act="${act}" title="${tip}" aria-label="${tip}" ${attrs}>${icon(ic)}</button>`;
    return `<div class="sp-top">
      <div class="sp-tools">
        <select class="sel sp-type" id="spType" aria-label="Element" title="Element (Ctrl+1 to Ctrl+0)">${SP_TYPES.map(([k, l, n]) => `<option value="${k}">${l}${n ? ` · ${n}` : ''}</option>`).join('')}</select>
        <span class="sp-sep"></span>
        <button class="ib sm press fmt" data-act="sp-fmt" data-fmt="bold" title="Bold (Ctrl+B)"><b>B</b></button>
        <button class="ib sm press fmt" data-act="sp-fmt" data-fmt="italic" title="Italic (Ctrl+I)"><i>I</i></button>
        <button class="ib sm press fmt" data-act="sp-fmt" data-fmt="underline" title="Underline (Ctrl+U)"><u>U</u></button>
        <span class="sp-sep"></span>
        ${tb('sp-undo', 'undo', 'Undo (Ctrl+Z)', 'data-dir="-1"')}${tb('sp-undo', 'redo', 'Redo (Ctrl+Shift+Z)', 'data-dir="1"')}
        <span class="sp-sep"></span>
        ${tb('sp-find-open', 'search', 'Find and replace (Ctrl+F)')}${tb('sp-cmt', 'note', 'Comment on this paragraph')}${tb('sp-tag', 'tag', 'Tag the selected words for the breakdown')}<button class="ib sm press fmt" data-act="sp-dual" title="Dual dialogue: print this speaker beside the previous one">DD</button>
        <span class="sp-sep"></span>
        ${tb('sp-title', 'book', 'Title page')}${tb('sp-revs', 'layers', 'Revisions and scene locking')}${tb('sp-drafts', 'save', 'Drafts')}${tb('sp-settings', 'list', 'Script settings')}
        <span class="sp-grow"></span>
        <span class="sp-z"><button class="ib sm press" data-act="sp-zoom" data-d="-10" title="Smaller">−</button><span id="spZ">${s.zoom}%</span><button class="ib sm press" data-act="sp-zoom" data-d="10" title="Larger">+</button></span>
        ${tb('sp-nav', 'side', 'Show or hide the navigator')}${tb('sp-focus', 'focus', 'Focus mode')}${tb('sp-keys', 'menu', 'Keyboard shortcuts')}
      </div>
      <div class="sp-find" id="spFindBar" hidden>
        <input class="field" id="spQ" placeholder="Find" autocomplete="off"><input class="field" id="spR" placeholder="Replace with" autocomplete="off">
        <label class="sw sm"><input type="checkbox" id="spCase"><span class="t"></span>Match case</label>
        <button class="btn ghost press" data-act="sp-find-next" data-d="-1">Previous</button><button class="btn ghost press" data-act="sp-find-next" data-d="1">Next</button>
        <button class="btn ghost press" data-act="sp-replace">Replace</button><button class="btn ghost press" data-act="sp-replace-all">Replace all</button>
        <span class="hint" id="spFindInfo"></span><button class="ib sm press" data-act="sp-find-close" title="Close">${icon('x')}</button>
      </div>
    </div>
    <div class="sp-tools sp-tools2">
        <div class="sp-stats" id="spStats"></div>
        <span class="sp-grow"></span>
        <span id="spPills" class="sp-pills">${spPills()}</span>
        <button class="btn ghost press" data-act="sp-import">${icon('upload')}Import</button>
        <div class="menu-wrap"><button class="btn ghost press" data-act="sp-export-menu">${icon('download')}Export</button><div class="menu" id="spExp" hidden>
          <button class="press" data-act="sp-export" data-fmt="pdf">PDF, print-ready</button><button class="press" data-act="sp-export" data-fmt="fdx">Final Draft (.fdx)</button><button class="press" data-act="sp-export" data-fmt="fountain">Fountain (.fountain)</button><button class="press" data-act="sp-export" data-fmt="txt">Plain text</button></div></div>
        ${btn('Print', 'sp-export', 'data-fmt="pdf"', 'print')}
      </div>
    <div class="sp-body ${s.nav ? 'with-nav' : ''}">
      ${s.nav ? `<aside class="sp-nav" id="spNav"><div class="sp-tabs"><button class="press ${tab === 'scenes' ? 'on' : ''}" data-act="sp-tab" data-tab="scenes">Scenes</button><button class="press ${tab === 'chars' ? 'on' : ''}" data-act="sp-tab" data-tab="chars">Characters</button><button class="press ${tab === 'notes' ? 'on' : ''}" data-act="sp-tab" data-tab="notes">Comments</button></div><div class="sp-nav-list" id="spNavList"></div>
        <div class="sp-nav-foot"><a class="link" href="#/cards">Index cards</a><a class="link" href="#/scenes">Breakdown</a></div></aside>` : ''}
      <div class="sp-wrap" id="spWrap" style="--z:${s.zoom / 100}">
        <div class="sp-paper"><div class="sp-pgs" id="spPgs" aria-hidden="true"></div><div class="sp-ed" id="spEd" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Screenplay" data-gramm="false"></div></div>
        <div class="sp-ac" id="spAC" hidden></div>
      </div>
    </div>
    <input type="file" id="spFile" accept=".fountain,.fdx,.txt,.pdf,.spmd,text/plain,application/pdf" hidden>`;
  },
  after() {
    const root = spEd();
    $('.sp-top').addEventListener('mousedown', e => { if (e.target.closest('.sp-tools button')) e.preventDefault(); });
    spObs.disconnect(); spObs.observe(root, { childList: true, characterData: true, subtree: true });
    spPaint();
    spHist.stack = []; spHist.i = -1; spSnap(true);
    root.addEventListener('keydown', spKey);
    root.addEventListener('input', spInput);
    root.addEventListener('paste', spPaste);
    root.addEventListener('drop', e => { if (e.dataTransfer.files.length) { e.preventDefault(); spImportFile(e.dataTransfer.files[0]); } });
    ['keyup', 'mouseup', 'focus'].forEach(ev => root.addEventListener(ev, () => { spToolbar(); if (ev !== 'keyup') spSuggest(); }));
    root.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== root) { const b = $('#spAC'); if (b && !b.matches(':hover')) b.hidden = true; } }, 150); spRead(); });
    $('#spType').addEventListener('change', e => { const el = spAC.lastEl || curEl() || root.lastElementChild; setType(el, e.target.value); });
    $('#spType').addEventListener('mousedown', () => { spAC.lastEl = curEl(); });
    $('#spFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) spImportFile(f); });
    $('#spQ').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); A['sp-find-next']({ dataset: { d: e.shiftKey ? -1 : 1 } }); } if (e.key === 'Escape') A['sp-find-close'](); });
    // drag scenes in the navigator to reorder
    const list = $('#spNavList');
    if (list) {
      let drag = null;
      list.addEventListener('dragstart', e => { const b = e.target.closest('[data-bid]'); if (!b) return; drag = b.dataset.bid; e.dataTransfer.effectAllowed = 'move'; b.classList.add('drag'); });
      list.addEventListener('dragover', e => { if (!drag) return; e.preventDefault(); $$('.sp-nv', list).forEach(x => x.classList.remove('over')); const b = e.target.closest('[data-bid]'); if (b) b.classList.add('over'); });
      list.addEventListener('drop', e => { e.preventDefault(); const b = e.target.closest('[data-bid]'); if (drag && b && b.dataset.bid !== drag) { spMoveScene(drag, b.dataset.bid); spPaint(true); toast('Scene moved'); } drag = null; });
      list.addEventListener('dragend', () => { drag = null; $$('.sp-nv', list).forEach(x => x.classList.remove('over', 'drag')); });
    }
    if (S.opts.spJump) { const id = S.opts.spJump; S.opts.spJump = ''; setTimeout(() => { const el = $(`.sp-el[data-id="${id}"]`); if (el) { el.scrollIntoView({ block: 'center' }); setCaret(el, Infinity); } }, 80); }
    else if (!S.sp.blocks.some(b => plain(b.x).trim())) setTimeout(() => { const first = root.firstElementChild; setCaret(first, 0); spSuggest(); }, 60);
  },
  /* called by render() when the view is already showing: keep the caret, refresh text from S (e.g. after a team sync) */
  patch() {
    const root = spEd(); if (!root) return false;
    const p = $('#spPills'); if (p) p.innerHTML = spPills();
    if (JSON.stringify(S.sp.blocks) !== spLast) {
      const el = curEl(), id = el && el.dataset.id, off = el ? caretIn(el) : 0, y = scrollY;
      spPaint(); scrollTo(0, y);
      if (id && document.activeElement === root) { const n = $(`.sp-el[data-id="${id}"]`); if (n) setCaret(n, off); }
    } else spDecorate();
    navState(); return true;
  },
  doc: () => DOCS.screenplay(),
};
A['sp-find-open'] = () => { spFind(); return false; };
A['sp-export-menu'] = b => { const m = $('#spExp'); m.hidden = !m.hidden; if (!m.hidden) setTimeout(() => document.addEventListener('click', function h(e) { if (!e.target.closest('.menu-wrap')) { m.hidden = true; document.removeEventListener('click', h); } }), 0); return false; };
/* leaving the script: write everything back and refresh scenes / cast */
window.addEventListener('hashchange', () => { if (S && S.sp) { spSync(); } }, true);
let spTags = null; // set by prepro.js (breakdown highlights)
