// Kho Lĩnh vực (Domain) -> Mục tiêu cụ thể -> Lộ trình mẫu (Cột mốc + Thói quen hằng ngày) song ngữ VI/EN.
import { getLang } from './i18n.js';

export function getDomains(lang = getLang()) {
  const en = lang === 'en';
  const T = (vi, e) => (en ? e : vi);
  return [
    {
      id: 'health',
      title: T('Cải thiện Sức khỏe', 'Health & Fitness'),
      sub: T('Giảm cân, tăng thể lực, ngủ sớm & năng lượng bền bỉ.', 'Weight loss, stamina, better sleep & daily energy.'),
      roadmaps: [
        {
          id: 'health_weight', days: 30,
          title: T('Giảm cân bền vững', 'Sustainable Weight Loss'),
          why: T('Khỏe mạnh, nhẹ nhàng và tự tin hơn với cơ thể mỗi ngày.', 'Feel healthier, lighter, and more confident every day.'),
          milestones: [
            T('Tuần 1: Cắt nước ngọt & đồ ăn vặt khuya', 'Week 1: Cut sugary drinks & late-night snacks'),
            T('Tuần 2: Vận động đều ít nhất 5 buổi/tuần', 'Week 2: Move at least 5 days this week'),
            T('Tuần 3: Uống đủ 2L nước mỗi ngày', 'Week 3: Hit 2L water daily'),
            T('Tuần 4: Đo lại cân nặng & duy trì nhịp', 'Week 4: Measure progress & lock in the routine'),
          ],
          habits: [
            { name: T('Đi bộ / chạy bộ 20 phút', 'Walk or run 20 minutes'), minVersion: T('Đi bộ nhanh 3 phút', 'Brisk walk 3 minutes'), kind: 'good', cat: 'health', tags: [T('Buổi sáng', 'Morning'), T('Quan trọng', 'Priority')], time: '07:00' },
            { name: T('Uống đủ 8 cốc nước', 'Drink 8 cups of water'), minVersion: T('Uống 2 cốc nước', 'Drink 2 cups'), kind: 'good', cat: 'health', target: 8, unit: T('cốc', 'cups'), tags: [T('Tại nhà', 'At home')] },
            { name: T('Không ăn khuya sau 20h', 'No late-night eating after 8 PM'), minVersion: T('Uống trà ấm thay ăn vặt', 'Warm tea instead of snacks'), kind: 'bad', cat: 'health', tags: [T('Buổi tối', 'Evening')], time: '20:00' },
          ],
        },
        {
          id: 'health_stamina', days: 21,
          title: T('Tăng thể lực & Tập đều', 'Build Strength & Stamina'),
          why: T('Cơ thể dẻo dai, ít mệt mỏi và tinh thần luôn sảng khoái.', 'Stay strong, energetic, and resilient every day.'),
          milestones: [
            T('Ngày 1–7: Giữ đều 15 phút vận động mỗi ngày', 'Days 1–7: 15 minutes of movement daily'),
            T('Ngày 8–14: Tăng dần cường độ thêm 20%', 'Days 8–14: Increase intensity by 20%'),
            T('Ngày 15–21: Hoàn thành đủ 3 tuần không bỏ 2 ngày liền', 'Days 15–21: Finish 3 weeks without missing twice'),
          ],
          habits: [
            { name: T('Tập thể dục 20 phút', 'Workout 20 minutes'), minVersion: T('10 lần chống đẩy / squat', '10 push-ups or squats'), kind: 'good', cat: 'health', tags: [T('Buổi sáng', 'Morning'), T('Quan trọng', 'Priority')], time: '07:00' },
            { name: T('Giãn cơ 5 phút', 'Stretch 5 minutes'), minVersion: T('Giãn cơ 1 phút', 'Stretch 1 minute'), kind: 'good', cat: 'health', tags: [T('2 phút', '2-min')] },
          ],
        },
        {
          id: 'health_sleep', days: 14,
          title: T('Ngủ sớm & Dậy tỉnh táo', 'Early Sleep & Fresh Mornings'),
          why: T('Ngủ đủ giấc giúp đầu óc minh mẫn và học/làm hiệu quả gấp đôi.', 'Quality sleep doubles daily focus and energy.'),
          milestones: [
            T('Ngày 1–4: Để điện thoại xa giường trước 22h30', 'Days 1–4: Keep phone away after 10:30 PM'),
            T('Ngày 5–10: Đi ngủ đúng giờ trước 23h', 'Days 5–10: In bed before 11 PM'),
            T('Ngày 11–14: Dậy sáng không bấm báo lại (snooze)', 'Days 11–14: Wake up without hitting snooze'),
          ],
          habits: [
            { name: T('Không dùng điện thoại sau 22h30', 'No phone after 10:30 PM'), minVersion: T('Bật chế độ Không làm phiền', 'Turn on Do Not Disturb'), kind: 'bad', cat: 'mind', tags: [T('Buổi tối', 'Evening'), T('Quan trọng', 'Priority')], time: '22:30' },
            { name: T('Uống 1 cốc nước khi thức dậy', 'Drink water upon waking'), minVersion: T('Uống 3 ngụm nước', 'Take 3 sips'), kind: 'good', cat: 'health', tags: [T('Buổi sáng', 'Morning'), T('2 phút', '2-min')], time: '06:45' },
          ],
        },
      ],
    },
    {
      id: 'study',
      title: T('Cải thiện Học tập', 'Study & Learning'),
      sub: T('Tăng điểm số, ôn thi, học kỹ năng mới & ngoại ngữ.', 'Boost grades, exam prep, new skills & languages.'),
      roadmaps: [
        {
          id: 'study_grades', days: 30,
          title: T('Tăng điểm số & Ôn thi hiệu quả', 'Boost Grades & Exam Prep'),
          why: T('Đạt kết quả cao mà không phải thức trắng đêm học dồn.', 'Achieve top grades without last-minute cramming.'),
          milestones: [
            T('Tuần 1: Liệt kê 3 môn/chương yếu nhất cần cải thiện', 'Week 1: List your top 3 weak topics'),
            T('Tuần 2: Duy trì học tập trung 25 phút mỗi ngày', 'Week 2: Keep 25-min focused study daily'),
            T('Tuần 3: Làm đề kiểm tra thử & ghi sổ lỗi sai', 'Week 3: Take a practice test & log mistakes'),
            T('Tuần 4: Tổng ôn trọng tâm trước kỳ thi', 'Week 4: Final review of key weak areas'),
          ],
          habits: [
            { name: T('Học tập trung 25 phút (Pomodoro)', 'Focused study 25 min (Pomodoro)'), minVersion: T('Mở vở đọc lại 5 phút', 'Review notes for 5 min'), kind: 'good', cat: 'study', tags: [T('Tập trung', 'Focus'), T('Quan trọng', 'Priority')], time: '19:30' },
            { name: T('Ôn lại kiến thức hôm nay 10 phút', 'Active recall review 10 min'), minVersion: T('Tóm tắt 3 ý chính', 'Write 3 key takeaways'), kind: 'good', cat: 'study', tags: [T('Buổi tối', 'Evening')], time: '21:00' },
            { name: T('Không lướt MXH trong giờ học', 'No social media while studying'), minVersion: T('Để điện thoại ở phòng khác', 'Leave phone in another room'), kind: 'bad', cat: 'study', tags: [T('Tập trung', 'Focus')] },
          ],
        },
        {
          id: 'study_skill', days: 30,
          title: T('Học một kỹ năng mới', 'Learn a New Skill'),
          why: T('Nâng cấp giá trị bản thân và mở ra cơ hội mới trong tương lai.', 'Upgrade my capabilities and unlock new opportunities.'),
          milestones: [
            T('Ngày 1–5: Chọn 1 khóa học / tài liệu chuẩn duy nhất', 'Days 1–5: Pick one clear learning resource'),
            T('Ngày 6–15: Thực hành đều đặn mỗi ngày, không chỉ xem lý thuyết', 'Days 6–15: Practice hands-on daily, not just watching'),
            T('Ngày 16–25: Tự làm 1 sản phẩm / bài tập thực tế nhỏ', 'Days 16–25: Build one small real-world mini project'),
            T('Ngày 26–30: Hoàn thiện & tổng kết bài học', 'Days 26–30: Polish & document what you learned'),
          ],
          habits: [
            { name: T('Thực hành kỹ năng mới 20 phút', 'Practice new skill 20 min'), minVersion: T('Làm 1 bài tập nhỏ 2 phút', 'Do 1 tiny 2-min drill'), kind: 'good', cat: 'study', tags: [T('Quan trọng', 'Priority')], time: '20:00' },
            { name: T('Ghi lại 1 điều mới học được', 'Write 1 thing learned today'), minVersion: T('Viết 1 câu tóm tắt', 'Write 1 sentence'), kind: 'good', cat: 'study', tags: [T('2 phút', '2-min'), T('Buổi tối', 'Evening')] },
          ],
        },
        {
          id: 'study_lang', days: 30,
          title: T('Nâng trình Tiếng Anh & Đọc sách', 'English & Daily Reading'),
          why: T('Mở rộng tư duy và tự tin giao tiếp, đọc tài liệu quốc tế.', 'Broaden my mind and communicate confidently in English.'),
          milestones: [
            T('Tuần 1: Đọc 10 trang/ngày + học 10 từ mới', 'Week 1: Read 10 pages/day + 10 new words'),
            T('Tuần 2: Nghe podcast/video tiếng Anh 15 phút mỗi ngày', 'Week 2: Listen to 15 min of English audio daily'),
            T('Tuần 3: Hoàn thành cuốn sách đầu tiên', 'Week 3: Finish your first book'),
            T('Tuần 4: Nói/viết tóm tắt nội dung bằng tiếng Anh', 'Week 4: Summarize key ideas in English'),
          ],
          habits: [
            { name: T('Đọc 10 trang sách', 'Read 10 pages'), minVersion: T('Đọc 1 trang sách', 'Read 1 page'), kind: 'good', cat: 'study', tags: [T('Buổi tối', 'Evening')], time: '21:30' },
            { name: T('Nghe / học Tiếng Anh 15 phút', 'Study / listen to English 15 min'), minVersion: T('Ôn 3 từ vựng mới', 'Review 3 words'), kind: 'good', cat: 'study', tags: [T('Buổi sáng', 'Morning')] },
          ],
        },
      ],
    },
    {
      id: 'work',
      title: T('Công việc & Hiệu suất', 'Work & Productivity'),
      sub: T('Làm việc sâu, hết trì hoãn & hoàn thành dự án cá nhân.', 'Deep work, beat procrastination & ship projects.'),
      roadmaps: [
        {
          id: 'work_deep', days: 21,
          title: T('Làm việc sâu, hết trì hoãn', 'Deep Work & Zero Procrastination'),
          why: T('Làm xong việc quan trọng sớm hơn để có thời gian cho bản thân.', 'Finish high-impact work faster and reclaim free time.'),
          milestones: [
            T('Tuần 1: Chốt 3 việc quan trọng nhất trước khi mở máy', 'Week 1: Pick top 3 priorities before opening email'),
            T('Tuần 2: Giữ đều 1 phiên Deep Work 45 phút không gián đoạn', 'Week 2: Complete one 45-min distraction-free block daily'),
            T('Tuần 3: Hoàn thành công việc đúng hạn không nước đến chân', 'Week 3: Deliver tasks ahead of deadlines'),
          ],
          habits: [
            { name: T('1 phiên Deep Work 45 phút', 'One 45-min Deep Work block'), minVersion: T('Tập trung 5 phút vào việc khó nhất', '5 min on the hardest task'), kind: 'good', cat: 'work', tags: [T('Tập trung', 'Focus'), T('Quan trọng', 'Priority')], time: '09:00' },
            { name: T('Chốt 3 việc quan trọng đầu ngày', 'Write top 3 daily priorities'), minVersion: T('Chọn 1 việc quan trọng nhất', 'Pick 1 top priority'), kind: 'good', cat: 'work', tags: [T('Buổi sáng', 'Morning'), T('2 phút', '2-min')], time: '08:30' },
          ],
        },
        {
          id: 'work_project', days: 30,
          title: T('Hoàn thành dự án cá nhân', 'Ship a Personal Project'),
          why: T('Biến ý tưởng thành sản phẩm thật thay vì chỉ để trong đầu.', 'Turn my idea into a finished product instead of just planning.'),
          milestones: [
            T('Tuần 1: Chốt ý tưởng & danh sách tính năng cốt lõi (MVP)', 'Week 1: Lock scope & core MVP features'),
            T('Tuần 2: Hoàn thành bản chạy thử đầu tiên', 'Week 2: Build the first working prototype'),
            T('Tuần 3: Kiểm thử & sửa lỗi thực tế', 'Week 3: Test with real scenarios & fix bugs'),
            T('Tuần 4: Ra mắt & chia sẻ thành quả', 'Week 4: Launch & share the finished result'),
          ],
          habits: [
            { name: T('Làm dự án cá nhân 30 phút', 'Work on personal project 30 min'), minVersion: T('Mở dự án làm 1 bước nhỏ 5 phút', 'Complete 1 tiny 5-min step'), kind: 'good', cat: 'work', tags: [T('Quan trọng', 'Priority')], time: '20:30' },
          ],
        },
      ],
    },
    {
      id: 'mind',
      title: T('Tinh thần & Kỷ luật', 'Mindfulness & Discipline'),
      sub: T('Cai lướt điện thoại khuya, giảm stress & sống tích cực.', 'Cut doomscrolling, reduce stress & stay calm.'),
      roadmaps: [
        {
          id: 'mind_detox', days: 21,
          title: T('Cai nghiện lướt điện thoại', 'Break Phone & Scrolling Addiction'),
          why: T('Lấy lại sự tập trung, giấc ngủ sâu và 2 tiếng quý giá mỗi ngày.', 'Reclaim my focus, sleep, and 2 hours every day.'),
          milestones: [
            T('Tuần 1: Tắt toàn bộ thông báo MXH không cần thiết', 'Week 1: Mute all non-essential social notifications'),
            T('Tuần 2: Không cầm điện thoại 30 phút đầu sau khi dậy', 'Week 2: Zero phone for the first 30 min awake'),
            T('Tuần 3: Giữ sạch 21 ngày không lướt TikTok/Reels khuya', 'Week 3: Complete 21 days without late-night scrolling'),
          ],
          habits: [
            { name: T('Không lướt MXH sau 22h', 'No social media after 10 PM'), minVersion: T('Đặt điện thoại ở bàn làm việc', 'Leave phone on desk'), kind: 'bad', cat: 'mind', tags: [T('Buổi tối', 'Evening'), T('Quan trọng', 'Priority')], time: '22:00' },
            { name: T('Không cầm điện thoại 30 phút đầu ngày', 'No phone for first 30 min'), minVersion: T('Chờ 10 phút sau khi dậy', 'Wait 10 min after waking'), kind: 'bad', cat: 'mind', tags: [T('Buổi sáng', 'Morning')] },
          ],
        },
        {
          id: 'mind_calm', days: 14,
          title: T('Giảm căng thẳng & Sống chậm', 'Stress Relief & Calm Mind'),
          why: T('Giữ đầu óc nhẹ nhàng, bớt lo âu và cân bằng cảm xúc.', 'Keep my mind calm, clear, and emotionally balanced.'),
          milestones: [
            T('Ngày 1–5: Tập thở sâu / thiền 5 phút mỗi ngày', 'Days 1–5: Breathe or meditate 5 min daily'),
            T('Ngày 6–10: Ghi nhật ký biết ơn đều đặn mỗi tối', 'Days 6–10: Write 1 gratitude note every evening'),
            T('Ngày 11–14: Duy trì 10 phút đi bộ không màn hình', 'Days 11–14: 10-min screen-free walk daily'),
          ],
          habits: [
            { name: T('Thiền / thở sâu 5 phút', 'Meditate / breathe 5 min'), minVersion: T('Hít thở sâu 5 nhịp', '5 slow deep breaths'), kind: 'good', cat: 'mind', tags: [T('Buổi sáng', 'Morning'), T('2 phút', '2-min')], time: '06:45' },
            { name: T('Đi bộ thư giãn 10 phút', 'Screen-free walk 10 min'), minVersion: T('Đứng hít thở ngoài ban công 2 phút', 'Step outside for 2 min'), kind: 'good', cat: 'mind', tags: [T('Tại nhà', 'At home')] },
          ],
        },
      ],
    },
    {
      id: 'finance',
      title: T('Tài chính cá nhân', 'Personal Finance'),
      sub: T('Kiểm soát chi tiêu, tiết kiệm & xây quỹ dự phòng.', 'Track spending, save money & build a safety net.'),
      roadmaps: [
        {
          id: 'fin_save', days: 30,
          title: T('Kiểm soát chi tiêu & Tiết kiệm', 'Control Spending & Save'),
          why: T('An tâm về tài chính và không còn cảnh cuối tháng hết tiền.', 'Feel financially secure and stop living paycheck to paycheck.'),
          milestones: [
            T('Tuần 1: Ghi chép đủ mọi khoản chi trong 7 ngày', 'Week 1: Log every single expense for 7 days'),
            T('Tuần 2: Tìm & cắt 1 khoản chi lãng phí lặp lại', 'Week 2: Cut 1 recurring wasteful expense'),
            T('Tuần 3: Trích ngay 10–20% thu nhập vào quỹ tiết kiệm', 'Week 3: Move 10–20% into savings first'),
            T('Tuần 4: Tổng kết tháng & đặt ngân sách tháng tới', 'Week 4: Review monthly spending & set next budget'),
          ],
          habits: [
            { name: T('Ghi chi tiêu cuối ngày', 'Log daily expenses'), minVersion: T('Xem nhanh số dư tài khoản', 'Check account balance'), kind: 'good', cat: 'finance', tags: [T('Buổi tối', 'Evening'), T('2 phút', '2-min')], time: '21:30' },
            { name: T('Không mua sắm bốc đồng', 'No impulse buying'), minVersion: T('Chờ 24h trước khi đặt mua', 'Wait 24h before buying'), kind: 'bad', cat: 'finance', tags: [T('Quan trọng', 'Priority')] },
          ],
        },
        {
          id: 'fin_learn', days: 21,
          title: T('Học kiến thức tài chính & đầu tư', 'Learn Finance & Investing'),
          why: T('Hiểu cách tiền vận hành để xây tự do tài chính dài hạn.', 'Understand money to build long-term financial freedom.'),
          milestones: [
            T('Tuần 1: Nắm vững quy tắc chia ngân sách 50/30/20', 'Week 1: Master the 50/30/20 budget rule'),
            T('Tuần 2: Đọc xong 1 cuốn sách nền tảng về tài chính', 'Week 2: Finish 1 foundational finance book'),
            T('Tuần 3: Lập kế hoạch tích lũy 12 tháng tới', 'Week 3: Draft a 12-month savings & investing plan'),
          ],
          habits: [
            { name: T('Đọc / học tài chính 10 phút', 'Read / study finance 10 min'), minVersion: T('Đọc 1 bài viết ngắn', 'Read 1 short article'), kind: 'good', cat: 'finance', tags: [T('Buổi tối', 'Evening')] },
          ],
        },
      ],
    },
  ];
}
