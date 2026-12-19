import { state, save, replaceState, resetState, CATS, BAD, AVATAR_COLORS, dkey, parseKey, addDays, today, uid, getCount, setCount, freezeDay, setMissReason, getUsers, hasUsers, getActiveUser, getActiveUserId, needsOnboarding, switchUser, createUser, deleteUser, updateActiveUserMeta, getUserHabitCount, userHasPin, setUserPin, verifyUserPin, validateAndMigrateBackup, onStorageError, storageWarning } from './store.js';
import * as A from './analytics.js';
import * as P from './photos.js';
import { getDomains } from './roadmaps.js';
import { calcBMI, diagnoseProfile, adaptHabitTime } from './onboarding.js';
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
const MISS_KEYS = ['forgot', 'tired', 'busy', 'unmotivated'];
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const colorsOf = h => h.kind === 'bad' ? BAD : (CATS[h.cat] || CATS.health);
const findHabit = id => state.habits.find(h => h.id === id);
const findGoal = id => state.goals.find(g => g.id === id);
const fmtNum = A.fmtNum;

let tab = 'today';
let dashHabit = null;
let todayTag = '';
let oneCardMode = false;
let peekHabitId = null;
let lastRenderedTab = '';
let lastDay = dkey();
let activeTimer = null;
let cachedPhotos = [];

function burst(x = window.innerWidth / 2, y = window.innerHeight * 0.42) {
  const colors = ['#6C4CF1', '#FFC93C', '#C5DC6E', '#E0524A', '#8EC5FF'];
  for (let i = 0; i < 12; i++) {
    const dot = document.createElement('i');
    dot.className = 'burst-dot';
    const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
    const dist = 42 + Math.random() * 54;
    dot.style.left = x + 'px';
    dot.style.top = y + 'px';
    dot.style.background = colors[i % colors.length];
    dot.style.setProperty('--tx', (Math.cos(ang) * dist).toFixed(1) + 'px');
    dot.style.setProperty('--ty', (Math.sin(ang) * dist - 14).toFixed(1) + 'px');
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 700);
  }
}

function attachSheetDrag(sheet, overlay) {
  let startY = 0, dy = 0, dragging = false, startTime = 0;
  const onStart = (y, target) => {
    const onGrabber = !!target.closest('.grabber, .sheet-head');
    if (!onGrabber && sheet.scrollTop > 2) return false;
    startY = y; dy = 0; dragging = true; startTime = Date.now();
    return true;
  };
  const onMove = (y, e) => {
    if (!dragging) return;
    dy = y - startY;
    if (dy <= 0) { dy = 0; return; }
    if (e && e.cancelable) e.preventDefault();
    sheet.classList.add('dragging');
    sheet.style.transform = `translateY(${dy}px)`;
    if (overlay) overlay.style.opacity = String(Math.max(0.15, 1 - dy / 360));
  };
  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    sheet.classList.remove('dragging');
    const vel = dy / Math.max(1, Date.now() - startTime);
    if (dy > 96 || (dy > 40 && vel > 0.55)) {
      sheet.style.transform = 'translateY(100%)';
      closeSheet();
    } else {
      sheet.style.transform = '';
      if (overlay) overlay.style.opacity = '';
    }
  };
  sheet.addEventListener('touchstart', e => { if (e.touches.length === 1) onStart(e.touches[0].clientY, e.target); }, { passive: true });
  sheet.addEventListener('touchmove', e => { if (e.touches.length === 1) onMove(e.touches[0].clientY, e); }, { passive: false });
  sheet.addEventListener('touchend', onEnd, { passive: true });
  sheet.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest('button, input, textarea, select')) return;
    if (!e.target.closest('.grabber, .sheet-head')) return;
    e.preventDefault();
    onStart(e.clientY, e.target);
    const mm = ev => onMove(ev.clientY, ev);
    const mu = () => { window.removeEventListener('pointermove', mm); window.removeEventListener('pointerup', mu); onEnd(); };
    window.addEventListener('pointermove', mm);
    window.addEventListener('pointerup', mu);
  });
}

function attachSwipeCards(root) {
  $$('.swipe-wrap[data-swipe-id]', root).forEach(wrap => {
    const fg = $('.swipe-fg', wrap);
    if (!fg) return;
    const id = wrap.dataset.swipeId;
    const isBad = wrap.dataset.swipeBad === '1';
    let sx = 0, sy = 0, dx = 0, mode = null;
    const begin = (x, y) => { sx = x; sy = y; dx = 0; mode = null; };
    const move = (x, y, e) => {
      if (mode === 'v') return;
      const mx = x - sx, my = y - sy;
      if (!mode) {
        if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
        mode = Math.abs(mx) > Math.abs(my) * 1.15 ? 'h' : 'v';
        if (mode === 'h') { fg.classList.remove('spring'); fg.classList.add('dragging'); }
      }
      if (mode !== 'h') return;
      if (e && e.cancelable) e.preventDefault();
      // Kháng đàn hồi nhẹ khi kéo quá 110px
      const sign = mx >= 0 ? 1 : -1;
      const abs = Math.abs(mx);
      dx = sign * (abs <= 110 ? abs : 110 + (abs - 110) * 0.25);
      fg.style.transform = `translateX(${dx.toFixed(1)}px)`;
      wrap.classList.toggle('sw-right', dx > 52);
      wrap.classList.toggle('sw-left', dx < -52);
    };
    const end = () => {
      if (mode !== 'h') { mode = null; return; }
      const fired = dx;
      fg.dataset.justSwiped = Math.abs(fired) > 14 ? '1' : '';
      fg.classList.remove('dragging');
      fg.classList.add('spring');
      fg.style.transform = '';
      wrap.classList.remove('sw-right', 'sw-left');
      mode = null;
      setTimeout(() => { fg.dataset.justSwiped = ''; fg.classList.remove('spring'); }, 380);
      if (fired > 74) {
        const fakeBtn = { dataset: { id } };
        actions.check(fakeBtn);
      } else if (fired < -74) {
        if (isBad) openSOS(id); else openHabit(id);
      }
    };
    fg.addEventListener('touchstart', e => { if (e.touches.length === 1) begin(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    fg.addEventListener('touchmove', e => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
    fg.addEventListener('touchend', end, { passive: true });
    fg.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button')) return;
      begin(e.clientX, e.clientY);
      const mm = ev => move(ev.clientX, ev.clientY, ev);
      const mu = () => { window.removeEventListener('pointermove', mm); window.removeEventListener('pointerup', mu); end(); };
      window.addEventListener('pointermove', mm);
      window.addEventListener('pointerup', mu);
    });
  });
}

async function loadPhotos() {
  try { cachedPhotos = await P.getAllPhotos(getActiveUserId()); } catch { cachedPhotos = []; }
  render();
}
function weekRangeText(wk) {
  const s = parseKey(wk), e = addDays(s, 6);
  if (getLang() === 'en') {
    const ms = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${ms[s.getMonth()]} ${s.getDate()} – ${ms[e.getMonth()]} ${e.getDate()}`;
  }
  return `${s.getDate()}/${s.getMonth() + 1} – ${e.getDate()}/${e.getMonth() + 1}`;
}

const getEnergy = (k = dkey()) => (state.energy && state.energy[k]) || 'normal';
const isLowEnergy = (k = dkey()) => getEnergy(k) === 'low';
const effectiveTarget = (h, k = dkey()) => {
  const base = h.target || 1;
  return (isLowEnergy(k) && base > 1) ? Math.max(1, Math.ceil(base / 2)) : base;
};

/* ================= Theme (auto / light / dark) ================= */
const sysDarkMQ = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const getTheme = () => {
  const th = state.profile && state.profile.theme;
  return (th === 'dark' || th === 'light' || th === 'auto') ? th : 'auto';
};
const resolvedTheme = () => {
  const th = getTheme();
  return th === 'auto' ? (sysDarkMQ && sysDarkMQ.matches ? 'dark' : 'light') : th;
};
function applyTheme() {
  const th = resolvedTheme();
  document.documentElement.dataset.theme = th;
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', th === 'dark' ? '#111113' : '#F4F1E8');
}
function setTheme(th) {
  state.profile.theme = (th === 'dark' || th === 'light' || th === 'auto') ? th : 'auto';
  save();
  applyTheme();
}
if (sysDarkMQ && sysDarkMQ.addEventListener) {
  sysDarkMQ.addEventListener('change', () => { if (getTheme() === 'auto') applyTheme(); });
}

/* ================= Toast (có hỗ trợ Hoàn tác / Undo) ================= */
let toastTimer;
let swUpdateReady = false;
let pwaBannerDismissed = false;
let deferredInstallPrompt = null;
function toast(msg, undoFn = null) {
  const el = $('#toast');
  el.innerHTML = undoFn
    ? `<span>${esc(msg)}</span><button type="button" class="toast-undo" id="toast-undo-btn">${t('toast.undo')}</button>`
    : esc(msg);
  if (undoFn) {
    $('#toast-undo-btn', el)?.addEventListener('click', () => {
      clearTimeout(toastTimer);
      el.classList.remove('show');
      undoFn();
      toast(t('toast.undone'));
    });
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), undoFn ? 4200 : 2400);
}

/* ================= Bottom sheet ================= */
let sheetGen = 0;
function stopTimer() { if (activeTimer) { clearInterval(activeTimer); activeTimer = null; } }
function openSheet(html, onMount) {
  stopTimer();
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
  const overlay = root.querySelector('.overlay');
  const sheet = root.querySelector('.sheet');
  attachSheetDrag(sheet, overlay);
  document.body.classList.add('lock');
  void sheet.offsetHeight;
  overlay.classList.add('show');
  sheet.classList.add('show');
  onMount && onMount(sheet);
}
function closeSheet() {
  stopTimer();
  const root = $('#sheet-root'); if (!root.innerHTML) return;
  const gen = ++sheetGen;
  root.querySelector('.overlay')?.classList.remove('show');
  root.querySelector('.sheet')?.classList.remove('show');
  document.body.classList.remove('lock');
  setTimeout(() => { if (gen === sheetGen) root.innerHTML = ''; }, 300);
}
const sheetOpen = () => !!$('#sheet-root .sheet.show');
function sheetMode() { stopTimer(); if (sheetOpen()) { $('#sheet-root').innerHTML = ''; document.body.classList.remove('lock'); } }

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
    const lbl = t(`nav.${b.dataset.tab}`);
    b.classList.toggle('act', b.dataset.tab === tab);
    b.setAttribute('aria-label', lbl);
    const sp = b.querySelector('span');
    if (sp) sp.textContent = lbl;
  });
}

function render() {
  const views = { today: viewToday, dash: viewDash, goals: viewGoals, insight: viewInsight, me: viewMe };
  const v = $('#view');
  const tabChanged = tab !== lastRenderedTab;
  lastRenderedTab = tab;
  v.innerHTML = views[tab]();
  if (tabChanged) {
    v.classList.remove('anim-in');
    void v.offsetWidth;
    v.classList.add('anim-in');
  } else {
    v.classList.remove('anim-in');
  }
  if (tab === 'today') attachSwipeCards(v);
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
  const done = hs.filter(h => getCount(h.id, k) >= effectiveTarget(h, k)).length;
  const q = pickQuote(A.quoteContext(), k);
  const hr = new Date().getHours();
  const greet = t(hr < 11 ? 'greet.morning' : hr < 14 ? 'greet.noon' : hr < 18 ? 'greet.afternoon' : 'greet.evening');
  const name = state.profile.name || t('greet.you');
  const mood = state.moods[k];
  const rem = A.reminderGoal();
  const lang = getLang();
  const energy = getEnergy(k);
  const journalText = (state.journals && state.journals[k]) || '';
  const journalCount = Object.keys(state.journals || {}).length;

  const allTags = [...new Set(hs.flatMap(h => h.tags || []))];
  if (todayTag && !allTags.includes(todayTag)) todayTag = '';
  const shown = todayTag ? hs.filter(h => (h.tags || []).includes(todayTag)) : hs;
  const pendingAll = shown.filter(h => getCount(h.id, k) < effectiveTarget(h, k));
  const pendingGood = shown.filter(h => h.kind !== 'bad' && getCount(h.id, k) < effectiveTarget(h, k));

  // Kiểm tra hôm qua có bị bỏ lỡ hoàn toàn không (Auto-Bounce Back)
  const yDay = addDays(now, -1), yKey = dkey(yDay);
  const ySched = all.filter(h => h.created <= yKey && A.isScheduled(h, yDay));
  const yDone = ySched.filter(h => getCount(h.id, yKey) >= (h.target || 1)).length;
  const showBounce = ySched.length > 0 && yDone === 0 && done === 0 && energy !== 'low';

  const curWeek = P.weekId(now);
  const prevWeeks = [...new Set(cachedPhotos.map(p => p.weekId))].filter(w => w < curWeek).sort();
  const prevWk = prevWeeks[0] || null;
  const prevWkPhotos = prevWk ? cachedPhotos.filter(p => p.weekId === prevWk) : [];
  const curWkPhotos = cachedPhotos.filter(p => p.weekId === curWeek);

  const visibleHabits = (oneCardMode && pendingAll.length) ? [pendingAll[0]] : shown;

  return `
  <header class="top">
    <button class="row gap" style="text-align:left" data-act="open-users" aria-label="${esc(t('user.title'))}">
      <div class="avatar" style="background:${esc(getActiveUser().color || '#6C4CF1')}">${esc((state.profile.name || getActiveUser().name || 'M')[0].toUpperCase())}</div>
      <div><div class="b">${greet}, ${esc(name)}</div><div class="muted xs">${fmtDate(now)}${getUsers().length > 1 ? ` · ${t('user.countShort', { n: getUsers().length })}` : ''}</div></div>
    </button>
    <div class="row gap-s">
      <button class="icon-btn xs" data-act="toggle-lang" aria-label="Switch language">${lang === 'en' ? 'VI' : 'EN'}</button>
      <button class="icon-btn" data-act="add-habit" aria-label="${esc(t('today.addHabit'))}">+</button>
    </div>
  </header>

  <div class="row between end mt">
    <h1 class="h1" style="font-size:32px">${t('today.h1')}</h1>
    ${hs.length ? `<div class="right"><div class="big" style="font-size:30px">${done}/${hs.length}</div><div class="muted xs">${t('today.done')}</div></div>` : ''}
  </div>

  ${storageWarning ? `<div class="sys-banner warn"><span>${t('sys.storageFull')}</span><button type="button" data-act="export">${t('sys.backupNow')}</button></div>` : ''}
  ${swUpdateReady ? `<div class="sys-banner info"><span>${t('sys.updateReady')}</span><button type="button" data-act="reload-app">${t('sys.reload')}</button></div>` : ''}
  ${(!pwaBannerDismissed && typeof window !== 'undefined' && !window.matchMedia('(display-mode: standalone)').matches && !window.navigator.standalone)
    ? `<div class="sys-banner" style="background:var(--surface);border:1.5px solid var(--line);color:var(--ink)">
        <span class="xs grow">${t('pwa.banner')}</span>
        <button type="button" style="background:var(--ink);color:var(--bg)" data-act="pwa-install">${t('pwa.install')}</button>
        <button type="button" style="background:transparent;color:var(--muted);padding:4px 6px" data-act="dismiss-pwa" aria-label="Close">✕</button>
      </div>` : ''}

  ${prevWk ? `<section class="card mt-s" style="background:var(--violet);color:#fff">
    <div class="eyebrow">${t('photo.prevBannerEyebrow')}</div>
    <div class="h3 mt-xs">${t('photo.prevBannerTitle', { n: prevWkPhotos.length, range: weekRangeText(prevWk) })}</div>
    <div class="sm op8 mt-xs">${t('photo.prevBannerSub')}</div>
    <button class="btn sm mt" style="background:#fff;color:#151515" data-act="open-recap" data-wk="${prevWk}">${t('photo.prevBannerBtn')}</button>
  </section>` : ''}

  ${showBounce ? `<section class="card colored mt-s" style="background:var(--yellow)">
    <div class="b sm">${t('lazy.bounceTitle')}</div>
    <div class="xs op8 mt-xs">${t('lazy.bounceSub')}</div>
    <button class="btn sm mt-s" data-act="set-energy" data-v="low">${t('lazy.bounceBtn')}</button>
  </section>` : ''}

  ${hs.length ? `<div class="energy-inline mt-s">
    <div class="seg" style="background:var(--pill-bg)">
      <button type="button" data-act="set-energy" data-v="high" class="${energy === 'high' ? 'on' : ''}">${t('energy.high')}</button>
      <button type="button" data-act="set-energy" data-v="normal" class="${energy === 'normal' ? 'on' : ''}">${t('energy.normal')}</button>
      <button type="button" data-act="set-energy" data-v="low" class="${energy === 'low' ? 'on' : ''}">${t('energy.low')}</button>
    </div>
  </div>
  ${energy === 'low' ? `<div class="low-banner mt-s">${t('energy.lowBanner')}</div>` : ''}` : ''}

  ${pendingAll.length ? `<div class="lazy-bar mt-s">
    <button class="btn sm" data-act="lazy-rescue">${t('lazy.rescueBtn')}</button>
    <button class="btn ghost sm" style="border:1.5px solid var(--line);padding:10px 14px" data-act="toggle-onecard">${oneCardMode ? t('lazy.allCards') : t('lazy.oneCard')}</button>
  </div>` : ''}

  ${!oneCardMode && allTags.length ? `<div class="chips mt-s">${[`<button class="chip ${!todayTag ? 'on' : ''}" data-act="filter-tag" data-v="">${t('today.allTags')}</button>`, ...allTags.map(tg => `<button class="chip ${todayTag === tg ? 'on' : ''}" data-act="filter-tag" data-v="${esc(tg)}">#${esc(tg)}</button>`)].join('')}</div>` : ''}

  ${oneCardMode && pendingAll.length ? `<div class="xs muted b mt-s">${t('lazy.oneCardHint', { n: pendingAll.length })}</div>` : ''}

  ${visibleHabits.length ? `<div class="stack mt-s">${visibleHabits.map(habitCard).join('')}</div>` : emptyToday(all.length)}

  ${pendingGood.length > 1 ? `<button class="btn ghost mt" style="border:1.5px solid var(--line)" data-act="start-routine">${t('routine.start', { n: pendingGood.length })}</button>` : ''}

  ${curWkPhotos.length ? `<section class="card white mt">
    <div class="row between gap-s">
      <div class="b sm">${t('photo.weekStrip', { n: curWkPhotos.length })}</div>
      <button class="link xs" data-act="open-recap" data-wk="${curWeek}">${t('photo.recapBtn')}</button>
    </div>
    <div class="locket-strip mt-s">${curWkPhotos.map((p, i) => `<button class="locket-thumb" data-act="open-recap" data-wk="${curWeek}" data-idx="${i}" aria-label="${esc(p.habitName)}"><img src="${p.dataUrl}" alt=""><span>${esc(p.habitName)}</span></button>`).join('')}</div>
  </section>` : ''}

  ${rem ? `<section class="card colored mt" style="background:var(--lime)" data-act="open-goal" data-id="${rem.goal.id}">
      <div class="eyebrow">${esc(t('today.whyTitle', { title: rem.goal.title }))}</div>
      <div class="h3 mt-s">“${esc(rem.goal.why)}”</div>
      ${rem.habit ? `<div class="sm mt-s op8">${esc(t('today.whyBack', { name: rem.habit.name }))}</div>` : ''}
    </section>` : ''}

  ${(() => {
    const tip = A.insights()[0];
    const en = lang === 'en';
    return `<div class="flip-card mt" data-act="flip-card" role="button" tabindex="0">
      <div class="flip-inner">
        <section class="flip-face card dark">
          <div class="row between gap-s">
            <div class="eyebrow">${esc(q.label)}</div>
            <span class="flip-hint">${en ? 'Advice ↻' : 'Lời khuyên ↻'}</span>
          </div>
          <div class="quote">“${esc(q.text)}”</div>
          <div class="row between mt-s">
            <span class="xs op6">— ${esc(q.author)}</span>
            ${hs.length ? `<span class="xs op6">${t('freeze.badge', { n: A.freezesAvailable() })}</span>` : ''}
          </div>
        </section>
        <section class="flip-face flip-back card" style="background:var(--yellow);color:#151515;border-color:transparent">
          <div class="row between gap-s">
            <span class="tag">${en ? 'Daily Advice' : 'Lời khuyên hôm nay'}</span>
            <span class="flip-hint" style="background:rgba(0,0,0,.12)">${en ? '← Quote' : '← Trích dẫn'}</span>
          </div>
          <div class="h3 mt-s" style="font-size:20px">${esc(tip ? tip.title : '')}</div>
          <div class="sm op8 mt-xs" style="line-height:1.45">${esc(tip ? tip.body : '')}</div>
        </section>
      </div>
    </div>`;
  })()}

  ${rest.length ? `<div class="section-title">${t('today.unscheduled')}</div>
    <div class="mini-list">${rest.map(h => `<button class="mini" data-act="open-habit" data-id="${h.id}">${esc(h.name)}</button>`).join('')}</div>` : ''}

  <section class="card white mt">
    <div class="b">${t('today.moodQ')}</div>
    <div class="moods">${MOODS.map((m, i) => `<button class="mood ${mood === i + 1 ? 'on' : ''}" data-act="mood" data-v="${i + 1}" aria-label="Mood ${i + 1}">${m}</button>`).join('')}</div>
  </section>

  <section class="card white mt">
    <div class="row between gap-s">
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
    <button class="btn mt" data-act="open-roadmaps">${t('rm.btn')}</button>
    <button class="btn ghost mt-s" data-act="add-habit" style="border:1.5px solid var(--line)">${t('today.btnAdd')}</button>
    <button class="btn ghost mt-s" data-act="sample" style="border:1.5px solid var(--line)">${t('today.btnSample')}</button>
  </div>`;
}

function habitCard(h) {
  const now = today(), k = dkey(now), c = colorsOf(h), cnt = getCount(h.id, k), low = isLowEnergy(k);
  const tgt = effectiveTarget(h, k), done = cnt >= tgt;
  const st = A.currentStreak(h);
  const isPeek = peekHabitId === h.id;
  const isDarkText = c.fg === '#151515';
  const label = (h.kind === 'bad' ? t('habit.badLabel') : catLabel(h.cat)) + (h.time ? ` · ${h.time}` : '');
  const en = getLang() === 'en';
  const wp = A.weeklyProgress(h);
  const wpTxt = wp ? (en ? `${wp.done}/${wp.target} this week${wp.met ? ' ✓' : ''}` : `${wp.done}/${wp.target} tuần này${wp.met ? ' ✓' : ''}`) : '';
  const sub = (wpTxt ? `${wpTxt} · ` : '') + (h.kind === 'bad' ? t('habit.streakBad', { n: st }) : t('habit.streakGood', { n: st }));
  const minLine = low ? `<div class="xs b mt-xs" style="opacity:.92">${t('energy.minPrefix')}${esc(h.minVersion || t('energy.defaultMin'))}</div>` : '';
  let extra = `<div class="sm mt-xs">${sub}</div>`;
  if (tgt > 1 && tgt <= 12) extra = `<div class="dots">${Array.from({ length: tgt }, (_, i) => `<i class="${i < cnt ? 'on' : ''}"></i>`).join('')}</div><div class="xs op8 mt-xs">${cnt}/${tgt} ${esc(h.unit)} · ${sub}</div>`;
  else if (tgt > 12) extra = `<div class="progress mt-s"><i style="width:${Math.min(100, cnt / tgt * 100)}%"></i></div><div class="xs op8 mt-xs">${cnt}/${tgt} ${esc(h.unit)} · ${sub}</div>`;
  const tags = (h.tags || []).length ? `<div class="htags">${h.tags.map(tg => `<span class="htag ${isDarkText ? 'dark' : ''}">#${esc(tg)}</span>`).join('')}</div>` : '';
  const inner = done ? '✓' : (tgt > 1 ? (cnt ? cnt : '+1') : '');
  const d7 = Array.from({ length: 7 }, (_, i) => {
    const dk = dkey(addDays(now, i - 6));
    return getCount(h.id, dk) >= (h.target || 1);
  });
  const swCheckTxt = h.requirePhoto ? (en ? 'Photo Check-in →' : 'Chụp ảnh →') : (en ? 'Check-in →' : 'Chấm xong →');
  const swDetailTxt = h.kind === 'bad' ? '← SOS 90s' : (en ? '← Details' : '← Chi tiết');
  const peekPhotoTxt = en ? 'Snap Photo' : 'Chụp ảnh';
  const peekDetailTxt = en ? 'Details ↗' : 'Chi tiết ↗';
  return `<div class="swipe-wrap" data-swipe-id="${h.id}" data-swipe-bad="${h.kind === 'bad' ? '1' : '0'}">
    <div class="swipe-bg">
      <span class="sw-l">${swCheckTxt}</span>
      <span class="sw-r">${swDetailTxt}</span>
    </div>
    <article class="card swipe-fg ${isPeek ? 'is-open' : ''}" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}">
      <div class="row between gap">
        <div class="grow" data-act="peek-habit" data-id="${h.id}" style="cursor:pointer">
          <div class="row gap-s"><span class="eyebrow">${esc(label)}</span><span class="chev xs op6">▾</span></div>
          <div class="htitle">${esc(h.name)}</div>
          ${minLine}
          ${extra}
          ${tags}
        </div>
        <div class="row gap-s">
          ${h.kind === 'bad' ? `<button class="sos-pill" data-act="open-sos" data-id="${h.id}">${t('sos.btn')}</button>` : ''}
          <button class="chk ${done ? 'on' : ''}" style="--chk-fg:${c.bg}" data-act="check" data-id="${h.id}" aria-label="Check-in ${esc(h.name)}"><span>${inner}</span></button>
        </div>
      </div>
      <div class="reveal ${isPeek ? 'open' : ''}">
        <div class="reveal-inner">
          <div class="peek-bar">
            <div>
              ${!low && h.minVersion ? `<div class="xs b op8">${t('energy.minPrefix')}${esc(h.minVersion)}</div>` : ''}
              <div class="peek-7d">${d7.map(ok => `<i class="${ok ? 'on' : ''}"></i>`).join('')}</div>
            </div>
            <div class="peek-actions">
              <button class="peek-btn ${isDarkText ? 'dark' : ''}" data-act="snap-photo" data-id="${h.id}">${peekPhotoTxt}</button>
              <button class="peek-btn ${isDarkText ? 'dark' : ''}" data-act="open-habit" data-id="${h.id}">${peekDetailTxt}</button>
            </div>
          </div>
        </div>
      </div>
    </article>
  </div>`;
}

/* ---------- 5-Pillar Life Radar SVG ---------- */
function radarSVG(cur, prev) {
  const cx = 170, cy = 122, R = 68;
  const pt = (i, r) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
  };
  const poly = vals => A.PILLAR_KEYS.map((k, i) => pt(i, Math.max(8, (vals[k] / 100) * R)).map(n => n.toFixed(1)).join(',')).join(' ');
  const rings = [0.33, 0.66, 1].map(f => `<polygon points="${A.PILLAR_KEYS.map((_, i) => pt(i, R * f).map(n => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--line)" stroke-width="1"/>`).join('');
  const axes = A.PILLAR_KEYS.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`; }).join('');
  const labels = A.PILLAR_KEYS.map((k, i) => {
    const [x, y] = pt(i, R + 18);
    const anchor = Math.abs(x - cx) < 10 ? 'middle' : (x < cx ? 'end' : 'start');
    return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="800" fill="var(--ink)">${esc(catLabel(k))} ${cur[k]}</text>`;
  }).join('');
  const dots = A.PILLAR_KEYS.map((k, i) => {
    const [x, y] = pt(i, Math.max(8, (cur[k] / 100) * R));
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#6C4CF1"/>`;
  }).join('');
  return `<div class="radar-wrap"><svg viewBox="0 0 340 244" width="340" height="244" style="max-width:100%;height:auto;overflow:visible">
    ${rings}${axes}
    <polygon points="${poly(prev)}" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.7"/>
    <polygon points="${poly(cur)}" fill="rgba(108,76,241,0.28)" stroke="#6C4CF1" stroke-width="2.5" stroke-linejoin="round"/>
    ${dots}${labels}
  </svg></div>`;
}

/* ---------- Tab: Dashboard ---------- */
function viewDash() {
  const hs = A.activeHabits();
  const head = `<header class="top"><div class="top-title">${t('dash.title')}</div><button class="icon-btn" data-act="add-habit" aria-label="${esc(t('today.addHabit'))}">+</button></header>
    <h1 class="h1 mt">${t('dash.h1')}</h1>`;
  if (!hs.length) return head + `<div class="card white mt empty"><div class="h3">${t('dash.emptyTitle')}</div><div class="muted sm mt-s">${t('dash.emptySub')}</div><button class="btn mt" data-act="sample">${t('today.btnSample')}</button></div>`;

  const totalCk = A.totalCheckins();
  const hasData = totalCk > 0;
  const en = getLang() === 'en';
  const score = hasData ? A.momentumScore() : 0;
  const r7 = A.overallRate(7), rp = A.overallRate(7, 7);
  const delta = r7 !== null && rp !== null ? Math.round((r7 - rp) * 100) : null;
  const best = Math.max(0, ...hs.map(A.longestStreak));
  const curBest = Math.max(0, ...hs.map(A.currentStreak));
  const r30 = A.overallRate(30);
  const msg = hasData
    ? t(score >= 80 ? 'dash.msg80' : score >= 60 ? 'dash.msg60' : score >= 40 ? 'dash.msg40' : 'dash.msg0')
    : (en ? 'Complete your first check-in' : 'Hoàn thành check-in đầu tiên');
  const scoreSub = hasData
    ? (delta === null ? t('dash.rate7', { v: pct(r7) }) : t('dash.vsLast', { arrow: delta >= 0 ? '▲' : '▼', n: Math.abs(delta) }))
    : (en ? 'Check in 1 habit to unlock your score & charts.' : 'Chấm 1 thói quen để mở khóa biểu đồ & điểm Momentum.');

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

  const curP = A.lifePillars(14, 0), prevP = A.lifePillars(14, 14);
  const sortedP = [...A.PILLAR_KEYS].sort((a, b) => curP[b] - curP[a]);

  return head + `
  <section class="card colored mt row gap" style="background:var(--yellow)">
    <svg width="110" height="110" viewBox="0 0 120 120" style="flex:0 0 auto">
      <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="14"/>
      <circle cx="60" cy="60" r="50" fill="none" stroke="#151515" stroke-width="14" stroke-linecap="round" stroke-dasharray="314.16" stroke-dashoffset="${hasData ? (314.16 * (1 - score / 100)).toFixed(2) : '314.16'}" transform="rotate(-90 60 60)"/>
      <text x="60" y="70" text-anchor="middle" font-size="32" font-weight="900" fill="#151515">${hasData ? score : '–'}</text>
    </svg>
    <div class="grow">
      <span class="tag">Momentum Score</span>
      <div class="h3 mt-s">${msg}</div>
      <div class="sm op8 mt-xs">${scoreSub}</div>
    </div>
  </section>

  <div class="grid2 mt">
    <div class="card dark"><div class="eyebrow">${t('dash.curStreak')}</div><div class="big mt-s">${curBest}<span class="sm"> ${t('dash.days')}</span></div><div class="xs op6 mt-xs">${t('dash.bestStreak', { n: best })}</div></div>
    <div class="card colored" style="background:var(--lime)"><div class="eyebrow">${t('dash.rate30')}</div><div class="big mt-s">${pct(r30)}</div><div class="xs op6 mt-xs">${t('dash.checkins', { n: A.totalCheckins() })}${state.sosWins ? ` · ${t('sos.winsStat', { n: state.sosWins })}` : ''}</div></div>
  </div>

  <section class="card white mt">
    <div class="b">${t('radar.title')}</div>
    <div class="xs muted mt-xs">${t('radar.sub')}</div>
    ${radarSVG(curP, prevP)}
    ${Math.max(...Object.values(curP)) > 0 ? `<div class="row between xs b mt-s">
      <span>${t('radar.strong', { cat: catLabel(sortedP[0]) })}</span>
      <span class="muted">${t('radar.weak', { cat: catLabel(sortedP[sortedP.length - 1]) })}</span>
    </div>` : `<div class="center xs muted mt-s">${t('dash.noData')}</div>`}
  </section>

  <section class="card white mt">
    <div class="row between"><div class="b">${t('dash.last7')}</div><span class="xs muted">${t('dash.pctDone')}</span></div>
    <div class="bars">${bars}</div>
  </section>

  <div class="section-title">${t('dash.history')}</div>
  <div class="chips">${hs.map(h => `<button class="chip ${h.id === dashHabit ? 'on' : ''}" data-act="dash-habit" data-id="${h.id}">${esc(h.name)}</button>`).join('')}</div>
  <section class="card mt-s" ${sc.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${sc.bg};color:${sc.fg}">
    <div class="row between"><div><div class="b">${esc(sel.name)}</div><div class="xs op8">${t('dash.weeks15', { freq: sel.weeklyTarget > 0 ? (getLang() === 'en' ? `${sel.weeklyTarget}x / week` : `${sel.weeklyTarget} lần / tuần`) : daysText(sel.days) })}</div></div>
      <button class="arrow" data-act="open-habit" data-id="${sel.id}" aria-label="Details">↗</button></div>
    ${heatmap(sel, false)}
    <div class="row between xs op8 mt-s"><span>${A.currentStreak(sel)} ${t('dash.days')}</span><span>${t('dash.d30', { v: pct(A.habitRate(sel, 30)) })}</span><span>${t('dash.total', { n: A.totalDone(sel) })}</span></div>
  </section>

  <section class="card white mt">
    <div class="row between"><div class="b">${t('dash.mood14')}</div><span class="sm">${mAvg ? MOODS[Math.round(mAvg) - 1] + ' ' + fmtNum(mAvg) + '/5' : `<span class="muted xs">${t('dash.noData')}</span>`}</span></div>
    <div class="bars" style="height:80px;gap:4px">${moodBars}</div>
  </section>

  ${(() => {
    const me = A.moodEnergyStats(30);
    if (!me.hasAny) return '';
    const en = getLang() === 'en';
    const rows = [
      me.goodMood !== null ? [en ? 'Good mood (🙂😄)' : 'Tâm trạng tốt (🙂😄)', me.goodMood, '#C5DC6E'] : null,
      me.lowMood !== null ? [en ? 'Low mood (😞😕)' : 'Tâm trạng chưa ổn (😞😕)', me.lowMood, '#E0524A'] : null,
      me.highE !== null ? [en ? 'High energy days' : 'Ngày khỏe', me.highE, '#6C4CF1'] : null,
      me.normE !== null ? [en ? 'Normal days' : 'Ngày bình thường', me.normE, '#8EC5FF'] : null,
      me.lowE !== null ? [en ? 'Tired / light days' : 'Ngày mệt / mức nhẹ', me.lowE, '#FFC93C'] : null,
    ].filter(Boolean);
    return `<section class="card white mt">
      <div class="b">${en ? 'Mood & Energy Impact (30d)' : 'Tâm trạng & Trạng thái (30 ngày)'}</div>
      <div class="mt-s">${rows.map(([lbl, val, col], idx) => `
        <div class="${idx > 0 ? 'mt-s' : ''}">
          <div class="row between xs b"><span>${lbl}</span><span>${val}%</span></div>
          <div class="dom-bar"><i style="width:${val}%;background:${col}"></i></div>
        </div>`).join('')}</div>
    </section>`;
  })()}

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
    let bg = d <= now ? rgba(fg, 0.12) : rgba(fg, 0.05), attrs = '';
    if (d <= now && d >= created) {
      if (!A.isScheduled(h, d)) bg = rgba(fg, 0.08);
      else {
        const cnt = getCount(h.id, k), tgt = h.target || 1;
        const done = A.isDoneOrFrozen(h, d);
        bg = rgba(fg, done ? 1 : cnt > 0 ? 0.55 : 0.24);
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
  <header class="top"><div class="top-title">${t('goals.title')}</div><button class="icon-btn" data-act="add-goal" aria-label="${esc(t('gform.new'))}">+</button></header>
  <h1 class="h1 mt">${t('goals.h1')}</h1>
  <button class="btn ghost mt" style="border:1.5px solid var(--line)" data-act="open-roadmaps">${t('rm.btn')}</button>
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
  <h1 class="h2 mt" style="font-size:34px">${t('insight.h2')}</h1>
  ${rep ? `<button class="btn mt" data-act="open-review">${t('rev.btn')}</button>
    <section class="card dark mt">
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
      const en = getLang() === 'en';
      const darkText = s.fg === '#151515';
      const hintBg = darkText ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.2)';
      return `
      <div class="flip-card" data-act="flip-card" role="button" tabindex="0">
        <div class="flip-inner">
          <article class="flip-face card ${s.isWhite ? 'white' : ''}" style="background:${s.bg};color:${s.fg}">
            <div class="row between gap-s">
              <span class="tag">${badge}</span>
              <span class="flip-hint" style="background:${hintBg}">${en ? 'Flip ↻' : 'Lật ↻'}</span>
            </div>
            <div class="h3 mt" style="font-size:23px;line-height:1.25">${esc(x.title)}</div>
            <div class="xs op6 mt">${en ? 'Tap to reveal advice' : 'Chạm để xem lời khuyên'}</div>
          </article>
          <article class="flip-face flip-back card dark">
            <div class="row between gap-s">
              <span class="tag light">${badge}</span>
              <span class="flip-hint">${en ? '← Front' : '← Mặt trước'}</span>
            </div>
            <div class="sm b mt-s">${esc(x.title)}</div>
            <div class="sm op8 mt-xs" style="line-height:1.5">${esc(x.body)}</div>
          </article>
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

/* ---------- Tab: Cá nhân / Profile ---------- */
function viewMe() {
  const days = Object.keys(state.logs).length;
  const lang = getLang();
  const theme = getTheme();
  const jCount = Object.keys(state.journals || {}).length;
  const bio = state.profile && state.profile.bio;
  const bmi = bio ? calcBMI(bio.height, bio.weight) : null;
  const diag = bio ? diagnoseProfile(bio, lang) : null;
  return `
  <header class="top"><div class="top-title">${t('me.title')}</div></header>
  <h1 class="h1 mt">${t('me.h1')}</h1>
  <section class="card white mt">
    <div class="field" style="margin-top:0"><label for="name-input">${t('me.nameLabel')}</label>
      <input id="name-input" class="input" maxlength="30" placeholder="${esc(t('me.namePh'))}" value="${esc(state.profile.name)}"></div>
    <div class="field"><label for="pin-input">${t('user.pinLabel')}</label>
      <input id="pin-input" class="input" type="password" inputmode="numeric" maxlength="4" placeholder="${esc(userHasPin(getActiveUser()) ? t('pin.hasPin') : t('pin.setPh'))}" value="">
      <div class="xs muted mt-xs">${t('pin.note')}</div></div>
    <div class="field"><label>${t('me.themeLabel')}</label>
      <div class="seg" style="background:var(--pill-bg)">
        <button type="button" data-act="set-theme" data-v="auto" class="${theme === 'auto' ? 'on' : ''}">${t('me.themeAuto')}</button>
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

  <section class="card dark mt">
    <div class="row between start">
      <div>
        <div class="eyebrow">${t('ob.bioCardMe')}</div>
        <div class="h3 mt-xs">${diag ? `${t('ob.bioScoreLabel')}: ${diag.bioScore}/100` : t('ob.s2Title')}</div>
      </div>
      ${bmi ? `<span class="tag light nowrap">BMI ${bmi.value}</span>` : ''}
    </div>
    ${diag ? `<div class="sm op8 mt-s" style="line-height:1.45">${esc(diag.issues[0])}</div>` : ''}
    <button class="btn sm mt" style="background:#fff;color:#151515" data-act="redo-diagnostic">${t('ob.redoBtn')}</button>
  </section>

  <div class="section-title">${t('me.dataSec')}</div>
  <section class="card white">
    <button class="check-row" style="padding-left:0" data-act="open-users"><span class="grow b">${t('user.row', { n: getUsers().length })}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="open-roadmaps"><span class="grow b">${t('rm.btn')}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="export-ics"><span class="grow b">${t('me.icsBtn')}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="open-recap" data-wk="${P.weekId(today())}"><span class="grow b">${t('photo.recapTitle')} (${cachedPhotos.filter(p => p.weekId === P.weekId(today())).length})</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="open-challenges"><span class="grow b">${t('chal.btn')}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="open-journals"><span class="grow b">${t('me.journalHistory', { n: jCount })}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="export"><span class="grow b">${t('me.export')}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="import"><span class="grow b">${t('me.import')}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="archived"><span class="grow b">${t('me.archived', { n: state.habits.filter(h => h.archived).length })}</span>›</button>
    <button class="check-row" style="padding-left:0" data-act="sample"><span class="grow b">${t('me.sample')}</span>›</button>
    <button class="check-row" style="padding-left:0;color:var(--coral)" data-act="reset"><span class="grow b">${t('me.reset')}</span>›</button>
  </section>

  ${(() => {
    const lb = state.profile && state.profile.lastBackupAt;
    const stale = days >= 5 && (!lb || (today() - parseKey(lb)) / 86400000 >= 14);
    if (!stale) return '';
    return `<section class="card colored mt" style="background:var(--yellow)">
      <div class="row between gap-s">
        <div class="sm b">${lang === 'en' ? 'Time for a quick backup (14d+)' : 'Nên sao lưu dữ liệu (trên 14 ngày)'}</div>
        <button class="btn sm" data-act="export">${t('sys.backupNow')}</button>
      </div>
    </section>`;
  })()}

  <section class="card colored mt" style="background:var(--yellow)">
    <button type="button" class="row between" style="width:100%;text-align:left" data-act="toggle-reveal">
      <span class="b sm">${t('me.installSec')}</span>
      <span class="chev">▾</span>
    </button>
    <div class="reveal">
      <div class="reveal-inner">
        <div class="sm mt-s" style="line-height:1.6">${t('me.installSteps')}</div>
        <div class="xs op8 mt-s">${t('me.installNote')}</div>
      </div>
    </div>
  </section>
  <div class="center mt-l"><button type="button" class="link xs" data-act="open-changelog">${t('me.footer')}</button></div>`;
}

/* ================= Sheet: SOS 90 giây (cho thói quen xấu) ================= */
function openSOS(id) {
  const h = findHabit(id); if (!h) return;
  const st = A.currentStreak(h);
  const goal = state.goals.find(g => !g.doneAt && g.why);
  let left = 90;
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${t('sos.title')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    <div class="sm muted mt-s">${t('sos.sub')}</div>
    <section class="card dark mt center">
      <div class="eyebrow">${esc(h.name)}</div>
      <div class="breath-ring">
        <svg viewBox="0 0 160 160" width="164" height="164">
          <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="10"/>
          <circle id="sos-arc" cx="80" cy="80" r="70" fill="none" stroke="#E0524A" stroke-width="10" stroke-linecap="round" stroke-dasharray="439.8" stroke-dashoffset="0" transform="rotate(-90 80 80)"/>
        </svg>
        <div id="sos-sec" class="timer-big">90</div>
      </div>
      <div id="sos-cue" class="b sm">${t('sos.inhale')}</div>
      <div class="xs op6 mt-s">${t('sos.stake', { n: st })}</div>
    </section>
    ${goal ? `<div class="why mt"><div class="eyebrow muted">${esc(goal.title)}</div><div class="h3 mt-xs" style="font-size:17px">“${esc(goal.why)}”</div></div>` : ''}
    <button class="btn mt" data-act="sos-win">${t('sos.winBtn')}</button>
  `, s => {
    const cues = [t('sos.inhale'), t('sos.hold'), t('sos.exhale')];
    activeTimer = setInterval(() => {
      left = Math.max(0, left - 1);
      const secEl = $('#sos-sec', s), arcEl = $('#sos-arc', s), cueEl = $('#sos-cue', s);
      if (!secEl) return stopTimer();
      secEl.textContent = left;
      arcEl.setAttribute('stroke-dashoffset', (439.8 * (1 - left / 90)).toFixed(1));
      cueEl.textContent = left === 0 ? t('sos.doneTitle') : cues[Math.floor((90 - left) / 4) % 3];
      if (left === 0) stopTimer();
    }, 1000);
  });
}

/* ================= Sheet: Chạy Routine (Focus Timer nối tiếp) ================= */
function openRoutine() {
  const now = today(), k = dkey(now);
  const hs = A.activeHabits().filter(h => A.isScheduled(h, now) && h.kind !== 'bad' && getCount(h.id, k) < effectiveTarget(h, k));
  const list = todayTag ? hs.filter(h => (h.tags || []).includes(todayTag)) : hs;
  if (!list.length) return toast(t('routine.allDone'));
  let idx = 0, secs = isLowEnergy(k) ? 120 : 300, running = false;

  const fmtMMSS = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  const draw = () => {
    stopTimer();
    if (idx >= list.length) { closeSheet(); render(); return toast(t('routine.allDone')); }
    const h = list[idx], c = colorsOf(h), low = isLowEnergy(k);
    const title = low && h.minVersion ? h.minVersion : h.name;
    openSheet(`
      <div class="sheet-head"><h2 class="h2">${t('routine.title')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
      <section class="card mt center" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}">
        <div class="eyebrow">${t('routine.step', { a: idx + 1, b: list.length })}</div>
        <div class="h2 mt-s">${esc(title)}</div>
        ${low ? `<div class="xs op8 mt-xs">${esc(h.name)}</div>` : ''}
        <div id="rt-clock" class="timer-big mt-l">${fmtMMSS(secs)}</div>
        <div class="row gap-s mt" style="justify-content:center">
          ${[2, 5, 10, 20].map(m => `<button type="button" class="pill" data-rt-min="${m}">${m}m</button>`).join('')}
        </div>
        <button type="button" id="rt-toggle" class="btn mt" style="background:rgba(0,0,0,.22);color:${c.fg}">${running ? t('routine.pause') : t('routine.play')}</button>
      </section>
      <button type="button" id="rt-done" class="btn mt">${t('routine.doneNext')}</button>
      <button type="button" id="rt-skip" class="btn ghost mt-s">${t('routine.skip')}</button>
    `, s => {
      const syncBtn = () => { const b = $('#rt-toggle', s); if (b) b.textContent = running ? t('routine.pause') : t('routine.play'); };
      const tick = () => {
        activeTimer = setInterval(() => {
          secs = Math.max(0, secs - 1);
          const cl = $('#rt-clock', s); if (!cl) return stopTimer();
          cl.textContent = fmtMMSS(secs);
          if (secs === 0) { running = false; stopTimer(); syncBtn(); }
        }, 1000);
      };
      $('#rt-toggle', s).addEventListener('click', () => {
        running = !running;
        if (running) { if (secs === 0) secs = 120; tick(); } else stopTimer();
        syncBtn();
      });
      $$('[data-rt-min]', s).forEach(b => b.addEventListener('click', () => {
        running = false; stopTimer(); secs = parseInt(b.dataset.rtMin, 10) * 60;
        $('#rt-clock', s).textContent = fmtMMSS(secs); syncBtn();
      }));
      $('#rt-done', s).addEventListener('click', () => {
        running = false; stopTimer();
        openProofSheet(h.id, effectiveTarget(h, k), () => {
          idx++; secs = low ? 120 : 300; render(); draw();
        });
      });
      $('#rt-skip', s).addEventListener('click', () => { idx++; running = false; secs = low ? 120 : 300; draw(); });
    });
  };
  sheetMode();
  draw();
}

/* ================= Sheet: Kho thử thách 7 / 21 / 30 ngày ================= */
function challengePacks() {
  const en = getLang() === 'en';
  return [
    {
      id: 'morning7', days: 7, cat: 'health',
      title: en ? '7-Day Morning Reset' : '7 ngày Sáng khỏe & Tỉnh táo',
      desc: en ? 'Wake up with water, 5-min stretch, and zero phone for the first 30 min.' : 'Uống nước ngay khi dậy, vận động 5 phút và không cầm điện thoại 30 phút đầu.',
      habits: [
        { name: en ? 'Drink water upon waking' : 'Uống 1 cốc nước khi thức dậy', minVersion: en ? 'Take 3 sips' : 'Uống 3 ngụm nước', kind: 'good', cat: 'health', tags: [en ? 'Morning' : 'Buổi sáng'] },
        { name: en ? 'Stretch 5 minutes' : 'Giãn cơ 5 phút', minVersion: en ? 'Stretch 1 minute' : 'Giãn cơ 1 phút', kind: 'good', cat: 'health', tags: [en ? 'Morning' : 'Buổi sáng', en ? '2-min' : '2 phút'] },
        { name: en ? 'No phone for first 30 min' : 'Không cầm điện thoại 30 phút đầu', minVersion: en ? 'No phone for 10 min' : 'Không cầm điện thoại 10 phút đầu', kind: 'bad', cat: 'mind', tags: [en ? 'Morning' : 'Buổi sáng', en ? 'Priority' : 'Quan trọng'] },
      ],
    },
    {
      id: 'detox21', days: 21, cat: 'mind',
      title: en ? '21-Day Late-Night Phone Detox' : '21 ngày Cai điện thoại khuya',
      desc: en ? 'Reclaim deep sleep by cutting late scrolling and winding down calmly.' : 'Lấy lại giấc ngủ sâu bằng cách bỏ lướt MXH khuya và thư giãn 5 phút trước khi ngủ.',
      habits: [
        { name: en ? 'No phone after 10:30 PM' : 'Không dùng điện thoại sau 22h30', minVersion: en ? 'Phone across the room' : 'Để điện thoại xa giường', kind: 'bad', cat: 'mind', tags: [en ? 'Evening' : 'Buổi tối', en ? 'Priority' : 'Quan trọng'] },
        { name: en ? 'Deep breathing 3 minutes' : 'Thở sâu 3 phút trước khi ngủ', minVersion: en ? '5 slow breaths' : '5 nhịp thở chậm', kind: 'good', cat: 'mind', tags: [en ? 'Evening' : 'Buổi tối', en ? '2-min' : '2 phút'] },
      ],
    },
    {
      id: 'read30', days: 30, cat: 'study',
      title: en ? '30-Day Deep Reading' : '30 ngày Đọc sách mỗi ngày',
      desc: en ? 'Build a lifelong learning habit with 10 pages a day and 1-line takeaways.' : 'Xây thói quen tự học bền bỉ với 10 trang mỗi ngày.',
      habits: [
        { name: en ? 'Read 10 pages' : 'Đọc 10 trang sách', minVersion: en ? 'Read 1 page' : 'Đọc 1 trang sách', kind: 'good', cat: 'study', tags: [en ? 'Evening' : 'Buổi tối'] },
      ],
    },
    {
      id: 'money21', days: 21, cat: 'finance',
      title: en ? '21-Day Money Clarity' : '21 ngày Kỷ luật tài chính',
      desc: en ? 'Track daily spending and skip impulse purchases for 3 weeks.' : 'Ghi chi tiêu cuối ngày và tránh mua sắm bốc đồng trong 3 tuần.',
      habits: [
        { name: en ? 'Log daily expenses' : 'Ghi chi tiêu cuối ngày', minVersion: en ? 'Check balance' : 'Xem nhanh số dư', kind: 'good', cat: 'finance', tags: [en ? 'Evening' : 'Buổi tối', en ? '2-min' : '2 phút'] },
        { name: en ? 'No impulse buying' : 'Không mua sắm bốc đồng', minVersion: en ? 'Wait 24h before buying' : 'Chờ 24h trước khi mua', kind: 'bad', cat: 'finance', tags: [en ? 'Priority' : 'Quan trọng'] },
      ],
    },
  ];
}

function openChallenges() {
  const packs = challengePacks();
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${t('chal.title')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    <div class="sm muted mt-s">${t('chal.sub')}</div>
    <div class="mt" style="display:flex;flex-direction:column;gap:12px">
      ${packs.map(p => {
        const c = CATS[p.cat] || CATS.health;
        return `<article class="card" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}">
          <span class="tag">${p.days} ${t('dash.days')} · ${catLabel(p.cat)}</span>
          <div class="h3 mt-s" style="font-size:22px">${esc(p.title)}</div>
          <div class="sm op8 mt-xs">${esc(p.desc)}</div>
          <button class="btn sm mt" style="background:rgba(0,0,0,.25);color:${c.fg}" data-act="apply-challenge" data-id="${p.id}">${t('chal.apply')}</button>
        </article>`;
      }).join('')}
    </div>
  `);
}

function applyChallenge(packId) {
  const pack = challengePacks().find(p => p.id === packId); if (!pack) return;
  const now = today(), created = dkey(now), habitIds = [];
  for (const h of pack.habits) {
    const existing = state.habits.find(x => !x.archived && x.name.toLowerCase() === h.name.toLowerCase());
    if (existing) habitIds.push(existing.id);
    else {
      const id = uid();
      state.habits.push({ id, created, archived: false, days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', time: '', ...h });
      habitIds.push(id);
    }
  }
  state.goals.push({
    id: uid(), title: pack.title, why: pack.desc, cat: pack.cat, type: 'number',
    start: 0, current: 0, target: pack.days, unit: t('dash.days'),
    deadline: dkey(addDays(now, pack.days)), created, habitIds, milestones: [],
    history: [{ d: created, v: 0 }],
  });
  save(); closeSheet(); tab = 'today'; render();
  toast(t('chal.added', { title: pack.title }));
}

/* ================= Sheet: Review Tuần 3 bước (60 giây) ================= */
function openWeeklyReview(step = 1) {
  const rep = A.weeklyReport(); if (!rep) return;
  const curP = A.lifePillars(14, 0), sortedP = [...A.PILLAR_KEYS].sort((a, b) => curP[b] - curP[a]);
  const topIns = A.insights().find(x => x.kind !== 'daily') || A.insights()[0];
  const weakH = rep.worst ? rep.worst.h : null;

  let body = '';
  if (step === 1) {
    body = `
      <div class="h2 mt-s">${t('rev.c1Title')}</div>
      <section class="card colored mt center" style="background:var(--yellow)">
        <span class="tag">Momentum Score</span>
        <div class="big mt-s" style="font-size:56px">${A.momentumScore()}</div>
        <div class="b mt-xs">${pct(rep.r)} · ${t('insight.checkinsTag', { n: rep.checkins })}</div>
      </section>
      <div class="grid2 mt">
        <div class="card white"><div class="xs muted">${t('radar.strong', { cat: '' }).replace(':', '')}</div><div class="h3 mt-xs">${catLabel(sortedP[0])}</div><div class="xs muted">${curP[sortedP[0]]}%</div></div>
        <div class="card white"><div class="xs muted">${t('radar.weak', { cat: '' }).replace(':', '')}</div><div class="h3 mt-xs">${catLabel(sortedP[sortedP.length - 1])}</div><div class="xs muted">${curP[sortedP[sortedP.length - 1]]}%</div></div>
      </div>
      <button class="btn mt-l" data-act="review-step" data-v="2">${t('rev.next')}</button>`;
  } else if (step === 2) {
    body = `
      <div class="h2 mt-s">${t('rev.c2Title')}</div>
      <section class="card mt" style="background:var(--violet);color:#fff">
        <span class="tag">${t(`insight.tag.${topIns.kind}`)}</span>
        <div class="h3 mt-s" style="font-size:24px">${esc(topIns.title)}</div>
        <div class="sm op8 mt-s" style="line-height:1.5">${esc(topIns.body)}</div>
      </section>
      <div class="card white mt sm">${esc(rep.tip)}</div>
      <button class="btn mt-l" data-act="review-step" data-v="3">${t('rev.next')}</button>`;
  } else {
    body = `
      <div class="h2 mt-s">${t('rev.c3Title')}</div>
      <div class="mt" style="display:flex;flex-direction:column;gap:10px">
        ${weakH ? `<button class="check-row" data-act="rev-shrink" data-id="${weakH.id}"><span class="grow b">${t('rev.actShrink', { name: esc(weakH.name) })}</span>›</button>
        <button class="check-row" data-act="rev-morning" data-id="${weakH.id}"><span class="grow b">${t('rev.actMorning', { name: esc(weakH.name) })}</span>›</button>` : ''}
        <button class="check-row" data-act="open-challenges"><span class="grow b">${t('chal.btn')}</span>›</button>
        <button class="btn mt-s" data-act="close-sheet">${t('rev.actKeep')}</button>
      </div>`;
  }
  sheetMode();
  openSheet(`
    <div class="step-dots">${[1, 2, 3].map(n => `<i class="${n <= step ? 'on' : ''}"></i>`).join('')}</div>
    <div class="sheet-head"><span class="eyebrow muted">${t('rev.step', { n: step })}</span><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    ${body}
  `);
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
  const c = colorsOf(h), now = today(), k = dkey(now), cnt = getCount(id, k), tgt = effectiveTarget(h, k);
  const wd = A.weekdayStats(h, 56);
  const goals = state.goals.filter(g => (g.habitIds || []).includes(id));
  const sched = A.isScheduled(h, now);
  const freezes = A.freezesAvailable();
  const canFreeze = A.brokeYesterday(h) && freezes > 0;
  const curReason = state.missReasons && state.missReasons[k] && state.missReasons[k][id];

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
      ${h.minVersion ? `<div class="xs op8 mt-xs">${t('energy.minPrefix')}${esc(h.minVersion)}</div>` : ''}
      ${(h.tags || []).length ? `<div class="htags">${h.tags.map(tg => `<span class="htag ${c.fg === '#151515' ? 'dark' : ''}">#${esc(tg)}</span>`).join('')}</div>` : ''}
      <div class="grid2 mt">
        <div><div class="big">${A.currentStreak(h)}</div><div class="xs op8">${t('hdetail.cur')}</div></div>
        <div><div class="big">${A.longestStreak(h)}</div><div class="xs op8">${t('hdetail.best')}</div></div>
        <div><div class="big">${pct(A.habitRate(h, 30))}</div><div class="xs op8">${t('hdetail.d30')}</div></div>
        <div><div class="big">${A.totalDone(h)}</div><div class="xs op8">${t(h.kind === 'bad' ? 'hdetail.totalBad' : 'hdetail.totalGood')}</div></div>
      </div>
    </section>

    ${canFreeze ? `<button class="btn mt" style="background:var(--violet);color:#fff" data-act="use-freeze" data-id="${id}">${t('freeze.useBtn', { n: freezes })}</button>` : ''}

    <div class="section-title">${t('hdetail.today')} ${sched ? '' : t('hdetail.notSched')}</div>
    ${todayCtl}

    ${sched && cnt < tgt ? `<div class="section-title">${t('miss.sec')}</div>
      <div class="chips wrap">${MISS_KEYS.map(r => `<button class="chip ${curReason === r ? 'on' : ''}" data-act="miss-reason" data-id="${id}" data-v="${r}">${t(`miss.${r}`)}</button>`).join('')}</div>` : ''}

    <div class="section-title">${t('hdetail.histTitle')}</div>
    <section class="card" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}">${heatmap(h, false)}</section>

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
  const h = id ? findHabit(id) : { name: '', minVersion: '', kind: 'good', cat: 'health', tags: [], days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', time: '' };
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
      <div class="field"><label for="hf-min">${t('hform.minVer')}</label>
        <input id="hf-min" class="input" name="minVersion" maxlength="60" placeholder="${esc(t('hform.minPh'))}" value="${esc(h.minVersion || '')}"></div>
      <div class="field"><label>${t('hform.cat')}</label>
        <div class="chips wrap" data-group="cat">${Object.entries(CATS).map(([k]) => `<button type="button" class="chip ${h.cat === k ? 'on' : ''}" data-v="${k}">${catLabel(k)}</button>`).join('')}</div></div>
      <div class="field"><label>${t('hform.tags')}</label>
        <div class="chips wrap" id="tag-chips" data-multi="tags">${existingTags.map(tg => `<button type="button" class="chip ${selectedTags.has(tg) ? 'on' : ''}" data-v="${esc(tg)}">#${esc(tg)}</button>`).join('')}</div>
        <div class="row gap-s mt-s"><input id="custom-tag" class="input" maxlength="20" placeholder="${esc(t('hform.tagsPh'))}"><button type="button" id="add-tag-btn" class="icon-btn solid" aria-label="${esc(t('hform.tagAdd'))}">+</button></div></div>
      <div class="field"><label>${t('hform.repeat')}</label>
        <div class="chips wrap" data-group="wquota">
          <button type="button" class="chip ${!(h.weeklyTarget > 0) ? 'on' : ''}" data-v="0">${en ? 'Specific days' : 'Theo thứ'}</button>
          ${[2, 3, 4, 5, 6].map(n => `<button type="button" class="chip ${h.weeklyTarget === n ? 'on' : ''}" data-v="${n}">${en ? `${n}x/wk` : `${n} lần/tuần`}</button>`).join('')}
        </div>
        <div id="days-picker" style="${h.weeklyTarget > 0 ? 'display:none' : ''}">
          <div class="chips mt-s" data-multi="days" style="justify-content:space-between">${WEEK_ORDER.map(d => `<button type="button" class="chip day ${h.days.includes(d) ? 'on' : ''}" data-v="${d}">${dowShort(d)}</button>`).join('')}</div>
          <div class="row gap mt-s sm"><button type="button" class="link" data-preset="0,1,2,3,4,5,6">${t('freq.everyday')}</button><button type="button" class="link" data-preset="1,2,3,4,5">${t('freq.weekdays')}</button><button type="button" class="link" data-preset="0,6">${t('freq.weekends')}</button></div>
        </div></div>
      <div class="field" id="target-field"><label>${t('hform.target')}</label>
        <div class="row gap-s"><input class="input" name="target" type="number" min="1" max="9999" inputmode="numeric" value="${h.target || 1}" style="flex:1">
        <input class="input" name="unit" maxlength="12" placeholder="${esc(t('hform.unitPh'))}" value="${esc(h.unit || '')}" style="flex:2"></div>
        <div class="xs muted mt-xs" style="margin-left:4px">${t('hform.targetHint')}</div></div>
      <div class="field"><label for="hf-time">${t('hform.time')}</label><input id="hf-time" class="input" type="time" name="time" value="${esc(h.time || '')}"></div>
      <div class="field">
        <label class="row gap-s" style="cursor:pointer;text-transform:none;letter-spacing:0;font-size:14px;color:var(--ink);font-weight:600;min-height:44px">
          <input type="checkbox" name="requirePhoto" ${h.requirePhoto ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--ink);flex-shrink:0">
          <span>${en ? 'Require Locket proof photo on check-in' : 'Yêu cầu chụp ảnh minh chứng kiểu Locket khi chấm'}</span>
        </label>
      </div>
      <button class="btn mt-l" type="submit">${t(isNew ? 'hform.submitNew' : 'hform.submitSave')}</button>
    </form>`, s => {
    wireChoices(s);
    const form = $('#hf', s);
    $('[data-group="wquota"]', s).addEventListener('change', () => {
      const wq = parseInt(choice(s, 'wquota') || '0', 10);
      $('#days-picker', s).style.display = wq > 0 ? 'none' : '';
    });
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
      const weeklyTarget = parseInt(choice(s, 'wquota') || '0', 10) || 0;
      const days = weeklyTarget > 0 ? [0, 1, 2, 3, 4, 5, 6] : multi(s, 'days').map(Number);
      if (!name) return toast(t('toast.needName'));
      if (!days.length) return toast(t('toast.needDay'));
      const kind = choice(s, 'kind') || 'good';
      const tags = multi(s, 'tags');
      const data = {
        name, minVersion: form.minVersion.value.trim(), kind, cat: choice(s, 'cat') || 'health', tags, days, weeklyTarget,
        requirePhoto: !!(form.requirePhoto && form.requirePhoto.checked),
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
    <section class="card" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg}">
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
  burst();
  const st = A.currentStreak(h);
  const now = today();
  const sched = A.activeHabits().filter(x => A.isScheduled(x, now));
  if ([7, 14, 21, 30, 50, 66, 100, 200, 365].includes(st)) return toast(t('toast.milestone', { n: st, name: h.name }));
  if (sched.length > 1 && sched.every(x => getCount(x.id, dkey(now)) >= effectiveTarget(x, dkey(now)))) return toast(t('toast.allDone'));
  const keys = ['toast.c1', 'toast.c2', 'toast.c3', 'toast.c4'];
  toast(t(keys[Math.floor(Math.random() * keys.length)], { n: st }));
}

function setToday(id, v) {
  const h = findHabit(id), k = dkey(), tgt = effectiveTarget(h, k), fullTgt = h.target || 1, before = getCount(id, k);
  // Nếu ở chế độ Pin yếu và hoàn thành bản rút gọn, lưu đủ fullTgt để streak luôn tính đúng!
  const stored = (isLowEnergy(k) && v >= tgt) ? fullTgt : Math.max(0, v);
  setCount(id, k, stored);
  if (before < tgt && v >= tgt) celebrate(h);
}

async function exportData() {
  state.profile.lastBackupAt = dkey();
  save();
  let photos = [];
  try { photos = await P.getAllPhotos(getActiveUserId()); } catch {}
  const payload = { ...state, _photos: photos, _exportedAt: new Date().toISOString(), _appVersion: '3.2.0' };
  const json = JSON.stringify(payload, null, 2);
  const name = `momentum-backup-${dkey()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Momentum backup' }); toast(t('backup.exported', { h: state.habits.length, g: state.goals.length, p: photos.length })); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(t('backup.exported', { h: state.habits.length, g: state.goals.length, p: photos.length }));
}

function openChangelog() {
  const en = getLang() === 'en';
  const items = en ? [
    ['v3.2', 'Optional Locket proof photos per habit + Skip button, automatic orphan photo cleanup with Undo restore, >=44px touch targets, bottom snackbar toast, optional onboarding PIN & clean 0-data Dashboard.'],
    ['v3.1', 'Flexible N-times/week habits, 30-day Mood & Energy impact card, 14-day backup reminder, soft block shadows & Changelog.'],
    ['v3.0', 'Full photo backup + schema validation, SHA-256 PIN lock with 30s lockout, .ics Calendar reminders, Auto system theme, Undo toast & unit tests.'],
    ['v2.8', '3D flip flashcards for Advice & Daily Quote, improved 15-week heatmap visibility & Dark Mode contrast.'],
    ['v2.7', 'Swipeable habit cards, drag-to-dismiss bottom sheets, tap-to-reveal peek drawers & confetti bursts.'],
    ['v2.5', '4-step onboarding (Account + PIN → Body & Lifestyle metrics → Diagnosis → Setup) & 15 deep roadmaps across 5 domains.'],
  ] : [
    ['v3.2', 'Ảnh minh chứng Locket tùy chọn theo từng thói quen + nút Bỏ qua chấm luôn, tự xóa ảnh mồ côi khi bỏ chấm (khôi phục khi bấm Hoàn tác), vùng chạm chuẩn >=44px, thông báo Toast ở cạnh dưới, PIN tùy chọn khi khởi tạo & Dashboard trạng thái trống gọn gàng.'],
    ['v3.1', 'Thói quen linh hoạt N lần/tuần, biểu đồ tương quan Tâm trạng & Trạng thái (30 ngày), nhắc sao lưu mỗi 14 ngày, đổ bóng nhẹ giữa các khối & Nhật ký phiên bản.'],
    ['v3.0', 'Sao lưu kèm ảnh Locket + kiểm tra hợp lệ khi Import, hash mã PIN SHA-256 + chống nhập sai, xuất lịch nhắc .ics, giao diện theo hệ thống, Hoàn tác (Undo) & unit test.'],
    ['v2.8', 'Flashcard lật 3D cho Lời khuyên & Trích dẫn, cải thiện lưới lịch sử 15 tuần & tương phản Dark Mode.'],
    ['v2.7', 'Kéo thẻ thói quen, kéo xuống đóng bảng, ấn bung mở thẻ & hiệu ứng bắn hạt ăn mừng.'],
    ['v2.5', 'Luồng khởi tạo 4 bước (Tạo tài khoản & PIN → Nhân trắc học → Chẩn đoán & Đề xuất → Thiết lập) cùng 15 lộ trình chuyên sâu thuộc 5 lĩnh vực.'],
  ];
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${en ? 'What’s New' : 'Nhật ký phiên bản'}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    <div class="mt" style="display:flex;flex-direction:column;gap:10px">
      ${items.map(([ver, desc]) => `<div class="card white"><span class="tag">${ver}</span><div class="sm mt-s" style="line-height:1.5">${esc(desc)}</div></div>`).join('')}
    </div>
  `);
}

function exportRemindersICS() {
  const timed = A.activeHabits().filter(h => h.time && /^\d{2}:\d{2}$/.test(h.time));
  if (!timed.length) return toast(t('me.icsEmpty'));
  const icsDays = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const now = today();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Momentum//Habits v3.0//VI', 'CALSCALE:GREGORIAN'];
  for (const h of timed) {
    const [hh, mm] = h.time.split(':');
    const byday = (h.days && h.days.length && h.days.length < 7) ? `;BYDAY=${h.days.map(d => icsDays[d]).join(',')}` : '';
    const sum = h.name.replace(/[,;\\]/g, ' ');
    const desc = (h.minVersion ? `${t('energy.minPrefix')}${h.minVersion}` : 'Momentum').replace(/[,;\\]/g, ' ');
    lines.push(
      'BEGIN:VEVENT',
      `UID:momentum-${h.id}@local`,
      `DTSTART:${stamp}T${hh}${mm}00`,
      `DTEND:${stamp}T${hh}${String(Math.min(59, Number(mm) + 15)).padStart(2, '0')}00`,
      `RRULE:FREQ=WEEKLY${byday}`,
      `SUMMARY:Momentum: ${sum}`,
      `DESCRIPTION:${desc}`,
      'BEGIN:VALARM', 'TRIGGER:-PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${sum}`, 'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'momentum-reminders.ics'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(t('me.icsDone'));
}

$('#import-file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const raw = JSON.parse(await f.text());
    const res = validateAndMigrateBackup(raw);
    if (!res.ok) throw new Error('invalid');
    if (!confirm(t('backup.confirmImport', { h: res.state.habits.length, g: res.state.goals.length, p: res.photos.length }))) return;
    replaceState(res.state);
    if (res.photos.length) {
      const uidCur = getActiveUserId();
      try {
        await P.clearAllPhotos(uidCur);
        for (const p of res.photos) await P.savePhoto({ ...p, userId: uidCur });
      } catch {}
    }
    loadPhotos();
    toast(t('toast.imported'));
  } catch { toast(t('toast.invalidFile')); }
});

const actions = {
  'tab': el => { tab = el.dataset.tab; closeSheet(); render(); window.scrollTo(0, 0); },
  'close-sheet': () => closeSheet(),
  'set-lang': el => { setLang(el.dataset.v); render(); toast(t(el.dataset.v === 'en' ? 'toast.langEn' : 'toast.langVi')); },
  'toggle-lang': () => { const next = getLang() === 'en' ? 'vi' : 'en'; setLang(next); render(); toast(t(next === 'en' ? 'toast.langEn' : 'toast.langVi')); },
  'set-theme': el => {
    setTheme(el.dataset.v); render();
    const k = el.dataset.v === 'dark' ? 'toast.themeDark' : (el.dataset.v === 'auto' ? 'toast.themeAuto' : 'toast.themeLight');
    toast(t(k));
  },
  'export-ics': () => exportRemindersICS(),
  'open-changelog': () => openChangelog(),
  'reload-app': () => window.location.reload(),
  'dismiss-pwa': () => { pwaBannerDismissed = true; render(); },
  'pwa-install': async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt = null;
      pwaBannerDismissed = true;
      render();
    } else {
      tab = 'me'; render();
      const btn = $('[data-act="toggle-reveal"]');
      if (btn) { btn.click(); btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
  },
  'set-energy': el => { state.energy ||= {}; state.energy[dkey()] = el.dataset.v; save(); render(); },
  'open-sos': el => openSOS(el.dataset.id),
  'sos-win': () => { state.sosWins = (state.sosWins || 0) + 1; save(); closeSheet(); render(); burst(); toast(t('sos.toast')); },
  'peek-habit': el => {
    const card = el.closest('.swipe-fg');
    if (card && card.dataset.justSwiped === '1') return;
    const id = el.dataset.id;
    const willOpen = peekHabitId !== id;
    peekHabitId = willOpen ? id : null;
    $$('.swipe-fg').forEach(c => {
      const open = c === card && willOpen;
      c.classList.toggle('is-open', open);
      c.querySelector('.reveal')?.classList.toggle('open', open);
    });
  },
  'toggle-reveal': el => {
    const rev = el.nextElementSibling;
    if (!rev || !rev.classList.contains('reveal')) return;
    const open = !rev.classList.contains('open');
    rev.classList.toggle('open', open);
    el.classList.toggle('open', open);
  },
  'flip-card': el => { el.classList.toggle('flipped'); },
  'start-routine': () => openRoutine(),
  'open-challenges': () => openChallenges(),
  'apply-challenge': el => applyChallenge(el.dataset.id),
  'open-review': () => openWeeklyReview(1),
  'review-step': el => openWeeklyReview(parseInt(el.dataset.v, 10)),
  'rev-shrink': el => {
    const h = findHabit(el.dataset.id); if (!h) return;
    if ((h.target || 1) > 1) h.target = Math.max(1, Math.ceil(h.target / 2));
    else h.minVersion = h.minVersion || t('energy.defaultMin');
    save(); closeSheet(); render(); toast(t('rev.applied'));
  },
  'rev-morning': el => {
    const h = findHabit(el.dataset.id); if (!h) return;
    h.time = '07:00'; save(); closeSheet(); render(); toast(t('rev.applied'));
  },
  'use-freeze': el => {
    const yKey = dkey(addDays(today(), -1));
    freezeDay(el.dataset.id, yKey);
    refresh(); toast(t('freeze.used'));
  },
  'miss-reason': el => {
    const k = dkey(), id = el.dataset.id, v = el.dataset.v;
    const cur = state.missReasons && state.missReasons[k] && state.missReasons[k][id];
    setMissReason(id, k, cur === v ? null : v);
    refresh();
    if (cur !== v) toast(t('miss.saved'));
  },
  'save-journal': () => {
    const inp = $('#journal-input'); if (!inp) return;
    const val = inp.value.trim(), k = dkey();
    state.journals ||= {};
    if (val) { state.journals[k] = val; save(); render(); toast(t('toast.journalSaved')); }
    else { delete state.journals[k]; save(); render(); toast(t('toast.journalCleared')); }
  },
  'open-journals': () => openJournals(),
  'open-roadmaps': () => openRoadmapsSheet(null, null),
  'rm-domain': el => openRoadmapsSheet(el.dataset.id, null),
  'rm-pick': el => openRoadmapsSheet(el.dataset.dom, el.dataset.id),
  'rm-apply': el => applyRoadmap(el.dataset.dom, el.dataset.id),
  'redo-diagnostic': () => { closeSheet(); openOnboarding({ mode: 'redo' }); },
  'start-new-account': () => { closeSheet(); openOnboarding({ mode: 'new' }); },
  'lazy-rescue': () => openLazyRescue(),
  'toggle-onecard': () => { oneCardMode = !oneCardMode; render(); },
  'open-users': () => openUsersSheet(),
  'switch-user': el => {
    const target = getUsers().find(u => u.id === el.dataset.id);
    if (!target || target.id === getActiveUserId()) return;
    if (userHasPin(target)) {
      closeSheet();
      openPinLockScreen({ targetUserId: target.id });
      return;
    }
    switchUser(target.id);
    dashHabit = null; todayTag = '';
    closeSheet();
    loadPhotos();
    toast(t('user.switched', { name: target.name }));
  },
  'del-user': el => {
    const target = getUsers().find(u => u.id === el.dataset.id);
    if (!target || getUsers().length <= 1) return;
    if (!confirm(t('user.confirmDel', { name: target.name }))) return;
    const delId = target.id;
    deleteUser(delId);
    P.clearAllPhotos(delId).catch(() => {});
    dashHabit = null; todayTag = '';
    openUsersSheet();
    loadPhotos();
    toast(t('user.deleted', { name: target.name }));
  },
  'open-recap': el => openRecap(el.dataset.wk || P.weekId(today()), parseInt(el.dataset.idx || '0', 10)),
  'filter-tag': el => { todayTag = el.dataset.v || ''; render(); },
  'add-habit': () => habitForm(null),
  'edit-habit': el => habitForm(el.dataset.id),
  'open-habit': el => openHabit(el.dataset.id),
  'snap-photo': el => {
    const h = findHabit(el.dataset.id); if (!h) return;
    openProofSheet(h.id, effectiveTarget(h, dkey()));
  },
  'check': el => {
    const h = findHabit(el.dataset.id), k = dkey(), cnt = getCount(h.id, k), tgt = effectiveTarget(h, k);
    if (tgt > 12) return openHabit(h.id);
    if (cnt >= tgt) {
      const prev = cnt;
      const removed = cachedPhotos.filter(p => p.dayKey === k && p.habitId === h.id);
      if (removed.length) {
        const ids = new Set(removed.map(p => p.id));
        cachedPhotos = cachedPhotos.filter(p => !ids.has(p.id));
        removed.forEach(p => P.deletePhoto(p.id).catch(() => {}));
      }
      setToday(h.id, 0);
      render();
      toast(h.name, () => {
        setCount(h.id, k, prev);
        if (removed.length) {
          removed.forEach(p => { P.savePhoto(p).catch(() => {}); cachedPhotos.unshift(p); });
        }
        render();
      });
      return;
    }
    if (cnt + 1 >= tgt && h.requirePhoto) return openProofSheet(h.id, tgt);
    setToday(h.id, cnt + 1); render();
  },
  'set-today': el => {
    const h = findHabit(el.dataset.id), k = dkey(), v = parseInt(el.dataset.v, 10), tgt = effectiveTarget(h, k);
    if (getCount(h.id, k) < tgt && v >= tgt && h.requirePhoto) return openProofSheet(h.id, v);
    if (getCount(h.id, k) >= tgt && v < tgt) {
      const removed = cachedPhotos.filter(p => p.dayKey === k && p.habitId === h.id);
      if (removed.length) {
        const ids = new Set(removed.map(p => p.id));
        cachedPhotos = cachedPhotos.filter(p => !ids.has(p.id));
        removed.forEach(p => P.deletePhoto(p.id).catch(() => {}));
      }
    }
    setToday(h.id, v); refresh();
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
    resetState(); setLang(lang); setTheme(theme);
    P.clearAllPhotos(getActiveUserId()).then(() => { cachedPhotos = []; render(); }).catch(() => render());
    toast(t('toast.reset'));
  },
};

/* ================= Sheet: Lĩnh vực (Domain) -> Mục tiêu -> Lộ trình mẫu (v2.3) ================= */
function openRoadmapsSheet(domainId = null, roadmapId = null) {
  const domains = getDomains();
  sheetMode();

  // Bước 1: Chọn lĩnh vực (Domain)
  if (!domainId) {
    openSheet(`
      <div class="step-dots"><i class="on"></i><i></i><i></i></div>
      <div class="sheet-head"><h2 class="h2">${t('rm.step1Title')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
      <div class="sm muted mt-s">${t('rm.step1Sub')}</div>
      <div class="mt" style="display:flex;flex-direction:column;gap:12px">
        ${domains.map(d => {
          const c = CATS[d.id] || CATS.health;
          return `<article class="card" ${c.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${c.bg};color:${c.fg};cursor:pointer" data-act="rm-domain" data-id="${d.id}">
            <div class="row between start"><span class="tag ${c.bg === '#151515' ? 'light' : ''}">${t('rm.count', { n: d.roadmaps.length })}</span><span class="arrow">↗</span></div>
            <div class="h3 mt-s" style="font-size:22px">${esc(d.title)}</div>
            <div class="sm op8 mt-xs">${esc(d.sub)}</div>
          </article>`;
        }).join('')}
      </div>
    `);
    return;
  }

  const dom = domains.find(d => d.id === domainId);
  if (!dom) return openRoadmapsSheet(null, null);
  const dc = CATS[dom.id] || CATS.health;

  // Bước 2: Chọn mục tiêu cụ thể trong lĩnh vực
  if (!roadmapId) {
    openSheet(`
      <div class="step-dots"><i class="on"></i><i class="on"></i><i></i></div>
      <div class="sheet-head">
        <button class="link sm" data-act="open-roadmaps">${t('rm.back')}</button>
        <button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button>
      </div>
      <div class="h2 mt-s">${esc(dom.title)}</div>
      <div class="sm muted mt-xs">${t('rm.step2Sub')}</div>
      <div class="mt" style="display:flex;flex-direction:column;gap:12px">
        ${dom.roadmaps.map((r, i) => `
          <article class="card white" style="border:1.5px solid var(--line);cursor:pointer" data-act="rm-pick" data-dom="${dom.id}" data-id="${r.id}">
            <div class="row between start gap-s">
              <span class="tag" style="background:${dc.bg};color:${dc.fg}">${esc(r.level || `${catLabel(dom.id)} · ${i + 1}`)}</span>
              <span class="xs muted b">${t('rm.meta', { days: r.days, ms: r.milestones.length, hs: r.habits.length })}</span>
            </div>
            <div class="h3 mt-s">${esc(r.title)}</div>
            <div class="sm muted mt-xs">${esc(r.why)}</div>
          </article>`).join('')}
      </div>
    `);
    return;
  }

  // Bước 3: Xem trước & Áp dụng lộ trình mẫu chuyên sâu
  const rm = dom.roadmaps.find(r => r.id === roadmapId);
  if (!rm) return openRoadmapsSheet(domainId, null);
  openSheet(`
    <div class="step-dots"><i class="on"></i><i class="on"></i><i class="on"></i></div>
    <div class="sheet-head">
      <button class="link sm" data-act="rm-domain" data-id="${dom.id}">${t('rm.back')}</button>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button>
    </div>
    <section class="card mt-s" ${dc.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${dc.bg};color:${dc.fg}">
      <span class="tag ${dc.bg === '#151515' ? 'light' : ''}">${esc(dom.title)} · ${esc(rm.level || `${rm.days} ${t('dash.days')}`)}</span>
      <div class="h2 mt-s">${esc(rm.title)}</div>
      <div class="sm op8 mt-xs">“${esc(rm.why)}”</div>
    </section>

    ${rm.principle ? `<div class="section-title">${t('rm.principleSec')}</div>
    <div class="why"><div class="sm" style="line-height:1.5">${esc(rm.principle)}</div></div>` : ''}

    ${rm.pitfall ? `<div class="section-title">${t('rm.pitfallSec')}</div>
    <div class="why" style="border-left-color:var(--coral)"><div class="sm" style="line-height:1.5">${esc(rm.pitfall)}</div></div>` : ''}

    <div class="section-title">${t('rm.msSec')}</div>
    <div class="card white">
      ${rm.milestones.map((m, i) => `<div class="hrow"><span class="tag" style="min-width:26px;text-align:center">${i + 1}</span><div class="grow sm b" style="line-height:1.4">${esc(m)}</div></div>`).join('')}
    </div>

    <div class="section-title">${t('rm.habitsSec')}</div>
    <div class="card white">
      ${rm.habits.map(h => {
        const hc = colorsOf(h);
        const freq = daysText(h.days || [0, 1, 2, 3, 4, 5, 6]);
        return `<div class="hrow">
          <span class="swatch" style="background:${hc.bg}"></span>
          <div class="grow">
            <div class="sm b">${esc(h.name)}</div>
            <div class="xs muted mt-xs">${h.kind === 'bad' ? t('habit.badLabel') : t('hform.good')} · ${freq}${h.time ? ' · ' + h.time : ''}</div>
            ${h.minVersion ? `<div class="xs muted mt-xs">${t('energy.minPrefix')}${esc(h.minVersion)}</div>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>

    <button class="btn mt-l" data-act="rm-apply" data-dom="${dom.id}" data-id="${rm.id}">${t('rm.apply')}</button>
  `);
}

function applyRoadmap(domainId, roadmapId) {
  const dom = getDomains().find(d => d.id === domainId);
  const rm = dom && dom.roadmaps.find(r => r.id === roadmapId);
  if (!rm) return;
  const now = today(), created = dkey(now), habitIds = [];
  for (const h of rm.habits) {
    const existing = state.habits.find(x => !x.archived && x.name.toLowerCase() === h.name.toLowerCase());
    if (existing) habitIds.push(existing.id);
    else {
      const id = uid();
      state.habits.push({
        id, created, archived: false, days: h.days ? [...h.days] : [0, 1, 2, 3, 4, 5, 6],
        target: h.target || 1, unit: h.unit || '', time: h.time || '',
        name: h.name, minVersion: h.minVersion || '', kind: h.kind || 'good',
        cat: h.cat || dom.id, tags: h.tags ? [...h.tags] : [],
      });
      habitIds.push(id);
    }
  }
  state.goals.push({
    id: uid(), title: rm.title, why: rm.why, cat: dom.id, type: 'milestones',
    start: 0, current: 0, target: 0, unit: '',
    deadline: dkey(addDays(now, rm.days)), created, habitIds, history: [],
    milestones: rm.milestones.map(title => ({ id: uid(), title, done: false })),
  });
  save(); closeSheet(); tab = 'goals'; render();
  toast(t('rm.applied', { title: rm.title }));
}

/* ================= Sheet: Quản lý nhiều người dùng độc lập (v2.2) ================= */
function openUsersSheet() {
  const users = getUsers();
  const curId = getActiveUserId();
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${t('user.title')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    <div class="sm muted mt-s">${t('user.sub')}</div>
    <div class="mt">
      ${users.map(u => {
        const active = u.id === curId;
        const cnt = getUserHabitCount(u.id);
        return `<div class="check-row" style="${active ? 'border:2px solid var(--ink)' : ''}">
          <button type="button" class="row gap grow" style="text-align:left" data-act="switch-user" data-id="${u.id}">
            <div class="avatar" style="width:38px;height:38px;font-size:15px;background:${esc(u.color || '#6C4CF1')}">${esc((u.name || 'U')[0].toUpperCase())}</div>
            <div class="grow">
              <div class="b sm">${esc(u.name)} ${userHasPin(u) ? `<span class="tag" style="font-size:10px;padding:2px 6px;margin-left:4px">${t('user.pinTag')}</span>` : ''}</div>
              <div class="xs muted">${t('user.habitsCount', { n: cnt })}</div>
            </div>
          </button>
          ${active ? `<span class="tag" style="background:var(--ink);color:var(--bg)">${t('user.active')}</span>`
            : `<button type="button" class="xs b" style="color:var(--coral);padding:6px 8px" data-act="del-user" data-id="${u.id}">${t('user.delBtn')}</button>`}
        </div>`;
      }).join('')}
    </div>
    <div class="section-title">${t('user.addSec')}</div>
    <form id="uf" class="card white" autocomplete="off">
      <div class="field" style="margin-top:0"><label for="uf-name">${t('me.nameLabel')}</label>
        <input id="uf-name" class="input" name="name" required maxlength="30" placeholder="${esc(t('user.namePh'))}"></div>
      <div class="field"><label>${t('user.color')}</label>
        <div class="row gap-s" data-group="ucolor">${AVATAR_COLORS.map((col, i) => `<button type="button" data-v="${col}" class="${i === 0 ? 'on' : ''}" style="width:34px;height:34px;border-radius:50%;background:${col};border:3px solid ${i === 0 ? 'var(--ink)' : 'transparent'}"></button>`).join('')}</div></div>
      <div class="field"><label for="uf-pin">${t('user.pinLabel')}</label>
        <input id="uf-pin" class="input" name="pin" type="password" inputmode="numeric" maxlength="4" placeholder="${esc(t('user.pinPh'))}"></div>
      <button class="btn mt" type="submit">${t('user.addBtn')}</button>
    </form>
    <button type="button" class="btn ghost mt" style="border:1.5px solid var(--line)" data-act="start-new-account">${t('ob.createNewLink')}</button>
  `, s => {
    const colorRow = $('[data-group="ucolor"]', s);
    colorRow.addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      $$('button[data-v]', colorRow).forEach(x => {
        x.classList.toggle('on', x === b);
        x.style.borderColor = x === b ? 'var(--ink)' : 'transparent';
      });
    });
    $('#uf', s).addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target;
      const name = f.name.value.trim(); if (!name) return;
      const col = choice(s, 'ucolor') || AVATAR_COLORS[0];
      const pin = f.pin.value.replace(/\D/g, '').slice(0, 4);
      const u = await createUser(name, col, pin, { onboardingDone: true });
      dashHabit = null; todayTag = '';
      closeSheet();
      loadPhotos();
      toast(t('user.created', { name: u.name }));
    });
  });
}

/* ================= Sheet: Chụp ảnh minh chứng kiểu Locket (tùy chọn) ================= */
function openProofSheet(habitId, targetCount, onComplete = null) {
  const h = findHabit(habitId); if (!h) return;
  const c = colorsOf(h);
  const en = getLang() === 'en';
  let dataUrl = '';
  sheetMode();
  const draw = () => {
    openSheet(`
      <div class="sheet-head">
        <div><div class="eyebrow muted">${t('photo.title')}</div><div class="h3 mt-xs">${esc(h.name)}</div></div>
        <button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button>
      </div>
      <div id="proof-box" class="locket-frame ${dataUrl ? 'has-img' : ''}">
        ${dataUrl
          ? `<img src="${dataUrl}" alt=""><div class="locket-cap"><div class="xs op8">${esc(h.name)} · ${fmtDate(today())}</div></div>`
          : `<div class="center" style="padding:24px"><div class="b">${t('photo.tap')}</div><div class="xs muted mt-xs">${t('photo.tapSub')}</div></div>`}
      </div>
      <input id="proof-cam" type="file" accept="image/*" capture="environment" hidden>
      ${dataUrl ? `
        <div class="field"><input id="proof-cap" class="input" maxlength="80" placeholder="${esc(t('photo.capPh'))}"></div>
        <div class="btn-row mt">
          <button type="button" id="proof-retake" class="btn ghost">${t('photo.retake')}</button>
          <button type="button" id="proof-confirm" class="btn">${t('photo.confirm')}</button>
        </div>` : `
        <button type="button" id="proof-take" class="btn mt">${t('photo.tap')}</button>
        <button type="button" id="proof-skip" class="btn ghost mt-s" style="border:1.5px solid var(--line)">${en ? 'Skip photo, check in now' : 'Bỏ qua, chấm luôn'}</button>`}
    `, s => {
      const cam = $('#proof-cam', s);
      const pick = () => cam && cam.click();
      $('#proof-box', s).addEventListener('click', pick);
      $('#proof-take', s)?.addEventListener('click', pick);
      $('#proof-retake', s)?.addEventListener('click', pick);
      $('#proof-skip', s)?.addEventListener('click', () => {
        setToday(h.id, targetCount);
        if (onComplete) onComplete();
        else { closeSheet(); render(); }
      });
      cam.addEventListener('change', async e => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        try { dataUrl = await P.cropSquareDataUrl(f, 640); draw(); }
        catch { toast(t('photo.err')); }
      });
      $('#proof-confirm', s)?.addEventListener('click', async () => {
        const caption = ($('#proof-cap', s)?.value || '').trim();
        const now = today();
        const photo = {
          id: uid(), userId: getActiveUserId(), weekId: P.weekId(now), dayKey: dkey(now),
          habitId: h.id, habitName: h.name, habitColor: c.bg,
          caption, dataUrl, createdAt: Date.now(),
        };
        try { await P.savePhoto(photo); cachedPhotos.unshift(photo); } catch {}
        setToday(h.id, targetCount);
        if (onComplete) onComplete();
        else { closeSheet(); render(); }
        toast(t('photo.saved'));
      });
    });
  };
  draw();
}

/* ================= Sheet: Weekly Photo Recap (kiểu Locket + xóa sau mỗi tuần) ================= */
function openRecap(wk, startIdx = 0) {
  const curWk = P.weekId(today());
  const isPast = wk < curWk;
  const list = cachedPhotos.filter(p => p.weekId === wk);
  let idx = Math.max(0, Math.min(startIdx, Math.max(0, list.length - 1)));
  let mode = 'slide';
  sheetMode();

  const draw = () => {
    const range = weekRangeText(wk);
    if (!list.length) {
      openSheet(`
        <div class="sheet-head"><h2 class="h2">${t('photo.recapTitle')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
        <div class="card white mt muted sm">${t('photo.empty')}</div>
      `);
      return;
    }
    const p = list[idx];
    const body = mode === 'slide' ? `
      <div class="locket-frame has-img">
        <img src="${p.dataUrl}" alt="">
        <div class="locket-cap">
          <div class="b sm">${esc(p.habitName)}</div>
          <div class="xs op8">${fmtShort(p.dayKey)}${p.caption ? ' · ' + esc(p.caption) : ''}</div>
        </div>
      </div>
      <div class="row between mt">
        <button type="button" id="rc-prev" class="btn ghost sm" ${idx === 0 ? 'disabled style="opacity:.4"' : ''}>${t('photo.prev')}</button>
        <span class="xs muted b">${idx + 1} / ${list.length}</span>
        <button type="button" id="rc-next" class="btn ghost sm" ${idx >= list.length - 1 ? 'disabled style="opacity:.4"' : ''}>${t('photo.next')}</button>
      </div>` : `
      <div class="locket-grid">${list.map((x, i) => `
        <button type="button" class="locket-tile" data-rc-jump="${i}">
          <img src="${x.dataUrl}" alt="">
          <div class="locket-cap"><div class="xs b" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.habitName)}</div></div>
        </button>`).join('')}</div>`;

    openSheet(`
      <div class="sheet-head">
        <div><h2 class="h2">${t('photo.recapTitle')}</h2><div class="xs muted mt-xs">${t('photo.recapCount', { n: list.length, range })}</div></div>
        <button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button>
      </div>
      <div class="seg mt" style="background:var(--pill-bg)">
        <button type="button" id="rc-slide" class="${mode === 'slide' ? 'on' : ''}">${t('photo.viewSlide')}</button>
        <button type="button" id="rc-grid" class="${mode === 'grid' ? 'on' : ''}">${t('photo.viewGrid')}</button>
      </div>
      ${body}
      <button type="button" id="rc-collage" class="btn ghost mt" style="border:1.5px solid var(--line)">${t('photo.saveCollage')}</button>
      <button type="button" id="rc-clear" class="btn mt-s" style="background:${isPast ? 'var(--violet)' : 'var(--coral)'};color:#fff">${isPast ? t('photo.clearPrev') : t('photo.clearCur')}</button>
    `, s => {
      $('#rc-slide', s).addEventListener('click', () => { mode = 'slide'; draw(); });
      $('#rc-grid', s).addEventListener('click', () => { mode = 'grid'; draw(); });
      $('#rc-prev', s)?.addEventListener('click', () => { if (idx > 0) { idx--; draw(); } });
      $('#rc-next', s)?.addEventListener('click', () => { if (idx < list.length - 1) { idx++; draw(); } });
      $$('[data-rc-jump]', s).forEach(b => b.addEventListener('click', () => { idx = parseInt(b.dataset.rcJump, 10); mode = 'slide'; draw(); }));
      $('#rc-collage', s).addEventListener('click', async () => {
        try {
          const url = await P.buildWeeklyCollage(list, t('photo.recapCount', { n: list.length, range }));
          const a = document.createElement('a');
          a.href = url; a.download = `momentum-recap-${wk}.png`; document.body.appendChild(a); a.click(); a.remove();
          toast(t('photo.collageSaved'));
        } catch { toast(t('photo.err')); }
      });
      $('#rc-clear', s).addEventListener('click', async () => {
        if (!confirm(t('photo.confirmClear', { n: list.length }))) return;
        try { await P.deletePhotosByWeek(wk, getActiveUserId()); } catch {}
        cachedPhotos = cachedPhotos.filter(x => x.weekId !== wk);
        closeSheet(); render();
        toast(t('photo.cleared'));
      });
    });
  };
  draw();
}

/* ================= Sheet: Cứu lười 60 giây (Lazy Rescue, v2.6) ================= */
function openLazyRescue() {
  const now = today(), k = dkey(now);
  const pending = A.activeHabits()
    .filter(h => A.isScheduled(h, now) && getCount(h.id, k) < effectiveTarget(h, k))
    .sort((a, b) => (a.target || 1) - (b.target || 1));
  if (!pending.length) return;
  const h = pending[0];
  const micro = h.minVersion || t('energy.defaultMin');
  let left = 60;
  sheetMode();
  openSheet(`
    <div class="sheet-head"><h2 class="h2">${t('lazy.title')}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">✕</button></div>
    <div class="sm muted mt-s" style="line-height:1.45">${t('lazy.sub')}</div>
    <section class="card dark mt center">
      <div class="eyebrow">${esc(h.name)}</div>
      <div class="h3 mt-xs" style="font-size:19px">${esc(micro)}</div>
      <div class="breath-ring">
        <svg viewBox="0 0 160 160" width="164" height="164">
          <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="10"/>
          <circle id="lr-arc" cx="80" cy="80" r="70" fill="none" stroke="#C5DC6E" stroke-width="10" stroke-linecap="round" stroke-dasharray="439.8" stroke-dashoffset="0" transform="rotate(-90 80 80)"/>
        </svg>
        <div id="lr-sec" class="timer-big">60</div>
      </div>
      <div id="lr-cue" class="xs op8">${t('lazy.rule')}</div>
    </section>
    <button type="button" id="lr-proof" class="btn mt">${h.requirePhoto ? t('lazy.startProof') : (getLang() === 'en' ? 'Done! Check in now' : 'Xong rồi! Chấm hoàn thành')}</button>
  `, s => {
    activeTimer = setInterval(() => {
      left = Math.max(0, left - 1);
      const secEl = $('#lr-sec', s), arcEl = $('#lr-arc', s), cueEl = $('#lr-cue', s);
      if (!secEl) return stopTimer();
      secEl.textContent = left;
      arcEl.setAttribute('stroke-dashoffset', (439.8 * (1 - left / 60)).toFixed(1));
      if (left === 0) {
        cueEl.textContent = t('lazy.doneCue');
        stopTimer();
      }
    }, 1000);
    $('#lr-proof', s).addEventListener('click', () => {
      stopTimer();
      const cur = getCount(h.id, k), tgt = effectiveTarget(h, k);
      const nextCnt = tgt > 1 ? Math.min(tgt, cur + 1) : tgt;
      if (h.requirePhoto) openProofSheet(h.id, nextCnt);
      else { setToday(h.id, nextCnt); closeSheet(); render(); }
    });
  });
}

/* ================= Full-Screen PIN Lock Gate & 4-Step First-Run Onboarding (v3.0) ================= */
let sessionUnlocked = false;
let pinFailCount = 0;
let pinLockUntil = 0;

function closeOnboardingRoot() {
  const root = $('#onboarding-root');
  if (root) root.innerHTML = '';
  document.body.classList.remove('lock');
}

function openPinLockScreen({ targetUserId = null } = {}) {
  const users = getUsers();
  const isSwitch = !!(targetUserId && targetUserId !== getActiveUserId());
  const u = targetUserId ? users.find(x => x.id === targetUserId) : getActiveUser();
  if (!u || !userHasPin(u)) {
    if (isSwitch) switchUser(u.id);
    sessionUnlocked = true; closeOnboardingRoot(); render(); loadPhotos(); return;
  }
  const root = $('#onboarding-root');
  document.body.classList.add('lock');
  root.innerHTML = `<div class="ob-screen"><div class="ob-inner anim-in">
    <div class="row between mt-s">
      ${isSwitch ? `<button type="button" id="lock-cancel" class="sm b" style="padding:4px 0">${t('ob.back')}</button>` : `<div class="eyebrow muted">Momentum</div>`}
      <button type="button" id="lock-lang" class="icon-btn xs">${getLang() === 'en' ? 'VI' : 'EN'}</button>
    </div>
    <section class="card white mt-l center" style="padding:28px 20px">
      <div class="avatar" style="width:62px;height:62px;font-size:24px;margin:0 auto;background:${esc(u.color || '#6C4CF1')}">${esc((u.name || 'M')[0].toUpperCase())}</div>
      <div class="h2 mt">${esc(u.name)}</div>
      <div class="xs muted mt-xs">${t('ob.lockTitle')}</div>
      <div class="pin-dots" id="lock-dots"><i></i><i></i><i></i><i></i></div>
      <form id="lock-form" autocomplete="off">
        <input id="lock-pin" class="input center" style="font-size:24px;letter-spacing:10px;font-weight:800" type="password" inputmode="numeric" maxlength="4" autocomplete="one-time-code" autofocus>
        <button type="submit" class="btn mt">${t('ob.unlockBtn')}</button>
      </form>
      <div class="xs muted mt-s">${t('pin.note')}</div>
    </section>
    ${!isSwitch && users.length > 1 ? `<div class="section-title mt-l">${t('ob.switchOther')}</div>
      <div class="card white">${users.filter(x => x.id !== u.id).map(x => `
        <button type="button" class="check-row" data-lock-sw="${x.id}" style="padding-left:0">
          <div class="avatar" style="width:34px;height:34px;font-size:14px;background:${esc(x.color || '#6C4CF1')}">${esc((x.name || 'U')[0].toUpperCase())}</div>
          <span class="grow b sm" style="margin-left:10px">${esc(x.name)}</span>›
        </button>`).join('')}</div>` : ''}
    ${!isSwitch ? `<button type="button" id="lock-new" class="btn ghost mt" style="border:1.5px solid var(--line)">${t('ob.createNewLink')}</button>` : ''}
  </div></div>`;

  const inp = $('#lock-pin', root);
  const dots = $$('#lock-dots i', root);
  const syncDots = () => {
    const v = inp.value.replace(/\D/g, '').slice(0, 4);
    inp.value = v;
    dots.forEach((d, i) => d.classList.toggle('on', i < v.length));
  };
  const tryUnlock = async () => {
    const nowMs = Date.now();
    if (nowMs < pinLockUntil) {
      toast(t('pin.locked', { s: Math.ceil((pinLockUntil - nowMs) / 1000) }));
      inp.value = ''; syncDots(); return;
    }
    const ok = await verifyUserPin(u, inp.value);
    if (ok) {
      pinFailCount = 0; pinLockUntil = 0;
      if (isSwitch) {
        switchUser(u.id);
        dashHabit = null; todayTag = '';
        toast(t('user.switched', { name: u.name }));
      }
      sessionUnlocked = true;
      closeOnboardingRoot();
      render(); loadPhotos();
    } else {
      pinFailCount++;
      if (pinFailCount >= 5) {
        pinLockUntil = Date.now() + 30000;
        pinFailCount = 0;
        toast(t('pin.locked', { s: 30 }));
      } else {
        toast(t('user.wrongPin'));
      }
      inp.value = ''; syncDots(); inp.focus();
    }
  };
  inp.addEventListener('input', () => { syncDots(); if (inp.value.length === 4) tryUnlock(); });
  $('#lock-form', root).addEventListener('submit', e => { e.preventDefault(); tryUnlock(); });
  $('#lock-cancel', root)?.addEventListener('click', () => { closeOnboardingRoot(); render(); });
  $('#lock-lang', root).addEventListener('click', () => { setLang(getLang() === 'en' ? 'vi' : 'en'); openPinLockScreen({ targetUserId }); });
  $$('[data-lock-sw]', root).forEach(b => b.addEventListener('click', () => {
    const nxt = users.find(x => x.id === b.dataset.lockSw);
    if (nxt && userHasPin(nxt)) openPinLockScreen({ targetUserId: nxt.id });
    else { switchUser(b.dataset.lockSw); sessionUnlocked = true; closeOnboardingRoot(); render(); loadPhotos(); }
  }));
  $('#lock-new', root)?.addEventListener('click', () => openOnboarding({ mode: 'new' }));
}

function openOnboarding({ mode = 'new' } = {}) {
  const root = $('#onboarding-root');
  if (!root) return;
  document.body.classList.add('lock');
  const isRedo = mode === 'redo';
  const curBio = (isRedo && state.profile && state.profile.bio) ? state.profile.bio : {};
  let step = isRedo ? 2 : 1;
  let showAllRoadmaps = false;

  const draft = {
    name: isRedo ? (state.profile.name || '') : '',
    color: isRedo ? (getActiveUser().color || AVATAR_COLORS[0]) : AVATAR_COLORS[0],
    pin: '',
    pinConfirm: '',
    age: curBio.age || '',
    gender: curBio.gender || 'male',
    height: curBio.height || '',
    weight: curBio.weight || '',
    sleepHours: curBio.sleepHours || '55_65',
    bedtime: curBio.bedtime || '23_00',
    activity: curBio.activity || 'low',
    screenTime: curBio.screenTime || '3_5',
    role: curBio.role || 'student',
    peakTime: curBio.peakTime || 'morning',
    pains: Array.isArray(curBio.pains) ? [...curBio.pains] : [],
    selectedDomainId: null,
    selectedRoadmapId: null,
    goalTitle: '',
    setupHabits: [],
    theme: getTheme(),
  };

  const syncSelectedRoadmap = (diag) => {
    const domains = getDomains(getLang());
    let picked = null;
    if (draft.selectedDomainId && draft.selectedRoadmapId) {
      const dom = domains.find(d => d.id === draft.selectedDomainId);
      const rm = dom && dom.roadmaps.find(r => r.id === draft.selectedRoadmapId);
      if (dom && rm) picked = { domainId: dom.id, roadmapId: rm.id, roadmap: rm };
    }
    if (!picked && diag.recommendedRoadmaps.length) {
      picked = diag.recommendedRoadmaps[0];
      draft.selectedDomainId = picked.domainId;
      draft.selectedRoadmapId = picked.roadmapId;
    }
    if (picked) {
      draft.goalTitle = picked.roadmap.title;
      draft.setupHabits = picked.roadmap.habits.map(h => {
        const adapted = adaptHabitTime(h.time || '', draft.peakTime);
        const hr = adapted ? parseInt(adapted.split(':')[0], 10) : NaN;
        let tags = h.tags ? [...h.tags] : [];
        if (!Number.isNaN(hr) && hr >= 18) {
          tags = tags.map(tg => tg === 'Buổi sáng' ? 'Buổi tối' : (tg === 'Morning' ? 'Evening' : tg));
        } else if (!Number.isNaN(hr) && hr <= 10) {
          tags = tags.map(tg => tg === 'Buổi tối' ? 'Buổi sáng' : (tg === 'Evening' ? 'Morning' : tg));
        }
        return { ...h, tags, enabled: true, time: adapted };
      });
    }
  };

  const bmiLabel = (key) => t({ under: 'ob.bmiUnder', normal: 'ob.bmiNormal', over: 'ob.bmiOver', obese: 'ob.bmiObese' }[key] || 'ob.bmiNormal');

  let lastObStep = -1;
  const draw = (preserveScroll = false) => {
    const prevScroll = preserveScroll ? (root.querySelector('.ob-screen')?.scrollTop || 0) : 0;
    const stepChanged = step !== lastObStep;
    lastObStep = step;
    const lang = getLang();
    const diag = step >= 3 ? diagnoseProfile(draft, lang) : null;
    if (step === 3 && !draft.selectedRoadmapId && diag) syncSelectedRoadmap(diag);
    if (step === 4 && !draft.setupHabits.length && diag) syncSelectedRoadmap(diag);

    const barHtml = `<div class="ob-bar">${[1, 2, 3, 4].map(i => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
    const topHtml = `
      ${barHtml}
      <div class="row between mb-s">
        ${step > (isRedo ? 2 : 1) ? `<button type="button" id="ob-back" class="sm b" style="padding:4px 0">${t('ob.back')}</button>`
          : (isRedo ? `<button type="button" id="ob-close" class="sm b" style="padding:4px 0">${t('ob.back')}</button>` : `<span class="eyebrow muted">Momentum</span>`)}
        <div class="row gap-s">
          <span class="xs muted b">${t('ob.step', { n: step })}</span>
          <button type="button" id="ob-lang" class="icon-btn xs">${lang === 'en' ? 'VI' : 'EN'}</button>
        </div>
      </div>`;

    let bodyHtml = '';

    // BƯỚC 1: TẠO TÀI KHOẢN & MÃ PIN (TÙY CHỌN)
    if (step === 1) {
      bodyHtml = `
        <h1 class="h1 mt" style="font-size:32px">${t('ob.s1Title')}</h1>
        <form id="ob-s1" class="card white mt" autocomplete="off">
          <div class="field" style="margin-top:0">
            <label for="ob-name">${t('ob.nameLabel')}</label>
            <input id="ob-name" class="input" maxlength="30" required placeholder="${esc(t('ob.namePh'))}" value="${esc(draft.name)}">
          </div>
          <div class="field">
            <label>${t('user.color')}</label>
            <div class="row gap-s" id="ob-colors">${AVATAR_COLORS.map(col => `<button type="button" data-col="${col}" style="width:36px;height:36px;border-radius:50%;background:${col};box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);border:3px solid ${draft.color === col ? 'var(--ink)' : 'transparent'}"></button>`).join('')}</div>
          </div>
          <div class="field">
            <label for="ob-pin">${t('user.pinLabel')}</label>
            <input id="ob-pin" class="input" type="password" inputmode="numeric" maxlength="4" placeholder="${esc(t('user.pinPh'))}" value="${esc(draft.pin)}">
          </div>
          <div class="field">
            <label for="ob-pin2">${t('ob.pinConfirmLabel')}</label>
            <input id="ob-pin2" class="input" type="password" inputmode="numeric" maxlength="4" placeholder="${esc(t('user.pinPh'))}" value="${esc(draft.pinConfirm)}">
          </div>
          <button type="submit" class="btn mt-l">${t('ob.next')}</button>
        </form>
        ${hasUsers() ? `<button type="button" id="ob-existing" class="btn ghost mt" style="border:1.5px solid var(--line)">${t('ob.existingLogin')}</button>` : ''}`;
    }

    // BƯỚC 2: CÂU HỎI NHÂN TRẮC HỌC & CHẨN ĐOÁN VẤN ĐỀ
    if (step === 2) {
      const bmi = calcBMI(draft.height, draft.weight);
      const painOpts = [
        ['procrastinate', 'ob.pProcrastinate'],
        ['sleep_fatigue', 'ob.pSleep'],
        ['body_weight', 'ob.pBody'],
        ['study_skill', 'ob.pStudy'],
        ['phone_stress', 'ob.pPhone'],
        ['money_spend', 'ob.pMoney'],
      ];
      bodyHtml = `
        <h1 class="h1 mt" style="font-size:32px">${t('ob.s2Title')}</h1>

        <section class="card white mt">
          <div class="b">${t('ob.bioCard')}</div>
          <div class="grid2 mt-s">
            <div class="field" style="margin-top:0"><label for="ob-age">${t('ob.age')}</label>
              <input id="ob-age" class="input" type="number" min="10" max="90" inputmode="numeric" placeholder="${lang === 'en' ? 'e.g. 22' : 'VD: 22'}" value="${esc(draft.age)}"></div>
            <div class="field" style="margin-top:0"><label>${t('ob.gender')}</label>
              <div class="seg" style="background:var(--pill-bg)" data-ob-grp="gender">
                <button type="button" data-v="male" class="${draft.gender === 'male' ? 'on' : ''}">${t('ob.gMale')}</button>
                <button type="button" data-v="female" class="${draft.gender === 'female' ? 'on' : ''}">${t('ob.gFemale')}</button>
                <button type="button" data-v="other" class="${draft.gender === 'other' ? 'on' : ''}">${t('ob.gOther')}</button>
              </div>
            </div>
          </div>
          <div class="grid2 mt-s">
            <div class="field" style="margin-top:0"><label for="ob-h">${t('ob.height')}</label>
              <input id="ob-h" class="input" type="number" min="100" max="230" inputmode="numeric" placeholder="${lang === 'en' ? 'e.g. 170' : 'VD: 170'}" value="${esc(draft.height)}"></div>
            <div class="field" style="margin-top:0"><label for="ob-w">${t('ob.weight')}</label>
              <input id="ob-w" class="input" type="number" min="25" max="250" step="0.5" inputmode="decimal" placeholder="${lang === 'en' ? 'e.g. 65' : 'VD: 65'}" value="${esc(draft.weight)}"></div>
          </div>
          <div class="bmi-box mt-s" id="ob-bmi-box">
            <div><div class="xs muted">${t('ob.bmiLabel')}</div><div class="b sm" id="ob-bmi-val">${bmi ? bmiLabel(bmi.statusKey) : t('ob.bmiEmpty')}</div></div>
            ${bmi ? `<span class="tag nowrap" style="background:var(--ink);color:var(--bg)">BMI ${bmi.value}</span>` : ''}
          </div>
          <div class="field"><label>${t('ob.sleepHours')}</label>
            <div class="seg g2" style="background:var(--pill-bg)" data-ob-grp="sleepHours">
              <button type="button" data-v="lt55" class="${draft.sleepHours === 'lt55' ? 'on' : ''}">${t('ob.slLt55')}</button>
              <button type="button" data-v="55_65" class="${draft.sleepHours === '55_65' ? 'on' : ''}">${t('ob.sl5565')}</button>
              <button type="button" data-v="7_8" class="${draft.sleepHours === '7_8' ? 'on' : ''}">${t('ob.sl78')}</button>
              <button type="button" data-v="gt8" class="${draft.sleepHours === 'gt8' ? 'on' : ''}">${t('ob.slGt8')}</button>
            </div>
          </div>
          <div class="field"><label>${t('ob.bedtime')}</label>
            <div class="seg" style="background:var(--pill-bg)" data-ob-grp="bedtime">
              <button type="button" data-v="before23" class="${draft.bedtime === 'before23' ? 'on' : ''}">${t('ob.btBefore23')}</button>
              <button type="button" data-v="23_00" class="${draft.bedtime === '23_00' ? 'on' : ''}">${t('ob.bt2300')}</button>
              <button type="button" data-v="after00" class="${draft.bedtime === 'after00' ? 'on' : ''}">${t('ob.btAfter00')}</button>
            </div>
          </div>
          <div class="field"><label>${t('ob.activity')}</label>
            <div class="seg" style="background:var(--pill-bg)" data-ob-grp="activity">
              <button type="button" data-v="low" class="${draft.activity === 'low' ? 'on' : ''}">${t('ob.actLow')}</button>
              <button type="button" data-v="mid" class="${draft.activity === 'mid' ? 'on' : ''}">${t('ob.actMid')}</button>
              <button type="button" data-v="high" class="${draft.activity === 'high' ? 'on' : ''}">${t('ob.actHigh')}</button>
            </div>
          </div>
        </section>

        <section class="card white mt">
          <div class="b">${t('ob.lifeCard')}</div>
          <div class="field"><label>${t('ob.screenTime')}</label>
            <div class="seg g2" style="background:var(--pill-bg)" data-ob-grp="screenTime">
              <button type="button" data-v="lt15" class="${draft.screenTime === 'lt15' ? 'on' : ''}">${t('ob.scLt15')}</button>
              <button type="button" data-v="15_3" class="${draft.screenTime === '15_3' ? 'on' : ''}">${t('ob.sc153')}</button>
              <button type="button" data-v="3_5" class="${draft.screenTime === '3_5' ? 'on' : ''}">${t('ob.sc35')}</button>
              <button type="button" data-v="gt5" class="${draft.screenTime === 'gt5' ? 'on' : ''}">${t('ob.scGt5')}</button>
            </div>
          </div>
          <div class="field"><label>${t('ob.role')}</label>
            <div class="seg g2" style="background:var(--pill-bg)" data-ob-grp="role">
              <button type="button" data-v="student" class="${draft.role === 'student' ? 'on' : ''}">${t('ob.rStudent')}</button>
              <button type="button" data-v="worker" class="${draft.role === 'worker' ? 'on' : ''}">${t('ob.rWorker')}</button>
              <button type="button" data-v="freelance" class="${draft.role === 'freelance' ? 'on' : ''}">${t('ob.rFreelance')}</button>
              <button type="button" data-v="both" class="${draft.role === 'both' ? 'on' : ''}">${t('ob.rBoth')}</button>
            </div>
          </div>
          <div class="field"><label>${t('ob.peakTime')}</label>
            <div class="seg" style="background:var(--pill-bg)" data-ob-grp="peakTime">
              <button type="button" data-v="morning" class="${draft.peakTime === 'morning' ? 'on' : ''}">${t('ob.pkMorning')}</button>
              <button type="button" data-v="day" class="${draft.peakTime === 'day' ? 'on' : ''}">${t('ob.pkDay')}</button>
              <button type="button" data-v="evening" class="${draft.peakTime === 'evening' ? 'on' : ''}">${t('ob.pkEvening')}</button>
            </div>
          </div>
          <div class="field"><label>${t('ob.painsLabel')}</label>
            <div class="ob-pain-grid" id="ob-pains">
              ${painOpts.map(([k, tk]) => `<button type="button" data-pain="${k}" class="${draft.pains.includes(k) ? 'on' : ''}">${t(tk)}</button>`).join('')}
            </div>
          </div>
        </section>

        <button type="button" id="ob-s2-next" class="btn mt-l">${t('ob.next')}</button>`;
    }

    // BƯỚC 3: PHÂN TÍCH VẤN ĐỀ & GỢI Ý LĨNH VỰC + MỤC TIÊU
    if (step === 3 && diag) {
      const domains = getDomains(lang);
      bodyHtml = `
        <h1 class="h1 mt" style="font-size:32px">${t('ob.s3Title')}</h1>

        <section class="card dark mt">
          <div class="row between start">
            <div>
              <div class="eyebrow">${t('ob.bioScoreLabel')}</div>
              <div class="big mt-xs" style="font-size:44px">${diag.bioScore}<span class="sm op6">/100</span></div>
            </div>
            ${diag.bmi ? `<div class="right"><span class="tag light nowrap">BMI ${diag.bmi.value}</span><div class="xs op6 mt-xs">${bmiLabel(diag.bmi.statusKey)}</div></div>` : ''}
          </div>
          <div class="eyebrow mt">${t('ob.issuesTitle')}</div>
          <div class="mt-s" style="display:flex;flex-direction:column;gap:8px">
            ${diag.issues.map(iss => `<div class="sm" style="background:rgba(255,255,255,.1);padding:10px 12px;border-radius:14px;line-height:1.45">${esc(iss)}</div>`).join('')}
          </div>
        </section>

        <div class="section-title">${t('ob.domainsTitle')}</div>
        <section class="card white">
          ${diag.domainScores.map((ds, i) => {
            const c = CATS[ds.id] || CATS.health;
            const barBg = ds.id === 'work' ? 'var(--ink)' : c.bg;
            return `<div class="${i > 0 ? 'mt-s' : ''}">
              <div class="row between xs b"><span>${esc(catLabel(ds.id))}</span><span>${ds.matchPct}%</span></div>
              <div class="dom-bar"><i style="width:${ds.matchPct}%;background:${barBg}"></i></div>
            </div>`;
          }).join('')}
        </section>

        <div class="section-title">${t('ob.topGoalsTitle')}</div>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${diag.recommendedRoadmaps.map(rec => {
            const dc = CATS[rec.domainId] || CATS.health;
            const sel = draft.selectedRoadmapId === rec.roadmapId;
            return `<article class="card white ob-rm-card ${sel ? 'sel is-open' : ''}" data-ob-rm="${rec.domainId}:${rec.roadmapId}">
              <div class="row between start gap-s">
                <span class="tag" style="background:${dc.bg};color:${dc.fg}">${esc(rec.domainTitle)}</span>
                <div class="row gap-s">
                  <span class="tag nowrap" style="background:${sel ? 'var(--ink)' : 'var(--pill-bg)'};color:${sel ? 'var(--bg)' : 'var(--ink)'}">${t('ob.matchPct', { n: rec.matchPct })}</span>
                  <span class="chev xs muted">▾</span>
                </div>
              </div>
              <div class="h3 mt-s">${esc(rec.roadmap.title)}</div>
              <div class="xs b mt-xs" style="color:var(--accent-txt)">${esc(rec.reason)}</div>
              <div class="xs muted mt-xs">${t('rm.meta', { days: rec.roadmap.days, ms: rec.roadmap.milestones.length, hs: rec.roadmap.habits.length })}</div>
              <div class="reveal ${sel ? 'open' : ''}">
                <div class="reveal-inner">
                  ${rec.roadmap.principle ? `<div class="xs mt-s" style="padding:10px 12px;border-radius:14px;background:var(--pill-bg);line-height:1.45">${esc(rec.roadmap.principle)}</div>` : ''}
                  <div class="xs muted mt-s">${rec.roadmap.milestones.slice(0, 2).map((m, idx) => `<div>${idx + 1}. ${esc(m)}</div>`).join('')}</div>
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>

        <button type="button" id="ob-toggle-all" class="btn ghost mt" style="border:1.5px solid var(--line)">${showAllRoadmaps ? t('ob.hideAll') : t('ob.browseAll')}</button>
        ${showAllRoadmaps ? `<div class="mt" style="display:flex;flex-direction:column;gap:12px">
          ${domains.map(d => {
            const dc = CATS[d.id] || CATS.health;
            return `<div class="card white">
              <div class="row between"><span class="tag" style="background:${dc.bg};color:${dc.fg}">${esc(d.title)}</span><span class="xs muted">${d.roadmaps.length}</span></div>
              <div class="mt-s" style="display:flex;flex-direction:column;gap:8px">
                ${d.roadmaps.map(r => {
                  const sel = draft.selectedRoadmapId === r.id;
                  return `<button type="button" class="check-row" style="border:${sel ? '2px solid var(--ink)' : '1px solid var(--line)'};border-radius:14px;padding:10px 12px;text-align:left" data-ob-rm="${d.id}:${r.id}">
                    <div class="grow"><div class="sm b">${esc(r.title)}</div><div class="xs muted">${r.days} ${t('dash.days')} · ${r.habits.length} ${t('nav.today').toLowerCase()}</div></div>
                    ${sel ? '<span class="tag" style="background:var(--ink);color:var(--bg)">✓</span>' : ''}
                  </button>`;
                }).join('')}
              </div>
            </div>`;
          }).join('')}
        </div>` : ''}

        <button type="button" id="ob-s3-next" class="btn mt-l">${t('ob.next')}</button>`;
    }

    // BƯỚC 4: SET UP & SỬ DỤNG TRONG APP
    if (step === 4 && diag) {
      const dom = getDomains(lang).find(d => d.id === draft.selectedDomainId);
      const rm = dom && dom.roadmaps.find(r => r.id === draft.selectedRoadmapId);
      const dc = CATS[draft.selectedDomainId] || CATS.health;
      bodyHtml = `
        <h1 class="h1 mt" style="font-size:32px">${t('ob.s4Title')}</h1>

        <section class="card mt" ${dc.bg === '#151515' ? 'data-dark-card="1"' : ''} style="background:${dc.bg};color:${dc.fg}">
          <div class="row gap">
            <div class="avatar" style="width:42px;height:42px;font-size:17px;background:${esc(draft.color)};border:2px solid rgba(255,255,255,.5)">${esc((draft.name || state.profile.name || 'M')[0].toUpperCase())}</div>
            <div>
              <div class="b">${esc(draft.name || state.profile.name)} ${!isRedo && draft.pin ? '· PIN ✓' : ''}</div>
              <div class="xs op8">${esc(dom ? dom.title : '')} · ${rm ? rm.days : 30} ${t('dash.days')}</div>
            </div>
          </div>
        </section>

        <section class="card white mt">
          <div class="field" style="margin-top:0">
            <label for="ob-gtitle">${t('ob.goalNameLabel')}</label>
            <input id="ob-gtitle" class="input" maxlength="80" value="${esc(draft.goalTitle)}">
          </div>
          <div class="field">
            <label>${t('ob.themeSetupLabel')}</label>
            <div class="seg" style="background:var(--pill-bg)" id="ob-theme-seg">
              <button type="button" data-th="auto" class="${draft.theme === 'auto' ? 'on' : ''}">${t('me.themeAuto')}</button>
              <button type="button" data-th="light" class="${draft.theme === 'light' ? 'on' : ''}">${t('me.themeLight')}</button>
              <button type="button" data-th="dark" class="${draft.theme === 'dark' ? 'on' : ''}">${t('me.themeDark')}</button>
            </div>
          </div>
        </section>

        <div class="section-title">${t('ob.habitsSetupTitle')}</div>
        <section class="card white">
          ${draft.setupHabits.map((h, i) => `
            <div class="ob-habit-item">
              <div class="row gap-s start">
                <input type="checkbox" data-ob-hen="${i}" ${h.enabled ? 'checked' : ''} style="width:20px;height:20px;margin-top:2px;flex-shrink:0;accent-color:var(--ink)">
                <div class="grow">
                  <div class="sm b">${esc(h.name)}</div>
                  <div class="xs muted mt-xs">${daysText(h.days || [0,1,2,3,4,5,6])}</div>
                  ${h.minVersion ? `<div class="xs muted mt-xs">${t('energy.minPrefix')}${esc(h.minVersion)}</div>` : ''}
                </div>
              </div>
              <div class="row between mt-s" style="padding-left:28px">
                <span class="xs muted">${t('ob.timeOpt')}</span>
                <input type="time" data-ob-htime="${i}" value="${esc(h.time || '')}" class="input" style="width:136px;padding:7px 10px;font-size:13px">
              </div>
            </div>`).join('')}
        </section>

        <button type="button" id="ob-finish" class="btn mt-l">${t('ob.finishBtn')}</button>`;
    }

    root.innerHTML = `<div class="ob-screen"><div class="ob-inner ${stepChanged ? 'anim-in' : ''}">${topHtml}${bodyHtml}</div></div>`;
    root.querySelector('.ob-screen').scrollTop = preserveScroll ? prevScroll : 0;

    // Wire common header controls
    $('#ob-lang', root)?.addEventListener('click', () => {
      setLang(getLang() === 'en' ? 'vi' : 'en');
      if (step >= 3) {
        const d2 = diagnoseProfile(draft, getLang());
        draft.setupHabits = [];
        syncSelectedRoadmap(d2);
      }
      draw(true);
    });
    $('#ob-back', root)?.addEventListener('click', () => { step = Math.max(isRedo ? 2 : 1, step - 1); draw(); });
    $('#ob-close', root)?.addEventListener('click', () => { closeOnboardingRoot(); render(); });

    // Wire Step 1
    if (step === 1) {
      $('#ob-colors', root).addEventListener('click', e => {
        const b = e.target.closest('button[data-col]'); if (!b) return;
        draft.color = b.dataset.col;
        $$('#ob-colors button', root).forEach(x => x.style.borderColor = x.dataset.col === draft.color ? 'var(--ink)' : 'transparent');
      });
      $('#ob-s1', root).addEventListener('submit', e => {
        e.preventDefault();
        draft.name = $('#ob-name', root).value.trim();
        draft.pin = $('#ob-pin', root).value.replace(/\D/g, '').slice(0, 4);
        draft.pinConfirm = $('#ob-pin2', root).value.replace(/\D/g, '').slice(0, 4);
        if (!draft.name) return toast(t('ob.nameErr'));
        if (draft.pin || draft.pinConfirm) {
          if (draft.pin.length !== 4) return toast(t('ob.pinErrLen'));
          if (draft.pin !== draft.pinConfirm) return toast(t('ob.pinErrMatch'));
        }
        step = 2; draw();
      });
      $('#ob-existing', root)?.addEventListener('click', () => {
        closeOnboardingRoot();
        if (userHasPin(getActiveUser()) && !sessionUnlocked) openPinLockScreen();
        else { render(); openUsersSheet(); }
      });
    }

    // Wire Step 2
    if (step === 2) {
      const updateBmiUI = () => {
        draft.age = parseInt($('#ob-age', root).value, 10) || '';
        draft.height = parseFloat($('#ob-h', root).value) || '';
        draft.weight = parseFloat($('#ob-w', root).value) || '';
        const b = calcBMI(draft.height, draft.weight);
        $('#ob-bmi-box', root).innerHTML = `
          <div><div class="xs muted">${t('ob.bmiLabel')}</div><div class="b sm">${b ? bmiLabel(b.statusKey) : t('ob.bmiEmpty')}</div></div>
          ${b ? `<span class="tag nowrap" style="background:var(--ink);color:var(--bg)">BMI ${b.value}</span>` : ''}`;
      };
      $('#ob-age', root).addEventListener('input', updateBmiUI);
      $('#ob-h', root).addEventListener('input', updateBmiUI);
      $('#ob-w', root).addEventListener('input', updateBmiUI);
      $$('[data-ob-grp]', root).forEach(g => g.addEventListener('click', e => {
        const b = e.target.closest('button[data-v]'); if (!b) return;
        draft[g.dataset.obGrp] = b.dataset.v;
        $$('button[data-v]', g).forEach(x => x.classList.toggle('on', x === b));
      }));
      $('#ob-pains', root).addEventListener('click', e => {
        const b = e.target.closest('button[data-pain]'); if (!b) return;
        const p = b.dataset.pain;
        if (draft.pains.includes(p)) draft.pains = draft.pains.filter(x => x !== p);
        else if (draft.pains.length < 3) draft.pains.push(p);
        $$('#ob-pains button', root).forEach(x => x.classList.toggle('on', draft.pains.includes(x.dataset.pain)));
      });
      $('#ob-s2-next', root).addEventListener('click', () => {
        draft.selectedDomainId = null;
        draft.selectedRoadmapId = null;
        draft.setupHabits = [];
        step = 3; draw();
      });
    }

    // Wire Step 3
    if (step === 3 && diag) {
      $$('[data-ob-rm]', root).forEach(el => el.addEventListener('click', () => {
        const [domId, rmId] = el.dataset.obRm.split(':');
        draft.selectedDomainId = domId;
        draft.selectedRoadmapId = rmId;
        syncSelectedRoadmap(diag);
        draw(true);
      }));
      $('#ob-toggle-all', root).addEventListener('click', () => { showAllRoadmaps = !showAllRoadmaps; draw(true); });
      $('#ob-s3-next', root).addEventListener('click', () => {
        syncSelectedRoadmap(diag);
        step = 4; draw();
      });
    }

    // Wire Step 4
    if (step === 4) {
      $('#ob-gtitle', root).addEventListener('input', e => { draft.goalTitle = e.target.value; });
      $('#ob-theme-seg', root).addEventListener('click', e => {
        const b = e.target.closest('button[data-th]'); if (!b) return;
        draft.theme = b.dataset.th;
        document.documentElement.dataset.theme = draft.theme === 'auto' ? (sysDarkMQ && sysDarkMQ.matches ? 'dark' : 'light') : draft.theme;
        $$('#ob-theme-seg button', root).forEach(x => x.classList.toggle('on', x === b));
      });
      $$('[data-ob-hen]', root).forEach(cb => cb.addEventListener('change', () => {
        draft.setupHabits[parseInt(cb.dataset.obHen, 10)].enabled = cb.checked;
      }));
      $$('[data-ob-htime]', root).forEach(ti => ti.addEventListener('change', () => {
        draft.setupHabits[parseInt(ti.dataset.obHtime, 10)].time = ti.value;
      }));
      $('#ob-finish', root).addEventListener('click', async () => {
        const bioPayload = {
          age: draft.age, gender: draft.gender, height: draft.height, weight: draft.weight,
          sleepHours: draft.sleepHours, bedtime: draft.bedtime, activity: draft.activity,
          screenTime: draft.screenTime, role: draft.role, peakTime: draft.peakTime, pains: draft.pains,
          updatedAt: dkey(),
        };
        if (!isRedo) {
          await createUser(draft.name, draft.color, draft.pin, {
            lang: getLang(), theme: draft.theme, onboardingDone: true, bio: bioPayload,
          });
        } else {
          state.profile.bio = bioPayload;
          state.profile.theme = draft.theme;
          state.profile.onboardingDone = true;
          save();
        }
        applyTheme();

        // Tạo mục tiêu & các thói quen đã tùy chỉnh ở bước Set up
        const dom = getDomains(getLang()).find(d => d.id === draft.selectedDomainId);
        const rm = dom && dom.roadmaps.find(r => r.id === draft.selectedRoadmapId);
        if (dom && rm) {
          const now = today(), created = dkey(now), habitIds = [];
          for (const h of draft.setupHabits) {
            if (!h.enabled) continue;
            const existing = state.habits.find(x => !x.archived && x.name.toLowerCase() === h.name.toLowerCase());
            if (existing) habitIds.push(existing.id);
            else {
              const id = uid();
              state.habits.push({
                id, created, archived: false, days: h.days ? [...h.days] : [0, 1, 2, 3, 4, 5, 6],
                target: h.target || 1, unit: h.unit || '', time: h.time || '',
                name: h.name, minVersion: h.minVersion || '', kind: h.kind || 'good',
                cat: h.cat || dom.id, tags: h.tags ? [...h.tags] : [],
              });
              habitIds.push(id);
            }
          }
          state.goals.push({
            id: uid(), title: (draft.goalTitle || rm.title).trim(), why: rm.why, cat: dom.id, type: 'milestones',
            start: 0, current: 0, target: 0, unit: '',
            deadline: dkey(addDays(now, rm.days)), created, habitIds, history: [],
            milestones: rm.milestones.map(title => ({ id: uid(), title, done: false })),
          });
          save();
        }

        sessionUnlocked = true;
        dashHabit = null; todayTag = ''; tab = 'today';
        closeOnboardingRoot();
        render(); loadPhotos();
        burst();
        toast(t('ob.finishToast', { name: state.profile.name || draft.name }));
      });
    }
  };

  draw();
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = actions[el.dataset.act]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'name-input') {
    const nm = e.target.value.trim();
    state.profile.name = nm;
    if (nm) updateActiveUserMeta({ name: nm });
    save(); toast(t('toast.nameSaved'));
  } else if (e.target.id === 'pin-input') {
    const pin = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (pin.length > 0 && pin.length < 4) return toast(t('ob.pinErrLen'));
    await setUserPin(getActiveUserId(), pin);
    e.target.value = '';
    render();
    toast(t(pin ? 'user.pinSaved' : 'user.pinRemoved'));
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Enter' && e.target.id === 'ms-new') { e.preventDefault(); $('[data-act="ms-add"]')?.click(); }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && dkey() !== lastDay) { lastDay = dkey(); loadPhotos(); }
});
// Tự động cập nhật khi để app mở xuyên qua nửa đêm
setInterval(() => {
  if (dkey() !== lastDay) { lastDay = dkey(); loadPhotos(); }
}, 60000);

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  render();
});
onStorageError(() => { render(); });

/* ================= Khởi động ================= */
const applyHashShortcut = () => {
  const h = (location.hash || '').replace('#', '');
  if (['today', 'dash', 'goals', 'insight', 'me'].includes(h)) tab = h;
  else if (h === 'add-habit') setTimeout(() => habitForm(null), 120);
};
syncChrome();
if (needsOnboarding()) {
  openOnboarding({ mode: 'new' });
} else if (userHasPin(getActiveUser()) && !sessionUnlocked) {
  openPinLockScreen();
} else {
  sessionUnlocked = true;
  applyHashShortcut();
  render();
  loadPhotos();
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          swUpdateReady = true;
          render();
        }
      });
    });
  }).catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
