// Bộ phân tích nhân trắc học, chẩn đoán vấn đề và gợi ý lĩnh vực / mục tiêu (v2.5).
import { getDomains } from './roadmaps.js';

export function calcBMI(heightCm, weightKg) {
  const h = Number(heightCm), w = Number(weightKg);
  if (!h || !w || h < 100 || h > 230 || w < 25 || w > 250) return null;
  const val = +(w / ((h / 100) ** 2)).toFixed(1);
  let statusKey = 'normal';
  if (val < 18.5) statusKey = 'under';
  else if (val < 23) statusKey = 'normal';
  else if (val < 25) statusKey = 'over';
  else statusKey = 'obese';
  return { value: val, statusKey };
}

export function adaptHabitTime(timeStr, peakTime) {
  if (!timeStr) return '';
  const hour = parseInt(timeStr.split(':')[0], 10);
  if (Number.isNaN(hour)) return timeStr;
  // Giữ nguyên các thói quen buổi tối (từ 20h trở đi: ăn khuya, ngủ, tổng kết) hoặc sáng sớm
  if (hour >= 20 || hour <= 6) return timeStr;
  if (peakTime === 'morning' && hour >= 14 && hour <= 20) return '07:30';
  if (peakTime === 'evening' && hour >= 7 && hour <= 11) return '19:30';
  return timeStr;
}

export function diagnoseProfile(bio, lang = 'vi') {
  const en = lang === 'en';
  const bmi = calcBMI(bio.height, bio.weight);
  const pains = Array.isArray(bio.pains) ? bio.pains : [];

  const domScore = { health: 22, study: 22, work: 22, mind: 22, finance: 22 };
  const rmScore = {};
  const rmReasons = {};
  const addRm = (id, pts, reason) => {
    rmScore[id] = (rmScore[id] || 0) + pts;
    if (reason && !rmReasons[id]) rmReasons[id] = reason;
  };

  const issues = [];
  let bioScore = 82;

  // 1. Nhân trắc học (BMI & Vận động)
  if (bmi) {
    if (bmi.statusKey === 'obese' || bmi.statusKey === 'over') {
      bioScore -= bmi.statusKey === 'obese' ? 16 : 9;
      domScore.health += bmi.statusKey === 'obese' ? 36 : 24;
      addRm('health-weight', bmi.statusKey === 'obese' ? 42 : 30,
        en ? `BMI ${bmi.value} signals high upside from steady fat-loss habits`
           : `BMI ${bmi.value} — ưu tiên giảm mỡ bền vững bằng dinh dưỡng & vận động nhẹ`);
      issues.push(en
        ? `BMI is ${bmi.value} (${bmi.statusKey === 'obese' ? 'above healthy range' : 'slightly elevated'}) — building steady calorie & walking habits will pay off fastest.`
        : `Chỉ số BMI ${bmi.value} (${bmi.statusKey === 'obese' ? 'vượt ngưỡng cân đối' : 'hơi cao so với chuẩn châu Á'}) — cần thói quen đi bộ & kiểm soát bữa ăn bền vững.`);
    } else if (bmi.statusKey === 'under') {
      bioScore -= 10;
      domScore.health += 28;
      addRm('health-fitness', 36,
        en ? `BMI ${bmi.value} — build strength & healthy muscle mass`
           : `BMI ${bmi.value} — cần tăng thể lực, tập kháng lực & bồi đắp cơ nền tảng`);
      issues.push(en
        ? `BMI is ${bmi.value} (underweight) — prioritize resistance training and consistent nutrition.`
        : `Chỉ số BMI ${bmi.value} (hơi gầy) — nên ưu tiên tập kháng lực nhẹ và ăn đủ chất để tăng thể lực.`);
    }
  }

  if (bio.activity === 'low') {
    bioScore -= 14;
    domScore.health += 22;
    addRm('health-fitness', 26,
      en ? 'Low weekly movement — 20 min workouts rebuild baseline stamina'
         : 'Ít vận động hàng tuần — chỉ cần 20 phút/buổi để khôi phục thể lực');
    addRm('health-weight', 14);
    issues.push(en
      ? 'Mostly sedentary routine reduces energy, mood stability, and metabolic health.'
      : 'Ít vận động (ngồi nhiều) đang kéo tụt năng lượng ban ngày và sức bền cơ thể.');
  } else if (bio.activity === 'high') {
    bioScore += 6;
  }

  // 2. Giấc ngủ & Nhịp sinh học
  if (bio.sleepHours === 'lt55' || bio.sleepHours === '55_65' || bio.bedtime === 'after00') {
    const severe = bio.sleepHours === 'lt55' || (bio.sleepHours === '55_65' && bio.bedtime === 'after00');
    bioScore -= severe ? 20 : 12;
    domScore.health += severe ? 34 : 22;
    domScore.mind += 14;
    addRm('health-sleep', severe ? 46 : 32,
      en ? 'Sleep debt & late bedtime directly drain focus and willpower'
         : 'Ngủ muộn / thiếu ngủ đang bào mòn khả năng tập trung và ý chí mỗi sáng');
    issues.push(en
      ? 'Chronic sleep debt or midnight bedtimes weaken memory, willpower, and morning energy.'
      : 'Thiếu ngủ hoặc thức khuya sau 0h làm suy giảm trí nhớ, ý chí và gây uể oải cả ngày.');
  } else if (bio.sleepHours === '7_8' && bio.bedtime === 'before23') {
    bioScore += 8;
  }

  // 3. Thời gian màn hình & Điện thoại
  if (bio.screenTime === '3_5' || bio.screenTime === 'gt5') {
    const heavy = bio.screenTime === 'gt5';
    bioScore -= heavy ? 18 : 10;
    domScore.mind += heavy ? 38 : 26;
    domScore.work += 14;
    addRm('mind-detox', heavy ? 46 : 32,
      en ? 'High daily screen time fragments attention and triggers mindless scrolling'
         : 'Thời gian dùng điện thoại cao đang làm phân mảnh sự tập trung và gây mỏi tinh thần');
    issues.push(en
      ? `Daily leisure screen time (${heavy ? '5h+' : '3–5h'}) is competing with deep focus and rest.`
      : `Thời gian lướt điện thoại giải trí (${heavy ? 'trên 5 giờ' : '3–5 giờ'}/ngày) đang chiếm mất quỹ tập trung và nghỉ ngơi.`);
  }

  // 4. Vai trò hiện tại
  if (bio.role === 'student') {
    domScore.study += 24;
    addRm('study-grades', 22, en ? 'Tailored for students preparing for exams & higher grades' : 'Phù hợp trực tiếp cho học sinh / sinh viên muốn tăng điểm số');
    addRm('study-english', 14);
  } else if (bio.role === 'worker') {
    domScore.work += 22;
    domScore.finance += 14;
    addRm('work-deep', 20, en ? 'Protects high-value work blocks during busy office days' : 'Bảo vệ khung giờ làm việc sâu giữa lịch công việc bận rộn');
    addRm('work-career', 14);
  } else if (bio.role === 'freelance') {
    domScore.work += 26;
    domScore.finance += 16;
    addRm('work-project', 26, en ? 'Turns independent ideas into a shipped personal project' : 'Giúp người làm tự do biến ý tưởng thành sản phẩm ra mắt thực tế');
    addRm('work-deep', 16);
  } else if (bio.role === 'both') {
    domScore.study += 16;
    domScore.work += 16;
    domScore.mind += 12;
    addRm('work-deep', 20, en ? 'Balancing work and study requires tight focus blocks' : 'Vừa học vừa làm đòi hỏi kỷ luật làm việc sâu để không bị quá tải');
    addRm('study-skill', 18);
  }

  // 5. Vấn đề người dùng tự chọn (Pains)
  for (const p of pains) {
    if (p === 'procrastinate') {
      domScore.work += 30;
      domScore.mind += 12;
      addRm('work-deep', 36, en ? 'Directly breaks procrastination with protected Deep Work blocks' : 'Trị tận gốc chứng trì hoãn bằng khối làm việc sâu không xao nhãng');
      addRm('mind-discipline', 22, en ? 'Rebuilds self-trust through small kept daily promises' : 'Xây lại kỷ luật nội tại từ những lời hứa nhỏ làm được mỗi ngày');
    } else if (p === 'sleep_fatigue') {
      domScore.health += 28;
      addRm('health-sleep', 38, en ? 'Targets your fatigue by fixing your sleep anchor first' : 'Giải quyết trực tiếp tình trạng mệt mỏi bằng cách cố định nhịp ngủ');
    } else if (p === 'body_weight') {
      domScore.health += 32;
      if (bmi && (bmi.statusKey === 'over' || bmi.statusKey === 'obese')) {
        addRm('health-weight', 38, en ? 'Matches your body goal with sustainable fat-loss routines' : 'Khớp trực tiếp mục tiêu cải thiện cân nặng & vóc dáng bền vững');
      } else {
        addRm('health-fitness', 34, en ? 'Builds strength, posture, and daily stamina' : 'Tăng thể lực, sức bền và vóc dáng săn chắc từ nền tảng');
        addRm('health-weight', 20);
      }
    } else if (p === 'study_skill') {
      domScore.study += 34;
      addRm(bio.role === 'student' ? 'study-grades' : 'study-skill', 36,
        en ? 'Structured active practice to break through your learning plateau'
           : 'Lộ trình học chủ động giúp thoát khỏi trạng thái học mãi không tiến bộ');
      addRm('study-english', 24, en ? 'Builds daily English & reading fluency without burnout' : 'Xây nền tảng tiếng Anh & đọc sách đều đặn mỗi ngày');
    } else if (p === 'phone_stress') {
      domScore.mind += 34;
      addRm('mind-detox', 32, en ? 'Cuts mindless scrolling triggers right at the source' : 'Cắt cơn lướt điện thoại vô thức ngay từ các thời điểm dễ nghiện nhất');
      addRm('mind-calm', 30, en ? 'Lowers daily stress and stabilizes emotional balance' : 'Hạ nhiệt căng thẳng và ổn định cảm xúc bằng thói quen ngắn mỗi ngày');
    } else if (p === 'money_spend') {
      domScore.finance += 42;
      addRm('finance-budget', 40, en ? 'Stops impulsive spending with a 2-minute daily expense rule' : 'Chặn chi tiêu cảm tính bằng quy tắc ghi chép 2 phút mỗi tối');
      addRm('finance-emergency', 28, en ? 'Builds a real safety net so month-end stress disappears' : 'Xây quỹ dự phòng thực tế để chấm dứt cảnh rỗng ví cuối tháng');
    }
  }

  bioScore = Math.max(25, Math.min(98, Math.round(bioScore)));

  if (!issues.length) {
    issues.push(en
      ? 'Your baseline biometrics look solid — this is the best moment to push a high-leverage goal.'
      : 'Nền tảng nhân trắc và nhịp sinh học của bạn khá ổn — đây là thời điểm đẹp để bứt phá mục tiêu lớn.');
  }

  // Xếp hạng 5 lĩnh vực
  const maxDom = Math.max(...Object.values(domScore), 1);
  const domainScores = Object.entries(domScore)
    .map(([id, score]) => ({
      id,
      score,
      matchPct: Math.min(98, Math.max(48, Math.round(48 + (score / maxDom) * 48))),
    }))
    .sort((a, b) => b.score - a.score);

  // Xếp hạng 15 lộ trình từ roadmaps.js
  const domains = getDomains(lang);
  const allRms = [];
  for (const d of domains) {
    for (const r of d.roadmaps) {
      const total = (rmScore[r.id] || 0) + (domScore[d.id] || 0) * 0.45;
      allRms.push({
        domainId: d.id,
        domainTitle: d.title,
        roadmapId: r.id,
        roadmap: r,
        rawScore: total,
        reason: rmReasons[r.id] || (en ? `Aligned with your ${d.title.toLowerCase()} priority` : `Phù hợp với lĩnh vực ưu tiên ${d.title}`),
      });
    }
  }
  allRms.sort((a, b) => b.rawScore - a.rawScore);
  const topRaw = allRms[0]?.rawScore || 1;
  // Đảm bảo Top 3 gợi ý đa dạng lĩnh vực (ưu tiên #1 tổng, #1 của lĩnh vực đứng nhì, và mục tiêu phù hợp kế tiếp)
  const picked = [];
  const usedDom = new Set();
  for (const item of allRms) {
    if (picked.length < 2 && !usedDom.has(item.domainId)) {
      picked.push(item);
      usedDom.add(item.domainId);
    }
  }
  for (const item of allRms) {
    if (picked.length >= 3) break;
    if (!picked.includes(item) && (!usedDom.has(item.domainId) || picked.length === 2)) {
      picked.push(item);
      usedDom.add(item.domainId);
    }
  }
  const recommendedRoadmaps = picked.slice(0, 3).map((x, idx) => ({
    ...x,
    matchPct: Math.min(98, Math.max(70, Math.round(96 - idx * 5 - (1 - x.rawScore / topRaw) * 14))),
  }));

  return {
    bmi,
    bioScore,
    issues: issues.slice(0, 4),
    domainScores,
    recommendedRoadmaps,
  };
}
