// Kho câu động lực song ngữ (offline). Chọn theo ngữ cảnh + ngày để mỗi ngày một câu.
import { getLang } from './i18n.js';

const Q = {
  vi: {
    general: {
      label: 'Động lực hôm nay',
      items: [
        ['Thành công là tổng của những nỗ lực nhỏ, lặp lại ngày qua ngày.', 'Robert Collier'],
        ['Bạn không cần phải vĩ đại để bắt đầu, nhưng phải bắt đầu để trở nên vĩ đại.', 'Zig Ziglar'],
        ['Mỗi hành động bạn làm là một lá phiếu cho con người bạn muốn trở thành.', 'James Clear'],
        ['Kỷ luật là cây cầu nối giữa mục tiêu và thành tựu.', 'Jim Rohn'],
        ['Tốt hơn 1% mỗi ngày, sau một năm bạn sẽ tốt hơn 37 lần.', 'James Clear'],
        ['Đừng đếm ngày, hãy làm cho mỗi ngày đều đáng giá.', 'Muhammad Ali'],
        ['Hành trình ngàn dặm bắt đầu từ một bước chân.', 'Lão Tử'],
        ['Bạn không vươn tới tầm mục tiêu, bạn rơi xuống tầm hệ thống của mình.', 'James Clear'],
        ['Động lực giúp bạn bắt đầu. Thói quen giúp bạn tiếp tục.', 'Jim Ryun'],
        ['Tương lai của bạn được tạo ra bởi những gì bạn làm hôm nay, không phải ngày mai.', 'Robert Kiyosaki'],
      ],
    },
    comeback: {
      label: 'Bắt đầu lại',
      items: [
        ['Lỡ 1 lần không sao. Đừng lỡ 2 lần liên tiếp.', 'James Clear'],
        ['Thất bại chỉ là cơ hội để bắt đầu lại, lần này thông minh hơn.', 'Henry Ford'],
        ['Ngã bảy lần, đứng dậy tám lần.', 'Tục ngữ Nhật Bản'],
        ['Không quan trọng bạn đi chậm thế nào, miễn là đừng dừng lại.', 'Khổng Tử'],
        ['Hôm qua đã qua. Hôm nay là một trang mới.', 'Khuyết danh'],
      ],
    },
    streak: {
      label: 'Giữ lửa',
      items: [
        ['Đừng phá vỡ chuỗi.', 'Jerry Seinfeld'],
        ['Sự kiên trì biến điều bình thường thành phi thường.', 'Khuyết danh'],
        ['Thói quen là lãi kép của sự tự hoàn thiện.', 'James Clear'],
        ['Chúng ta là những gì chúng ta lặp đi lặp lại mỗi ngày.', 'Will Durant'],
        ['Bạn đang làm rất tốt. Giữ nhịp này nhé!', 'Momentum'],
      ],
    },
    low: {
      label: 'Từng bước nhỏ',
      items: [
        ['Hãy làm nhỏ đến mức không thể thất bại. 2 phút cũng được.', 'James Clear'],
        ['Làm một chút vẫn hơn không làm gì.', 'Khuyết danh'],
        ['Bắt đầu từ nơi bạn đứng. Dùng những gì bạn có. Làm những gì bạn có thể.', 'Arthur Ashe'],
        ['Tiến bộ, không phải hoàn hảo.', 'Khuyết danh'],
      ],
    },
  },
  en: {
    general: {
      label: 'Daily motivation',
      items: [
        ['Success is the sum of small efforts, repeated day in and day out.', 'Robert Collier'],
        ['You don’t have to be great to start, but you have to start to be great.', 'Zig Ziglar'],
        ['Every action you take is a vote for the type of person you wish to become.', 'James Clear'],
        ['Discipline is the bridge between goals and accomplishment.', 'Jim Rohn'],
        ['Get 1% better every day and you’ll be 37× better in a year.', 'James Clear'],
        ['Don’t count the days, make the days count.', 'Muhammad Ali'],
        ['A journey of a thousand miles begins with a single step.', 'Lao Tzu'],
        ['You do not rise to the level of your goals. You fall to the level of your systems.', 'James Clear'],
        ['Motivation gets you started. Habit keeps you going.', 'Jim Ryun'],
        ['Your future is created by what you do today, not tomorrow.', 'Robert Kiyosaki'],
      ],
    },
    comeback: {
      label: 'Bounce back',
      items: [
        ['Missing once is an accident. Never miss twice.', 'James Clear'],
        ['Failure is simply the opportunity to begin again, this time more intelligently.', 'Henry Ford'],
        ['Fall seven times, stand up eight.', 'Japanese Proverb'],
        ['It does not matter how slowly you go as long as you do not stop.', 'Confucius'],
        ['Yesterday is gone. Today is a fresh page.', 'Anonymous'],
      ],
    },
    streak: {
      label: 'Keep the streak',
      items: [
        ['Don’t break the chain.', 'Jerry Seinfeld'],
        ['Consistency turns the ordinary into the extraordinary.', 'Anonymous'],
        ['Habits are the compound interest of self-improvement.', 'James Clear'],
        ['We are what we repeatedly do.', 'Will Durant'],
        ['You’re doing great. Keep this rhythm going!', 'Momentum'],
      ],
    },
    low: {
      label: 'Small steps',
      items: [
        ['Make it so easy you can’t say no. Two minutes is enough.', 'James Clear'],
        ['Something is always better than nothing.', 'Anonymous'],
        ['Start where you are. Use what you have. Do what you can.', 'Arthur Ashe'],
        ['Progress, not perfection.', 'Anonymous'],
      ],
    },
  },
};

function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

export function pickQuote(ctx, dayKey, lang = getLang()) {
  const bank = Q[lang] || Q.vi;
  const g = bank[ctx] || bank.general;
  const [text, author] = g.items[hash(dayKey + ctx) % g.items.length];
  return { label: g.label, text, author };
}
