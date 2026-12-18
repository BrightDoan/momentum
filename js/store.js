// Lưu trữ dữ liệu cục bộ độc lập theo từng người dùng (Multi-User Local Profiles, v2.2).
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

const empty = (name = '') => ({
  version: 2,
  profile: { name, lang: 'vi', theme: 'light', onboardingDone: false, bio: null },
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

function loadRegistry() {
  try {
    const reg = JSON.parse(localStorage.getItem(USERS_KEY));
    if (reg && Array.isArray(reg.users) && reg.users.length) {
      if (!reg.users.some(u => u.id === reg.activeId)) reg.activeId = reg.users[0].id;
      return reg;
    }
  } catch (e) { /* khởi tạo mới */ }

  // Tự động di chuyển dữ liệu v1/v2.1 sang người dùng mặc định (không mất dữ liệu cũ)
  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY));
    if (legacy && legacy.version) {
      const legacyName = (legacy.profile && legacy.profile.name) || '';
      legacy.profile = { ...(legacy.profile || {}), onboardingDone: true };
      localStorage.setItem(userDataKey('u_default'), JSON.stringify(legacy));
      const reg = {
        activeId: 'u_default',
        users: [{ id: 'u_default', name: legacyName || 'Người dùng 1', color: '#6C4CF1', pin: '' }],
      };
      try { localStorage.setItem(USERS_KEY, JSON.stringify(reg)); } catch (e) {}
      return reg;
    }
  } catch (e) { /* bỏ qua nếu hỏng */ }

  // Lần đầu tiên vào app: chưa có tài khoản -> kích hoạt luồng tạo tài khoản & PIN
  return { activeId: null, users: [] };
}

let registry = loadRegistry();

function saveRegistry() {
  try { localStorage.setItem(USERS_KEY, JSON.stringify(registry)); } catch (e) {}
}

function loadUserState(userId) {
  if (!userId) return empty('');
  try {
    const s = JSON.parse(localStorage.getItem(userDataKey(userId)));
    if (s && s.version) {
      const hasLegacyData = (s.habits && s.habits.length > 0) || (s.goals && s.goals.length > 0) || (s.logs && Object.keys(s.logs).length > 0);
      const prof = { ...empty().profile, ...(s.profile || {}) };
      if (hasLegacyData && s.profile && s.profile.onboardingDone === undefined) prof.onboardingDone = true;
      return {
        ...empty(),
        ...s,
        version: 2,
        profile: prof,
      };
    }
  } catch (e) { /* dữ liệu hỏng -> tạo mới */ }
  const u = registry.users.find(x => x.id === userId);
  return empty(u ? u.name : '');
}

export let state = loadUserState(registry.activeId);

export function getUsers() { return registry.users; }
export function hasUsers() { return registry.users.length > 0; }
export function getActiveUserId() { return registry.activeId; }
export function getActiveUser() { return registry.users.find(u => u.id === registry.activeId) || registry.users[0] || { id: '', name: '', color: '#6C4CF1', pin: '' }; }
export function needsOnboarding() { return !registry.users.length || !registry.activeId || !state.profile?.onboardingDone; }

export function save() {
  if (!registry.activeId) return;
  try { localStorage.setItem(userDataKey(registry.activeId), JSON.stringify(state)); }
  catch (e) { alert('Không lưu được dữ liệu: bộ nhớ đầy?'); }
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

export function createUser(name, color = '#6C4CF1', pin = '', extraProfile = {}) {
  const id = 'u_' + uid();
  const cleanName = String(name || '').trim() || `User ${registry.users.length + 1}`;
  const cleanPin = String(pin || '').replace(/\D/g, '').slice(0, 4);
  const lang = extraProfile.lang || state.profile?.lang || 'vi';
  const theme = extraProfile.theme || state.profile?.theme || 'light';
  const user = { id, name: cleanName, color: color || '#6C4CF1', pin: cleanPin };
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
  try { localStorage.removeItem(userDataKey(id)); } catch (e) {}
  if (registry.activeId === id) {
    registry.activeId = registry.users[0].id;
    state = loadUserState(registry.activeId);
  }
  saveRegistry();
  return true;
}

export function getUserHabitCount(id) {
  try {
    const s = JSON.parse(localStorage.getItem(userDataKey(id)));
    return s && Array.isArray(s.habits) ? s.habits.filter(h => !h.archived).length : 0;
  } catch { return 0; }
}

export function replaceState(s) {
  state = {
    ...empty(),
    ...s,
    version: 2,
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
