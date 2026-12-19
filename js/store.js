// Lưu trữ dữ liệu cục bộ độc lập theo từng người dùng (Multi-User Local Profiles, v3.0).
// Bao gồm hash PIN (SHA-256 + salt), kiểm tra hợp lệ dữ liệu import và cảnh báo đầy bộ nhớ.
const LEGACY_KEY = 'momentum.v1';
const USERS_KEY = 'momentum.users.v1';
const userDataKey = id => `momentum.u.${id}`;

export const CATS = {
  health:  { label: 'Sức khỏe',  bg: '#6C4CF1', fg: '#ffffff' },
  study:   { label: 'Học tập',   bg: '#FFC93C', fg: '#151515' },
  work:    { label: 'Công việc', bg: '#151515', fg: '#ffffff' },
  mind:    { label: 'Tinh thần', bg: '#C5DC6E', fg: '#151515' },
  finance: { label: 'Tài chính', bg: '#8EC5FF', fg: '#151515' },
};
export const BAD = { bg: '#E0524A', fg: '#ffffff' };
export const AVATAR_COLORS = ['#6C4CF1', '#E0524A', '#151515', '#2F9E44', '#D97706'];

export let storageWarning = false;
let storageListener = null;
export function onStorageError(fn) { storageListener = fn; }

const empty = (name = '') => ({
  version: 3,
  profile: { name, lang: 'vi', theme: 'auto', onboardingDone: false, bio: null },
  habits: [],
  goals: [],
  logs: {},
  moods: {},
  journals: {},
  energy: {},
  missReasons: {},
  frozen: {},
  sosWins: 0,
});

/* ---------- Hash PIN (SHA-256 + salt qua Web Crypto, fallback an toàn) ---------- */
export async function hashPin(pin, salt) {
  const clean = String(pin || '').replace(/\D/g, '').slice(0, 4);
  if (!clean) return '';
  const payload = `${salt}:${clean}:momentum.v3`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback cho ngữ cảnh không phải HTTPS (vd file://)
  let h = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fnv_' + (h >>> 0).toString(16);
}

export function userHasPin(u) {
  return !!(u && (u.pinHash || u.pin));
}

export async function setUserPin(userId, rawPin) {
  const u = registry.users.find(x => x.id === userId);
  if (!u) return;
  const clean = String(rawPin || '').replace(/\D/g, '').slice(0, 4);
  if (!clean) {
    u.pin = '';
    u.pinHash = '';
    u.pinSalt = '';
  } else {
    const salt = uid();
    u.pinSalt = salt;
    u.pinHash = await hashPin(clean, salt);
    u.pin = ''; // Không lưu plaintext
  }
  saveRegistry();
}

export async function verifyUserPin(u, enteredPin) {
  if (!u || !userHasPin(u)) return true;
  const clean = String(enteredPin || '').replace(/\D/g, '').slice(0, 4);
  if (clean.length !== 4) return false;
  if (u.pinHash && u.pinSalt) {
    const h = await hashPin(clean, u.pinSalt);
    return h === u.pinHash;
  }
  // Tự động nâng cấp PIN plaintext cũ (v2.x) sang SHA-256 + salt sau khi khớp
  if (u.pin && clean === u.pin) {
    await setUserPin(u.id, clean);
    return true;
  }
  return false;
}

/* ---------- Registry & User State ---------- */
function safeGet(k) {
  try { return typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null; }
  catch { return null; }
}
function safeSet(k, v) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(k, v);
    storageWarning = false;
    return true;
  } catch (e) {
    storageWarning = true;
    if (storageListener) storageListener(e);
    return false;
  }
}

function loadRegistry() {
  try {
    const reg = JSON.parse(safeGet(USERS_KEY));
    if (reg && Array.isArray(reg.users) && reg.users.length) {
      if (!reg.users.some(u => u.id === reg.activeId)) reg.activeId = reg.users[0].id;
      return reg;
    }
  } catch { /* khởi tạo mới */ }

  // Tự động di chuyển dữ liệu v1/v2.1 sang người dùng mặc định (không mất dữ liệu cũ)
  try {
    const legacy = JSON.parse(safeGet(LEGACY_KEY));
    if (legacy && legacy.version) {
      const legacyName = (legacy.profile && legacy.profile.name) || '';
      legacy.profile = { ...(legacy.profile || {}), onboardingDone: true };
      safeSet(userDataKey('u_default'), JSON.stringify(legacy));
      const reg = {
        activeId: 'u_default',
        users: [{ id: 'u_default', name: legacyName || 'Người dùng 1', color: '#6C4CF1', pin: '', pinHash: '', pinSalt: '' }],
      };
      safeSet(USERS_KEY, JSON.stringify(reg));
      return reg;
    }
  } catch { /* bỏ qua nếu hỏng */ }

  return { activeId: null, users: [] };
}

let registry = loadRegistry();

function saveRegistry() {
  safeSet(USERS_KEY, JSON.stringify(registry));
}

function loadUserState(userId) {
  if (!userId) return empty('');
  try {
    const s = JSON.parse(safeGet(userDataKey(userId)));
    if (s && s.version) {
      const hasLegacyData = (s.habits && s.habits.length > 0) || (s.goals && s.goals.length > 0) || (s.logs && Object.keys(s.logs).length > 0);
      const prof = { ...empty().profile, ...(s.profile || {}) };
      if (hasLegacyData && s.profile && s.profile.onboardingDone === undefined) prof.onboardingDone = true;
      return {
        ...empty(),
        ...s,
        version: 3,
        profile: prof,
      };
    }
  } catch { /* dữ liệu hỏng -> tạo mới */ }
  const u = registry.users.find(x => x.id === userId);
  return empty(u ? u.name : '');
}

export let state = loadUserState(registry.activeId);

export function getUsers() { return registry.users; }
export function hasUsers() { return registry.users.length > 0; }
export function getActiveUserId() { return registry.activeId; }
export function getActiveUser() { return registry.users.find(u => u.id === registry.activeId) || registry.users[0] || { id: '', name: '', color: '#6C4CF1', pin: '', pinHash: '', pinSalt: '' }; }
export function needsOnboarding() { return !registry.users.length || !registry.activeId || !state.profile?.onboardingDone; }

export function save() {
  if (!registry.activeId) return;
  safeSet(userDataKey(registry.activeId), JSON.stringify(state));
}

export function updateActiveUserMeta(patch) {
  const u = registry.users.find(x => x.id === registry.activeId);
  if (!u) return;
  Object.assign(u, patch);
  saveRegistry();
}

export function switchUser(id) {
  if (!registry.users.some(u => u.id === id)) return false;
  registry.activeId = id;
  saveRegistry();
  state = loadUserState(id);
  return true;
}

export async function createUser(name, color = '#6C4CF1', pin = '', extraProfile = {}) {
  const id = 'u_' + uid();
  const cleanName = String(name || '').trim() || `User ${registry.users.length + 1}`;
  const cleanPin = String(pin || '').replace(/\D/g, '').slice(0, 4);
  const lang = extraProfile.lang || state.profile?.lang || 'vi';
  const theme = extraProfile.theme || state.profile?.theme || 'auto';
  const pinSalt = cleanPin ? uid() : '';
  const pinHash = cleanPin ? await hashPin(cleanPin, pinSalt) : '';
  const user = { id, name: cleanName, color: color || '#6C4CF1', pin: '', pinHash, pinSalt };
  registry.users.push(user);
  registry.activeId = id;
  saveRegistry();
  state = {
    ...empty(cleanName),
    profile: { ...empty(cleanName).profile, lang, theme, ...extraProfile, name: cleanName },
  };
  save();
  return user;
}

export function deleteUser(id) {
  if (registry.users.length <= 1) return false;
  registry.users = registry.users.filter(u => u.id !== id);
  try { if (typeof localStorage !== 'undefined') localStorage.removeItem(userDataKey(id)); } catch {}
  if (registry.activeId === id) {
    registry.activeId = registry.users[0].id;
    state = loadUserState(registry.activeId);
  }
  saveRegistry();
  return true;
}

export function getUserHabitCount(id) {
  try {
    const s = JSON.parse(safeGet(userDataKey(id)));
    return s && Array.isArray(s.habits) ? s.habits.filter(h => !h.archived).length : 0;
  } catch { return 0; }
}

/* ---------- Kiểm tra & di chuyển dữ liệu Import (v3.0 Schema Validation) ---------- */
const VALID_CATS = new Set(Object.keys(CATS));
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const isDateKey = k => /^\d{4}-\d{2}-\d{2}$/.test(String(k));

export function validateAndMigrateBackup(raw) {
  if (!isObj(raw)) return { ok: false, error: 'root' };
  if (!Array.isArray(raw.habits) || !Array.isArray(raw.goals)) return { ok: false, error: 'arrays' };

  const habits = raw.habits
    .filter(h => isObj(h) && typeof h.name === 'string' && h.name.trim())
    .map(h => ({
      id: typeof h.id === 'string' && h.id ? h.id : uid(),
      name: h.name.trim().slice(0, 80),
      minVersion: typeof h.minVersion === 'string' ? h.minVersion.trim().slice(0, 120) : '',
      kind: h.kind === 'bad' ? 'bad' : 'good',
      cat: VALID_CATS.has(h.cat) ? h.cat : 'health',
      days: Array.isArray(h.days) && h.days.length ? [...new Set(h.days.map(Number).filter(n => n >= 0 && n <= 6))] : [0, 1, 2, 3, 4, 5, 6],
      weeklyTarget: Number(h.weeklyTarget) >= 1 && Number(h.weeklyTarget) <= 6 ? Math.round(Number(h.weeklyTarget)) : 0,
      requirePhoto: !!h.requirePhoto,
      target: Math.max(1, Math.min(999, Number(h.target) || 1)),
      unit: typeof h.unit === 'string' ? h.unit.trim().slice(0, 20) : '',
      time: typeof h.time === 'string' && /^\d{2}:\d{2}$/.test(h.time) ? h.time : '',
      tags: Array.isArray(h.tags) ? h.tags.map(x => String(x).trim().slice(0, 24)).filter(Boolean).slice(0, 6) : [],
      created: isDateKey(h.created) ? h.created : dkey(),
      archived: !!h.archived,
    }));

  const goals = raw.goals
    .filter(g => isObj(g) && typeof g.title === 'string' && g.title.trim())
    .map(g => ({
      id: typeof g.id === 'string' && g.id ? g.id : uid(),
      title: g.title.trim().slice(0, 100),
      why: typeof g.why === 'string' ? g.why.trim().slice(0, 240) : '',
      cat: VALID_CATS.has(g.cat) ? g.cat : 'health',
      type: g.type === 'number' ? 'number' : 'milestones',
      start: Number(g.start) || 0,
      current: Number(g.current) || 0,
      target: Number(g.target) || 0,
      unit: typeof g.unit === 'string' ? g.unit.trim().slice(0, 20) : '',
      deadline: isDateKey(g.deadline) ? g.deadline : '',
      created: isDateKey(g.created) ? g.created : dkey(),
      doneAt: isDateKey(g.doneAt) ? g.doneAt : undefined,
      habitIds: Array.isArray(g.habitIds) ? g.habitIds.filter(x => typeof x === 'string') : [],
      history: Array.isArray(g.history) ? g.history.filter(x => isObj(x) && isDateKey(x.k)) : [],
      milestones: Array.isArray(g.milestones)
        ? g.milestones.filter(m => isObj(m) && typeof m.title === 'string' && m.title.trim())
            .map(m => ({ id: typeof m.id === 'string' && m.id ? m.id : uid(), title: m.title.trim().slice(0, 120), done: !!m.done }))
        : [],
    }));

  const cleanDateMap = (m, valCheck) => {
    const out = {};
    if (!isObj(m)) return out;
    for (const [k, v] of Object.entries(m)) {
      if (isDateKey(k) && valCheck(v)) out[k] = v;
    }
    return out;
  };

  const profRaw = isObj(raw.profile) ? raw.profile : {};
  const cleanState = {
    version: 3,
    profile: {
      name: typeof profRaw.name === 'string' ? profRaw.name.trim().slice(0, 30) : (state.profile?.name || ''),
      lang: profRaw.lang === 'en' ? 'en' : 'vi',
      theme: ['light', 'dark', 'auto'].includes(profRaw.theme) ? profRaw.theme : 'auto',
      onboardingDone: true,
      bio: isObj(profRaw.bio) ? profRaw.bio : null,
      lastBackupAt: isDateKey(profRaw.lastBackupAt) ? profRaw.lastBackupAt : undefined,
    },
    habits,
    goals,
    logs: cleanDateMap(raw.logs, isObj),
    moods: cleanDateMap(raw.moods, v => Number(v) >= 1 && Number(v) <= 5),
    journals: cleanDateMap(raw.journals, v => typeof v === 'string'),
    energy: cleanDateMap(raw.energy, v => ['low', 'normal', 'high'].includes(v)),
    missReasons: cleanDateMap(raw.missReasons, isObj),
    frozen: cleanDateMap(raw.frozen, isObj),
    sosWins: Math.max(0, Number(raw.sosWins) || 0),
  };

  const photos = Array.isArray(raw._photos)
    ? raw._photos.filter(p => isObj(p) && typeof p.dataUrl === 'string' && p.dataUrl.startsWith('data:image/') && isDateKey(p.dayKey))
        .map(p => ({
          id: typeof p.id === 'string' && p.id ? p.id : uid(),
          weekId: isDateKey(p.weekId) ? p.weekId : p.dayKey,
          dayKey: p.dayKey,
          habitId: typeof p.habitId === 'string' ? p.habitId : '',
          habitName: typeof p.habitName === 'string' ? p.habitName.slice(0, 80) : '',
          habitColor: typeof p.habitColor === 'string' ? p.habitColor : '#6C4CF1',
          caption: typeof p.caption === 'string' ? p.caption.slice(0, 100) : '',
          dataUrl: p.dataUrl,
          createdAt: Number(p.createdAt) || Date.now(),
        }))
    : [];

  return { ok: true, state: cleanState, photos };
}

export function replaceState(s) {
  state = {
    ...empty(),
    ...s,
    version: 3,
    profile: { ...empty().profile, ...(s.profile || {}) },
  };
  if (state.profile.name) updateActiveUserMeta({ name: state.profile.name });
  save();
}

export function resetState() {
  const u = getActiveUser();
  replaceState(empty(u ? u.name : ''));
}

/* ---------- Ngày tháng (theo giờ địa phương) ---------- */
export const pad = n => String(n).padStart(2, '0');
export const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseKey = k => { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const daysBetween = (a, b) => Math.round((b - a) / 86400000);
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

/* ---------- Check-in ---------- */
export function getCount(hid, k) { return (state.logs[k] && state.logs[k][hid]) || 0; }

export function setCount(hid, k, v) {
  if (!state.logs[k]) state.logs[k] = {};
  if (v <= 0) delete state.logs[k][hid]; else state.logs[k][hid] = v;
  if (!Object.keys(state.logs[k]).length) delete state.logs[k];
  if (v > 0 && state.missReasons && state.missReasons[k] && state.missReasons[k][hid]) {
    delete state.missReasons[k][hid];
    if (!Object.keys(state.missReasons[k]).length) delete state.missReasons[k];
  }
  save();
}

export function isFrozenDay(hid, k) { return !!(state.frozen && state.frozen[k] && state.frozen[k][hid]); }

export function freezeDay(hid, k) {
  state.frozen ||= {};
  state.frozen[k] ||= {};
  state.frozen[k][hid] = true;
  save();
}

export function setMissReason(hid, k, reason) {
  state.missReasons ||= {};
  if (!reason) {
    if (state.missReasons[k]) {
      delete state.missReasons[k][hid];
      if (!Object.keys(state.missReasons[k]).length) delete state.missReasons[k];
    }
  } else {
    state.missReasons[k] ||= {};
    state.missReasons[k][hid] = reason;
  }
  save();
}
