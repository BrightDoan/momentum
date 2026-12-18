// Lưu trữ dữ liệu cục bộ trên máy (localStorage) + tiện ích ngày tháng.
const KEY = 'momentum.v1';

export const CATS = {
  health:  { label: 'Sức khỏe',  bg: '#6C4CF1', fg: '#ffffff' },
  study:   { label: 'Học tập',   bg: '#FFC93C', fg: '#151515' },
  work:    { label: 'Công việc', bg: '#151515', fg: '#ffffff' },
  mind:    { label: 'Tinh thần', bg: '#C5DC6E', fg: '#151515' },
  finance: { label: 'Tài chính', bg: '#8EC5FF', fg: '#151515' },
};
export const BAD = { bg: '#E0524A', fg: '#ffffff' };

const empty = () => ({ version: 1, profile: { name: '', lang: 'vi', theme: 'light' }, habits: [], goals: [], logs: {}, moods: {}, journals: {} });

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version) return { ...empty(), ...s, profile: { ...empty().profile, ...(s.profile || {}) } };
  } catch (e) { /* dữ liệu hỏng -> bắt đầu mới */ }
  return empty();
}

export let state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { alert('Không lưu được dữ liệu: bộ nhớ đầy?'); }
}

export function replaceState(s) {
  state = { ...empty(), ...s, profile: { ...empty().profile, ...(s.profile || {}) } };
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
  save();
}
