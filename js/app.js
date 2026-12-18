import { state, save, replaceState, resetState, CATS, BAD, dkey, addDays, today, uid, getCount, setCount } from './store.js';
import * as A from './analytics.js';
import { pickQuote } from './quotes.js';
import { makeSample } from './sample.js';
import { t, getLang, setLang, catLabel, dowShort, fmtDate, fmtShort, daysText } from './i18n.js';

/* ================= Tiện ích ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = v => v === null || v === undefined ? '–' : Math.round(v * 100) + '%';
const MOODS = ['😞', '😕', '😐', '🙂', '😄'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const colorsOf = h => h.kind === 'bad' ? BAD : (CATS[h.cat] || CATS.health);
const findHabit = id => state.habits.find(h => h.id === id);
const findGoal = id => state.goals.find(g => g.id === id);
const fmtNum = A.fmtNum;

let tab = 'today';
let dashHabit = null;
let todayTag = '';
let lastDay = dkey();

/* ================= Theme ================= */
const getTheme = () => (state.profile && state.profile.theme === 'dark') ? 'dark' : 'light';
function applyTheme() {
  const th = getTheme();
  document.documentElement.dataset.theme = th;
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', th === 'dark' ? '#111113' : '#F4F1E8');
}
function setTheme(th) {
  state.profile.theme = th === 'dark' ? 'dark' : 'light';
  save();
  applyTheme();
}

/* ================= Toast ================= */
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ================= Bottom sheet ================= */
let sheetGen = 0;
function openSheet(html, onMount) {
  const root = $('#sheet-root');
  const existing = root.querySelector('.sheet.show');
  sheetGen++;
  if (existing) {
    const top = existing.scrollTop;
    existing.innerHTML = `<div class="grabber"></div>${html}`;
    existing.scrollTop = top;
    onMount && onMount(existing);
    return;
  }
  root.innerHTML = `<div class="overlay" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grabber"></div>${html}</div>`;
  const sheet = root.querySelector('.sheet');
  document.body.classList.add('lock');
  void sheet.offsetHeight;
  root.querySelector('.overlay').classList.add('show');
  sheet.classList.add('show');
  onMount && onMount(sheet);
}
function closeSheet() {
  const root = $('#sheet-root'); if (!root.innerHTML) return;
  const gen = ++sheetGen;
  root.querySelector('.overlay')?.classList.remove('show');
  root.querySelector('.sheet')?.classList.remove('show');
  document.body.classList.remove('lock');
  setTimeout(() => { if (gen === sheetGen) root.innerHTML = ''; }, 300);
}
const sheetOpen = () => !!$('#sheet-root .sheet.show');
function sheetMode() { if (sheetOpen()) { $('#sheet-root').innerHTML = ''; document.body.classList.remove('lock'); } }

function wireChoices(root) {
  $$('[data-group]', root).forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    $$('button[data-v]', g).forEach(x => x.classList.toggle('on', x === b));
    g.dispatchEvent(new CustomEvent('change', { bubbles: true }));
  }));
  $$('[data-multi]', root).forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    b.classList.toggle('on');
  }));
}
const choice = (root, name) => $(`[data-group="${name}"] .on`, root)?.dataset.v;
const multi = (root, name) => $$(`[data-multi="${name}"] .on`, root).map(b => b.dataset.v);

/* ================= Render ================= */
function syncChrome() {
  document.documentElement.lang = getLang();
  applyTheme();
  const nav = $('#nav');
  if (nav) nav.setAttribute('aria-label', t('nav.label'));
  $$('#nav button').forEach(b => {
    b.classList.toggle('act', b.dataset.tab === tab);
    b.setAttribute('aria-label', t(`nav.${b.dataset.tab}`));
  });
}

function render() {
  const views = { today: viewToday, dash: viewDash, goals: viewGoals, insight: viewInsight, me: viewMe };
  $('#view').innerHTML = views[tab]();
  syncChrome();
}
function refresh() {
  render();
  if (!sheetOpen()) return;
  const s = $('#sheet-root .sheet');
  if (s.dataset.habit) openHabit(s.dataset.habit);
  else if (s.dataset.goal) openGoal(s.dataset.goal);
}

/* ---------- Tab: Hôm nay / Today ---------- */
function viewToday() {
  const now = today(), k = dkey(now);
  const all = A.activeHabits();
  const hs = all.filter(h => A.isScheduled(h, now));
  const rest = all.filter(h => !A.isScheduled(h, now));
  const done = hs.filter(h => A.isDone(h, now)).length;
  const q = pickQuote(A.quoteContext(), k);
  const hr = new Date().getHours();
  const greet = t(hr < 11 ? 'greet.morning' : hr < 14 ? 'greet.noon' : hr < 18 ? 'greet.afternoon' : 'greet.evening');
  const name = state.profile.name || t('greet.you');
  const mood = state.moods[k];
  const rem = A.reminderGoal();
  const lang = getLang();
  const journalText = (state.journals && state.journals[k]) || '';
  const journalCount = Object.keys(state.journals || {}).length;

  const allTags = [...new Set(hs.flatMap(h => h.tags || []))];
  if (todayTag && !allTags.includes(todayTag)) todayTag = '';
  const shown = todayTag ? hs.filter(h => (h.tags || []).includes(todayTag)) : hs;

  return `
  <header class="top">
    <div class="row gap">
      <div class="avatar">${esc((state.profile.name || 'M')[0].toUpperCase())}</div>
      <div><div class="b">${greet}, ${esc(name)}</div><div class="muted xs">${fmtDate(now)}</div></div>
    </div>
    <div class="row gap-s">
      <button class="icon-btn xs" data-act="toggle-lang" aria-label="Switch language">${lang === 'en' ? 'VI' : 'EN'}</button>
      <button class="icon-btn" data-act="add-habit" aria-label="${esc(t('today.addHabit'))}">+</button>
    </div>
  </header>

  <div class="row between end mt-l">
    <h1 class="h1">${t('today.h1')}</h1>
    ${hs.length ? `<div class="right"><div class="big">${done}/${hs.length}</div><div class="muted xs mt-xs">${t('today.done')}</div></div>` : ''}
  </div>

  <section class="card dark mt">
    <div class="eyebrow">${esc(q.label)}</div>
    <div class="quote">“${esc(q.text)}”</div>
    <div class="xs op6 mt-s">— ${esc(q.author)}</div>
  </section>

  ${rem ? `<section class="card colored mt" style="background:var(--lime)" data-act="open-goal" data-id="${rem.goal.id}">
      <div class="eyebrow">${esc(t('today.whyTitle', { title: rem.goal.title }))}</div>
      <div class="h3 mt-s">“${esc(rem.goal.why)}”</div>
      ${rem.habit ? `<div class="sm mt-s op8">${esc(t('today.whyBack', { name: rem.habit.name }))}</div>` : ''}
    </section>` : ''}

  ${allTags.length ? `<div class="chips mt">${[`<button class="chip ${!todayTag ? 'on' : ''}" data-act="filter-tag" data-v="">${t('today.allTags')}</button>`, ...allTags.map(tg => `<button class="chip ${todayTag === tg ? 'on' : ''}" data-act="filter-tag" data-v="${esc(tg)}">#${esc(tg)}</button>`)].join('')}</div>` : ''}

  ${shown.length ? `<div class="stack mt">${shown.map(habitCard).join('')}</div>` : emptyToday(all.length)}

  ${rest.length ? `<div class="section-title">${t('today.unscheduled')}</div>
    <div class="mini-list">${rest.map(h => `<button class="mini" data-act="open-habit" data-id="${h.id}">${esc(h.name)}</button>`).join('')}</div>` : ''}

  <section class="card white mt">
    <div class="b">${t('today.moodQ')}</div>
    <div class="moods">${MOODS.map((m, i) => `<button class="mood ${mood === i + 1 ? 'on' : ''}" data-act="mood" data-v="${i + 1}" aria-label="Mood ${i + 1}">${m}</button>`).join('')}</div>
  </section>

  <section class="card white mt">
    <div class="row between">
      <div>
        <div class="eyebrow">${t('journal.title')}</div>
        <div class="b mt-xs">${t('journal.prompt')}</div>
      </div>
      ${journalCount ? `<button class="link xs" data-act="open-journals">${t('journal.historyBtn', { n: journalCount })}</button>` : ''}
    </div>
    <textarea id="journal-input" class="input mt-s" maxlength="500" placeholder="${esc(t('journal.ph'))}">${esc(journalText)}</textarea>
    <div class="row between mt-s">
      <span class="xs muted">${journalText ? t('journal.savedTag') : ''}</span>
      <button class="btn sm" data-act="save-journal">${t('journal.save')}</button>
    </div>
  </section>`;
}

function emptyToday(hasAny) {
  if (hasAny) return `<div class="card white mt empty"><div class="h3">${t('today.restTitle')}</div><div class="muted sm mt-s">${t('today.restSub')}</div></div>`;
  return `<div class="card white mt empty">
    <div class="h3">${t('today.emptyTitle')}</div>
    <div class="muted sm mt-s">${t('today.emptySub')}</div>
    <button class="btn mt" data-act="add-habit">${t('today.btnAdd')}</button>
    <button class="btn ghost mt-s" data-act="sample" style="border:1.5px solid var(--line)">${t('today.btnSample')}</button>
  </div>`;
}

function habitCard(h) {
  const now = today(), k = dkey(now), c = colorsOf(h), cnt = getCount(h.id, k), tgt = h.target || 1, done = cnt >= tgt;
  const st = A.currentStreak(h);
  const label = (h.kind === 'bad' ? t('habit.badLabel') : catLabel(h.cat)) + (h.time ? ` · ${h.time}` : '');
  const sub = h.kind === 'bad' ? t('habit.streakBad', { n: st }) : t('habit.streakGood', { n: st });
  let extra = `<div class="sm mt-xs">${sub}</div>`;
  if (tgt > 1 && tgt <= 12) extra = `<div class="dots">${Array.from({ length: tgt }, (_, i) => `<i class="${i < cnt ? 'on' : ''}"></i>`).join('')}</div><div class="xs op8 mt-xs">${cnt}/${tgt} ${esc(h.unit)} · ${sub}</div>`;
  else if (tgt > 12) extra = `<div class="progress mt-s"><i style="width:${Math.min(100, cnt / tgt * 100)}%"></i></div><div class="xs op8 mt-xs">${cnt}/${tgt} ${esc(h.unit)} · ${sub}</div>`;
  const tags = (h.tags || []).length ? `<div class="htags">${h.tags.map(tg => `<span class="htag ${c.fg === '#151515' ? 'dark' : ''}">#${esc(tg)}</span>`).join('')}</div>` : '';
  const inner = done ? '✓' : (tgt > 1 && cnt ? cnt : '');
  return `<article class="card" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}">
    <div class="row between gap">
      <div class="grow" data-act="open-habit" data-id="${h.id}">
        <div class="eyebrow">${esc(label)}</div>
        <div class="htitle">${esc(h.name)}</div>
        ${extra}
        ${tags}
      </div>
      <button class="chk ${done ? 'on' : ''}" style="--chk-fg:${c.bg}" data-act="check" data-id="${h.id}" aria-label="Check-in ${esc(h.name)}"><span>${inner}</span></button>
    </div>
  </article>`;
}

/* ---------- Tab: Dashboard ---------- */
function viewDash() {
  const hs = A.activeHabits();
  const head = `<header class="top"><div class="top-title">${t('dash.title')}</div><button class="icon-btn" data-act="add-habit" aria-label="${esc(t('today.addHabit'))}">+</button></header>
    <h1 class="h1 mt">${t('dash.h1')}</h1>`;
  if (!hs.length) return head + `<div class="card white mt empty"><div class="h3">${t('dash.emptyTitle')}</div><div class="muted sm mt-s">${t('dash.emptySub')}</div><button class="btn mt" data-act="sample">${t('today.btnSample')}</button></div>`;

  const score = A.momentumScore();
  const r7 = A.overallRate(7), rp = A.overallRate(7, 7);
  const delta = r7 !== null && rp !== null ? Math.round((r7 - rp) * 100) : null;
  const best = Math.max(0, ...hs.map(A.longestStreak));
  const curBest = Math.max(0, ...hs.map(A.currentStreak));
  const r30 = A.overallRate(30);
  const msg = t(score >= 80 ? 'dash.msg80' : score >= 60 ? 'dash.msg60' : score >= 40 ? 'dash.msg40' : 'dash.msg0');

  const now = today();
  const bars = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(now, i - 6), r = A.dayRate(d);
    const color = i === 6 ? 'var(--violet)' : r === null ? 'var(--bar-empty)' : r < 0.5 ? 'var(--coral)' : 'var(--ink)';
    return `<div class="bar-col"><div class="xs b">${r === null ? '' : Math.round(r * 100)}</div><div class="bar" style="height:${r === null ? 4 : Math.max(4, r * 100)}%;background:${color}"></div><div class="xs muted b">${dowShort(d.getDay())}</div></div>`;
  }).join('');

  if (!dashHabit || !findHabit(dashHabit) || findHabit(dashHabit).archived) dashHabit = hs[0].id;
  const sel = findHabit(dashHabit), sc = colorsOf(sel);

  const moodBars = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(now, i - 13), m = state.moods[dkey(d)];
    return `<div class="bar-col"><div class="bar" style="height:${m ? m * 20 : 4}%;background:${m ? (m >= 4 ? 'var(--lime)' : m <= 2 ? 'var(--coral)' : 'var(--yellow)') : 'var(--bar-empty)'}"></div></div>`;
  }).join('');
  const mAvg = A.avgMood(14);

  return head + `
  <section class="card colored mt row gap" style="background:var(--yellow)">
    <svg width="110" height="110" viewBox="0 0 120 120" style="flex:0 0 auto">
      <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="14"/>
      <circle cx="60" cy="60" r="50" fill="none" stroke="#151515" stroke-width="14" stroke-linecap="round" stroke-dasharray="314.16" stroke-dashoffset="${314.16 * (1 - score / 100)}" transform="rotate(-90 60 60)"/>
      <text x="60" y="70" text-anchor="middle" font-size="32" font-weight="900" fill="#151515">${score}</text>
    </svg>
    <div class="grow">
      <span class="tag">Momentum Score</span>
      <div class="h3 mt-s">${msg}</div>
      <div class="sm op8 mt-xs">${delta === null ? t('dash.rate7', { v: pct(r7) }) : t('dash.vsLast', { arrow: delta >= 0 ? '▲' : '▼', n: Math.abs(delta) })}</div>
    </div>
  </section>

  <div class="grid2 mt">
    <div class="card dark"><div class="eyebrow">${t('dash.curStreak')}</div><div class="big mt-s">${curBest}<span class="sm"> ${t('dash.days')}</span></div><div class="xs op6 mt-xs">${t('dash.bestStreak', { n: best })}</div></div>
    <div class="card colored" style="background:var(--lime)"><div class="eyebrow">${t('dash.rate30')}</div><div class="big mt-s">${pct(r30)}</div><div class="xs op6 mt-xs">${t('dash.checkins', { n: A.totalCheckins() })}</div></div>
  </div>

  <section class="card white mt">
    <div class="row between"><div class="b">${t('dash.last7')}</div><span class="xs muted">${t('dash.pctDone')}</span></div>
    <div class="bars">${bars}</div>
  </section>

  <div class="section-title">${t('dash.history')}</div>
  <div class="chips">${hs.map(h => `<button class="chip ${h.id === dashHabit ? 'on' : ''}" data-act="dash-habit" data-id="${h.id}">${esc(h.name)}</button>`).join('')}</div>
  <section class="card mt-s" style="background:${sc.bg};color:${sc.fg}">
    <div class="row between"><div><div class="b">${esc(sel.name)}</div><div class="xs op8">${t('dash.weeks15', { freq: daysText(sel.days) })}</div></div>
      <button class="arrow" data-act="open-habit" data-id="${sel.id}" aria-label="Details">↗</button></div>
    ${heatmap(sel, false)}
    <div class="row between xs op8 mt-s"><span>${A.currentStreak(sel)} ${t('dash.days')}</span><span>${t('dash.d30', { v: pct(A.habitRate(sel, 30)) })}</span><span>${t('dash.total', { n: A.totalDone(sel) })}</span></div>
  </section>

  <section class="card white mt">
    <div class="row between"><div class="b">${t('dash.mood14')}</div><span class="sm">${mAvg ? MOODS[Math.round(mAvg) - 1] + ' ' + fmtNum(mAvg) + '/5' : `<span class="muted xs">${t('dash.noData')}</span>`}</span></div>
    <div class="bars" style="height:80px;gap:4px">${moodBars}</div>
  </section>

  <section class="card white mt">
    <div class="b">${t('dash.all30')}</div>
    <div class="mt-s">${hs.map(h => { const r = A.habitRate(h, 30), c = colorsOf(h); return `
      <div class="hrow" data-act="open-habit" data-id="${h.id}">
        <span class="swatch" style="background:${c.bg}"></span>
        <div class="grow"><div class="sm b">${esc(h.name)}</div><div class="progress mt-xs" style="color:${c.bg === '#151515' ? 'var(--ink)' : c.bg}"><i style="width:${(r || 0) * 100}%"></i></div></div>
        <div class="sm b" style="width:44px;text-align:right">${pct(r)}</div>
      </div>`; }).join('')}</div>
  </section>`;
}

function heatmap(h, editable, weeks = 15) {
  const now = today(), c = colorsOf(h), fg = c.fg;
  const offset = (now.getDay() + 6) % 7;
  const start = addDays(now, -offset - (weeks - 1) * 7);
  const created = A.createdDate(h);
  let cells = '';
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i), k = dkey(d);
    let bg = 'transparent', attrs = '';
    if (d <= now && d >= created) {
      if (!A.isScheduled(h, d)) bg = rgba(fg, 0.06);
      else {
        const cnt = getCount(h.id, k), tgt = h.target || 1;
        bg = rgba(fg, cnt >= tgt ? 1 : cnt > 0 ? 0.5 : 0.2);
        if (editable) attrs = `data-act="toggle-day" data-id="${h.id}" data-k="${k}"`;
      }
    }
    const ring = k === dkey(now) ? `outline:2px solid ${rgba(fg, .9)};outline-offset:1px;` : '';
    cells += `<i style="background:${bg};${ring}" ${attrs} title="${k}"></i>`;
  }
  return `<div class="heat">${cells}</div>`;
}

/* ---------- Tab: Mục tiêu / Goals ---------- */
function viewGoals() {
  const active = state.goals.filter(g => !g.doneAt);
  const done = state.goals.filter(g => g.doneAt);
  return `
  <header class="top"><div class="top-title">${t('goals.title')}</div><button class="icon-btn solid" data-act="add-goal" aria-label="${esc(t('gform.new'))}">+</button></header>
  <h1 class="h1 mt">${t('goals.h1')}</h1>
  ${active.length ? `<div class="mt" style="display:flex;flex-direction:column;gap:12px">${active.map(goalCard).join('')}</div>
    <button class="btn mt" data-act="add-goal">${t('goals.btnAdd')}</button>` : `
    <div class="card white mt empty"><div class="h3">${t('goals.emptyTitle')}</div>
      <div class="muted sm mt-s">${t('goals.emptySub')}</div>
      <button class="btn mt" data-act="add-goal">${t('goals.btnAdd')}</button></div>`}
  ${done.length ? `<div class="section-title">${t('goals.completedSec')}</div>
    <div class="card white">${done.map(g => `<div class="hrow" data-act="open-goal" data-id="${g.id}"><div class="grow b sm">${esc(g.title)}</div><span class="xs muted">${fmtShort(g.doneAt)}</span></div>`).join('')}</div>` : ''}`;
}

function goalMeta(g) {
  if (g.type === 'milestones') { const ms = g.milestones || []; return t('goals.milestonesCount', { done: ms.filter(m => m.done).length, total: ms.length }); }
  return `${fmtNum(g.current)} / ${fmtNum(g.target)} ${esc(g.unit)}`;
}

function goalCard(g, i) {
  const c = CATS[g.cat] || CATS.health, p = A.goalProgress(g), s = A.goalStatus(g), left = A.goalDaysLeft(g);
  const statusColor = { behind: '#E0524A', late: '#E0524A', ahead: '#2f9e44', done: '#2f9e44' }[s.key] || '#151515';
  return `<article class="card" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}" data-act="open-goal" data-id="${g.id}">
    <div class="row between start">
      <span class="tag ${c.bg === '#151515' ? 'light' : ''}">${t('goals.tag', { n: i + 1, cat: catLabel(g.cat) })}</span>
      <span class="arrow">↗</span>
    </div>
    <div class="h2 mt-s" style="font-size:28px">${esc(g.title)}</div>
    <div class="progress mt" style="background:${rgba(c.fg, .2)}"><i style="width:${p * 100}%"></i></div>
    <div class="row between mt-s sm">
      <span class="b">${Math.round(p * 100)}% · ${goalMeta(g)}</span>
      <span class="pill" style="color:${statusColor}">${s.label}</span>
    </div>
    ${left !== null ? `<div class="xs op8 mt-xs">${left >= 0 ? t('goals.daysLeft', { n: left, date: fmtShort(g.deadline) }) : t('goals.overdue', { n: -left })}</div>` : ''}
  </article>`;
}

/* ---------- Tab: Insight ---------- */
const INSIGHT_STYLE = {
  daily: { bg: '#FFC93C', fg: '#151515' },
  habit: { bg: '#6C4CF1', fg: '#fff' },
  goal: { bg: '#E0524A', fg: '#fff' },
  mood: { bg: '#8EC5FF', fg: '#151515' },
  win: { bg: '#C5DC6E', fg: '#151515' },
  tip: { bg: 'var(--surface)', fg: 'var(--ink)', isWhite: true },
};

function viewInsight() {
  const rep = A.weeklyReport();
  const list = A.insights();
  const now = today();
  const dayLabel = `${now.getDate()}/${now.getMonth() + 1}`;
  return `
  <header class="top"><div class="top-title">${t('insight.title')}</div><span class="xs muted">${t('insight.offline')}</span></header>
  <div class="h2 mt" style="font-size:34px">${t('insight.h2')}</div>
  ${rep ? `<section class="card dark mt">
      <div class="row between"><span class="eyebrow">${t('insight.weekRep')}</span><span class="tag light">${t('insight.checkinsTag', { n: rep.checkins })}</span></div>
      <div class="row gap mt-s end">
        <div class="big" style="font-size:44px">${pct(rep.r)}</div>
        <div class="sm op8" style="padding-bottom:4px">${rep.p !== null && rep.r !== null ? t('dash.vsLast', { arrow: rep.r >= rep.p ? '▲' : '▼', n: Math.abs(Math.round((rep.r - rep.p) * 100)) }) : t('insight.rateLabel')}</div>
      </div>
      <div class="grid2 mt sm">
        <div><div class="xs op6">${t('insight.best')}</div><div class="b">${rep.best ? esc(rep.best.h.name) : '–'}</div></div>
        <div><div class="xs op6">${t('insight.worst')}</div><div class="b">${rep.worst ? esc(rep.worst.h.name) : '–'}</div></div>
      </div>
      <div class="sm mt" style="background:rgba(255,255,255,.1);border-radius:16px;padding:12px 14px">${esc(rep.tip)}</div>
    </section>` : ''}
  <div class="mt" style="display:flex;flex-direction:column;gap:12px">
    ${list.map((x, i) => {
      const s = INSIGHT_STYLE[x.kind] || INSIGHT_STYLE.tip;
      const badge = x.kind === 'daily' ? t('insight.tag.daily', { date: dayLabel }) : `${t(`insight.tag.${x.kind}`)} ${i + 1}`;
      return `
      <article class="card ${s.isWhite ? 'white' : ''}" style="background:${s.bg};color:${s.fg}">
        <div class="row between start"><span class="tag">${badge}</span></div>
        <div class="h3 mt-s" style="font-size:24px">${esc(x.title)}</div>
        <div class="sm op8 mt-s" style="line-height:1.45">${esc(x.body)}</div>
      </article>`;
    }).join('')}
  </div>`;
}

/* ---------- Tab: Cá nhân / Profile ---------- */
function viewMe() {
  const days = Object.keys(state.logs).length;
  const lang = getLang();
  const theme = getTheme();
  const jCount = Object.keys(state.journals || {}).length;
  return `
  <header class="top"><div class="top-title">${t('me.title')}</div></header>
  <h1 class="h1 mt">${t('me.h1')}</h1>
  <section class="card white mt">
    <div class="field" style="margin-top:0"><label for="name-input">${t('me.nameLabel')}</label>
      <input id="name-input" class="input" maxlength="30" placeholder="${esc(t('me.namePh'))}" value="${esc(state.profile.name)}"></div>
    <div class="field"><label>${t('me.themeLabel')}</label>
      <div class="seg" style="background:var(--pill-bg)">
        <button type="button" data-act="set-theme" data-v="light" class="${theme === 'light' ? 'on' : ''}">${t('me.themeLight')}</button>
        <button type="button" data-act="set-theme" data-v="dark" class="${theme === 'dark' ? 'on' : ''}">${t('me.themeDark')}</button>
      </div>
    </div>
    <div class="field"><label>${t('me.langLabel')}</label>
      <div class="seg" style="background:var(--pill-bg)">
        <button type="button" data-act="set-lang" data-v="vi" class="${lang === 'vi' ? 'on' : ''}">Tiếng Việt</button>
        <button type="button" data-act="set-lang" data-v="en" class="${lang === 'en' ? 'on' : ''}">English</button>
      </div>
    </div>
    <div class="grid2 mt">
      <div><div class="big">${A.totalCheckins()}</div><div class="xs muted">${t('me.checkins')}</div></div>
      <div><div class="big">${days}</div><div class="xs muted">${t('me.activeDays')}</div></div>
    </div>
  </section>

  <div class="section-title">${t('me.dataSec')}</div>
  <section class="card white">
    <button class="check-row" style="padding-left:0" data-act="open-journals"><span class="grow b">${t('me.journalHistory', { n: jCount })}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="export"><span class="grow b">${t('me.export')}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="import"><span class="grow b">${t('me.import')}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="archived"><span class="grow b">${t('me.archived', { n: state.habits.filter(h => h.archived).length })}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="sample"><span class="grow b">${t('me.sample')}</span>›</button>
    <button class="check-row" style="padding-left:0;color:var(--coral)" data-act="reset"><span class="grow b">${t('me.reset')}</span>›</button>
  </section>

  <div class="section-title">${t('me.installSec')}</div>
  <section class="card colored" style="background:var(--yellow)">
    <div class="sm" style="line-height:1.6">${t('me.installSteps')}</div>
    <div class="xs op8 mt-s">${t('me.installNote')}</div>
  </section>
  <div class="center xs muted mt-l">${t('me.footer')}</div>`;
}

/* ================= Sheet: lịch sử nhật ký biết ơn ================= */
function openJournals() {
  const entries = Object.entries(state.journals || {}).filter(([, v]) => v && v.trim()).sort((a, b) => b[0].localeCompare(a[0]));
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${t('journal.historyTitle')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    ${entries.length ? `<div class="card white mt">${entries.map(([k, txt]) => {
      const m = state.moods[k];
      return `<div class="journal-entry">
        <div class="row between"><span class="xs muted b">${fmtShort(k)}</span><span>${m ? MOODS[m - 1] : ''}</span></div>
        <div class="sm mt-xs" style="line-height:1.5;white-space:pre-wrap">${esc(txt)}</div>
      </div>`;
    }).join('')}</div>` : `<div class="card white mt muted sm">${t('journal.empty')}</div>`}
  `);
}

/* ================= Sheet: chi tiết thói quen ================= */
function openHabit(id) {
  const h = findHabit(id); if (!h) return closeSheet();
  const c = colorsOf(h), now = today(), k = dkey(now), cnt = getCount(id, k), tgt = h.target || 1;
  const wd = A.weekdayStats(h, 56);
  const goals = state.goals.filter(g => (g.habitIds || []).includes(id));
  const sched = A.isScheduled(h, now);

  const todayCtl = tgt === 1
    ? `<button class="btn ${cnt >= 1 ? 'ghost' : ''}" data-act="set-today" data-id="${id}" data-v="${cnt >= 1 ? 0 : 1}">${cnt >= 1 ? t('hdetail.unmark') : (h.kind === 'bad' ? t('hdetail.markBad') : t('hdetail.markGood'))}</button>`
    : `<div class="row between"><div class="counter">
          <button data-act="set-today" data-id="${id}" data-v="${Math.max(0, cnt - 1)}" aria-label="-">−</button>
          <div class="center"><div class="big">${cnt}</div><div class="xs muted">/ ${tgt} ${esc(h.unit)}</div></div>
          <button data-act="set-today" data-id="${id}" data-v="${cnt + 1}" aria-label="+">+</button></div>
        <button class="btn sm" data-act="set-today" data-id="${id}" data-v="${tgt}">${t('hdetail.fillTarget', { n: tgt })}</button></div>`;

  openSheet(`
    <section class="card" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}">
      <div class="row between start"><span class="eyebrow">${h.kind === 'bad' ? t('habit.badLabel') : catLabel(h.cat)} · ${daysText(h.days)}${h.time ? ' · ' + h.time : ''}</span>
        <button class="arrow" data-act="close-sheet" aria-label="Close">✕</button></div>
      <div class="h2 mt-s">${esc(h.name)}</div>
      ${(h.tags || []).length ? `<div class="htags">${h.tags.map(tg => `<span class="htag ${c.fg === '#151515' ? 'dark' : ''}">#${esc(tg)}</span>`).join('')}</div>` : ''}
      <div class="grid2 mt">
        <div><div class="big">${A.currentStreak(h)}</div><div class="xs op8">${t('hdetail.cur')}</div></div>
        <div><div class="big">${A.longestStreak(h)}</div><div class="xs op8">${t('hdetail.best')}</div></div>
        <div><div class="big">${pct(A.habitRate(h, 30))}</div><div class="xs op8">${t('hdetail.d30')}</div></div>
        <div><div class="big">${A.totalDone(h)}</div><div class="xs op8">${t(h.kind === 'bad' ? 'hdetail.totalBad' : 'hdetail.totalGood')}</div></div>
      </div>
    </section>

    <div class="section-title">${t('hdetail.today')} ${sched ? '' : t('hdetail.notSched')}</div>
    ${todayCtl}

    <div class="section-title">${t('hdetail.histTitle')}</div>
    <section class="card" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}">${heatmap(h, true)}</section>

    <div class="section-title">${t('hdetail.byDow')}</div>
    <section class="card white"><div class="bars" style="height:100px">${WEEK_ORDER.map(d => { const x = wd[d], r = x.s ? x.c / x.s : null;
      return `<div class="bar-col"><div class="xs b">${r === null ? '' : Math.round(r * 100)}</div><div class="bar" style="height:${r === null ? 4 : Math.max(4, r * 100)}%;background:${r !== null && r < 0.5 ? 'var(--coral)' : 'var(--ink)'}"></div><div class="xs muted b">${dowShort(d)}</div></div>`; }).join('')}</div></section>

    ${goals.length ? `<div class="section-title">${t('hdetail.goalsSec')}</div>${goals.map(g => `<button class="check-row" data-act="open-goal" data-id="${g.id}"><span class="grow b">${esc(g.title)}</span>›</button>`).join('')}` : ''}

    <div class="btn-row mt-l">
      <button class="btn ghost" data-act="edit-habit" data-id="${id}">${t('hdetail.edit')}</button>
      <button class="btn ghost" data-act="archive-habit" data-id="${id}">${t('hdetail.archive')}</button>
    </div>
    <button class="btn danger mt-s" data-act="del-habit" data-id="${id}">${t('hdetail.del')}</button>
  `, s => { s.dataset.habit = id; delete s.dataset.goal; });
}

/* ================= Sheet: form thói quen ================= */
function habitForm(id) {
  const h = id ? findHabit(id) : { name: '', kind: 'good', cat: 'health', tags: [], days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', time: '' };
  const isNew = !id;
  const en = getLang() === 'en';
  const ideas = en
    ? ['Drink 2L water', 'Read 10 pages', 'Walk 6,000 steps', 'Sleep before 11pm', 'Meditate 5 min', 'Study 15 min']
    : ['Uống 2L nước', 'Đọc 10 trang sách', 'Đi bộ 6000 bước', 'Ngủ trước 23h', 'Thiền 5 phút', 'Học tiếng Anh 15 phút'];
  const badIdeas = en
    ? ['No social media after 10pm', 'No sugary drinks', 'No late-night snacks', 'No smoking']
    : ['Không lướt MXH sau 22h', 'Không uống nước ngọt', 'Không ăn khuya', 'Không hút thuốc'];
  const defaultTags = en
    ? ['Morning', 'Evening', 'Priority', '2-min', 'At home', 'Focus']
    : ['Buổi sáng', 'Buổi tối', 'Quan trọng', '2 phút', 'Tại nhà', 'Tập trung'];
  const existingTags = [...new Set([...defaultTags, ...state.habits.flatMap(x => x.tags || []), ...(h.tags || [])])];
  const selectedTags = new Set(h.tags || []);
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${t(isNew ? 'hform.new' : 'hform.edit')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    <form id="hf" autocomplete="off">
      <div class="field"><label>${t('hform.kind')}</label>
        <div class="seg" data-group="kind">
          <button type="button" data-v="good" class="${h.kind !== 'bad' ? 'on' : ''}">${t('hform.good')}</button>
          <button type="button" data-v="bad" class="${h.kind === 'bad' ? 'on' : ''}">${t('hform.bad')}</button>
        </div></div>
      <div class="field"><label for="hf-name">${t('hform.name')}</label>
        <input id="hf-name" class="input" name="name" required maxlength="60" placeholder="${esc(t('hform.namePh'))}" value="${esc(h.name)}">
        ${isNew ? `<div class="chips wrap mt-s" id="ideas"></div>` : ''}</div>
      <div class="field"><label>${t('hform.cat')}</label>
        <div class="chips wrap" data-group="cat">${Object.entries(CATS).map(([k]) => `<button type="button" class="chip ${h.cat === k ? 'on' : ''}" data-v="${k}">${catLabel(k)}</button>`).join('')}</div></div>
      <div class="field"><label>${t('hform.tags')}</label>
        <div class="chips wrap" id="tag-chips" data-multi="tags">${existingTags.map(tg => `<button type="button" class="chip ${selectedTags.has(tg) ? 'on' : ''}" data-v="${esc(tg)}">#${esc(tg)}</button>`).join('')}</div>
        <div class="row gap-s mt-s"><input id="custom-tag" class="input" maxlength="20" placeholder="${esc(t('hform.tagsPh'))}"><button type="button" id="add-tag-btn" class="icon-btn solid" aria-label="${esc(t('hform.tagAdd'))}">+</button></div></div>
      <div class="field"><label>${t('hform.repeat')}</label>
        <div class="chips" data-multi="days" style="justify-content:space-between">${WEEK_ORDER.map(d => `<button type="button" class="chip day ${h.days.includes(d) ? 'on' : ''}" data-v="${d}">${dowShort(d)}</button>`).join('')}</div>
        <div class="row gap mt-s sm"><button type="button" class="link" data-preset="0,1,2,3,4,5,6">${t('freq.everyday')}</button><button type="button" class="link" data-preset="1,2,3,4,5">${t('freq.weekdays')}</button><button type="button" class="link" data-preset="0,6">${t('freq.weekends')}</button></div></div>
      <div class="field" id="target-field"><label>${t('hform.target')}</label>
        <div class="row gap-s"><input class="input" name="target" type="number" min="1" max="9999" inputmode="numeric" value="${h.target || 1}" style="flex:1">
        <input class="input" name="unit" maxlength="12" placeholder="${esc(t('hform.unitPh'))}" value="${esc(h.unit || '')}" style="flex:2"></div>
        <div class="xs muted mt-xs" style="margin-left:4px">${t('hform.targetHint')}</div></div>
      <div class="field"><label for="hf-time">${t('hform.time')}</label><input id="hf-time" class="input" type="time" name="time" value="${esc(h.time || '')}"></div>
      <button class="btn mt-l" type="submit">${t(isNew ? 'hform.submitNew' : 'hform.submitSave')}</button>
    </form>`, s => {
    wireChoices(s);
    const form = $('#hf', s);
    const syncKind = () => {
      const bad = choice(s, 'kind') === 'bad';
      $('#target-field', s).style.display = bad ? 'none' : '';
      const box = $('#ideas', s);
      if (box) box.innerHTML = (bad ? badIdeas : ideas).map(x => `<button type="button" class="chip" data-idea="${esc(x)}" style="font-size:13px;padding:8px 12px">${esc(x)}</button>`).join('');
    };
    syncKind();
    $('[data-group="kind"]', s).addEventListener('change', syncKind);
    const addCustomTag = () => {
      const inp = $('#custom-tag', s);
      const val = inp.value.trim().replace(/^#+/, '');
      if (!val) return;
      const box = $('#tag-chips', s);
      const existing = [...box.querySelectorAll('button[data-v]')].find(b => b.dataset.v.toLowerCase() === val.toLowerCase());
      if (existing) existing.classList.add('on');
      else box.insertAdjacentHTML('beforeend', `<button type="button" class="chip on" data-v="${esc(val)}">#${esc(val)}</button>`);
      inp.value = '';
    };
    $('#add-tag-btn', s).addEventListener('click', addCustomTag);
    $('#custom-tag', s).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addCustomTag(); } });
    s.addEventListener('click', e => {
      const p = e.target.closest('[data-preset]');
      if (p) { const ds = p.dataset.preset.split(','); $$('[data-multi="days"] button', s).forEach(b => b.classList.toggle('on', ds.includes(b.dataset.v))); }
      const idea = e.target.closest('[data-idea]');
      if (idea) form.name.value = idea.dataset.idea;
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = form.name.value.trim();
      const days = multi(s, 'days').map(Number);
      if (!name) return toast(t('toast.needName'));
      if (!days.length) return toast(t('toast.needDay'));
      const kind = choice(s, 'kind') || 'good';
      const tags = multi(s, 'tags');
      const data = {
        name, kind, cat: choice(s, 'cat') || 'health', tags, days,
        target: kind === 'bad' ? 1 : Math.max(1, Math.min(9999, parseInt(form.target.value, 10) || 1)),
        unit: kind === 'bad' ? '' : form.unit.value.trim(), time: form.time.value,
      };
      if (isNew) state.habits.push({ id: uid(), created: dkey(), archived: false, ...data });
      else Object.assign(h, data);
      save(); closeSheet(); render();
      toast(t(isNew ? 'toast.habitAdded' : 'toast.saved'));
    });
  });
}

/* ================= Sheet: chi tiết mục tiêu ================= */
function openGoal(id) {
  const g = findGoal(id); if (!g) return closeSheet();
  const c = CATS[g.cat] || CATS.health, p = A.goalProgress(g), s = A.goalStatus(g), left = A.goalDaysLeft(g);
  const need = A.goalNeededPerWeek(g);
  const habits = (g.habitIds || []).map(findHabit).filter(Boolean);
  const step = Math.abs(g.target - g.start) >= 50 ? 5 : 1;

  let pace = '';
  if (!g.doneAt && p < 1) {
    if (s.key === 'behind' && need !== null) pace = t('gdetail.paceBehind', { n: fmtNum(Math.abs(need)), unit: esc(g.unit) });
    else if (s.key === 'ahead') pace = t('gdetail.paceAhead');
    else if (s.key === 'ok') pace = need !== null ? t('gdetail.paceOkNum', { n: fmtNum(Math.abs(need)), unit: esc(g.unit) }) : t('gdetail.paceOk');
    else if (s.key === 'late') pace = t('gdetail.paceLate');
  }

  const updater = g.type === 'milestones' ? '' : `
    <div class="section-title">${t('gdetail.updateSec')}</div>
    <section class="card white">
      <div class="row gap-s">
        <button class="icon-btn" data-act="goal-step" data-id="${id}" data-v="${-step}" aria-label="-">−</button>
        <input id="goal-val" class="input center b" type="number" step="any" inputmode="decimal" value="${g.current}" style="flex:1;font-size:20px">
        <button class="icon-btn" data-act="goal-step" data-id="${id}" data-v="${step}" aria-label="+">+</button>
      </div>
      <button class="btn mt-s" data-act="goal-save" data-id="${id}">${t('gdetail.saveVal')}</button>
      ${(g.history || []).length > 1 ? `<div class="xs muted mt-s">${t('gdetail.lastUpd', { date: fmtShort(g.history[g.history.length - 1].d), v: fmtNum(g.history[g.history.length - 1].v), unit: esc(g.unit) })}</div>` : ''}
    </section>`;

  const ms = g.milestones || [];
  openSheet(`
    <section class="card" style="background:${c.bg};color:${c.fg}">
      <div class="row between start"><span class="eyebrow">${catLabel(g.cat)} · ${s.label}</span><button class="arrow" data-act="close-sheet" aria-label="Close">✕</button></div>
      <div class="h2 mt-s">${esc(g.title)}</div>
      <div class="row end gap mt"><div class="big" style="font-size:48px">${Math.round(p * 100)}%</div><div class="sm op8" style="padding-bottom:6px">${goalMeta(g)}</div></div>
      <div class="progress mt-s" style="background:${rgba(c.fg, .2)}"><i style="width:${p * 100}%"></i></div>
      ${left !== null ? `<div class="xs op8 mt-s">${left >= 0 ? t('goals.daysLeft', { n: left, date: fmtShort(g.deadline) }) : t('goals.overdue', { n: -left })}</div>` : ''}
    </section>
    ${pace ? `<div class="card white mt sm">${pace}</div>` : ''}
    ${g.why ? `<div class="section-title">${t('gdetail.whySec')}</div><div class="why"><div class="h3" style="font-size:18px">“${esc(g.why)}”</div></div>` : ''}
    ${updater}
    ${g.type === 'milestones' || ms.length ? `<div class="section-title">${t('gdetail.msSec')}</div>
      ${ms.map(m => `<button class="check-row" data-act="ms-toggle" data-id="${id}" data-m="${m.id}"><span class="box ${m.done ? 'on' : ''}">${m.done ? '✓' : ''}</span><span class="grow b" style="${m.done ? 'text-decoration:line-through;opacity:.5' : ''}">${esc(m.title)}</span></button>`).join('')}
      <div class="row gap-s mt-s"><input id="ms-new" class="input" placeholder="${esc(t('gdetail.msPh'))}" maxlength="60"><button class="icon-btn solid" data-act="ms-add" data-id="${id}" aria-label="+">+</button></div>` : ''}
    <div class="section-title">${t('gdetail.habitsSec')}</div>
    ${habits.length ? habits.map(h => `<button class="check-row" data-act="open-habit" data-id="${h.id}"><span class="swatch" style="background:${colorsOf(h).bg}"></span><span class="grow b">${esc(h.name)}</span><span class="sm muted">${A.currentStreak(h)} ${t('dash.days')}</span></button>`).join('')
      : `<div class="card white sm muted">${t('gdetail.noHabits')}</div>`}
    <div class="btn-row mt-l">
      <button class="btn ghost" data-act="edit-goal" data-id="${id}">${t('hdetail.edit')}</button>
      ${g.doneAt ? `<button class="btn ghost" data-act="goal-reopen" data-id="${id}">${t('gdetail.reopen')}</button>` : `<button class="btn" data-act="goal-complete" data-id="${id}">${t('gdetail.complete')}</button>`}
    </div>
    <button class="btn danger mt-s" data-act="del-goal" data-id="${id}">${t('gdetail.del')}</button>
  `, s => { s.dataset.goal = id; delete s.dataset.habit; });
}

/* ================= Sheet: form mục tiêu ================= */
function goalForm(id) {
  const isNew = !id;
  const g = id ? findGoal(id) : { title: '', why: '', cat: 'health', type: 'number', start: 0, target: 10, current: 0, unit: '', deadline: dkey(addDays(today(), 30)), habitIds: [], milestones: [] };
  const hs = A.activeHabits();
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${t(isNew ? 'gform.new' : 'gform.edit')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    <form id="gf" autocomplete="off">
      <div class="field"><label for="gf-title">${t('gform.title')}</label><input id="gf-title" class="input" name="title" required maxlength="60" placeholder="${esc(t('gform.titlePh'))}" value="${esc(g.title)}"></div>
      <div class="field"><label for="gf-why">${t('gform.why')}</label><textarea id="gf-why" class="input" name="why" maxlength="200" placeholder="${esc(t('gform.whyPh'))}">${esc(g.why)}</textarea></div>
      <div class="field"><label>${t('hform.cat')}</label><div class="chips wrap" data-group="cat">${Object.entries(CATS).map(([k]) => `<button type="button" class="chip ${g.cat === k ? 'on' : ''}" data-v="${k}">${catLabel(k)}</button>`).join('')}</div></div>
      <div class="field"><label>${t('gform.measure')}</label><div class="seg" data-group="type">
        <button type="button" data-v="number" class="${g.type !== 'milestones' ? 'on' : ''}">${t('gform.num')}</button>
        <button type="button" data-v="milestones" class="${g.type === 'milestones' ? 'on' : ''}">${t('gform.ms')}</button></div></div>
      <div id="num-fields">
        <div class="field"><label>${t('gform.unit')}</label><input class="input" name="unit" maxlength="12" placeholder="${esc(t('gform.unitPh'))}" value="${esc(g.unit)}"></div>
        <div class="row gap-s">
          <div class="field grow"><label>${t('gform.start')}</label><input class="input" name="start" type="number" step="any" inputmode="decimal" value="${g.start}"></div>
          <div class="field grow"><label>${t('gform.current')}</label><input class="input" name="current" type="number" step="any" inputmode="decimal" value="${g.current}"></div>
          <div class="field grow"><label>${t('gform.target')}</label><input class="input" name="target" type="number" step="any" inputmode="decimal" value="${g.target}"></div>
        </div>
      </div>
      <div class="field" id="ms-fields"><label>${t('gform.msLabel')}</label><textarea class="input" name="milestones" placeholder="${esc(t('gform.msPh'))}">${esc((g.milestones || []).map(m => m.title).join('\n'))}</textarea></div>
      <div class="field"><label for="gf-dl">${t('gform.deadline')}</label><input id="gf-dl" class="input" type="date" name="deadline" value="${esc(g.deadline || '')}"></div>
      ${hs.length ? `<div class="field"><label>${t('gform.habits')}</label><div class="chips wrap" data-multi="habits">${hs.map(h => `<button type="button" class="chip ${(g.habitIds || []).includes(h.id) ? 'on' : ''}" data-v="${h.id}">${esc(h.name)}</button>`).join('')}</div></div>` : ''}
      <button class="btn mt-l" type="submit">${t(isNew ? 'gform.submitNew' : 'gform.submitSave')}</button>
    </form>`, s => {
    wireChoices(s);
    const form = $('#gf', s);
    const syncType = () => { const ms = choice(s, 'type') === 'milestones'; $('#num-fields', s).style.display = ms ? 'none' : ''; $('#ms-fields', s).style.display = ms ? '' : 'none'; };
    syncType();
    $('[data-group="type"]', s).addEventListener('change', syncType);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const title = form.title.value.trim(); if (!title) return toast(t('toast.needGoal'));
      const type = choice(s, 'type') || 'number';
      const num = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
      const start = num(form.start.value), target = num(form.target.value), current = num(form.current.value);
      if (type === 'number' && start === target) return toast(t('toast.diffTarget'));
      const old = g.milestones || [];
      const milestones = form.milestones.value.split('\n').map(x => x.trim()).filter(Boolean)
        .map(title => old.find(m => m.title === title) || { id: uid(), title, done: false });
      if (type === 'milestones' && !milestones.length) return toast(t('toast.needMs'));
      const data = { title, why: form.why.value.trim(), cat: choice(s, 'cat') || 'health', type, unit: form.unit.value.trim(), start, target, current, deadline: form.deadline.value || '', habitIds: multi(s, 'habits'), milestones };
      if (isNew) state.goals.push({ id: uid(), created: dkey(), history: [{ d: dkey(), v: current }], ...data });
      else { if (g.current !== current) (g.history ||= []).push({ d: dkey(), v: current }); Object.assign(g, data); }
      save(); closeSheet(); render();
      toast(t(isNew ? 'toast.goalAdded' : 'toast.saved'));
    });
  });
}

function archivedSheet() {
  const list = state.habits.filter(h => h.archived);
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${t('arch.title')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    ${list.length ? list.map(h => `<div class="check-row"><span class="swatch" style="background:${colorsOf(h).bg}"></span><span class="grow b">${esc(h.name)}</span><button class="btn sm" data-act="unarchive" data-id="${h.id}">${t('arch.restore')}</button></div>`).join('')
      : `<div class="card white mt muted sm">${t('arch.empty')}</div>`}`);
}

/* ================= Hành động ================= */
function celebrate(h) {
  const st = A.currentStreak(h);
  const now = today();
  const sched = A.activeHabits().filter(x => A.isScheduled(x, now));
  if ([7, 14, 21, 30, 50, 66, 100, 200, 365].includes(st)) return toast(t('toast.milestone', { n: st, name: h.name }));
  if (sched.length > 1 && sched.every(x => A.isDone(x, now))) return toast(t('toast.allDone'));
  const keys = ['toast.c1', 'toast.c2', 'toast.c3', 'toast.c4'];
  toast(t(keys[Math.floor(Math.random() * keys.length)], { n: st }));
}

function setToday(id, v) {
  const h = findHabit(id), k = dkey(), tgt = h.target || 1, before = getCount(id, k);
  setCount(id, k, Math.max(0, v));
  if (before < tgt && v >= tgt) celebrate(h);
}

async function exportData() {
  const json = JSON.stringify(state, null, 2);
  const name = `momentum-backup-${dkey()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Momentum backup' }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

$('#import-file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || !Array.isArray(data.habits) || !Array.isArray(data.goals)) throw new Error('bad');
    if (!confirm(t('confirm.import', { h: data.habits.length, g: data.goals.length }))) return;
    replaceState(data); render(); toast(t('toast.imported'));
  } catch { toast(t('toast.invalidFile')); }
});

const actions = {
  'tab': el => { tab = el.dataset.tab; closeSheet(); render(); window.scrollTo(0, 0); },
  'close-sheet': () => closeSheet(),
  'set-lang': el => { setLang(el.dataset.v); render(); toast(t(el.dataset.v === 'en' ? 'toast.langEn' : 'toast.langVi')); },
  'toggle-lang': () => { const next = getLang() === 'en' ? 'vi' : 'en'; setLang(next); render(); toast(t(next === 'en' ? 'toast.langEn' : 'toast.langVi')); },
  'set-theme': el => { setTheme(el.dataset.v); render(); toast(t(el.dataset.v === 'dark' ? 'toast.themeDark' : 'toast.themeLight')); },
  'save-journal': () => {
    const inp = $('#journal-input'); if (!inp) return;
    const val = inp.value.trim(), k = dkey();
    state.journals ||= {};
    if (val) { state.journals[k] = val; save(); render(); toast(t('toast.journalSaved')); }
    else { delete state.journals[k]; save(); render(); toast(t('toast.journalCleared')); }
  },
  'open-journals': () => openJournals(),
  'filter-tag': el => { todayTag = el.dataset.v || ''; render(); },
  'add-habit': () => habitForm(null),
  'edit-habit': el => habitForm(el.dataset.id),
  'open-habit': el => openHabit(el.dataset.id),
  'check': el => {
    const h = findHabit(el.dataset.id), k = dkey(), cnt = getCount(h.id, k), tgt = h.target || 1;
    if (tgt > 12) return openHabit(h.id);
    setToday(h.id, cnt >= tgt ? 0 : cnt + 1); render();
  },
  'set-today': el => { setToday(el.dataset.id, parseInt(el.dataset.v, 10)); refresh(); },
  'toggle-day': el => {
    const h = findHabit(el.dataset.id), k = el.dataset.k, tgt = h.target || 1;
    setCount(h.id, k, getCount(h.id, k) >= tgt ? 0 : tgt); refresh();
  },
  'archive-habit': el => { const h = findHabit(el.dataset.id); h.archived = true; save(); closeSheet(); render(); toast(t('toast.archived')); },
  'unarchive': el => { findHabit(el.dataset.id).archived = false; save(); archivedSheet(); render(); },
  'del-habit': el => {
    const h = findHabit(el.dataset.id);
    if (!confirm(t('confirm.delHabit', { name: h.name }))) return;
    state.habits = state.habits.filter(x => x.id !== h.id);
    for (const k in state.logs) { delete state.logs[k][h.id]; if (!Object.keys(state.logs[k]).length) delete state.logs[k]; }
    state.goals.forEach(g => g.habitIds = (g.habitIds || []).filter(x => x !== h.id));
    save(); closeSheet(); render();
  },
  'mood': el => { const k = dkey(), v = +el.dataset.v; if (state.moods[k] === v) delete state.moods[k]; else state.moods[k] = v; save(); render(); },
  'dash-habit': el => { dashHabit = el.dataset.id; render(); },

  'add-goal': () => goalForm(null),
  'edit-goal': el => goalForm(el.dataset.id),
  'open-goal': el => openGoal(el.dataset.id),
  'goal-step': el => { const inp = $('#goal-val'); inp.value = fmtNum((parseFloat(inp.value) || 0) + parseFloat(el.dataset.v)); },
  'goal-save': el => {
    const g = findGoal(el.dataset.id), v = parseFloat($('#goal-val').value);
    if (isNaN(v)) return toast(t('toast.invalidVal'));
    g.current = v; (g.history ||= []).push({ d: dkey(), v }); save();
    if (A.goalProgress(g) >= 1 && !g.doneAt) {
      if (confirm(t('confirm.goalReached'))) { g.doneAt = dkey(); save(); }
    } else toast(t('toast.progUpdated'));
    refresh();
  },
  'ms-toggle': el => { const g = findGoal(el.dataset.id), m = g.milestones.find(x => x.id === el.dataset.m); m.done = !m.done; save(); if (m.done) toast(t('toast.msDone')); refresh(); },
  'ms-add': el => { const inp = $('#ms-new'), title = inp.value.trim(); if (!title) return; const g = findGoal(el.dataset.id); (g.milestones ||= []).push({ id: uid(), title, done: false }); save(); refresh(); },
  'goal-complete': el => { const g = findGoal(el.dataset.id); g.doneAt = dkey(); save(); closeSheet(); render(); toast(t('toast.goalDone')); },
  'goal-reopen': el => { const g = findGoal(el.dataset.id); delete g.doneAt; save(); refresh(); },
  'del-goal': el => { const g = findGoal(el.dataset.id); if (!confirm(t('confirm.delGoal', { title: g.title }))) return; state.goals = state.goals.filter(x => x.id !== g.id); save(); closeSheet(); render(); },

  'export': () => exportData(),
  'import': () => $('#import-file').click(),
  'archived': () => archivedSheet(),
  'sample': () => {
    if ((state.habits.length || state.goals.length) && !confirm(t('confirm.sample'))) return;
    replaceState(makeSample(state.profile.name, getLang())); dashHabit = null; render(); toast(t('toast.sample'));
  },
  'reset': () => {
    if (!confirm(t('confirm.reset'))) return;
    const lang = getLang(), theme = getTheme();
    resetState(); setLang(lang); setTheme(theme); render(); toast(t('toast.reset'));
  },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = actions[el.dataset.act]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'name-input') { state.profile.name = e.target.value.trim(); save(); toast(t('toast.nameSaved')); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Enter' && e.target.id === 'ms-new') { e.preventDefault(); $('[data-act="ms-add"]')?.click(); }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && dkey() !== lastDay) { lastDay = dkey(); render(); }
});

/* ================= Khởi động ================= */
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
