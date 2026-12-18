// Bộ phân tích v2.0 chạy hoàn toàn offline: streak + vé bảo toàn, tỷ lệ, 5 trụ cột, nguyên nhân gốc, lời khuyên theo ngày.
import { state, dkey, parseKey, addDays, today, daysBetween, getCount, isFrozenDay } from './store.js';
import { t, dowLong } from './i18n.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pct = v => Math.round(v * 100);

export const activeHabits = () => state.habits.filter(h => !h.archived);
export const createdDate = h => parseKey(h.created);
export const isScheduled = (h, d) => d >= createdDate(h) && (h.weeklyTarget > 0 ? true : h.days.includes(d.getDay()));
export const isDone = (h, d) => getCount(h.id, dkey(d)) >= (h.target || 1);
export const isDoneOrFrozen = (h, d) => isDone(h, d) || isFrozenDay(h.id, dkey(d));

export function weeklyProgress(h, ref = today()) {
  const target = h.weeklyTarget > 0 ? h.weeklyTarget : 0;
  if (!target) return null;
  const off = (ref.getDay() + 6) % 7; // Thứ 2 = 0
  const mon = addDays(ref, -off);
  let done = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i);
    if (d <= today() && isDoneOrFrozen(h, d)) done++;
  }
  return { done, target, met: done >= target };
}

export function moodEnergyStats(n = 30) {
  const now = today();
  const buckets = { goodMood: [], lowMood: [], highE: [], normE: [], lowE: [] };
  for (let i = 0; i < n; i++) {
    const d = addDays(now, -i), k = dkey(d);
    const r = dayRate(d);
    if (r === null) continue;
    const m = state.moods && state.moods[k];
    if (m >= 4) buckets.goodMood.push(r);
    else if (m && m <= 2) buckets.lowMood.push(r);
    const e = state.energy && state.energy[k];
    if (e === 'high') buckets.highE.push(r);
    else if (e === 'normal') buckets.normE.push(r);
    else if (e === 'low') buckets.lowE.push(r);
  }
  const avg = arr => arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) : null;
  const res = {
    goodMood: avg(buckets.goodMood),
    lowMood: avg(buckets.lowMood),
    highE: avg(buckets.highE),
    normE: avg(buckets.normE),
    lowE: avg(buckets.lowE),
  };
  res.hasAny = Object.values(res).some(v => v !== null);
  return res;
}

/* ---------- Streak + Vé bảo toàn chuỗi ---------- */
export function streakFrom(h, d) {
  let n = 0; const start = createdDate(h);
  for (let guard = 0; d >= start && guard < 3000; guard++, d = addDays(d, -1)) {
    if (!isScheduled(h, d)) continue;
    if (isDoneOrFrozen(h, d)) n++; else break;
  }
  return n;
}

function weeklyStreak(h) {
  const now = today(), start = createdDate(h);
  const off = (now.getDay() + 6) % 7;
  let mon = addDays(now, -off);
  let total = 0;
  // Tuần hiện tại: cộng số buổi đã làm (không phạt nếu chưa hết tuần)
  const cur = weeklyProgress(h, now);
  if (cur) total += cur.done;
  mon = addDays(mon, -7);
  for (let guard = 0; addDays(mon, 6) >= start && guard < 400; guard++, mon = addDays(mon, -7)) {
    const wp = weeklyProgress(h, mon);
    if (wp && wp.met) total += wp.done;
    else break;
  }
  return total;
}

export function currentStreak(h) {
  if (h.weeklyTarget > 0) return weeklyStreak(h);
  const now = today();
  return streakFrom(h, isScheduled(h, now) && !isDoneOrFrozen(h, now) ? addDays(now, -1) : now);
}

export function longestStreak(h) {
  if (h.weeklyTarget > 0) return Math.max(weeklyStreak(h), totalDone(h) > 0 ? Math.min(totalDone(h), weeklyStreak(h)) : 0);
  let best = 0, cur = 0; const now = today();
  for (let d = createdDate(h), g = 0; d <= now && g < 3000; d = addDays(d, 1), g++) {
    if (!isScheduled(h, d)) continue;
    if (isDoneOrFrozen(h, d)) { cur++; best = Math.max(best, cur); }
    else if (d < now) cur = 0;
  }
  return best;
}

export function brokeYesterday(h) {
  if (h.weeklyTarget > 0) return false;
  const y = addDays(today(), -1);
  return isScheduled(h, y) && !isDoneOrFrozen(h, y) && streakFrom(h, addDays(y, -1)) >= 3;
}

// Cứ 7 ngày hoạt động tặng 1 vé bảo toàn chuỗi (tối đa giữ 3 vé), trừ số vé đã dùng.
export function freezesAvailable() {
  const earned = Math.floor(Object.keys(state.logs || {}).length / 7);
  let used = 0;
  for (const k in (state.frozen || {})) used += Object.keys(state.frozen[k]).length;
  return clamp(earned - used, 0, 3);
}

/* ---------- Tỷ lệ hoàn thành ---------- */
function windowStats(hs, n, end) {
  let s = 0, c = 0; const now = today();
  for (const h of hs) {
    if (h.weeklyTarget > 0) {
      let activeDays = 0, doneDays = 0;
      for (let i = end; i < end + n; i++) {
        const d = addDays(now, -i);
        if (d < createdDate(h)) continue;
        activeDays++;
        if (isDoneOrFrozen(h, d)) doneDays++;
      }
      if (!activeDays) continue;
      const expected = Math.max(1, Math.round(activeDays * (h.weeklyTarget / 7)));
      s += expected;
      c += Math.min(expected, doneDays);
      continue;
    }
    for (let i = end; i < end + n; i++) {
      const d = addDays(now, -i);
      if (!isScheduled(h, d)) continue;
      const done = isDoneOrFrozen(h, d);
      if (i === 0 && !done) continue;
      s++; if (done) c++;
    }
  }
  return { s, c, r: s ? c / s : null };
}
export const habitRate = (h, n = 7, end = 0) => windowStats([h], n, end).r;
export const overallRate = (n = 7, end = 0) => windowStats(activeHabits(), n, end).r;

export function dayRate(d) {
  const hs = activeHabits().filter(h => isScheduled(h, d));
  if (!hs.length) return null;
  return hs.filter(h => isDoneOrFrozen(h, d)).length / hs.length;
}

export function weekdayStats(h, n = 56) {
  const st = Array.from({ length: 7 }, () => ({ s: 0, c: 0 })); const now = today();
  for (let i = 1; i <= n; i++) {
    const d = addDays(now, -i);
    if (!isScheduled(h, d)) continue;
    st[d.getDay()].s++; if (isDoneOrFrozen(h, d)) st[d.getDay()].c++;
  }
  return st;
}

export function totalDone(h) {
  const tgt = h.target || 1; let n = 0;
  for (const k in state.logs) if ((state.logs[k][h.id] || 0) >= tgt) n++;
  return n;
}

export function totalCheckins() {
  let n = 0; for (const k in state.logs) n += Object.keys(state.logs[k]).length; return n;
}

/* ---------- 5 Trụ cột Cuộc đời (Life Radar) ---------- */
export const PILLAR_KEYS = ['health', 'study', 'work', 'mind', 'finance'];

export function lifePillars(n = 14, end = 0) {
  const hs = activeHabits();
  const gs = state.goals.filter(g => !g.doneAt);
  const res = {};
  for (const cat of PILLAR_KEYS) {
    const catH = hs.filter(h => h.cat === cat);
    const catG = gs.filter(g => g.cat === cat);
    const hRate = catH.length ? windowStats(catH, n, end).r : null;
    const gRate = catG.length ? catG.reduce((a, g) => a + goalProgress(g), 0) / catG.length : null;
    let score = 0;
    if (hRate !== null && gRate !== null) score = 0.75 * hRate + 0.25 * gRate;
    else if (hRate !== null) score = hRate;
    else if (gRate !== null) score = gRate;
    res[cat] = Math.round(score * 100);
  }
  return res;
}

/* ---------- Mục tiêu ---------- */
export function goalProgress(g) {
  if (g.type === 'milestones') {
    const ms = g.milestones || []; return ms.length ? ms.filter(m => m.done).length / ms.length : 0;
  }
  const span = g.target - g.start;
  if (!span) return g.current === g.target ? 1 : 0;
  return clamp((g.current - g.start) / span, 0, 1);
}

export function goalExpected(g) {
  if (!g.deadline) return null;
  const s = parseKey(g.created), e = parseKey(g.deadline), tot = daysBetween(s, e);
  if (tot <= 0) return 1;
  return clamp(daysBetween(s, today()) / tot, 0, 1);
}

export function goalDaysLeft(g) { return g.deadline ? daysBetween(today(), parseKey(g.deadline)) : null; }

export function goalStatus(g) {
  if (g.doneAt) return { key: 'done', label: t('goals.status.done') };
  const p = goalProgress(g), e = goalExpected(g), left = goalDaysLeft(g);
  if (p >= 1) return { key: 'done', label: t('goals.status.reached') };
  if (left !== null && left < 0) return { key: 'late', label: t('goals.status.late') };
  if (e === null) return { key: 'none', label: t('goals.status.none') };
  if (e - p >= 0.12) return { key: 'behind', label: t('goals.status.behind') };
  if (p - e >= 0.12) return { key: 'ahead', label: t('goals.status.ahead') };
  return { key: 'ok', label: t('goals.status.ok') };
}

export function goalNeededPerWeek(g) {
  const left = goalDaysLeft(g);
  if (g.type === 'milestones' || left === null || left <= 0) return null;
  return ((g.target - g.current) / left) * 7;
}

/* ---------- Tâm trạng ---------- */
export function avgMood(n = 7, end = 0) {
  const now = today(); let s = 0, c = 0;
  for (let i = end; i < end + n; i++) { const m = state.moods[dkey(addDays(now, -i))]; if (m) { s += m; c++; } }
  return c ? s / c : null;
}

/* ---------- Điểm Momentum (0–100) ---------- */
export function momentumScore() {
  const hs = activeHabits(); if (!hs.length) return null;
  const r = overallRate(7) ?? 0;
  const sf = hs.reduce((a, h) => a + Math.min(currentStreak(h) / 21, 1), 0) / hs.length;
  const gs = state.goals.filter(g => !g.doneAt);
  let gf = r;
  if (gs.length) gf = gs.reduce((a, g) => {
    const e = goalExpected(g), p = goalProgress(g);
    return a + (e ? Math.min(p / e, 1) : (p > 0 ? 1 : 0.5));
  }, 0) / gs.length;
  return Math.round(100 * (0.6 * r + 0.25 * sf + 0.15 * gf));
}

export function quoteContext() {
  const hs = activeHabits(); if (!hs.length) return 'general';
  if (hs.some(brokeYesterday)) return 'comeback';
  const r = overallRate(7);
  if (r !== null && r < 0.5) return 'low';
  if (hs.some(h => currentStreak(h) >= 5)) return 'streak';
  return 'general';
}

export function reminderGoal() {
  const struggling = activeHabits().filter(h => brokeYesterday(h) || (habitRate(h, 7) ?? 1) < 0.5);
  const goals = state.goals.filter(g => !g.doneAt && g.why);
  for (const h of struggling) {
    const g = goals.find(g => (g.habitIds || []).includes(h.id));
    if (g) return { goal: g, habit: h };
  }
  if (struggling.length && goals.length) return { goal: goals[0], habit: null };
  return null;
}

/* ---------- Báo cáo tuần ---------- */
export function weeklyReport() {
  const hs = activeHabits(); if (!hs.length) return null;
  const r = overallRate(7, 0), p = overallRate(7, 7);
  const rated = hs.map(h => ({ h, r: habitRate(h, 7) })).filter(x => x.r !== null).sort((a, b) => b.r - a.r);
  const best = rated[0] || null;
  const worst = rated.length > 1 && rated[rated.length - 1].r < rated[0].r ? rated[rated.length - 1] : null;
  let checkins = 0; const now = today();
  for (let i = 0; i < 7; i++) { const d = addDays(now, -i); for (const h of hs) if (isScheduled(h, d) && isDone(h, d)) checkins++; }
  let tip;
  if (worst && worst.r < 0.5) tip = t('insight.tip.worst', { name: worst.h.name });
  else if (r !== null && r >= 0.8) tip = t('insight.tip.great');
  else tip = t('insight.tip.default');
  return { r, p, best, worst, checkins, mood: avgMood(7), tip };
}

/* ---------- Phân tích nguyên nhân gốc khi bỏ lỡ ---------- */
export function rootCauseFor(h, days = 30) {
  const mr = state.missReasons || {};
  const counts = {}; let total = 0;
  const now = today();
  for (let i = 0; i < days; i++) {
    const k = dkey(addDays(now, -i));
    const r = mr[k] && mr[k][h.id];
    if (r) { counts[r] = (counts[r] || 0) + 1; total++; }
  }
  if (total < 3) return null;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!top || top[1] / total < 0.5) return null;
  return { reason: top[0], count: top[1], total, pct: Math.round((top[1] / total) * 100) };
}

/* ---------- Insight & lời khuyên (dựa trên luật + nguyên nhân gốc + xoay vòng ngày) ---------- */
const MILESTONES = [7, 14, 21, 30, 50, 66, 100, 200, 365];

export function insights() {
  const out = [];
  const hs = activeHabits();
  const now = today();
  const add = (kind, title, body, prio) => out.push({ kind, title, body, prio });

  if (!hs.length) {
    add('tip', t('rule.startTitle'), t('rule.startBody'), 100);
    return out;
  }
  const loggedDays = Object.keys(state.logs).length;
  if (loggedDays < 5) add('tip', t('rule.moreTitle'), t('rule.moreBody', { n: loggedDays }), 40);

  for (const h of hs) {
    const age = daysBetween(createdDate(h), now);
    const bad = h.kind === 'bad';
    const verb = t(bad ? 'rule.verbBad' : 'rule.verbGood');
    const st = currentStreak(h);
    const doneToday = isDone(h, now);

    if (brokeYesterday(h)) {
      add('habit', t('rule.brokeTitle', { name: h.name }), t('rule.brokeBody'), 95);
    }

    const rc = rootCauseFor(h, 30);
    if (rc) {
      add('habit', t('rule.rootTitle', { name: h.name, reason: t(`miss.${rc.reason}`) }),
        t('rule.rootBody', { pct: rc.pct, name: h.name, reason: t(`miss.${rc.reason}`).toLowerCase(), advice: t(`rule.rootAdvice.${rc.reason}`) }), 86);
    }

    if (!doneToday && isScheduled(h, now) && MILESTONES.includes(st + 1)) {
      add('win', t('rule.almostTitle', { n: st + 1 }), t('rule.almostBody', { name: h.name, cur: st, n: st + 1 }), 90);
    } else if (doneToday && MILESTONES.includes(st)) {
      add('win', t('rule.hitTitle', { n: st, name: h.name }), t('rule.hitBody'), 85);
    }

    if (age < 7) continue;
    const r14 = habitRate(h, 14);

    if (r14 !== null && r14 < 0.4) {
      const smaller = (h.target || 1) > 1
        ? t('rule.smallerNum', { a: h.target, b: Math.max(1, Math.ceil(h.target / 2)), unit: h.unit || '' })
        : t('rule.smallerBin');
      add('habit', t('rule.hardTitle', { name: h.name }), t('rule.hardBody', { verb, pct: pct(r14), smaller }), 80);
    } else if (r14 !== null && r14 >= 0.9 && age >= 14 && !bad) {
      add('win', t('rule.upTitle', { name: h.name }), t('rule.upBody', { pct: pct(r14) }), 50);
    }

    const wd = weekdayStats(h, 28);
    const tot = wd.reduce((a, x) => ({ s: a.s + x.s, c: a.c + x.c }), { s: 0, c: 0 });
    if (tot.s >= 10) {
      const overall = tot.c / tot.s;
      let worst = -1, worstR = 1;
      wd.forEach((x, i) => { if (x.s >= 3 && x.c / x.s < worstR) { worstR = x.c / x.s; worst = i; } });
      if (worst >= 0 && worstR <= overall - 0.3) {
        const dow = dowLong(worst);
        add('habit', t('rule.dowTitle', { dow }), t('rule.dowBody', { verb, name: h.name, c: wd[worst].c, s: wd[worst].s, dow, pct: pct(overall) }), 75);
      }
    }
  }

  const good = hs.filter(h => h.kind !== 'bad' && daysBetween(createdDate(h), now) >= 7)
    .map(h => ({ h, r: habitRate(h, 14) })).filter(x => x.r !== null);
  const strong = good.filter(x => x.r >= 0.75).sort((a, b) => b.r - a.r)[0];
  const weak = good.filter(x => x.r < 0.6).sort((a, b) => a.r - b.r)[0];
  if (strong && weak && strong.h.id !== weak.h.id) {
    add('tip', t('rule.stackTitle'), t('rule.stackBody', {
      strong: strong.h.name, pct: pct(strong.r),
      strongLow: strong.h.name.toLowerCase(), weakLow: weak.h.name.toLowerCase(),
    }), 60);
  }

  const moodDays = Object.keys(state.moods);
  if (moodDays.length >= 8) {
    let bestH = null;
    for (const h of hs) {
      const yes = [], no = [];
      for (const k of moodDays) {
        const d = parseKey(k); if (!isScheduled(h, d)) continue;
        (isDone(h, d) ? yes : no).push(state.moods[k]);
      }
      if (yes.length >= 4 && no.length >= 4) {
        const a = yes.reduce((x, y) => x + y, 0) / yes.length, b = no.reduce((x, y) => x + y, 0) / no.length;
        if (a - b >= 0.5 && (!bestH || a - b > bestH.diff)) bestH = { h, diff: a - b, pctUp: Math.round(((a - b) / b) * 100) };
      }
    }
    if (bestH) {
      const what = t(bestH.h.kind === 'bad' ? 'rule.moodWhatBad' : 'rule.moodWhatGood', { name: bestH.h.name });
      add('mood', t('rule.moodUpTitle', { pct: bestH.pctUp }), t('rule.moodUpBody', { what }), 65);
    }
    const m1 = avgMood(7, 0), m0 = avgMood(7, 7);
    if (m1 !== null && m0 !== null && m0 - m1 >= 0.7) {
      add('mood', t('rule.moodDownTitle'), t('rule.moodDownBody'), 88);
    }
  }

  for (const g of state.goals.filter(g => !g.doneAt)) {
    const s = goalStatus(g), p = goalProgress(g), left = goalDaysLeft(g);
    if (s.key === 'behind') {
      const need = goalNeededPerWeek(g);
      const needTxt = need !== null ? t('rule.gNeed', { n: fmtNum(Math.abs(need)), unit: g.unit || '' }) : '';
      add('goal', t('rule.gBehindTitle', { title: g.title }), t('rule.gBehindBody', { p: pct(p), e: pct(goalExpected(g)), left, need: needTxt }), 78);
    } else if (s.key === 'ahead') {
      add('win', t('rule.gAheadTitle', { title: g.title }), t('rule.gAheadBody', { p: pct(p) }), 45);
    } else if (s.key === 'late') {
      add('goal', t('rule.gLateTitle', { title: g.title }), t('rule.gLateBody', { n: -left, p: pct(p) }), 70);
    } else if (s.key === 'done') {
      add('win', t('rule.gDoneTitle', { title: g.title }), t('rule.gDoneBody'), 92);
    }
    if (!(g.habitIds || []).length) {
      add('tip', t('rule.gNoHabitTitle', { title: g.title }), t('rule.gNoHabitBody'), 35);
    }
  }

  const r7 = overallRate(7), rp = overallRate(7, 7);
  if (r7 !== null && rp !== null && r7 - rp >= 0.15) add('win', t('rule.ovUpTitle'), t('rule.ovUpBody', { r: pct(r7), d: pct(r7 - rp) }), 55);
  if (r7 !== null && rp !== null && rp - r7 >= 0.15) add('habit', t('rule.ovDownTitle'), t('rule.ovDownBody', { rp: pct(rp), r: pct(r7) }), 72);
  if (hs.length > 6) add('tip', t('rule.tooManyTitle'), t('rule.tooManyBody', { n: hs.length }), 30);

  const daily = dailyAdvice(now);
  out.push({ kind: 'daily', title: daily.title, body: daily.body, prio: 105 });

  return out.sort((a, b) => b.prio - a.prio);
}

// Trả về 1 lời khuyên chiến lược thay đổi tuần tự mỗi ngày (đảm bảo không trùng 2 ngày liên tiếp).
export function dailyAdvice(d = today()) {
  const hs = activeHabits();
  const gs = state.goals.filter(g => !g.doneAt);
  const dayNum = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const focusHabit = hs.length ? hs[dayNum % hs.length].name : t('daily.fallbackHabit');
  const focusGoal = gs.length ? gs[dayNum % gs.length].title : t('daily.fallbackGoal');
  const count = 10;
  const idx = ((dayNum % count) + count) % count;
  return {
    title: t(`daily.${idx}.title`, { habit: focusHabit, goal: focusGoal }),
    body: t(`daily.${idx}.body`, { habit: focusHabit, goal: focusGoal }),
  };
}

export function fmtNum(v) { return Math.round(v * 10) / 10; }
