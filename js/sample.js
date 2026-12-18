// Dữ liệu mẫu v2.0 (45 ngày lịch sử, nhật ký biết ơn, phiên bản 2 phút, lý do bỏ lỡ).
import { dkey, addDays, today, uid, state } from './store.js';
import { getLang } from './i18n.js';

export function makeSample(name, lang = getLang()) {
  const en = lang === 'en';
  const now = today();
  const created = dkey(addDays(now, -45));
  const all = [0, 1, 2, 3, 4, 5, 6];
  const run = {
    id: uid(), name: en ? 'Run 20 minutes' : 'Chạy bộ 20 phút',
    minVersion: en ? 'Walk 2 minutes outside' : 'Đi bộ 2 phút ngoài trời',
    kind: 'good', cat: 'health', tags: en ? ['Morning', 'Priority'] : ['Buổi sáng', 'Quan trọng'],
    days: all, target: 1, unit: '', time: '07:00', created,
  };
  const read = {
    id: uid(), name: en ? 'Read 10 pages' : 'Đọc 10 trang sách',
    minVersion: en ? 'Read 1 page' : 'Đọc 1 trang sách',
    kind: 'good', cat: 'study', tags: en ? ['Evening'] : ['Buổi tối'],
    days: all, target: 1, unit: '', time: '21:00', created,
  };
  const water = {
    id: uid(), name: en ? 'Drink water' : 'Uống nước',
    minVersion: en ? 'Drink 2 cups' : 'Uống 2 cốc nước',
    kind: 'good', cat: 'health', tags: en ? ['At home'] : ['Tại nhà'],
    days: all, target: 8, unit: en ? 'cups' : 'cốc', time: '', created,
  };
  const tiktok = {
    id: uid(), name: en ? 'No late-night TikTok' : 'Không lướt TikTok khuya',
    minVersion: en ? 'Phone away 15 min before bed' : 'Để điện thoại xa giường 15 phút',
    kind: 'bad', cat: 'mind', tags: en ? ['Evening', 'Priority'] : ['Buổi tối', 'Quan trọng'],
    days: all, target: 1, unit: '', time: '23:00', created,
  };
  const med = {
    id: uid(), name: en ? 'Meditate 5 minutes' : 'Thiền 5 phút',
    minVersion: en ? '5 deep breaths' : 'Hít thở sâu 5 nhịp',
    kind: 'good', cat: 'mind', tags: en ? ['Morning', '2-min'] : ['Buổi sáng', '2 phút'],
    days: [1, 2, 3, 4, 5], target: 1, unit: '', time: '06:30', created,
  };
  const finance = {
    id: uid(), name: en ? 'Log daily expenses' : 'Ghi chi tiêu cuối ngày',
    minVersion: en ? 'Check wallet balance' : 'Xem nhanh số dư ví',
    kind: 'good', cat: 'finance', tags: en ? ['Evening', '2-min'] : ['Buổi tối', '2 phút'],
    days: [1, 2, 3, 4, 5], target: 1, unit: '', time: '21:30', created,
  };
  const habits = [run, read, water, tiktok, med, finance];

  const logs = {}, moods = {}, missReasons = {};
  const set = (k, id, v) => { if (v > 0) (logs[k] ||= {})[id] = v; };
  for (let i = 45; i >= 1; i--) {
    const d = addDays(now, -i), k = dkey(d), dow = d.getDay(), weekend = dow === 0 || dow === 6;
    const runDone = i <= 12 ? true : Math.random() < (weekend ? 0.25 : 0.85);
    const medDone = !weekend && Math.random() < 0.82;
    const readDone = Math.random() < (medDone ? 0.65 : 0.3);
    const tkDone = Math.random() < (weekend ? 0.35 : 0.72);
    const finDone = !weekend && Math.random() < 0.75;
    set(k, run.id, runDone ? 1 : 0);
    set(k, med.id, medDone ? 1 : 0);
    set(k, read.id, readDone ? 1 : 0);
    set(k, tiktok.id, tkDone ? 1 : 0);
    set(k, finance.id, finDone ? 1 : 0);
    set(k, water.id, Math.random() < 0.5 ? 8 : 3 + Math.floor(Math.random() * 5));
    if (!readDone && i <= 20) (missReasons[k] ||= {})[read.id] = Math.random() < 0.75 ? 'tired' : 'forgot';
    if (!tkDone && i <= 20) (missReasons[k] ||= {})[tiktok.id] = 'unmotivated';
    if (Math.random() < 0.85) moods[k] = Math.max(1, Math.min(5, 2 + (runDone ? 2 : 0) + (tkDone ? 1 : 0) - Math.floor(Math.random() * 2)));
  }
  set(dkey(now), water.id, 3);

  const journals = en
    ? {
        [dkey(addDays(now, -1))]: 'Grateful for a quiet morning run and finishing a tough task at work.',
        [dkey(addDays(now, -2))]: 'Grateful for dinner with family and getting to bed before 11pm.',
        [dkey(addDays(now, -4))]: 'Grateful for good health and a helpful call with an old friend.',
      }
    : {
        [dkey(addDays(now, -1))]: 'Biết ơn buổi chạy sáng mát mẻ và đã hoàn thành xong việc khó trong ngày.',
        [dkey(addDays(now, -2))]: 'Biết ơn bữa cơm tối ấm áp cùng gia đình và đi ngủ sớm trước 23h.',
        [dkey(addDays(now, -4))]: 'Biết ơn sức khỏe ổn định và cuộc trò chuyện vui vẻ với người bạn cũ.',
      };

  const goals = [
    {
      id: uid(), title: en ? 'Lose 5kg' : 'Giảm 5kg',
      why: en ? 'Feel healthier, more confident, and have more energy for family.' : 'Để khỏe hơn, tự tin hơn và có nhiều năng lượng cho gia đình.',
      cat: 'health', type: 'number', start: 70, target: 65, current: 68.4, unit: 'kg',
      deadline: dkey(addDays(now, 60)), created, habitIds: [run.id, water.id], milestones: [],
      history: [{ d: created, v: 70 }, { d: dkey(addDays(now, -20)), v: 69.1 }, { d: dkey(addDays(now, -3)), v: 68.4 }],
    },
    {
      id: uid(), title: en ? 'Read 20 books' : 'Đọc 20 cuốn sách',
      why: en ? 'Broaden my perspective and replace mindless scrolling.' : 'Mở rộng hiểu biết và bớt thời gian lướt điện thoại vô ích.',
      cat: 'study', type: 'number', start: 0, target: 20, current: 7, unit: en ? 'books' : 'cuốn',
      deadline: dkey(addDays(now, 45)), created: dkey(addDays(now, -200)), habitIds: [read.id], milestones: [],
      history: [{ d: dkey(addDays(now, -200)), v: 0 }, { d: dkey(addDays(now, -10)), v: 7 }],
    },
    {
      id: uid(), title: en ? 'Finish React course' : 'Hoàn thành khóa học React',
      why: en ? 'Transition into a front-end engineering role.' : 'Để chuyển sang công việc lập trình front-end.',
      cat: 'work', type: 'milestones', start: 0, target: 0, current: 0, unit: '',
      deadline: dkey(addDays(now, 30)), created: dkey(addDays(now, -20)), habitIds: [], history: [],
      milestones: [
        { id: uid(), title: 'JSX & Components', done: true },
        { id: uid(), title: 'State & Hooks', done: true },
        { id: uid(), title: 'Router & API', done: false },
        { id: uid(), title: en ? 'Final capstone project' : 'Dự án cuối khóa', done: false },
      ],
    },
  ];
  const defaultName = (!name || name === 'Minh' || name === 'Alex') ? (en ? 'Alex' : 'Minh') : name;
  return {
    version: 2,
    profile: { name: defaultName, lang, theme: state.profile?.theme || 'light' },
    habits, goals, logs, moods, journals,
    energy: {}, missReasons, frozen: {}, sosWins: 2,
  };
}
