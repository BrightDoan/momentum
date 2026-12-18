// Đa ngôn ngữ: Tiếng Việt (vi) & English (en). Không dùng emoji trang trí, chỉ giữ biểu tượng cảm xúc.
import { state, save, parseKey } from './store.js';

export const LANGS = { vi: 'Tiếng Việt', en: 'English' };

export const getLang = () => (state.profile && state.profile.lang === 'en') ? 'en' : 'vi';

export function setLang(lang) {
  const next = lang === 'en' ? 'en' : 'vi';
  state.profile.lang = next;
  save();
  document.documentElement.lang = next;
}

export const DOW_LONG = {
  vi: ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

export const DOW_SHORT = {
  vi: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
};

export const CAT_LABELS = {
  vi: { health: 'Sức khỏe', study: 'Học tập', work: 'Công việc', mind: 'Tinh thần', finance: 'Tài chính' },
  en: { health: 'Health', study: 'Learning', work: 'Work', mind: 'Mindfulness', finance: 'Finance' },
};

export const catLabel = key => (CAT_LABELS[getLang()][key] || CAT_LABELS[getLang()].health);
export const dowLong = idx => DOW_LONG[getLang()][idx];
export const dowShort = idx => DOW_SHORT[getLang()][idx];

export function fmtDate(d) {
  const l = getLang();
  if (l === 'en') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${DOW_LONG.en[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
  }
  return `${DOW_LONG.vi[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`;
}

export function fmtShort(k) {
  const d = parseKey(k);
  if (getLang() === 'en') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

export function daysText(days) {
  const s = [...days].sort().join();
  if (days.length === 7) return t('freq.everyday');
  if (s === '1,2,3,4,5') return t('freq.weekdays');
  if (s === '0,6') return t('freq.weekends');
  return [1, 2, 3, 4, 5, 6, 0].filter(d => days.includes(d)).map(d => dowShort(d)).join(', ');
}

const STR = {
  vi: {
    'nav.today': 'Hôm nay', 'nav.dash': 'Dashboard', 'nav.goals': 'Mục tiêu', 'nav.insight': 'Insight', 'nav.me': 'Cá nhân',
    'greet.morning': 'Chào buổi sáng', 'greet.noon': 'Chào buổi trưa', 'greet.afternoon': 'Chào buổi chiều', 'greet.evening': 'Chào buổi tối',
    'greet.you': 'bạn',
    'today.h1': 'Hôm nay<br>của bạn', 'today.done': 'hoàn thành', 'today.addHabit': 'Thêm thói quen',
    'today.whyTitle': 'Nhớ lý do của bạn · {title}', 'today.whyBack': 'Hãy quay lại với “{name}” hôm nay, dù chỉ một chút.',
    'today.unscheduled': 'Không có lịch hôm nay', 'today.moodQ': 'Hôm nay bạn thấy thế nào?',
    'today.restTitle': 'Hôm nay không có lịch', 'today.restSub': 'Nghỉ ngơi cũng là một phần của tiến bộ.',
    'today.emptyTitle': 'Bắt đầu hành trình', 'today.emptySub': 'Thêm thói quen đầu tiên. Hãy chọn thứ thật nhỏ, nhỏ đến mức không thể thất bại.',
    'today.btnAdd': '+ Thêm thói quen', 'today.btnSample': 'Dùng thử dữ liệu mẫu',
    'habit.badLabel': 'Bỏ thói quen xấu', 'habit.streakGood': '{n} ngày liên tiếp', 'habit.streakBad': '{n} ngày giữ được',

    'journal.title': 'Nhật ký biết ơn mỗi tối', 'journal.prompt': 'Hôm nay bạn biết ơn điều gì?',
    'journal.ph': 'Hôm nay tôi biết ơn…', 'journal.save': 'Lưu nhật ký', 'journal.savedTag': 'Đã ghi hôm nay',
    'journal.historyBtn': 'Xem lịch sử ({n})', 'journal.historyTitle': 'Nhật ký biết ơn', 'journal.empty': 'Chưa có ghi chép nào. Hãy viết 1 điều bạn biết ơn vào mỗi tối.',

    'dash.title': 'Dashboard', 'dash.h1': 'Tiến độ<br>của bạn', 'dash.emptyTitle': 'Chưa có dữ liệu', 'dash.emptySub': 'Thêm thói quen và check-in để xem biểu đồ.',
    'dash.msg80': 'Phong độ rất tốt!', 'dash.msg60': 'Đang đi đúng hướng', 'dash.msg40': 'Cần thêm chút nỗ lực', 'dash.msg0': 'Bắt đầu lại từng bước nhỏ',
    'dash.rate7': 'Hoàn thành 7 ngày: {v}', 'dash.vsLast': '{arrow} {n}% so với tuần trước',
    'dash.curStreak': 'Streak hiện tại', 'dash.days': 'ngày', 'dash.bestStreak': 'Dài nhất: {n} ngày',
    'dash.rate30': 'Hoàn thành 30 ngày', 'dash.checkins': '{n} lượt check-in',
    'dash.last7': 'Tỷ lệ 7 ngày qua', 'dash.pctDone': '% hoàn thành',
    'dash.history': 'Lịch sử từng thói quen', 'dash.weeks15': '15 tuần gần nhất · {freq}', 'dash.d30': '30 ngày: {v}', 'dash.total': 'Tổng: {n}',
    'dash.mood14': 'Tâm trạng 14 ngày', 'dash.noData': 'Chưa có dữ liệu', 'dash.all30': 'Tất cả thói quen · 30 ngày',

    'goals.title': 'Mục tiêu', 'goals.h1': 'Mục tiêu<br>của tôi', 'goals.emptyTitle': 'Chưa có mục tiêu',
    'goals.emptySub': 'Đặt mục tiêu cụ thể, có hạn chót, và viết ra lý do vì sao nó quan trọng với bạn.',
    'goals.btnAdd': '+ Thêm mục tiêu', 'goals.completedSec': 'Đã hoàn thành', 'goals.tag': 'Mục tiêu {n} · {cat}',
    'goals.milestonesCount': '{done}/{total} cột mốc', 'goals.daysLeft': 'Còn {n} ngày · hạn {date}', 'goals.overdue': 'Quá hạn {n} ngày',
    'goals.status.done': 'Đã hoàn thành', 'goals.status.reached': 'Đạt mục tiêu', 'goals.status.late': 'Quá hạn',
    'goals.status.none': 'Không hạn chót', 'goals.status.behind': 'Chậm tiến độ', 'goals.status.ahead': 'Vượt tiến độ', 'goals.status.ok': 'Đúng tiến độ',

    'insight.title': 'Insight', 'insight.offline': 'Phân tích trên máy · offline', 'insight.h2': 'Lời khuyên<br>dành cho bạn',
    'insight.weekRep': 'Báo cáo 7 ngày', 'insight.checkinsTag': '{n} check-in', 'insight.rateLabel': 'tỷ lệ hoàn thành',
    'insight.best': 'Mạnh nhất', 'insight.worst': 'Cần cải thiện',
    'insight.tag.habit': 'Thói quen', 'insight.tag.goal': 'Mục tiêu', 'insight.tag.mood': 'Tâm trạng', 'insight.tag.win': 'Thành tích', 'insight.tag.tip': 'Gợi ý',
    'insight.tip.worst': 'Tuần tới: ưu tiên “{name}”. Giảm xuống phiên bản thật dễ (2 phút) để lấy lại nhịp.',
    'insight.tip.great': 'Tuần tới: giữ nhịp, và cân nhắc thêm 1 thói quen nhỏ mới.',
    'insight.tip.default': 'Tuần tới: chọn 1 thói quen quan trọng nhất và ưu tiên hoàn thành nó mỗi ngày.',

    'me.title': 'Cá nhân', 'me.h1': 'Hồ sơ &amp;<br>cài đặt', 'me.nameLabel': 'Tên của bạn', 'me.namePh': 'Nhập tên',
    'me.langLabel': 'Ngôn ngữ / Language', 'me.themeLabel': 'Giao diện', 'me.themeLight': 'Sáng', 'me.themeDark': 'Tối',
    'me.checkins': 'lượt check-in', 'me.activeDays': 'ngày có hoạt động',
    'me.dataSec': 'Dữ liệu (lưu trên máy này)', 'me.journalHistory': 'Nhật ký biết ơn ({n})',
    'me.export': 'Sao lưu dữ liệu (xuất file)', 'me.import': 'Khôi phục từ file sao lưu',
    'me.archived': 'Thói quen đã lưu trữ ({n})', 'me.sample': 'Nạp dữ liệu mẫu', 'me.reset': 'Xóa toàn bộ dữ liệu',
    'me.installSec': 'Cài lên iPhone',
    'me.installSteps': '1. Mở app bằng <b>Safari</b><br>2. Bấm nút <b>Chia sẻ</b><br>3. Chọn <b>“Thêm vào MH chính”</b><br>4. Mở app từ biểu tượng Momentum. Chạy được cả khi không có mạng.',
    'me.installNote': 'Nên sao lưu mỗi tuần. Nếu xóa app hoặc xóa dữ liệu Safari, dữ liệu sẽ mất.',
    'me.footer': 'Momentum v2.4 · Dữ liệu không rời khỏi điện thoại của bạn',

    'hdetail.cur': 'ngày liên tiếp', 'hdetail.best': 'chuỗi dài nhất', 'hdetail.d30': '30 ngày',
    'hdetail.totalGood': 'tổng lần hoàn thành', 'hdetail.totalBad': 'tổng lần giữ được',
    'hdetail.today': 'Hôm nay', 'hdetail.notSched': '(không có lịch)',
    'hdetail.unmark': 'Bỏ đánh dấu hôm nay', 'hdetail.markBad': 'Hôm nay tôi đã giữ được', 'hdetail.markGood': 'Đánh dấu hoàn thành',
    'hdetail.fillTarget': 'Đủ {n}', 'hdetail.histTitle': 'Lịch sử 15 tuần gần nhất', 'hdetail.byDow': 'Theo ngày trong tuần (8 tuần)',
    'hdetail.goalsSec': 'Phục vụ mục tiêu', 'hdetail.edit': 'Sửa', 'hdetail.archive': 'Lưu trữ', 'hdetail.del': 'Xóa thói quen',

    'hform.new': 'Thói quen mới', 'hform.edit': 'Sửa thói quen', 'hform.kind': 'Loại thói quen',
    'hform.good': 'Xây dựng', 'hform.bad': 'Từ bỏ', 'hform.name': 'Tên thói quen', 'hform.namePh': 'VD: Chạy bộ 20 phút',
    'hform.cat': 'Danh mục', 'hform.repeat': 'Lặp lại', 'hform.target': 'Mục tiêu mỗi lần (số lượng)',
    'hform.unitPh': 'đơn vị: cốc, trang…', 'hform.targetHint': 'Để 1 nếu chỉ cần đánh dấu “đã làm”.',
    'hform.time': 'Giờ dự kiến (tùy chọn)', 'hform.submitNew': 'Thêm thói quen', 'hform.submitSave': 'Lưu thay đổi',
    'freq.everyday': 'Mỗi ngày', 'freq.weekdays': 'Ngày thường', 'freq.weekends': 'Cuối tuần',

    'gdetail.paceBehind': 'Bạn đang chậm hơn kế hoạch. Cần khoảng <b>{n} {unit}/tuần</b> để kịp hạn.',
    'gdetail.paceAhead': 'Bạn đang vượt kế hoạch. Rất tốt!',
    'gdetail.paceOkNum': 'Đúng tiến độ. Giữ nhịp khoảng <b>{n} {unit}/tuần</b>.',
    'gdetail.paceOk': 'Đúng tiến độ, cứ tiếp tục!',
    'gdetail.paceLate': 'Đã quá hạn. Hãy cập nhật hạn chót mới thực tế hơn.',
    'gdetail.updateSec': 'Cập nhật tiến độ', 'gdetail.saveVal': 'Lưu giá trị hiện tại',
    'gdetail.lastUpd': 'Lần cập nhật gần nhất: {date} ({v} {unit})',
    'gdetail.whySec': 'Lý do của tôi', 'gdetail.msSec': 'Cột mốc', 'gdetail.msPh': 'Thêm cột mốc…',
    'gdetail.habitsSec': 'Thói quen hỗ trợ', 'gdetail.noHabits': 'Chưa gắn thói quen nào. Bấm “Sửa” để gắn thói quen giúp bạn đạt mục tiêu này.',
    'gdetail.reopen': 'Mở lại', 'gdetail.complete': 'Hoàn thành', 'gdetail.del': 'Xóa mục tiêu',

    'gform.new': 'Mục tiêu mới', 'gform.edit': 'Sửa mục tiêu', 'gform.title': 'Mục tiêu', 'gform.titlePh': 'VD: Giảm 5kg, Tiết kiệm 20 triệu',
    'gform.why': 'Vì sao điều này quan trọng với bạn?', 'gform.whyPh': 'Lý do sẽ được nhắc lại khi bạn chững lại…',
    'gform.measure': 'Đo tiến độ bằng', 'gform.num': 'Con số', 'gform.ms': 'Cột mốc',
    'gform.unit': 'Đơn vị', 'gform.unitPh': 'kg, cuốn, triệu, km…', 'gform.start': 'Bắt đầu', 'gform.current': 'Hiện tại', 'gform.target': 'Đích',
    'gform.msLabel': 'Các cột mốc (mỗi dòng 1 cột mốc)', 'gform.msPh': 'Bước 1…\nBước 2…',
    'gform.deadline': 'Hạn chót', 'gform.habits': 'Thói quen hỗ trợ mục tiêu', 'gform.submitNew': 'Tạo mục tiêu', 'gform.submitSave': 'Lưu thay đổi',

    'arch.title': 'Đã lưu trữ', 'arch.restore': 'Khôi phục', 'arch.empty': 'Không có thói quen nào được lưu trữ.',

    'toast.needName': 'Hãy nhập tên thói quen', 'toast.needDay': 'Chọn ít nhất 1 ngày trong tuần',
    'toast.habitAdded': 'Đã thêm thói quen mới', 'toast.saved': 'Đã lưu thay đổi',
    'toast.journalSaved': 'Đã lưu nhật ký biết ơn', 'toast.journalCleared': 'Đã xóa ghi chép hôm nay',
    'toast.themeDark': 'Đã bật chế độ tối', 'toast.themeLight': 'Đã bật chế độ sáng',
    'toast.langEn': 'Switched to English', 'toast.langVi': 'Đã chuyển sang Tiếng Việt',
    'toast.needGoal': 'Hãy nhập tên mục tiêu', 'toast.diffTarget': 'Giá trị bắt đầu và đích phải khác nhau', 'toast.needMs': 'Thêm ít nhất 1 cột mốc',
    'toast.goalAdded': 'Đã tạo mục tiêu mới', 'toast.archived': 'Đã lưu trữ. Khôi phục trong tab Cá nhân.',
    'toast.invalidVal': 'Giá trị không hợp lệ', 'toast.progUpdated': 'Đã cập nhật tiến độ',
    'toast.msDone': 'Hoàn thành một cột mốc', 'toast.goalDone': 'Chúc mừng! Mục tiêu hoàn thành',
    'toast.imported': 'Đã khôi phục dữ liệu', 'toast.invalidFile': 'File không hợp lệ',
    'toast.sample': 'Đã nạp dữ liệu mẫu 45 ngày', 'toast.reset': 'Đã xóa dữ liệu', 'toast.nameSaved': 'Đã lưu tên',
    'toast.milestone': 'Tròn {n} ngày “{name}”!', 'toast.allDone': 'Hoàn thành tất cả hôm nay!',
    'toast.c1': 'Chuỗi {n} ngày liên tiếp', 'toast.c2': 'Thêm 1 lá phiếu cho phiên bản tốt hơn', 'toast.c3': 'Tuyệt vời, tiếp tục nhé', 'toast.c4': 'Đã được {n} ngày',

    'confirm.import': 'Khôi phục {h} thói quen và {g} mục tiêu? Dữ liệu hiện tại sẽ bị thay thế.',
    'confirm.delHabit': 'Xóa vĩnh viễn “{name}” và toàn bộ lịch sử?',
    'confirm.goalReached': 'Bạn đã đạt mục tiêu! Đánh dấu hoàn thành?',
    'confirm.delGoal': 'Xóa mục tiêu “{title}”?',
    'confirm.sample': 'Dữ liệu mẫu sẽ THAY THẾ dữ liệu hiện tại. Tiếp tục?',
    'confirm.reset': 'Xóa TOÀN BỘ thói quen, mục tiêu và lịch sử? Không thể hoàn tác.',

    'rule.startTitle': 'Bắt đầu thật nhỏ', 'rule.startBody': 'Thêm 1–3 thói quen dễ đến mức không thể thất bại (VD: “Đọc 1 trang sách”). Khi đã đều đặn mới tăng dần độ khó.',
    'rule.moreTitle': 'Cần thêm dữ liệu', 'rule.moreBody': 'Bạn mới có {n} ngày dữ liệu. Check-in đều đặn khoảng 1 tuần để app phân tích chính xác hơn.',
    'rule.brokeTitle': 'Đừng lỡ 2 lần: {name}', 'rule.brokeBody': 'Hôm qua chuỗi của bạn bị ngắt. Lỡ 1 lần là chuyện bình thường. Quan trọng là hôm nay quay lại, kể cả chỉ làm phiên bản nhỏ nhất.',
    'rule.almostTitle': 'Còn 1 ngày nữa là tròn {n} ngày!', 'rule.almostBody': '“{name}” đang có chuỗi {cur} ngày. Hoàn thành hôm nay để chạm mốc {n} ngày.',
    'rule.hitTitle': 'Tròn {n} ngày “{name}”', 'rule.hitBody': 'Một cột mốc đáng tự hào. Bằng chứng rõ ràng rằng bạn là người làm được điều này.',
    'rule.hardTitle': '“{name}” đang quá khó?', 'rule.hardBody': 'Bạn chỉ {verb} {pct}% trong 14 ngày qua.{smaller} Làm đều quan trọng hơn làm nhiều.',
    'rule.smallerNum': ' Thử giảm từ {a} xuống {b} {unit}.', 'rule.smallerBin': ' Thử rút gọn còn 2 phút, hoặc giảm số ngày trong tuần.',
    'rule.verbGood': 'hoàn thành', 'rule.verbBad': 'giữ được',
    'rule.upTitle': 'Sẵn sàng nâng cấp “{name}”', 'rule.upBody': '{pct}% trong 14 ngày, rất ấn tượng! Nếu thấy quá dễ, hãy tăng độ khó khoảng 10% để tiếp tục tiến bộ.',
    'rule.dowTitle': '{dow} hay bỏ lỡ', 'rule.dowBody': 'Bạn chỉ {verb} “{name}” {c}/{s} lần vào {dow}, so với {pct}% các ngày khác. Thử đổi giờ, chuẩn bị từ tối hôm trước, hoặc đặt mục tiêu nhẹ hơn cho ngày này.',
    'rule.stackTitle': 'Gắn thói quen vào nhau', 'rule.stackBody': '“{strong}” là thói quen vững nhất của bạn ({pct}%). Hãy dùng nó làm mỏ neo: “Sau khi {strongLow}, tôi sẽ {weakLow}.”',
    'rule.moodUpTitle': 'Tâm trạng tốt hơn {pct}%', 'rule.moodUpBody': 'Những ngày bạn {what}, điểm tâm trạng cao hơn rõ rệt. Đây là lý do tuyệt vời để duy trì!',
    'rule.moodWhatGood': 'làm “{name}”', 'rule.moodWhatBad': 'giữ được “{name}”',
    'rule.moodDownTitle': 'Tâm trạng đang đi xuống', 'rule.moodDownBody': 'Tuần này tâm trạng thấp hơn tuần trước. Hãy ưu tiên ngủ đủ, vận động nhẹ, và đừng tự trách nếu lỡ vài thói quen.',
    'rule.gBehindTitle': 'Chậm tiến độ: {title}', 'rule.gBehindBody': 'Đang ở {p}%, trong khi theo kế hoạch nên đạt {e}% (còn {left} ngày).{need}',
    'rule.gNeed': ' Cần khoảng {n} {unit}/tuần để kịp hạn.',
    'rule.gAheadTitle': 'Vượt tiến độ: {title}', 'rule.gAheadBody': 'Bạn đã đạt {p}%, nhanh hơn kế hoạch. Tuyệt vời, cứ giữ đà này!',
    'rule.gLateTitle': 'Quá hạn: {title}', 'rule.gLateBody': 'Mục tiêu đã quá hạn {n} ngày ở mức {p}%. Hãy đặt lại hạn chót thực tế hơn hoặc chia nhỏ thành cột mốc.',
    'rule.gDoneTitle': 'Đạt mục tiêu: {title}', 'rule.gDoneBody': 'Bạn đã chạm đích! Hãy đánh dấu hoàn thành và tự thưởng cho mình.',
    'rule.gNoHabitTitle': 'Gắn thói quen cho “{title}”', 'rule.gNoHabitBody': 'Mục tiêu chỉ là đích đến, thói quen mới là con đường. Hãy gắn ít nhất 1 thói quen hằng ngày cho mục tiêu này.',
    'rule.ovUpTitle': 'Đang tiến bộ rõ rệt', 'rule.ovUpBody': 'Tỷ lệ hoàn thành tuần này {r}%, tăng {d}% so với tuần trước.',
    'rule.ovDownTitle': 'Tuần này hơi chững lại', 'rule.ovDownBody': 'Tỷ lệ giảm từ {rp}% xuống {r}%. Bạn có đang ôm quá nhiều thói quen? Tạm lưu trữ bớt 1 cái để tập trung.',
    'rule.tooManyTitle': 'Quá nhiều thói quen?', 'rule.tooManyBody': 'Bạn đang theo dõi {n} thói quen. Nghiên cứu cho thấy tập trung vào 3–5 thói quen sẽ hiệu quả hơn.',

    'nav.label': 'Điều hướng',
    'today.allTags': 'Tất cả',
    'hform.tags': 'Tag phân loại (tùy chọn)',
    'hform.tagsPh': 'Tag riêng (VD: gym, ielts…)',
    'hform.tagAdd': 'Thêm',
    'insight.tag.daily': 'Lời khuyên hôm nay · {date}',
    'daily.fallbackHabit': 'thói quen ưu tiên nhất',
    'daily.fallbackGoal': 'mục tiêu hiện tại',
    'daily.0.title': 'Quy tắc 2 phút cho “{habit}”',
    'daily.0.body': 'Nếu hôm nay thấy lười, chỉ cần bắt đầu “{habit}” đúng 2 phút. Khởi động mới là phần khó nhất — khi đã vào guồng bạn sẽ tự muốn làm tiếp.',
    'daily.1.title': 'Thiết kế môi trường trước khi đi ngủ',
    'daily.1.body': 'Chuẩn bị sẵn đồ dùng cho “{habit}” ngay tối nay (đặt giày cạnh cửa, để sách trên bàn). Giảm ma sát xuống gần bằng 0 để sáng mai không cần suy nghĩ.',
    'daily.2.title': 'Tập trung vào hệ thống cho “{goal}”',
    'daily.2.body': 'Thay vì chỉ nhìn vào đích đến “{goal}”, hãy tự hỏi: hôm nay mình có hoàn thành đúng 1 bước nhỏ phục vụ nó không?',
    'daily.3.title': 'Chống gián đoạn bằng lịch cụ thể',
    'daily.3.body': 'Thử viết nhẩm câu: “Tôi sẽ làm {habit} vào lúc [giờ] tại [địa điểm]”. Kế hoạch cụ thể giúp tăng gấp đôi xác suất hoàn thành.',
    'daily.4.title': 'Đừng để lỡ 2 ngày liên tiếp',
    'daily.4.body': 'Bỏ lỡ 1 ngày là tai nạn, bỏ lỡ 2 ngày là bắt đầu một thói quen mới. Hôm nay hãy ưu tiên giữ chuỗi cho “{habit}”.',
    'daily.5.title': 'Gộp niềm vui với “{habit}”',
    'daily.5.body': 'Kết hợp “{habit}” với thứ bạn thích (nghe podcast hay, uống trà ngon sau khi xong) để não bộ liên kết thói quen này với cảm giác tích cực.',
    'daily.6.title': 'Kiểm tra năng lượng, không chỉ thời gian',
    'daily.6.body': 'Đặt thói quen khó nhất vào khung giờ bạn tỉnh táo nhất trong ngày. Làm “{habit}” lúc còn đầy pin sẽ nhẹ nhàng hơn nhiều.',
    'daily.7.title': 'Ăn mừng chiến thắng nhỏ',
    'daily.7.body': 'Ngay sau khi check-in “{habit}”, hãy dừng 5 giây ghi nhận bản thân. Cảm giác hoàn thành ngay lập tức giúp củng cố vòng lặp thói quen.',
    'daily.8.title': 'Giảm bớt lực cản cho “{goal}”',
    'daily.8.body': 'Điều gì đang làm bạn chậm lại với “{goal}”? Hãy bỏ bớt 1 phiền nhiễu nhỏ hôm nay (tắt thông báo, đặt điện thoại ở phòng khác 30 phút).',
    'daily.9.title': 'Nhìn lại cuối ngày trong 1 phút',
    'daily.9.body': 'Tối nay hãy ghi 1 câu vào Nhật ký biết ơn và chọn cảm xúc thật của bạn. Tự quan sát mỗi ngày giúp bạn hiểu rõ điều gì thực sự tạo động lực.',

    // v2.0: Energy + 2-min mode
    'energy.label': 'Năng lượng hôm nay',
    'energy.high': 'Đầy pin', 'energy.normal': 'Bình thường', 'energy.low': 'Pin yếu',
    'energy.lowBanner': 'Chế độ Pin yếu đang bật: Mọi thói quen đã thu nhỏ về bản 2 phút để bạn giữ chuỗi mà không áp lực.',
    'energy.minPrefix': 'Bản 2 phút: ', 'energy.defaultMin': 'Làm phiên bản 2 phút',
    'hform.minVer': 'Phiên bản 2 phút khi mệt (tùy chọn)', 'hform.minPh': 'VD: Đi bộ 2 phút, Đọc 1 trang…',

    // v2.0: SOS 90s
    'sos.btn': 'SOS', 'sos.title': 'Cắt cơn trong 90 giây',
    'sos.sub': 'Cơn thèm thường đạt đỉnh rồi hạ xuống trong 90 giây. Hãy thở chậm và chờ nó đi qua.',
    'sos.inhale': 'Hít vào chậm · 4s', 'sos.hold': 'Giữ hơi · 4s', 'sos.exhale': 'Thở ra đều · 4s',
    'sos.stake': 'Đang bảo vệ chuỗi {n} ngày sạch', 'sos.winBtn': 'Tôi đã vượt qua',
    'sos.doneTitle': 'Bạn đã vượt qua cơn thèm', 'sos.toast': 'Tuyệt vời! Bạn vừa thắng thêm 1 cơn thèm',
    'sos.winsStat': '{n} lần vượt cơn SOS',

    // v2.0: Routine Flow
    'routine.start': 'Chạy Routine ({n} việc)', 'routine.title': 'Chế độ tập trung',
    'routine.step': 'Bước {a} / {b}', 'routine.play': 'Bắt đầu', 'routine.pause': 'Tạm dừng',
    'routine.doneNext': 'Hoàn thành & Tiếp theo', 'routine.skip': 'Bỏ qua',
    'routine.allDone': 'Bạn đã hoàn thành toàn bộ Routine hôm nay!',

    // v2.0: Miss Reasons & Root Cause
    'miss.sec': 'Nếu hôm nay lỡ · ghi lý do để app học',
    'miss.forgot': 'Quên', 'miss.tired': 'Mệt', 'miss.busy': 'Quá bận', 'miss.unmotivated': 'Thiếu hứng',
    'miss.saved': 'Đã ghi nhận lý do — app sẽ phân tích trong Insight',
    'rule.rootTitle': 'Nguyên nhân gốc bỏ “{name}”: {reason}',
    'rule.rootBody': '{pct}% số lần bạn bỏ “{name}” là do {reason}. {advice}',
    'rule.rootAdvice.forgot': 'Hãy gắn nó ngay sau 1 thói quen đã vững (VD: sau khi đánh răng) và đặt giờ nhắc.',
    'rule.rootAdvice.tired': 'Thử chuyển sang buổi sáng hoặc dùng Chế độ Pin yếu (2 phút) vào những ngày mệt.',
    'rule.rootAdvice.busy': 'Rút ngắn mục tiêu xuống phiên bản 2 phút để vẫn làm được dù lịch kín.',
    'rule.rootAdvice.unmotivated': 'Kết hợp với 1 việc bạn thích (nghe nhạc/podcast) và nhớ lại Lý do của mục tiêu.',

    // v2.0: Life Radar & Streak Freeze
    'radar.title': '5 Trụ cột Cuộc đời', 'radar.sub': '14 ngày này (tô đậm) vs 14 ngày trước (nét đứt)',
    'radar.strong': 'Mạnh nhất: {cat}', 'radar.weak': 'Cần cân bằng: {cat}',
    'freeze.badge': 'Vé bảo toàn chuỗi: {n}', 'freeze.useBtn': 'Dùng vé bảo toàn hôm qua ({n} vé)',
    'freeze.used': 'Đã bảo toàn chuỗi hôm qua bằng 1 vé nghỉ hợp lệ',
    'freeze.none': 'Giữ đều 7 ngày liên tiếp để nhận thêm vé bảo toàn chuỗi',

    // v2.0: Starter Challenges & Weekly Review
    'chal.btn': 'Kho thử thách 7 / 21 / 30 ngày', 'chal.title': 'Thử thách cài sẵn',
    'chal.sub': 'Chọn 1 lộ trình để tự động thêm thói quen và mục tiêu tương ứng.',
    'chal.apply': 'Bắt đầu thử thách', 'chal.added': 'Đã thêm thử thách “{title}”',
    'rev.btn': 'Review tuần (60 giây)', 'rev.step': 'Review tuần · Bước {n}/3',
    'rev.c1Title': 'Tuần này bạn đi được bao xa?', 'rev.c2Title': 'Phát hiện quan trọng nhất',
    'rev.c3Title': 'Chọn 1 thay đổi cho tuần tới',
    'rev.next': 'Tiếp theo', 'rev.done': 'Hoàn tất Review',
    'rev.actShrink': 'Thu nhỏ “{name}” (dễ hơn 50%)',
    'rev.actMorning': 'Đổi “{name}” sang 07:00 sáng',
    'rev.actKeep': 'Giữ nguyên nhịp hiện tại',
    'rev.applied': 'Đã áp dụng điều chỉnh cho tuần tới',

    // v2.1: Locket Proof Photos & Weekly Recap
    'photo.title': 'Ảnh minh chứng',
    'photo.tap': 'Chạm để chụp ảnh vuông',
    'photo.tapSub': 'Tự cắt vuông bo tròn kiểu Locket · lưu trên máy',
    'photo.capPh': 'Ghi chú ngắn cho khoảnh khắc này (tùy chọn)…',
    'photo.confirm': 'Xác nhận',
    'photo.retake': 'Chụp lại',
    'photo.required': 'Bắt buộc chụp ảnh minh chứng để hoàn thành check-in.',
    'photo.saved': 'Đã lưu ảnh minh chứng',
    'photo.err': 'Không đọc được ảnh, hãy thử lại',
    'photo.weekStrip': 'Ảnh minh chứng tuần này ({n})',
    'photo.recapBtn': 'Xem Recap tuần',
    'photo.prevBannerEyebrow': 'Recap ảnh tuần trước đã sẵn sàng',
    'photo.prevBannerTitle': '{n} khoảnh khắc tuần {range}',
    'photo.prevBannerSub': 'Xem tổng kết ảnh tuần trước, sau đó hệ thống sẽ xóa gọn để bắt đầu tuần mới.',
    'photo.prevBannerBtn': 'Mở Recap & Dọn tuần cũ',
    'photo.recapTitle': 'Recap ảnh tuần',
    'photo.recapCount': '{n} ảnh · tuần {range}',
    'photo.viewSlide': 'Từng ảnh', 'photo.viewGrid': 'Lưới ảnh',
    'photo.prev': 'Trước', 'photo.next': 'Sau',
    'photo.saveCollage': 'Tải ảnh ghép tuần',
    'photo.collageSaved': 'Đã xuất ảnh ghép tuần',
    'photo.clearPrev': 'Hoàn tất & Xóa ảnh tuần cũ',
    'photo.clearCur': 'Xóa ảnh tuần này để làm mới',
    'photo.confirmClear': 'Xóa toàn bộ {n} ảnh của tuần này? (Bạn có thể tải ảnh ghép trước khi xóa.)',
    'photo.cleared': 'Đã dọn sạch ảnh tuần — sẵn sàng cho chu kỳ mới!',
    'photo.empty': 'Chưa có ảnh minh chứng nào trong tuần này. Hãy check-in một thói quen để chụp tấm đầu tiên.',

    // v2.2: Multi-User Profiles
    'user.title': 'Người dùng độc lập',
    'user.sub': 'Mỗi người dùng có kho thói quen, mục tiêu, nhật ký và ảnh Locket hoàn toàn tách biệt.',
    'user.row': 'Chuyển / Thêm người dùng ({n})',
    'user.active': 'Đang dùng', 'user.habitsCount': '{n} thói quen', 'user.pinTag': 'PIN',
    'user.addSec': 'Thêm người dùng mới', 'user.namePh': 'VD: Lan, Nam…',
    'user.color': 'Màu đại diện', 'user.pinLabel': 'Mã PIN 4 số (tùy chọn)', 'user.pinPh': 'Để trống nếu không khóa',
    'user.addBtn': '+ Tạo hồ sơ mới', 'user.delBtn': 'Xóa',
    'user.switched': 'Đã chuyển sang {name}', 'user.created': 'Đã tạo hồ sơ “{name}”',
    'user.deleted': 'Đã xóa hồ sơ “{name}”',
    'user.confirmDel': 'Xóa vĩnh viễn hồ sơ “{name}” cùng toàn bộ dữ liệu và ảnh?',
    'user.enterPin': 'Nhập mã PIN 4 số của {name}:', 'user.wrongPin': 'Mã PIN không đúng',
    'user.pinSaved': 'Đã cập nhật mã PIN', 'user.pinRemoved': 'Đã tắt mã PIN',

    // v2.3: Domain -> Goal -> Sample Roadmaps
    'rm.btn': 'Lộ trình mẫu theo lĩnh vực',
    'rm.step1Title': 'Chọn lĩnh vực cải thiện',
    'rm.step1Sub': 'Chọn 1 lĩnh vực bạn muốn tập trung để xem các mục tiêu và lộ trình mẫu.',
    'rm.count': '{n} mục tiêu gợi ý',
    'rm.step2Sub': 'Chọn mục tiêu cụ thể để xem lộ trình chi tiết.',
    'rm.meta': '{days} ngày · {ms} cột mốc · {hs} thói quen',
    'rm.back': '← Quay lại',
    'rm.principleSec': 'Nguyên tắc cốt lõi',
    'rm.pitfallSec': 'Cạm bẫy hay gặp & Cách tránh',
    'rm.msSec': 'Lộ trình cột mốc gợi ý',
    'rm.habitsSec': 'Thói quen hằng ngày đi kèm',
    'rm.apply': 'Áp dụng lộ trình này',
    'rm.applied': 'Đã tạo mục tiêu & thói quen cho lộ trình “{title}”',
  },
  en: {
    'nav.today': 'Today', 'nav.dash': 'Dashboard', 'nav.goals': 'Goals', 'nav.insight': 'Insights', 'nav.me': 'Profile',
    'greet.morning': 'Good morning', 'greet.noon': 'Good afternoon', 'greet.afternoon': 'Good afternoon', 'greet.evening': 'Good evening',
    'greet.you': 'friend',
    'today.h1': 'Your<br>today', 'today.done': 'completed', 'today.addHabit': 'Add habit',
    'today.whyTitle': 'Remember your why · {title}', 'today.whyBack': 'Come back to “{name}” today, even just a tiny step.',
    'today.unscheduled': 'Not scheduled today', 'today.moodQ': 'How are you feeling today?',
    'today.restTitle': 'Rest day', 'today.restSub': 'Recovery is part of progress.',
    'today.emptyTitle': 'Start your journey', 'today.emptySub': 'Add your first habit. Make it so small you cannot fail.',
    'today.btnAdd': '+ Add habit', 'today.btnSample': 'Try sample data',
    'habit.badLabel': 'Break bad habit', 'habit.streakGood': '{n}-day streak', 'habit.streakBad': '{n} clean days',

    'journal.title': 'Evening gratitude journal', 'journal.prompt': 'What are you grateful for today?',
    'journal.ph': 'Today I am grateful for…', 'journal.save': 'Save entry', 'journal.savedTag': 'Saved today',
    'journal.historyBtn': 'History ({n})', 'journal.historyTitle': 'Gratitude journal', 'journal.empty': 'No entries yet. Write one thing you are grateful for each evening.',

    'dash.title': 'Dashboard', 'dash.h1': 'Your<br>progress', 'dash.emptyTitle': 'No data yet', 'dash.emptySub': 'Add habits and check in to see your charts.',
    'dash.msg80': 'Great momentum!', 'dash.msg60': 'On the right track', 'dash.msg40': 'Needs a little push', 'dash.msg0': 'Restart with small steps',
    'dash.rate7': '7-day completion: {v}', 'dash.vsLast': '{arrow} {n}% vs last week',
    'dash.curStreak': 'Current streak', 'dash.days': 'days', 'dash.bestStreak': 'Longest: {n} days',
    'dash.rate30': '30-day rate', 'dash.checkins': '{n} check-ins',
    'dash.last7': 'Last 7 days', 'dash.pctDone': '% completed',
    'dash.history': 'Habit history', 'dash.weeks15': 'Last 15 weeks · {freq}', 'dash.d30': '30d: {v}', 'dash.total': 'Total: {n}',
    'dash.mood14': '14-day mood', 'dash.noData': 'No data yet', 'dash.all30': 'All habits · 30 days',

    'goals.title': 'Goals', 'goals.h1': 'My<br>goals', 'goals.emptyTitle': 'No goals yet',
    'goals.emptySub': 'Set a clear goal with a deadline and write down why it matters to you.',
    'goals.btnAdd': '+ Add goal', 'goals.completedSec': 'Completed', 'goals.tag': 'Goal {n} · {cat}',
    'goals.milestonesCount': '{done}/{total} milestones', 'goals.daysLeft': '{n} days left · due {date}', 'goals.overdue': '{n} days overdue',
    'goals.status.done': 'Completed', 'goals.status.reached': 'Goal reached', 'goals.status.late': 'Overdue',
    'goals.status.none': 'No deadline', 'goals.status.behind': 'Behind pace', 'goals.status.ahead': 'Ahead of pace', 'goals.status.ok': 'On track',

    'insight.title': 'Insights', 'insight.offline': 'On-device analysis · offline', 'insight.h2': 'Advice<br>for you',
    'insight.weekRep': '7-day report', 'insight.checkinsTag': '{n} check-ins', 'insight.rateLabel': 'completion rate',
    'insight.best': 'Strongest', 'insight.worst': 'Needs focus',
    'insight.tag.habit': 'Habit', 'insight.tag.goal': 'Goal', 'insight.tag.mood': 'Mood', 'insight.tag.win': 'Win', 'insight.tag.tip': 'Tip',
    'insight.tip.worst': 'Next week: focus on “{name}”. Shrink it to an easy 2-minute version to rebuild momentum.',
    'insight.tip.great': 'Next week: keep your rhythm, and consider adding one small new habit.',
    'insight.tip.default': 'Next week: pick your single most important habit and prioritize it every day.',

    'me.title': 'Profile', 'me.h1': 'Profile &amp;<br>settings', 'me.nameLabel': 'Your name', 'me.namePh': 'Enter your name',
    'me.langLabel': 'Language / Ngôn ngữ', 'me.themeLabel': 'Appearance', 'me.themeLight': 'Light', 'me.themeDark': 'Dark',
    'me.checkins': 'total check-ins', 'me.activeDays': 'active days',
    'me.dataSec': 'Data (stored on this device)', 'me.journalHistory': 'Gratitude journal ({n})',
    'me.export': 'Backup data (export JSON)', 'me.import': 'Restore from backup file',
    'me.archived': 'Archived habits ({n})', 'me.sample': 'Load sample data', 'me.reset': 'Delete all data',
    'me.installSec': 'Install on iPhone',
    'me.installSteps': '1. Open this app in <b>Safari</b><br>2. Tap the <b>Share</b> button<br>3. Choose <b>“Add to Home Screen”</b><br>4. Launch Momentum from your Home Screen. Works offline.',
    'me.installNote': 'Back up weekly. Deleting the app or clearing Safari data will erase local storage.',
    'me.footer': 'Momentum v2.4 · Your data never leaves your phone',

    'hdetail.cur': 'current streak', 'hdetail.best': 'best streak', 'hdetail.d30': '30-day rate',
    'hdetail.totalGood': 'total completions', 'hdetail.totalBad': 'total clean days',
    'hdetail.today': 'Today', 'hdetail.notSched': '(not scheduled)',
    'hdetail.unmark': 'Undo today', 'hdetail.markBad': 'Stayed clean today', 'hdetail.markGood': 'Mark as done',
    'hdetail.fillTarget': 'Complete {n}', 'hdetail.histTitle': 'History · last 15 weeks', 'hdetail.byDow': 'By weekday (8 weeks)',
    'hdetail.goalsSec': 'Supports goals', 'hdetail.edit': 'Edit', 'hdetail.archive': 'Archive', 'hdetail.del': 'Delete habit',

    'hform.new': 'New habit', 'hform.edit': 'Edit habit', 'hform.kind': 'Habit type',
    'hform.good': 'Build', 'hform.bad': 'Break', 'hform.name': 'Habit name', 'hform.namePh': 'e.g. Run 20 minutes',
    'hform.cat': 'Category', 'hform.repeat': 'Repeat', 'hform.target': 'Daily target (count)',
    'hform.unitPh': 'unit: cups, pages…', 'hform.targetHint': 'Keep at 1 for a simple yes/no check-in.',
    'hform.time': 'Planned time (optional)', 'hform.submitNew': 'Add habit', 'hform.submitSave': 'Save changes',
    'freq.everyday': 'Every day', 'freq.weekdays': 'Weekdays', 'freq.weekends': 'Weekends',

    'gdetail.paceBehind': 'You are behind schedule. Aim for about <b>{n} {unit}/week</b> to finish on time.',
    'gdetail.paceAhead': 'You are ahead of schedule. Keep it up!',
    'gdetail.paceOkNum': 'Right on track. Keep a pace of about <b>{n} {unit}/week</b>.',
    'gdetail.paceOk': 'Right on track, keep going!',
    'gdetail.paceLate': 'Past deadline. Consider setting a more realistic target date.',
    'gdetail.updateSec': 'Update progress', 'gdetail.saveVal': 'Save current value',
    'gdetail.lastUpd': 'Last updated: {date} ({v} {unit})',
    'gdetail.whySec': 'My why', 'gdetail.msSec': 'Milestones', 'gdetail.msPh': 'Add a milestone…',
    'gdetail.habitsSec': 'Supporting habits', 'gdetail.noHabits': 'No habits linked yet. Tap “Edit” to link habits that drive this goal.',
    'gdetail.reopen': 'Reopen', 'gdetail.complete': 'Complete', 'gdetail.del': 'Delete goal',

    'gform.new': 'New goal', 'gform.edit': 'Edit goal', 'gform.title': 'Goal', 'gform.titlePh': 'e.g. Lose 5kg, Read 20 books',
    'gform.why': 'Why does this matter to you?', 'gform.whyPh': 'Shown back to you when momentum dips…',
    'gform.measure': 'Track progress by', 'gform.num': 'Number', 'gform.ms': 'Milestones',
    'gform.unit': 'Unit', 'gform.unitPh': 'kg, books, km…', 'gform.start': 'Start', 'gform.current': 'Current', 'gform.target': 'Target',
    'gform.msLabel': 'Milestones (one per line)', 'gform.msPh': 'Step 1…\nStep 2…',
    'gform.deadline': 'Deadline', 'gform.habits': 'Supporting habits', 'gform.submitNew': 'Create goal', 'gform.submitSave': 'Save changes',

    'arch.title': 'Archived', 'arch.restore': 'Restore', 'arch.empty': 'No archived habits.',

    'toast.needName': 'Please enter a habit name', 'toast.needDay': 'Pick at least one day of the week',
    'toast.habitAdded': 'Habit added', 'toast.saved': 'Changes saved',
    'toast.journalSaved': 'Gratitude entry saved', 'toast.journalCleared': 'Cleared today’s entry',
    'toast.themeDark': 'Dark mode enabled', 'toast.themeLight': 'Light mode enabled',
    'toast.langEn': 'Switched to English', 'toast.langVi': 'Đã chuyển sang Tiếng Việt',
    'toast.needGoal': 'Please enter a goal title', 'toast.diffTarget': 'Start and target values must differ', 'toast.needMs': 'Add at least one milestone',
    'toast.goalAdded': 'Goal created', 'toast.archived': 'Archived. Restore anytime in Profile.',
    'toast.invalidVal': 'Invalid number', 'toast.progUpdated': 'Progress updated',
    'toast.msDone': 'Milestone completed', 'toast.goalDone': 'Congrats! Goal completed',
    'toast.imported': 'Backup restored', 'toast.invalidFile': 'Invalid backup file',
    'toast.sample': 'Loaded 45-day sample data', 'toast.reset': 'All data cleared', 'toast.nameSaved': 'Name saved',
    'toast.milestone': '{n}-day milestone on “{name}”!', 'toast.allDone': 'All habits done for today!',
    'toast.c1': '{n}-day streak', 'toast.c2': 'Another vote for your better self', 'toast.c3': 'Nice work, keep going', 'toast.c4': '{n} days strong',

    'confirm.import': 'Restore {h} habits and {g} goals? Current data will be replaced.',
    'confirm.delHabit': 'Permanently delete “{name}” and all its history?',
    'confirm.goalReached': 'You reached your goal! Mark as completed?',
    'confirm.delGoal': 'Delete goal “{title}”?',
    'confirm.sample': 'Sample data will REPLACE your current data. Continue?',
    'confirm.reset': 'Delete ALL habits, goals, and history? This cannot be undone.',

    'rule.startTitle': 'Start tiny', 'rule.startBody': 'Add 1–3 habits so easy you cannot fail (e.g. “Read 1 page”). Scale up only after consistency.',
    'rule.moreTitle': 'Need more data', 'rule.moreBody': 'You have {n} days logged so far. Check in for about a week for sharper insights.',
    'rule.brokeTitle': 'Never miss twice: {name}', 'rule.brokeBody': 'Your streak broke yesterday. Missing once is normal — what matters is showing up today, even for 2 minutes.',
    'rule.almostTitle': '1 day away from {n} days!', 'rule.almostBody': '“{name}” is at {cur} days. Complete it today to hit the {n}-day milestone.',
    'rule.hitTitle': '{n} days on “{name}”', 'rule.hitBody': 'A milestone to be proud of — clear proof of who you are becoming.',
    'rule.hardTitle': 'Is “{name}” too ambitious?', 'rule.hardBody': 'You only {verb} {pct}% over the last 14 days.{smaller} Consistency beats intensity.',
    'rule.smallerNum': ' Try lowering from {a} to {b} {unit}.', 'rule.smallerBin': ' Try a 2-minute version or fewer days per week.',
    'rule.verbGood': 'completed', 'rule.verbBad': 'stayed clean on',
    'rule.upTitle': 'Ready to level up “{name}”', 'rule.upBody': '{pct}% over 14 days — impressive! If it feels easy, raise the bar by ~10%.',
    'rule.dowTitle': '{dow} is a weak spot', 'rule.dowBody': 'You only {verb} “{name}” {c}/{s} times on {dow}, vs {pct}% on other days. Try shifting the time, prepping the night before, or setting a lighter goal.',
    'rule.stackTitle': 'Habit stacking opportunity', 'rule.stackBody': '“{strong}” is your strongest habit ({pct}%). Use it as an anchor: “After I {strongLow}, I will {weakLow}.”',
    'rule.moodUpTitle': 'Mood is {pct}% higher', 'rule.moodUpBody': 'On days when you {what}, your mood score is noticeably higher. Great reason to keep it up!',
    'rule.moodWhatGood': 'do “{name}”', 'rule.moodWhatBad': 'keep “{name}”',
    'rule.moodDownTitle': 'Mood trending down', 'rule.moodDownBody': 'Your mood is lower than last week. Prioritize sleep, light movement, and be kind to yourself if you miss a habit.',
    'rule.gBehindTitle': 'Behind pace: {title}', 'rule.gBehindBody': 'Currently at {p}%, while the schedule expects {e}% ({left} days left).{need}',
    'rule.gNeed': ' Aim for ~{n} {unit}/week to catch up.',
    'rule.gAheadTitle': 'Ahead of pace: {title}', 'rule.gAheadBody': 'You are at {p}%, ahead of schedule. Keep that momentum going!',
    'rule.gLateTitle': 'Overdue: {title}', 'rule.gLateBody': 'Past deadline by {n} days at {p}%. Set a realistic new deadline or break it into milestones.',
    'rule.gDoneTitle': 'Goal reached: {title}', 'rule.gDoneBody': 'You hit the target! Mark it complete and celebrate.',
    'rule.gNoHabitTitle': 'Link a habit to “{title}”', 'rule.gNoHabitBody': 'Goals set direction, habits create progress. Link at least one daily habit to this goal.',
    'rule.ovUpTitle': 'Clear upward trend', 'rule.ovUpBody': 'Your completion rate is {r}% this week, up {d}% from last week.',
    'rule.ovDownTitle': 'Slower week', 'rule.ovDownBody': 'Completion dropped from {rp}% to {r}%. Trying to juggle too many habits? Archive one temporarily to refocus.',
    'rule.tooManyTitle': 'Too many habits?', 'rule.tooManyBody': 'You are tracking {n} active habits. Focusing on 3–5 at a time usually yields better results.',

    'nav.label': 'Navigation',
    'today.allTags': 'All',
    'hform.tags': 'Classification tags (optional)',
    'hform.tagsPh': 'Custom tag (e.g. gym, focus…)',
    'hform.tagAdd': 'Add',
    'insight.tag.daily': 'Today’s advice · {date}',
    'daily.fallbackHabit': 'your top habit',
    'daily.fallbackGoal': 'your main goal',
    'daily.0.title': '2-minute rule for “{habit}”',
    'daily.0.body': 'Feeling low on energy? Commit to just 2 minutes of “{habit}”. Starting is the hardest part — momentum usually carries you forward.',
    'daily.1.title': 'Set up your environment tonight',
    'daily.1.body': 'Prep what you need for “{habit}” tonight (shoes by the door, book on your desk). Make the right action the easiest option tomorrow.',
    'daily.2.title': 'Focus on the system behind “{goal}”',
    'daily.2.body': 'Instead of staring at the finish line for “{goal}”, ask yourself: did I complete one small step that moves me closer today?',
    'daily.3.title': 'Use a clear when-and-where plan',
    'daily.3.body': 'Fill in the blank: “I will do {habit} at [time] in [place].” Specific implementation intentions double your follow-through.',
    'daily.4.title': 'Never miss two days in a row',
    'daily.4.body': 'Missing once is an accident; missing twice starts a new pattern. Prioritize showing up for “{habit}” today.',
    'daily.5.title': 'Pair “{habit}” with something fun',
    'daily.5.body': 'Bundle “{habit}” with a reward you enjoy (a favorite podcast or tea right after) so your brain looks forward to it.',
    'daily.6.title': 'Match energy, not just time',
    'daily.6.body': 'Schedule your hardest habit during your peak energy window. Doing “{habit}” with a full battery takes half the willpower.',
    'daily.7.title': 'Celebrate small wins immediately',
    'daily.7.body': 'Right after checking off “{habit}”, pause for 5 seconds and acknowledge the win. Instant satisfaction reinforces the habit loop.',
    'daily.8.title': 'Remove one obstacle for “{goal}”',
    'daily.8.body': 'What slows you down on “{goal}”? Remove one tiny distraction today (mute notifications or put your phone in another room for 30 minutes).',
    'daily.9.title': '1-minute evening reflection',
    'daily.9.body': 'Write one line in your gratitude journal tonight and log your mood. Daily self-awareness reveals what truly fuels your motivation.',

    // v2.0: Energy + 2-min mode
    'energy.label': 'Today’s energy',
    'energy.high': 'High', 'energy.normal': 'Normal', 'energy.low': 'Low battery',
    'energy.lowBanner': 'Low-Battery Mode active: Every habit is scaled to its 2-minute minimum so you keep your streak without burnout.',
    'energy.minPrefix': '2-min version: ', 'energy.defaultMin': 'Do the 2-minute version',
    'hform.minVer': '2-minute version for low-energy days (optional)', 'hform.minPh': 'e.g. Walk 2 min, Read 1 page…',

    // v2.0: SOS 90s
    'sos.btn': 'SOS', 'sos.title': 'Ride out the urge (90s)',
    'sos.sub': 'Most urges peak and fade within 90 seconds. Breathe slowly and let the wave pass.',
    'sos.inhale': 'Inhale slowly · 4s', 'sos.hold': 'Hold · 4s', 'sos.exhale': 'Exhale gently · 4s',
    'sos.stake': 'Protecting your {n}-day clean streak', 'sos.winBtn': 'I beat the urge',
    'sos.doneTitle': 'You rode out the urge', 'sos.toast': 'Strong work! Another urge defeated',
    'sos.winsStat': '{n} SOS urges defeated',

    // v2.0: Routine Flow
    'routine.start': 'Start Routine ({n})', 'routine.title': 'Focus Routine',
    'routine.step': 'Step {a} of {b}', 'routine.play': 'Start', 'routine.pause': 'Pause',
    'routine.doneNext': 'Complete & Next', 'routine.skip': 'Skip',
    'routine.allDone': 'You finished your entire Routine for today!',

    // v2.0: Miss Reasons & Root Cause
    'miss.sec': 'Missed today? Log why so the app learns',
    'miss.forgot': 'Forgot', 'miss.tired': 'Tired', 'miss.busy': 'Too busy', 'miss.unmotivated': 'Low drive',
    'miss.saved': 'Reason logged — insights will adapt over time',
    'rule.rootTitle': 'Main blocker for “{name}”: {reason}',
    'rule.rootBody': '{pct}% of your missed days on “{name}” were due to {reason}. {advice}',
    'rule.rootAdvice.forgot': 'Anchor it right after an established habit (e.g. after brushing teeth) and set a time.',
    'rule.rootAdvice.tired': 'Try shifting it to the morning or switching to Low-Battery (2-min) mode on tired days.',
    'rule.rootAdvice.busy': 'Shrink the daily target to a 2-minute version so it fits even packed days.',
    'rule.rootAdvice.unmotivated': 'Pair it with something enjoyable (music/podcast) and revisit your Goal’s why.',

    // v2.0: Life Radar & Streak Freeze
    'radar.title': '5 Life Pillars', 'radar.sub': 'Last 14 days (filled) vs previous 14 days (dashed)',
    'radar.strong': 'Strongest: {cat}', 'radar.weak': 'Needs balance: {cat}',
    'freeze.badge': 'Streak Freezes: {n}', 'freeze.useBtn': 'Freeze yesterday’s miss ({n} left)',
    'freeze.used': 'Yesterday protected with 1 Streak Freeze',
    'freeze.none': 'Complete 7 consecutive days to earn a Streak Freeze',

    // v2.0: Starter Challenges & Weekly Review
    'chal.btn': '7 / 21 / 30-Day Challenges', 'chal.title': 'Starter Challenges',
    'chal.sub': 'Pick a curated pack to add ready-made habits and a linked goal in one tap.',
    'chal.apply': 'Start challenge', 'chal.added': 'Added challenge “{title}”',
    'rev.btn': 'Weekly Review (60s)', 'rev.step': 'Weekly Review · Step {n}/3',
    'rev.c1Title': 'How far did you go this week?', 'rev.c2Title': 'Biggest insight this week',
    'rev.c3Title': 'Pick 1 adjustment for next week',
    'rev.next': 'Next', 'rev.done': 'Finish Review',
    'rev.actShrink': 'Scale down “{name}” (50% easier)',
    'rev.actMorning': 'Move “{name}” to 07:00 AM',
    'rev.actKeep': 'Keep current plan',
    'rev.applied': 'Adjustment applied for next week',

    // v2.1: Locket Proof Photos & Weekly Recap
    'photo.title': 'Proof photo',
    'photo.tap': 'Tap to take a square photo',
    'photo.tapSub': 'Auto-cropped rounded square like Locket · stored on device',
    'photo.capPh': 'Short caption for this moment (optional)…',
    'photo.confirm': 'Confirm check-in',
    'photo.retake': 'Retake',
    'photo.required': 'A proof photo is required to complete check-in.',
    'photo.saved': 'Proof photo saved',
    'photo.err': 'Could not read image, please try again',
    'photo.weekStrip': 'This week’s proof photos ({n})',
    'photo.recapBtn': 'Weekly Recap',
    'photo.prevBannerEyebrow': 'Last week’s photo recap is ready',
    'photo.prevBannerTitle': '{n} moments from {range}',
    'photo.prevBannerSub': 'Review last week’s photos, then clear them to start a fresh weekly cycle.',
    'photo.prevBannerBtn': 'Open Recap & Clear Week',
    'photo.recapTitle': 'Weekly Photo Recap',
    'photo.recapCount': '{n} photos · week of {range}',
    'photo.viewSlide': 'Single', 'photo.viewGrid': 'Grid',
    'photo.prev': 'Prev', 'photo.next': 'Next',
    'photo.saveCollage': 'Save weekly collage',
    'photo.collageSaved': 'Weekly collage exported',
    'photo.clearPrev': 'Finish & Delete Last Week’s Photos',
    'photo.clearCur': 'Clear This Week’s Photos',
    'photo.confirmClear': 'Delete all {n} photos from this week? (You can save the collage first.)',
    'photo.cleared': 'Weekly photos cleared — ready for a fresh cycle!',
    'photo.empty': 'No proof photos yet this week. Check in a habit to capture your first one.',

    // v2.2: Multi-User Profiles
    'user.title': 'Independent profiles',
    'user.sub': 'Each user has completely separate habits, goals, journals, and Locket photos.',
    'user.row': 'Switch / Add user ({n})',
    'user.active': 'Active', 'user.habitsCount': '{n} habits', 'user.pinTag': 'PIN',
    'user.addSec': 'Add new user', 'user.namePh': 'e.g. Sarah, Alex…',
    'user.color': 'Avatar color', 'user.pinLabel': '4-digit PIN (optional)', 'user.pinPh': 'Leave blank for no lock',
    'user.addBtn': '+ Create profile', 'user.delBtn': 'Delete',
    'user.switched': 'Switched to {name}', 'user.created': 'Created profile “{name}”',
    'user.deleted': 'Deleted profile “{name}”',
    'user.confirmDel': 'Permanently delete “{name}” and all their data & photos?',
    'user.enterPin': 'Enter 4-digit PIN for {name}:', 'user.wrongPin': 'Incorrect PIN',
    'user.pinSaved': 'PIN updated', 'user.pinRemoved': 'PIN removed',

    // v2.3: Domain -> Goal -> Sample Roadmaps
    'rm.btn': 'Guided roadmaps by domain',
    'rm.step1Title': 'Choose a life domain',
    'rm.step1Sub': 'Pick a domain you want to improve to browse specific goals and sample roadmaps.',
    'rm.count': '{n} suggested goals',
    'rm.step2Sub': 'Pick a specific goal to preview its step-by-step roadmap.',
    'rm.meta': '{days} days · {ms} milestones · {hs} habits',
    'rm.back': '← Back',
    'rm.principleSec': 'Core principle',
    'rm.pitfallSec': 'Common pitfall & how to avoid it',
    'rm.msSec': 'Suggested roadmap milestones',
    'rm.habitsSec': 'Daily supporting habits',
    'rm.apply': 'Apply this roadmap',
    'rm.applied': 'Created goal & habits for “{title}”',
  },
};

export function t(key, params) {
  const l = getLang();
  let s = (STR[l] && STR[l][key]) ?? STR.vi[key] ?? key;
  if (params) s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? params[k] : ''));
  return s;
}
