// Lưu trữ dữ liệu cục bộ trên máy (localStorage) + tiện ích ngày tháng (v2.0).
const KEY = 'momentum.v1';

export const CATS = {
  health:  { label: 'Sức khỏe',  bg: '#6C4CF1', fg: '#ffffff' },
  study:   { label: 'Học tập',   bg: '#FFC93C', fg: '#151515' },
  work:    { label: 'Công việc', bg: '#151515', fg: '#ffffff' },
  mind:    { label: 'Tinh thần', bg: '#C5DC6E', fg: '#151515' },
  finance: { label: 'Tài chính', bg: '#8EC5FF', fg: '#151515' },
};
export const BAD = { bg: '#E0524A', fg: '#ffffff' };

const empty = () => ({
  version: 2,
  profile: { name: '', lang: 'vi', theme: 'light' },
  habits: [],
  goals: [],
  logs: {},
  moods: {},
  journals: {},
  energy: {},       // { [dayKey]: 'high' | 'normal' | 'low' }
  missReasons: {},  // { [dayKey]: { [habitId]: 'forgot' | 'tired' | 'busy' | 'unmotivated' } }
  frozen: {},       // { [dayKey]: { [habitId]: true } }
  sosWins: 0,       // số lần vượt qua cơn thèm bằng SOS 90s
});

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version) {
      return {
        ...empty(),
        ...s,
        version: 2,
        profile: { ...empty().profile, ...(s.profile || {}) },
      };
    }
  } catch (e) { /* dữ liệu hỏng -> bắt đầu mới */ }
  return empty();
}

export let state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { alert('Không lưu được dữ liệu: bộ nhớ đầy?'); }
}

export function replaceState(s) {
  state = {
    ...empty(),
    ...s,
    version: 2,
    profile: { ...empty().profile, ...(s.profile || {}) },
  };
  save();
}

export function resetState() { replaceState(empty()); }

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
  // Nếu đã hoàn thành thì xóa lý do bỏ lỡ ngày đó (nếu có)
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
