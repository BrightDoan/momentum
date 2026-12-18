import test from 'node:test';
import assert from 'node:assert/strict';

// Mock localStorage cho môi trường Node test
const mem = new Map();
globalThis.localStorage = {
  getItem: k => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); },
  removeItem: k => { mem.delete(k); },
  clear: () => { mem.clear(); },
};

const store = await import('../js/store.js');
const A = await import('../js/analytics.js');

test('SHA-256 PIN hashing, verification, and legacy plaintext auto-migration', async () => {
  const u = await store.createUser('Minh', '#6C4CF1', '2580', { onboardingDone: true });
  assert.equal(u.pin, '', 'Plaintext PIN must never be stored');
  assert.ok(u.pinHash.length >= 16, 'PIN hash must be populated');
  assert.ok(store.userHasPin(u));
  assert.equal(await store.verifyUserPin(u, '2580'), true);
  assert.equal(await store.verifyUserPin(u, '0000'), false);

  // Mô phỏng user cũ lưu PIN plaintext v2.x -> tự động nâng cấp sang hash khi xác thực đúng
  const legacy = { id: u.id, name: 'Old', pin: '1357', pinHash: '', pinSalt: '' };
  assert.equal(await store.verifyUserPin(legacy, '1357'), true);
});

test('validateAndMigrateBackup rejects corrupt input and sanitizes valid backups with photos', () => {
  assert.equal(store.validateAndMigrateBackup(null).ok, false);
  assert.equal(store.validateAndMigrateBackup({ habits: 'bad', goals: [] }).ok, false);

  const res = store.validateAndMigrateBackup({
    version: 1,
    profile: { name: 'Lan', lang: 'vi', theme: 'dark' },
    habits: [
      { id: 'h1', name: 'Đọc sách', cat: 'invalid_cat', days: [1, 2, 3, 99], target: 0 },
      { bad: true },
    ],
    goals: [{ id: 'g1', title: 'Đọc 12 cuốn', milestones: [{ title: 'Cuốn 1', done: true }] }],
    logs: { '2026-12-18': { h1: 1 }, 'not-a-date': { h1: 1 } },
    _photos: [
      { id: 'p1', dayKey: '2026-12-18', weekId: '2026-12-14', habitId: 'h1', dataUrl: 'data:image/jpeg;base64,AAA' },
      { id: 'p2', dayKey: '2026-12-18', dataUrl: 'javascript:alert(1)' },
    ],
  });

  assert.equal(res.ok, true);
  assert.equal(res.state.habits.length, 1);
  assert.equal(res.state.habits[0].cat, 'health', 'Invalid category falls back to health');
  assert.deepEqual(res.state.habits[0].days, [1, 2, 3]);
  assert.equal(res.state.habits[0].target, 1);
  assert.equal(Object.keys(res.state.logs).length, 1, 'Invalid date keys stripped');
  assert.equal(res.photos.length, 1, 'Non-image dataUrl rejected');
});

test('analytics currentStreak, bestStreak, and Streak Freeze protection', async () => {
  await store.createUser('Tester', '#6C4CF1', '1111', { onboardingDone: true });
  const now = store.today();
  const h = {
    id: 'h_run', name: 'Chạy bộ', kind: 'good', cat: 'health',
    days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '',
    created: store.dkey(store.addDays(now, -10)), archived: false,
  };
  store.state.habits.push(h);

  // Hoàn thành hôm nay, bỏ hôm qua (nhưng dùng freeze), hoàn thành 2 & 3 ngày trước -> chuỗi = 4
  store.setCount(h.id, store.dkey(now), 1);
  store.freezeDay(h.id, store.dkey(store.addDays(now, -1)));
  store.setCount(h.id, store.dkey(store.addDays(now, -2)), 1);
  store.setCount(h.id, store.dkey(store.addDays(now, -3)), 1);

  assert.equal(A.currentStreak(h), 4);
  assert.equal(A.longestStreak(h), 4);
  assert.ok(A.momentumScore() > 0);
});

test('weeklyProgress tracks flexible N-times/week habits and moodEnergyStats correlates completion', async () => {
  await store.createUser('WeeklyTester', '#6C4CF1', '2222', { onboardingDone: true });
  const now = store.today();
  const wk = {
    id: 'h_gym', name: 'Tập gym', kind: 'good', cat: 'health',
    days: [0, 1, 2, 3, 4, 5, 6], weeklyTarget: 3, target: 1, unit: '',
    created: store.dkey(store.addDays(now, -7)), archived: false,
  };
  store.state.habits.push(wk);
  store.setCount(wk.id, store.dkey(now), 1);
  store.setCount(wk.id, store.dkey(store.addDays(now, -2)), 1);
  store.setCount(wk.id, store.dkey(store.addDays(now, -4)), 1);
  store.state.moods[store.dkey(now)] = 5;
  store.state.energy[store.dkey(now)] = 'high';

  assert.equal(A.habitRate(wk, 7), 1, '3 completions in 7 days for 3x/week habit should be 100%');
  assert.equal(A.brokeYesterday(wk), false, 'Flexible weekly habit must not trigger brokeYesterday on rest day');
  assert.ok(A.currentStreak(wk) >= 1);

  const me = A.moodEnergyStats(30);
  assert.equal(me.hasAny, true);
  assert.equal(me.goodMood, 100);
  assert.equal(me.highE, 100);
});
