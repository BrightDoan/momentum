// Kho 5 Lĩnh vực (Domain) × 3 Mục tiêu cụ thể = 15 Lộ trình chuyên sâu (song ngữ VI/EN).
// Mỗi lộ trình gồm: nguyên tắc cốt lõi, cạm bẫy hay gặp & cách tránh, 4 cột mốc đo lường được, và bộ thói quen phối hợp (kèm bản 2 phút).
import { getLang } from './i18n.js';

const ALL = [0, 1, 2, 3, 4, 5, 6];
const WK = [1, 2, 3, 4, 5];
const SUN = [0];

export function getDomains(lang = getLang()) {
  const en = lang === 'en';
  const T = (vi, e) => (en ? e : vi);

  return [
    /* ===================== 1. SỨC KHỎE ===================== */
    {
      id: 'health',
      title: T('Cải thiện Sức khỏe', 'Health & Fitness'),
      sub: T('Giảm cân bền vững, tăng thể lực nền tảng & tối ưu giấc ngủ.', 'Sustainable fat loss, foundational strength & deep sleep.'),
      roadmaps: [
        {
          id: 'health_weight', days: 30, level: T('Cơ bản · 30 ngày', 'Starter · 30 days'),
          title: T('Giảm cân & Siết mỡ bền vững', 'Sustainable Weight Loss'),
          why: T('Cơ thể nhẹ nhàng, khỏe mạnh, mặc đồ tự tin và không bị tăng cân lại sau khi dừng ăn kiêng.', 'Feel lighter, healthier, and keep weight off without crash dieting.'),
          principle: T('Thâm hụt calo nhẹ từ việc cắt đường lỏng & ăn khuya, kết hợp vận động đều — bền hơn gấp nhiều lần so với nhịn ăn cực đoan.', 'A gentle deficit from cutting liquid calories & late snacks, paired with steady movement, beats extreme restriction.'),
          pitfall: T('Hay gặp: Cắt ăn quá gắt 5 ngày đầu rồi ăn bù cuối tuần. Cách tránh: Ăn đủ 3 bữa có đạm & rau, chỉ kỷ luật chuyện bỏ đồ ngọt và không ăn sau 20h.', 'Common trap: Starving Mon–Fri then bingeing on weekends. Fix: Eat 3 full protein-rich meals; stay strict only on sugary drinks and late snacking.'),
          milestones: [
            T('Tuần 1: Cân đo mốc ban đầu & cắt hoàn toàn nước ngọt, trà sữa', 'Week 1: Log baseline weight & cut all sugary drinks'),
            T('Tuần 2: Duy trì vận động tối thiểu 5 buổi + uống đủ 2L nước/ngày', 'Week 2: Hit 5 movement sessions + 2L water daily'),
            T('Tuần 3: Ăn tối xong trước 20h ít nhất 5/7 ngày trong tuần', 'Week 3: Finish dinner before 8 PM at least 5/7 days'),
            T('Tuần 4: Cân đo lại vòng eo/cân nặng & điều chỉnh khẩu phần tháng sau', 'Week 4: Re-measure weight/waist & calibrate next month'),
          ],
          habits: [
            { name: T('Đi bộ nhanh / chạy bộ 25 phút', 'Brisk walk or run 25 min'), minVersion: T('Đi bộ ngoài trời 5 phút', 'Walk outside 5 min'), kind: 'good', cat: 'health', days: [1, 2, 3, 5, 6], tags: [T('Buổi sáng', 'Morning'), T('Quan trọng', 'Priority')], time: '07:00' },
            { name: T('Uống đủ 8 cốc nước (2L)', 'Drink 8 cups of water (2L)'), minVersion: T('Uống 3 cốc nước lọc', 'Drink 3 cups of water'), kind: 'good', cat: 'health', target: 8, unit: T('cốc', 'cups'), days: ALL, tags: [T('Tại nhà', 'At home')] },
            { name: T('Không uống đồ ngọt & ăn khuya sau 20h', 'No sugary drinks or snacks after 8 PM'), minVersion: T('Uống nước ấm / trà không đường', 'Warm water or unsweetened tea'), kind: 'bad', cat: 'health', days: ALL, tags: [T('Buổi tối', 'Evening'), T('Quan trọng', 'Priority')], time: '20:00' },
          ],
        },
        {
          id: 'health_stamina', days: 28, level: T('Trung cấp · 28 ngày', 'Intermediate · 28 days'),
          title: T('Tăng thể lực & Xây cơ nền tảng', 'Build Strength & Stamina'),
          why: T('Hết đau lưng mỏi cổ, leo cầu thang không hụt hơi và có sức bền cho cả ngày dài.', 'Eliminate stiffness, build real endurance, and carry high energy all day.'),
          principle: T('Cơ bắp và tim mạch phát triển nhờ tăng tải từ từ (Progressive Overload) xen kẽ ngày nghỉ phục hồi — không cần tập đến kiệt sức.', 'Strength grows through gradual progressive overload plus recovery days — consistency beats exhaustion.'),
          pitfall: T('Hay gặp: Tập quá nặng ngày đầu rồi đau cơ bỏ luôn cả tuần. Cách tránh: Tuần 1 chỉ tập 70% sức, luôn dành 5 phút giãn cơ sau buổi tập.', 'Common trap: Going all-out on day 1 and quitting from soreness. Fix: Train at 70% effort in week 1 and never skip the 5-min stretch.'),
          milestones: [
            T('Tuần 1: Hoàn thành đủ 4 buổi tập nền tảng (chống đẩy, squat, plank)', 'Week 1: Complete 4 foundational sessions (push, squat, core)'),
            T('Tuần 2: Tăng thêm 15–20% số lần lặp hoặc thời gian giữ plank', 'Week 2: Increase reps or plank hold by 15–20%'),
            T('Tuần 3: Duy trì đủ 5 buổi tập + 100% buổi đều có giãn cơ', 'Week 3: Hit 5 workouts with post-session mobility every time'),
            T('Tuần 4: Kiểm tra lại sức bền (số chống đẩy / chạy liên tục so với ngày 1)', 'Week 4: Retest baseline strength & stamina vs Day 1'),
          ],
          habits: [
            { name: T('Tập thể lực / kháng lực 25 phút', 'Strength or cardio workout 25 min'), minVersion: T('10 chống đẩy + 15 squat + 30s plank', '10 push-ups + 15 squats + 30s plank'), kind: 'good', cat: 'health', days: [1, 2, 4, 5, 6], tags: [T('Buổi sáng', 'Morning'), T('Quan trọng', 'Priority')], time: '07:00' },
            { name: T('Giãn cơ & mở khớp vai/lưng 5 phút', 'Stretch & mobility 5 min'), minVersion: T('Giãn cổ vai gáy 1 phút', '1-min neck & shoulder stretch'), kind: 'good', cat: 'health', days: ALL, tags: [T('2 phút', '2-min')] },
            { name: T('Ăn đủ đạm trong 2 bữa chính', 'Hit protein in 2 main meals'), minVersion: T('Thêm 1 quả trứng / sữa chua Hy Lạp', 'Add 1 egg or Greek yogurt'), kind: 'good', cat: 'health', days: ALL, tags: [T('Tại nhà', 'At home')] },
          ],
        },
        {
          id: 'health_sleep', days: 21, level: T('Cơ bản · 21 ngày', 'Starter · 21 days'),
          title: T('Ngủ sớm, Ngủ sâu & Sáng tỉnh táo', 'Early Sleep & Deep Recovery'),
          why: T('Thức dậy không uể oải, đầu óc sắc bén và tâm trạng ổn định suốt cả ngày.', 'Wake up refreshed with sharp focus and stable mood all day.'),
          principle: T('Đồng hồ sinh học được neo bằng 2 tín hiệu mạnh nhất: ánh sáng tự nhiên ngay khi thức dậy và cắt ánh sáng xanh 45 phút trước khi ngủ.', 'Circadian rhythm anchors on two cues: natural sunlight upon waking and cutting screens 45 min before bed.'),
          pitfall: T('Hay gặp: Cố ép ngủ lúc 22h khi vẫn đang cầm điện thoại trên giường. Cách tránh: Sạc điện thoại ở bàn làm việc, không mang lên giường.', 'Common trap: Trying to sleep early while scrolling in bed. Fix: Charge your phone across the room, never on the pillow.'),
          milestones: [
            T('Tuần 1: Ngừng dùng caffeine sau 14h & đặt điện thoại xa giường lúc 22h30', 'Week 1: No caffeine after 2 PM & phone off bed by 10:30 PM'),
            T('Tuần 2: Lên giường trước 23h ít nhất 5/7 ngày liên tiếp', 'Week 2: In bed before 11 PM at least 5/7 nights'),
            T('Tuần 3: Dậy đúng giờ cố định không bấm báo lại (snooze) trong 7 ngày', 'Week 3: Wake at a fixed time with zero snooze for 7 days'),
          ],
          habits: [
            { name: T('Không dùng điện thoại sau 22h30', 'No screens after 10:30 PM'), minVersion: T('Bật Không làm phiền & đặt máy xa giường', 'Enable DND & place phone away'), kind: 'bad', cat: 'mind', days: ALL, tags: [T('Buổi tối', 'Evening'), T('Quan trọng', 'Priority')], time: '22:30' },
            { name: T('Đón ánh sáng sáng + uống 1 cốc nước', 'Morning sunlight + 1 glass of water'), minVersion: T('Mở rèm cửa & uống 3 ngụm nước', 'Open curtains & take 3 sips'), kind: 'good', cat: 'health', days: ALL, tags: [T('Buổi sáng', 'Morning'), T('2 phút', '2-min')], time: '06:45' },
            { name: T('Không uống cà phê / trà đặc sau 14h', 'No caffeine after 2 PM'), minVersion: T('Đổi sang nước lọc / trà hoa cúc', 'Switch to water or herbal tea'), kind: 'bad', cat: 'health', days: ALL, tags: [T('Quan trọng', 'Priority')], time: '14:00' },
          ],
        },
      ],
    },

    /* ===================== 2. HỌC TẬP ===================== */
    {
      id: 'study',
      title: T('Cải thiện Học tập', 'Study & Learning'),
      sub: T('Tăng điểm số bài bản, làm chủ kỹ năng mới & nâng trình ngoại ngữ.', 'Boost grades systematically, master new skills & build language fluency.'),
      roadmaps: [
        {
          id: 'study_grades', days: 30, level: T('Nâng cao · 30 ngày', 'Intensive · 30 days'),
          title: T('Tăng điểm số & Ôn thi bài bản', 'Boost Grades & Exam Prep'),
          why: T('Đạt điểm cao bền vững, hiểu sâu bản chất bài học thay vì học tủ và thức đêm nước đến chân.', 'Achieve top grades with deep understanding instead of stressful all-nighters.'),
          principle: T('Gợi nhớ chủ động (Active Recall) và lặp lại ngắt quãng giúp ghi nhớ lâu gấp 3 lần so với đọc lại vở thụ động.', 'Active recall and spaced repetition triple retention compared to passive re-reading.'),
          pitfall: T('Hay gặp: Ngồi bàn học 3 tiếng nhưng 1 tiếng rưỡi lướt điện thoại. Cách tránh: Học theo phiên Pomodoro 25 phút và đặt điện thoại ngoài tầm với.', 'Common trap: Sitting at a desk for 3 hours while checking your phone every 5 min. Fix: Use strict 25-min blocks with your phone in another room.'),
          milestones: [
            T('Tuần 1: Lập bản đồ 3 môn/chương yếu nhất & chia lịch ôn cố định', 'Week 1: Map your top 3 weak topics & lock a daily study slot'),
            T('Tuần 2: Duy trì tối thiểu 2 phiên Pomodoro (50 phút) học sâu mỗi ngày', 'Week 2: Complete 2 focused Pomodoro blocks daily'),
            T('Tuần 3: Làm ít nhất 2 đề kiểm tra bấm giờ thật & lập sổ lỗi sai', 'Week 3: Take 2 timed practice tests & log every mistake'),
            T('Tuần 4: Tổng ôn 100% lỗi sai trong sổ để không lặp lại khi thi', 'Week 4: Re-solve 100% of logged mistakes before exam day'),
          ],
          habits: [
            { name: T('Học sâu 2 phiên Pomodoro (50 phút)', '2 Deep Study Pomodoros (50 min)'), minVersion: T('1 phiên ngắn 10 phút vào bài khó nhất', '1 short 10-min block on hardest topic'), kind: 'good', cat: 'study', days: [1, 2, 3, 4, 5, 6], tags: [T('Tập trung', 'Focus'), T('Quan trọng', 'Priority')], time: '19:30' },
            { name: T('Ôn chủ động (Active Recall) 10 phút', 'Active recall & error log 10 min'), minVersion: T('Gấp vở tự nhắc lại 3 ý chính', 'Close notes & recall 3 key points'), kind: 'good', cat: 'study', days: ALL, tags: [T('Buổi tối', 'Evening')], time: '21:00' },
            { name: T('Không chạm điện thoại khi đang học', 'No phone during study blocks'), minVersion: T('Bật chế độ máy bay trong 25 phút', 'Airplane mode for 25 min'), kind: 'bad', cat: 'study', days: ALL, tags: [T('Tập trung', 'Focus')] },
          ],
        },
        {
          id: 'study_skill', days: 30, level: T('Trung cấp · 30 ngày', 'Intermediate · 30 days'),
          title: T('Học thành thạo một kỹ năng mới', 'Master a New Skill'),
          why: T('Nâng cấp năng lực lõi (lập trình, thiết kế, phân tích dữ liệu…) để tăng thu nhập và cơ hội nghề nghiệp.', 'Build a high-leverage skill (coding, design, analytics) that unlocks better opportunities.'),
          principle: T('Quy tắc 20/80: Chỉ dành tối đa 30% thời gian xem lý thuyết, 70% còn lại phải tự tay làm ra sản phẩm hoặc bài tập thật.', 'The 30/70 rule: Spend at most 30% consuming tutorials and 70% building real outputs by hand.'),
          pitfall: T('Hay gặp: Rơi vào "bẫy tutorial" — xem hết khóa này sang khóa khác nhưng không tự làm được gì. Cách tránh: Tuần 2 bắt buộc làm 1 mini-project tự tay.', 'Common trap: Tutorial hell — watching endless videos without building. Fix: Start a small real mini-project by week 2.'),
          milestones: [
            T('Ngày 1–5: Chọn duy nhất 1 giáo trình chuẩn & hoàn thành nền tảng cơ bản', 'Days 1–5: Pick 1 trusted curriculum & finish core fundamentals'),
            T('Ngày 6–15: Thực hành có đầu ra mỗi ngày (code/vẽ/viết bài nhỏ)', 'Days 6–15: Produce one tangible practice output daily'),
            T('Ngày 16–25: Tự làm 1 dự án thực tế nhỏ không nhìn hướng dẫn từng bước', 'Days 16–25: Build 1 mini-project without step-by-step handholding'),
            T('Ngày 26–30: Sửa lỗi, hoàn thiện sản phẩm & viết bài tổng kết kiến thức', 'Days 26–30: Polish project & write a summary of key lessons'),
          ],
          habits: [
            { name: T('Thực hành kỹ năng mới 25 phút', 'Hands-on skill practice 25 min'), minVersion: T('Làm 1 bài tập nhỏ trong 5 phút', 'Complete 1 tiny 5-min drill'), kind: 'good', cat: 'study', days: ALL, tags: [T('Quan trọng', 'Priority'), T('Tập trung', 'Focus')], time: '20:00' },
            { name: T('Ghi 1 bài học / ghi chú ngắn sau khi học', 'Log 1 key takeaway after practice'), minVersion: T('Viết đúng 1 câu tóm tắt', 'Write 1 summary sentence'), kind: 'good', cat: 'study', days: ALL, tags: [T('2 phút', '2-min'), T('Buổi tối', 'Evening')] },
          ],
        },
        {
          id: 'study_lang', days: 30, level: T('Cơ bản · 30 ngày', 'Starter · 30 days'),
          title: T('Nâng trình Tiếng Anh & Đọc sách', 'English Fluency & Deep Reading'),
          why: T('Tự tin đọc tài liệu gốc, giao tiếp công việc quốc tế và mở rộng thế giới quan mỗi ngày.', 'Read global knowledge directly, speak confidently, and grow your worldview daily.'),
          principle: T('Ngoại ngữ là kỹ năng phản xạ chứ không phải môn học thuộc: tiếp xúc đều 20 phút mỗi ngày hiệu quả hơn học dồn 4 tiếng vào Chủ nhật.', 'Language is a reflex, not cramming: 20 min daily input + output beats 4 hours once a week.'),
          pitfall: T('Hay gặp: Chép hàng trăm từ vựng rời rạc rồi quên sạch sau 3 ngày. Cách tránh: Chỉ học 5 từ/ngày nhưng đặt thành câu nói gắn với cuộc sống thật.', 'Common trap: Memorizing isolated word lists that vanish in 3 days. Fix: Learn just 5 words/day and use them in real sentences.'),
          milestones: [
            T('Tuần 1: Duy trì nghe + nhại theo (shadowing) 15 phút mỗi sáng', 'Week 1: Keep 15 min daily listening + shadowing'),
            T('Tuần 2: Đọc hết 100 trang sách đầu tiên & ghi 30 cụm từ hữu ích', 'Week 2: Finish 100 pages & collect 30 useful phrases'),
            T('Tuần 3: Tự nói / ghi âm tóm tắt 2 phút bằng Tiếng Anh về điều vừa đọc', 'Week 3: Record a 2-min spoken summary in English'),
            T('Tuần 4: Hoàn thành trọn vẹn 1 cuốn sách & xem lại kho từ vựng đã dùng', 'Week 4: Finish 1 full book & review your active vocabulary'),
          ],
          habits: [
            { name: T('Nghe & nhại Tiếng Anh 15 phút', 'English listening & shadowing 15 min'), minVersion: T('Nghe 1 đoạn hội thoại 3 phút', 'Listen to 1 short 3-min clip'), kind: 'good', cat: 'study', days: ALL, tags: [T('Buổi sáng', 'Morning'), T('Quan trọng', 'Priority')], time: '07:30' },
            { name: T('Đọc 10 trang sách', 'Read 10 pages'), minVersion: T('Đọc 1 trang sách', 'Read 1 page'), kind: 'good', cat: 'study', days: ALL, tags: [T('Buổi tối', 'Evening')], time: '21:30' },
            { name: T('Đặt câu với 5 từ / cấu trúc mới', 'Write 5 sentences with new phrases'), minVersion: T('Đặt 1 câu Tiếng Anh ngắn', 'Write 1 short English sentence'), kind: 'good', cat: 'study', days: WK, tags: [T('2 phút', '2-min')] },
          ],
        },
      ],
    },

    /* ===================== 3. CÔNG VIỆC ===================== */
    {
      id: 'work',
      title: T('Công việc & Hiệu suất', 'Work & Productivity'),
      sub: T('Làm việc sâu, hoàn thành dự án cá nhân & nâng tầm chuyên môn.', 'Deep work, ship personal projects & level up career impact.'),
      roadmaps: [
        {
          id: 'work_deep', days: 21, level: T('Trung cấp · 21 ngày', 'Intermediate · 21 days'),
          title: T('Làm việc sâu (Deep Work) & Trị trì hoãn', 'Deep Work & Beat Procrastination'),
          why: T('Hoàn thành các đầu việc giá trị cao trước giờ trưa, hết cảnh bận cả ngày nhưng không xong việc lớn.', 'Finish high-impact work before noon instead of feeling busy all day with nothing shipped.'),
          principle: T('1 giờ làm việc sâu không gián đoạn tạo ra giá trị bằng 4 giờ làm việc bị cắt vụn bởi tin nhắn và thông báo.', 'One uninterrupted hour of Deep Work produces more value than four fragmented hours of multitasking.'),
          pitfall: T('Hay gặp: Mở email/chat ngay khi ngồi vào bàn rồi bị cuốn vào việc lặt vặt của người khác. Cách tránh: Chốt 3 việc quan trọng (MITs) và làm việc #1 trước khi mở chat.', 'Common trap: Opening chat/email first thing and reacting to others all morning. Fix: Lock your top 3 priorities and tackle #1 before checking messages.'),
          milestones: [
            T('Tuần 1: Chốt 3 việc quan trọng nhất trước 9h sáng mỗi ngày làm việc', 'Week 1: Write top 3 priorities before 9 AM every workday'),
            T('Tuần 2: Giữ đều 1 phiên Deep Work 45 phút tắt toàn bộ thông báo', 'Week 2: Complete one 45-min notification-free Deep Work block daily'),
            T('Tuần 3: Hoàn thành 100% đầu việc trọng tâm đúng hạn suốt tuần', 'Week 3: Deliver 100% of core weekly deliverables on time'),
          ],
          habits: [
            { name: T('1 phiên Deep Work 45 phút không gián đoạn', 'One 45-min uninterrupted Deep Work block'), minVersion: T('Tập trung 10 phút vào việc khó nhất', '10 focused min on the hardest task'), kind: 'good', cat: 'work', days: WK, tags: [T('Tập trung', 'Focus'), T('Quan trọng', 'Priority')], time: '09:00' },
            { name: T('Chốt 3 việc quan trọng nhất đầu ngày', 'Lock top 3 daily priorities (MITs)'), minVersion: T('Viết ra 1 việc quan trọng nhất', 'Write 1 single top priority'), kind: 'good', cat: 'work', days: WK, tags: [T('Buổi sáng', 'Morning'), T('2 phút', '2-min')], time: '08:30' },
            { name: T('Không lướt MXH trong giờ làm việc', 'No social media during work hours'), minVersion: T('Đóng tab MXH trong phiên 45 phút', 'Close social tabs for 45 min'), kind: 'bad', cat: 'work', days: WK, tags: [T('Tập trung', 'Focus')] },
          ],
        },
        {
          id: 'work_project', days: 30, level: T('Nâng cao · 30 ngày', 'Intensive · 30 days'),
          title: T('Hoàn thành & Ra mắt Dự án cá nhân', 'Ship a Personal Project'),
          why: T('Biến ý tưởng ấp ủ thành sản phẩm chạy thật (app, portfolio, kênh nội dung, sản phẩm kinh doanh) thay vì bỏ dở.', 'Turn an idea into a real shipped product instead of another unfinished draft.'),
          principle: T('Khởi đầu nhỏ nhưng đều đặn 30 phút mỗi ngày + cắt bỏ chủ nghĩa cầu toàn giúp bạn ra mắt bản đầu tiên nhanh hơn 90% người khác.', '30 steady minutes daily plus ruthless scope-cutting ships faster than waiting for a free weekend.'),
          pitfall: T('Hay gặp: Thêm quá nhiều tính năng phụ rồi nản trước khi xong bản đầu tiên. Cách tránh: Khóa cứng phạm vi MVP trong tuần 1, tính năng phụ để sang v2.', 'Common trap: Feature creep before version 1 even works. Fix: Freeze MVP scope in week 1; defer extras to v2.'),
          milestones: [
            T('Tuần 1: Viết rõ bài toán, đối tượng dùng & chốt phạm vi MVP gọn nhất', 'Week 1: Define problem, audience & freeze lean MVP scope'),
            T('Tuần 2: Dựng xong bản chạy thử đầu tiên (dù còn thô)', 'Week 2: Build the first working end-to-end prototype'),
            T('Tuần 3: Tự dùng thử thực tế, ghi danh sách lỗi & sửa triệt để', 'Week 3: Dogfood daily, log bugs & fix critical flaws'),
            T('Tuần 4: Đóng gói, phát hành bản chính thức & lấy phản hồi từ 5 người thật', 'Week 4: Launch publicly & gather feedback from 5 real users'),
          ],
          habits: [
            { name: T('Làm dự án cá nhân 30 phút', 'Build personal project 30 min'), minVersion: T('Giải quyết 1 bước nhỏ trong 5 phút', 'Ship 1 tiny 5-min step'), kind: 'good', cat: 'work', days: ALL, tags: [T('Quan trọng', 'Priority'), T('Tập trung', 'Focus')], time: '20:30' },
            { name: T('Rà soát tiến độ & chốt việc tuần mới', 'Weekly project review & next milestone'), minVersion: T('Viết 3 dòng tổng kết tuần', 'Write 3-line weekly summary'), kind: 'good', cat: 'work', days: SUN, tags: [T('Buổi tối', 'Evening')], time: '20:00' },
          ],
        },
        {
          id: 'work_career', days: 21, level: T('Trung cấp · 21 ngày', 'Intermediate · 21 days'),
          title: T('Nâng cấp Chuyên môn & Giao tiếp', 'Career Growth & Communication'),
          why: T('Tăng uy tín trong đội ngũ, trình bày sắc bén hơn và sẵn sàng cho vị trí hoặc mức thu nhập cao hơn.', 'Earn stronger trust at work, communicate crisply, and prepare for the next level.'),
          principle: T('Người thăng tiến nhanh không chỉ làm giỏi mà còn biết tổng kết rõ ràng, chủ động chuẩn bị trước và học đều mỗi ngày.', 'Fast career growth combines solid craft with clear communication and daily compounding learning.'),
          pitfall: T('Hay gặp: Chỉ làm lặng lẽ mà không ghi nhận thành quả hoặc không chuẩn bị ý chính trước cuộc họp. Cách tránh: Ghi nhật ký công việc 3 phút cuối ngày.', 'Common trap: Doing great work silently without tracking wins or prepping for key talks. Fix: Keep a 3-min daily work log.'),
          milestones: [
            T('Tuần 1: Chuẩn bị 3 gạch đầu dòng trước mọi cuộc họp quan trọng', 'Week 1: Prep 3 bullet points before every key meeting'),
            T('Tuần 2: Ghi nhận 10 thành quả / vấn đề đã giải quyết vào sổ sự nghiệp', 'Week 2: Log 10 solved problems / wins in a brag doc'),
            T('Tuần 3: Chủ động chia sẻ 1 cải tiến hoặc kết nối 2 người giỏi trong ngành', 'Week 3: Share 1 improvement or connect with 2 peers'),
          ],
          habits: [
            { name: T('Học chuyên môn / đọc bài ngành 15 phút', 'Industry learning / reading 15 min'), minVersion: T('Đọc 1 bài phân tích ngắn 3 phút', 'Read 1 short 3-min insight'), kind: 'good', cat: 'work', days: WK, tags: [T('Buổi sáng', 'Morning')], time: '08:00' },
            { name: T('Tổng kết 3 việc xong cuối ngày làm việc', 'End-of-day 3-win work log'), minVersion: T('Ghi 1 việc làm tốt nhất hôm nay', 'Log 1 best win today'), kind: 'good', cat: 'work', days: WK, tags: [T('2 phút', '2-min')], time: '17:30' },
          ],
        },
      ],
    },

    /* ===================== 4. TINH THẦN ===================== */
    {
      id: 'mind',
      title: T('Tinh thần & Kỷ luật', 'Mindfulness & Discipline'),
      sub: T('Cai lướt điện thoại, giảm căng thẳng & rèn bản lĩnh nội tại.', 'Break doomscrolling, calm stress & forge inner discipline.'),
      roadmaps: [
        {
          id: 'mind_detox', days: 21, level: T('Cơ bản · 21 ngày', 'Starter · 21 days'),
          title: T('Cai nghiện Điện thoại & MXH vô thức', 'Break Phone & Scrolling Addiction'),
          why: T('Lấy lại 2 tiếng quý giá mỗi ngày, hết cảm giác trống rỗng sau khi lướt video ngắn và ngủ sâu hơn.', 'Reclaim 2 hours every day, stop feeling drained by short videos, and restore focus.'),
          principle: T('Đừng đấu bằng ý chí — hãy tăng ma sát với điện thoại (tắt thông báo, để xa tay) và chuẩn bị 1 hoạt động thay thế sẵn sàng.', 'Don’t fight urges with willpower alone — add friction to your phone and keep an easy replacement ready.'),
          pitfall: T('Hay gặp: Cầm điện thoại theo phản xạ lúc mới dậy hoặc lúc mệt. Cách tránh: Dùng ngay nút SOS 90 giây mỗi khi tay định mở TikTok/Reels.', 'Common trap: Reaching for the phone on autopilot when tired or waking up. Fix: Tap the 90s SOS button the moment an urge hits.'),
          milestones: [
            T('Tuần 1: Tắt 100% thông báo MXH & chuyển icon app gây nghiện sang trang cuối', 'Week 1: Mute all social notifications & hide distracting apps'),
            T('Tuần 2: Giữ sạch 7 ngày không cầm điện thoại 30 phút đầu sau khi dậy', 'Week 2: Zero phone for the first 30 min awake for 7 days'),
            T('Tuần 3: Hoàn thành 21 ngày không lướt video ngắn khuya sau 22h', 'Week 3: Finish 21 days without late-night scrolling after 10 PM'),
          ],
          habits: [
            { name: T('Không lướt TikTok / Reels sau 22h', 'No TikTok / Reels after 10 PM'), minVersion: T('Đặt điện thoại ở bàn ngoài phòng ngủ', 'Leave phone outside bedroom'), kind: 'bad', cat: 'mind', days: ALL, tags: [T('Buổi tối', 'Evening'), T('Quan trọng', 'Priority')], time: '22:00' },
            { name: T('Không cầm điện thoại 30 phút đầu ngày', 'No phone for first 30 min awake'), minVersion: T('Chờ 10 phút sau khi thức dậy', 'Wait 10 min after waking'), kind: 'bad', cat: 'mind', days: ALL, tags: [T('Buổi sáng', 'Morning')] },
            { name: T('Thay 10 phút lướt mạng bằng đọc / đi bộ', 'Replace 10 min scrolling with reading/walk'), minVersion: T('Hít thở & nhìn ra cửa sổ 2 phút', 'Breathe & look outside 2 min'), kind: 'good', cat: 'mind', days: ALL, tags: [T('Tại nhà', 'At home')] },
          ],
        },
        {
          id: 'mind_calm', days: 21, level: T('Cơ bản · 21 ngày', 'Starter · 21 days'),
          title: T('Giảm căng thẳng & Cân bằng cảm xúc', 'Stress Relief & Emotional Calm'),
          why: T('Giữ đầu óc sáng suốt giữa áp lực, ít cáu gắt và ngủ ngon không bị suy nghĩ quẩn quanh.', 'Stay grounded under pressure, react calmly, and sleep without racing thoughts.'),
          principle: T('Điều hòa hệ thần kinh bằng hơi thở chậm (4-4-4) và viết suy nghĩ ra giấy giúp giải tỏa cortisol nhanh hơn nhiều so với cố nghĩ thông.', 'Slow breathing and writing thoughts onto paper down-regulate stress far faster than overthinking.'),
          pitfall: T('Hay gặp: Chỉ ngồi thiền khi đã quá stress rồi thấy khó tập trung. Cách tránh: Tập thở 5 phút vào buổi sáng lúc đầu óc còn yên.', 'Common trap: Only meditating when already overwhelmed. Fix: Practice 5 min every morning while your mind is quiet.'),
          milestones: [
            T('Tuần 1: Duy trì thở chậm / thiền 5 phút mỗi sáng trong 7 ngày', 'Week 1: Practice 5-min morning breathing for 7 days'),
            T('Tuần 2: Đi bộ không tai nghe 15 phút ít nhất 4 buổi/tuần', 'Week 2: Take four 15-min screen-free walks'),
            T('Tuần 3: Ghi cảm xúc + 1 điều biết ơn đều đặn mỗi tối trong 7 ngày', 'Week 3: Log mood + 1 gratitude note every night for 7 days'),
          ],
          habits: [
            { name: T('Thiền / thở chậm 4-4-4 trong 5 phút', 'Meditate or 4-4-4 breathing 5 min'), minVersion: T('5 nhịp thở sâu chậm rãi', '5 slow deep breaths'), kind: 'good', cat: 'mind', days: ALL, tags: [T('Buổi sáng', 'Morning'), T('2 phút', '2-min')], time: '06:45' },
            { name: T('Đi bộ không màn hình 15 phút', 'Screen-free walk 15 min'), minVersion: T('Ra ngoài hít thở 3 phút', 'Step outside for 3 min'), kind: 'good', cat: 'mind', days: [1, 3, 5, 6, 0], tags: [T('Tại nhà', 'At home')] },
            { name: T('Viết xả suy nghĩ (Brain dump) trước khi ngủ', 'Evening brain dump before bed'), minVersion: T('Viết 1 câu vào Nhật ký biết ơn', 'Write 1 line in Gratitude Journal'), kind: 'good', cat: 'mind', days: ALL, tags: [T('Buổi tối', 'Evening'), T('2 phút', '2-min')], time: '22:00' },
          ],
        },
        {
          id: 'mind_discipline', days: 30, level: T('Nâng cao · 30 ngày', 'Intensive · 30 days'),
          title: T('Xây Kỷ luật nội tại & Tự tin bản thân', 'Forge Inner Discipline & Grit'),
          why: T('Trở thành người nói được làm được — mỗi lời hứa nhỏ giữ với chính mình đều xây lên sự tự tin thật sự.', 'Become someone who keeps promises to themselves — real confidence comes from proof.'),
          principle: T('Kỷ luật không phải ép mình chịu khổ, mà là làm việc khó nhất trước khi não kịp tìm lý do trì hoãn ("Eat the Frog") và không bao giờ bỏ 2 ngày liền.', 'Real discipline is tackling your hardest action before excuses form and never missing two days in a row.'),
          pitfall: T('Hay gặp: Phá chuỗi 1 ngày rồi tự trách và bỏ luôn cả tháng. Cách tránh: Dùng Chế độ Pin yếu (2 phút) vào ngày quá bận để giữ vững bản sắc kỷ luật.', 'Common trap: Breaking a streak once and giving up completely. Fix: Use Low-Battery (2-min) mode on tough days to stay in the game.'),
          milestones: [
            T('Tuần 1: Làm 1 việc ngại nhất trong ngày trước 10h sáng suốt 5 ngày', 'Week 1: Finish 1 hard/avoided task before 10 AM for 5 days'),
            T('Tuần 2: Đạt chuỗi 14 ngày không bỏ lỡ 2 ngày liên tiếp ở thói quen lõi', 'Week 2: Hit 14 days without missing twice on your core habit'),
            T('Tuần 3: Hoàn thành 3 buổi Review tuần liên tiếp để tự điều chỉnh hệ thống', 'Week 3: Complete 3 consecutive Weekly Reviews'),
            T('Tuần 4: Chạm mốc 30 ngày giữ lời hứa với chính mình', 'Week 4: Reach 30 days of kept promises to yourself'),
          ],
          habits: [
            { name: T('Làm 1 việc khó nhất trước 10h sáng', 'Do 1 hardest task before 10 AM'), minVersion: T('Bắt đầu việc khó đó đúng 2 phút', 'Start that hard task for 2 min'), kind: 'good', cat: 'mind', days: [1, 2, 3, 4, 5, 6], tags: [T('Buổi sáng', 'Morning'), T('Quan trọng', 'Priority')], time: '09:00' },
            { name: T('Viết 1 điều biết ơn & tự nhận xét cuối ngày', 'Evening gratitude & 1-line reflection'), minVersion: T('Chọn cảm xúc & ghi 5 chữ biết ơn', 'Log mood & 1 short gratitude line'), kind: 'good', cat: 'mind', days: ALL, tags: [T('Buổi tối', 'Evening'), T('2 phút', '2-min')], time: '22:00' },
            { name: T('Không than phiền / đổ lỗi trong ngày', 'No complaining or blaming today'), minVersion: T('Dừng 3 giây chuyển sang tìm giải pháp', 'Pause 3s & ask for 1 solution'), kind: 'bad', cat: 'mind', days: ALL, tags: [T('Quan trọng', 'Priority')] },
          ],
        },
      ],
    },

    /* ===================== 5. TÀI CHÍNH ===================== */
    {
      id: 'finance',
      title: T('Tài chính cá nhân', 'Personal Finance'),
      sub: T('Kiểm soát chi tiêu, xây quỹ dự phòng & học đầu tư dài hạn.', 'Master spending, build an emergency fund & learn long-term investing.'),
      roadmaps: [
        {
          id: 'fin_save', days: 30, level: T('Cơ bản · 30 ngày', 'Starter · 30 days'),
          title: T('Kiểm soát chi tiêu & Tiết kiệm thực tế', 'Control Spending & Save'),
          why: T('Biết chính xác tiền đi đâu mỗi tháng và giữ lại được ít nhất 15–20% thu nhập đều đặn.', 'Know exactly where every dollar goes and consistently keep 15–20% of your income.'),
          principle: T('Nguyên tắc "Trả cho mình trước" (Pay Yourself First): trích tiết kiệm ngay ngày nhận thu nhập và ghi chi tiêu 2 phút mỗi tối.', 'Pay Yourself First: move savings on payday before spending, and spend 2 min logging daily expenses.'),
          pitfall: T('Hay gặp: Mua hàng online theo cảm xúc vào buổi tối rồi hối hận. Cách tránh: Áp dụng quy tắc chờ 24 giờ cho mọi món đồ không thiết yếu.', 'Common trap: Impulse online shopping at night. Fix: Enforce a strict 24-hour cooling-off rule for non-essentials.'),
          milestones: [
            T('Tuần 1: Ghi chép đủ 100% khoản chi trong 7 ngày để thấy bức tranh thật', 'Week 1: Log 100% of expenses for 7 days to see reality'),
            T('Tuần 2: Tìm ra 2 khoản chi rò rỉ (đăng ký thừa, đặt đồ ăn vặt) & cắt bỏ', 'Week 2: Spot & cut 2 recurring money leaks'),
            T('Tuần 3: Trích riêng 1 khoản tiết kiệm cố định sang tài khoản tách biệt', 'Week 3: Transfer a fixed savings amount to a separate account'),
            T('Tuần 4: Tổng kết chi tiêu 30 ngày & lập hạn mức cho tháng sau', 'Week 4: Review 30-day totals & set next month’s budget'),
          ],
          habits: [
            { name: T('Ghi toàn bộ chi tiêu cuối ngày', 'Log all daily expenses'), minVersion: T('Kiểm tra nhanh biến động số dư', 'Quickly check account balance'), kind: 'good', cat: 'finance', days: ALL, tags: [T('Buổi tối', 'Evening'), T('2 phút', '2-min')], time: '21:30' },
            { name: T('Không mua sắm bốc đồng (quy tắc 24h)', 'No impulse buying (24h rule)'), minVersion: T('Lưu vào giỏ hàng, chờ 24h mới quyết', 'Save to cart & wait 24 hours'), kind: 'bad', cat: 'finance', days: ALL, tags: [T('Quan trọng', 'Priority')] },
          ],
        },
        {
          id: 'fin_emergency', days: 60, level: T('Trung cấp · 60 ngày', 'Intermediate · 60 days'),
          title: T('Xây Quỹ dự phòng & Hết cảnh rỗng ví', 'Build an Emergency Fund'),
          why: T('Có lớp đệm tài chính an toàn 3–6 tháng sinh hoạt phí để không hoảng loạn khi có biến cố.', 'Build a 3–6 month safety cushion so unexpected events never trigger panic or debt.'),
          principle: T('Cắt giảm 2 khoản chi lớn nhất (ăn ngoài & trả góp tiêu dùng) kết hợp kiểm tra ngân sách hàng tuần tạo ra dòng tiền dư rõ rệt.', 'Cutting the two biggest drains (dining out & consumer debt) plus weekly budget checks rapidly builds cash reserves.'),
          pitfall: T('Hay gặp: Rút quỹ dự phòng ra tiêu vào việc không khẩn cấp. Cách tránh: Để quỹ ở tài khoản/sổ tiết kiệm riêng không gắn thẻ thanh toán.', 'Common trap: Dipping into the emergency fund for non-emergencies. Fix: Keep it in a separate account with no debit card attached.'),
          milestones: [
            T('Tuần 1–2: Tính chính xác chi phí sinh hoạt tối thiểu 1 tháng của bạn', 'Weeks 1–2: Calculate your exact 1-month bare-bones living cost'),
            T('Tuần 3–4: Mở tài khoản riêng & nạp cột mốc quỹ dự phòng đầu tiên', 'Weeks 3–4: Open a separate account & fund your first milestone'),
            T('Tuần 5–6: Giảm ít nhất 30% chi ăn ngoài bằng tự nấu / mang cơm', 'Weeks 5–6: Cut dining-out spend by 30% via home meals'),
            T('Tuần 7–8: Tổng kết 60 ngày & đặt lệnh chuyển tự động hằng tháng', 'Weeks 7–8: Review 60-day growth & automate monthly transfers'),
          ],
          habits: [
            { name: T('Tự nấu ăn / mang cơm thay đặt ngoài', 'Cook or pack meals instead of delivery'), minVersion: T('Tự chuẩn bị ít nhất 1 bữa đơn giản', 'Prepare 1 simple meal at home'), kind: 'good', cat: 'finance', days: WK, tags: [T('Tại nhà', 'At home'), T('Quan trọng', 'Priority')] },
            { name: T('Không quẹt trả góp / mua trước trả sau', 'No BNPL or consumer credit debt'), minVersion: T('Chỉ chi trong số tiền mặt hiện có', 'Spend only available cash'), kind: 'bad', cat: 'finance', days: ALL, tags: [T('Quan trọng', 'Priority')] },
            { name: T('Rà soát ngân sách & quỹ dự phòng tuần', 'Weekly budget & safety-fund check'), minVersion: T('Xem nhanh tổng chi 7 ngày qua', 'Glance at 7-day spending total'), kind: 'good', cat: 'finance', days: SUN, tags: [T('Buổi tối', 'Evening')], time: '20:00' },
          ],
        },
        {
          id: 'fin_invest', days: 30, level: T('Nâng cao · 30 ngày', 'Intensive · 30 days'),
          title: T('Nền tảng Tài chính & Đầu tư dài hạn', 'Personal Finance & Investing Basics'),
          why: T('Hiểu cách lãi kép và tài sản vận hành để tiền làm việc cho mình, tránh mất tiền vì đầu tư theo phong trào.', 'Understand compound growth and asset allocation so money works for you — never FOMO.'),
          principle: T('Kiến thức tài chính đi trước đồng tiền đầu tiên: hiểu rõ rủi ro, đa dạng hóa và kỷ luật tích sản dài hạn thắng mọi kèo lướt sóng.', 'Education before capital: understanding risk, diversification, and steady long-term investing beats hype.'),
          pitfall: T('Hay gặp: Nghe lời khuyên "làm giàu nhanh" trên mạng rồi tất tay không hiểu rủi ro. Cách tránh: Học nền tảng 30 ngày và viết rõ nguyên tắc đầu tư cá nhân trước khi xuống tiền.', 'Common trap: Chasing get-rich-quick tips online. Fix: Study fundamentals for 30 days and write your personal investing rules first.'),
          milestones: [
            T('Tuần 1: Nắm vững quy tắc dòng tiền (50/30/20), lãi kép & lạm phát', 'Week 1: Master cashflow (50/30/20), compounding & inflation'),
            T('Tuần 2: Phân biệt rõ các kênh tài sản (tiết kiệm, chứng chỉ quỹ/ETF, cổ phiếu, vàng)', 'Week 2: Understand core asset classes (cash, index ETFs, stocks, gold)'),
            T('Tuần 3: Hoàn thành 1 cuốn sách nền tảng về tài chính cá nhân', 'Week 3: Finish 1 foundational personal finance book'),
            T('Tuần 4: Viết bản Kế hoạch phân bổ tài sản 12 tháng của riêng bạn', 'Week 4: Write your own 12-month asset allocation plan'),
          ],
          habits: [
            { name: T('Đọc / học kiến thức tài chính 15 phút', 'Study personal finance 15 min'), minVersion: T('Đọc 1 trang sách / 1 bài phân tích', 'Read 1 page or 1 short article'), kind: 'good', cat: 'finance', days: ALL, tags: [T('Buổi tối', 'Evening'), T('Quan trọng', 'Priority')], time: '21:00' },
            { name: T('Ghi 1 nguyên tắc tài chính học được', 'Log 1 financial principle learned'), minVersion: T('Viết 1 câu ghi chú ngắn', 'Write 1 short note'), kind: 'good', cat: 'finance', days: WK, tags: [T('2 phút', '2-min')] },
            { name: T('Rà soát tổng tài sản ròng mỗi Chủ nhật', 'Weekly net-worth & plan check'), minVersion: T('Cập nhật nhanh số dư tiết kiệm', 'Update savings total'), kind: 'good', cat: 'finance', days: SUN, tags: [T('Buổi tối', 'Evening')], time: '20:30' },
          ],
        },
      ],
    },
  ];
}
