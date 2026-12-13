// RamStudy — ตัวคำนวณแผนอ่าน (ไม่มีส่วน UI ทดสอบด้วย node ได้)
(function (root) {
  'use strict';

  // ---------- วันที่ ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function todayStr() { return toStr(new Date()); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return toStr(d); }
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); } // b - a
  function isWeekend(s) { var w = parse(s).getDay(); return w === 0 || w === 6; }

  var TH_MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var TH_DAY = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  function thDate(s, withYear) {
    var d = parse(s);
    return TH_DAY[d.getDay()] + ' ' + d.getDate() + ' ' + TH_MONTH[d.getMonth()] + (withYear ? ' ' + (d.getFullYear() + 543) : '');
  }

  // ---------- วิชา ----------
  var SPLIT = { easy: [0.35, 0.2, 0.45], mid: [0.4, 0.2, 0.4], hard: [0.45, 0.2, 0.35] };

  // ช่วงเวลาของแต่ละรอบ คืนค่า {start, eve, p1End, p2End, last}
  // eve = วันก่อนสอบ (ใช้ทวนเบา ๆ) ถ้ามีเวลาอย่างน้อย 3 วัน
  function phases(c) {
    var start = c.start;
    var exam = c.examDate;
    var total = diffDays(start, exam); // จำนวนวันอ่าน (ไม่รวมวันสอบ)
    if (total < 1) return { start: start, exam: exam, total: 0 };
    var hasEve = total >= 3;
    var work = hasEve ? total - 1 : total;
    var f = SPLIT[c.difficulty] || SPLIT.mid;
    var p1 = Math.max(1, Math.round(work * f[0]));
    var p3 = work >= 2 ? Math.max(1, Math.round(work * f[2])) : 0;
    var p2 = work - p1 - p3;
    if (p2 < 0) { p1 += p2; p2 = 0; if (p1 < 1) { p1 = 1; p3 = work - 1; } }
    return {
      start: start, exam: exam, total: total, hasEve: hasEve,
      p1End: addDays(start, p1 - 1),
      p2End: addDays(start, p1 + p2 - 1),
      last: addDays(start, work - 1),
      eve: hasEve ? addDays(exam, -1) : null,
      days: [p1, p2, p3]
    };
  }

  function phaseOf(c, day) {
    var ph = phases(c);
    if (ph.total === 0 || day >= c.examDate) return day === c.examDate ? 'exam' : (day > c.examDate ? 'done' : 'none');
    if (ph.eve && day === ph.eve) return 'eve';
    if (day <= ph.p1End) return 1;
    if (day <= ph.p2End) return 2;
    return 3;
  }

  // ลำดับความสำคัญของบท: จำนวนข้อที่ออก + ข้อผิดที่จดไว้
  function chapterOrder(c, mistakes) {
    var n = c.chapters, out = [];
    for (var i = 0; i < n; i++) {
      var w = c.map && c.map[i] != null ? c.map[i] : 1;
      var m = 0;
      (mistakes || []).forEach(function (x) { if (x.courseId === c.id && x.chapter === i + 1 && !x.cleared) m++; });
      out.push({ ch: i + 1, score: w + m * 0.5 * (c.map ? 1 : 0.2) });
    }
    out.sort(function (a, b) { return b.score - a.score || a.ch - b.ch; });
    return out.map(function (x) { return x.ch; });
  }

  // ระดับความสำคัญจากแผนที่ข้อสอบ
  function chapterLevel(c, ch) {
    if (!c.map) return 'unknown';
    var total = c.map.reduce(function (a, b) { return a + b; }, 0) || 1;
    var share = (c.map[ch - 1] || 0) / total;
    return share >= 0.10 ? 'key' : share >= 0.06 ? 'mid' : 'low';
  }

  // ---------- เวลาอ่านต่อวัน ----------
  function budget(day, settings) {
    settings = settings || {};
    return isWeekend(day) ? (+settings.weekendMins || 180) : (+settings.weekdayMins || 60);
  }
  function sumBudget(from, to, settings) {
    var s = 0, d = from;
    while (d <= to) { s += budget(d, settings); d = addDays(d, 1); }
    return s;
  }
  function perChapterPages(c) { return Math.max(1, Math.round((c.pages || c.chapters * 20) / c.chapters)); }
  // รูปแบบข้อสอบ: mcq = ปรนัย, essay = อัตนัย, mixed = ผสม
  function fmt(c) { return c.format || 'mcq'; }
  function unitMins(c, kind) {
    var f = fmt(c);
    if (kind === 'read') return Math.max(20, Math.round(perChapterPages(c) * 2.2)) + (f === 'mcq' ? 0 : 15);
    if (kind === 'review') return f === 'mcq' ? 20 : f === 'essay' ? 35 : 30;
    return 30;
  }
  // เวลาสอบจำลองเต็มชุด รวมเวลาตรวจคำตอบ (อัตนัยตรวจนานกว่า)
  function mockFull(c) { return (c.examMinutes || 60) + (fmt(c) === 'mcq' ? 15 : 30); }
  function halfLabel(c, part) {
    var f = fmt(c);
    if (f === 'mixed') return part === 1 ? 'ส่วนปรนัย' : 'ส่วนอัตนัย';
    var q = f === 'mcq' ? (c.mcqQ || 80) : (c.essayQ || 5);
    var h = Math.ceil(q / 2);
    return part === 1 ? 'ข้อ 1–' + h : 'ข้อ ' + (h + 1) + '–' + q;
  }
  // หน่วยสอบจำลองทั้งหมด: ถ้าเต็มชุดยาวเกินเวลาวันทำงาน ชุดฝึกจะแบ่งเป็น 2 ครึ่ง
  // ส่วนชุดสุดท้ายเก็บไว้ทำเต็มชุดแบบจับเวลาจริง (เฉพาะวันที่มีเวลาพอ)
  function mockPlan(c, settings) {
    var sets = c.sets || 0, out = [];
    if (!sets) return out;
    var full = mockFull(c);
    var wd = (settings && +settings.weekdayMins) || 60;
    var split = full > wd * 1.25;
    var finals = split ? 1 : sets;
    for (var k = 1; k <= sets; k++) {
      if (split && k <= sets - finals) {
        out.push({ set: k, part: 1, mins: Math.ceil(full / 2), examMins: Math.round((c.examMinutes || 60) / 2) });
        out.push({ set: k, part: 2, mins: Math.ceil(full / 2), examMins: Math.round((c.examMinutes || 60) / 2) });
      } else {
        out.push({ set: k, part: 0, mins: full, examMins: c.examMinutes || 60, final: split });
      }
    }
    return out;
  }
  function mockUnits(c, settings) {
    var done = (c.mocks || []).map(function (m) { return m.set + ':' + (m.part || 0); });
    return mockPlan(c, settings).filter(function (u) { return done.indexOf(u.set + ':' + u.part) < 0; });
  }
  function mockTitle(c, u) {
    return u.part ? 'สอบจำลองชุด ' + u.set + ' ' + (u.part === 1 ? 'ครึ่งแรก' : 'ครึ่งหลัง') + ' (' + halfLabel(c, u.part) + ')' : 'สอบจำลองชุดที่ ' + u.set + ' เต็มชุด · จับเวลาจริง';
  }

  // งานที่ต้องทำของวิชาหนึ่ง แยกเป็นสาย (อ่าน / ทวน / สอบจำลอง)
  // deficit = ควรทำไปแล้วกี่หน่วยตามจังหวะ ลบด้วยที่ทำไปแล้ว (บวก = ตามหลัง)
  function streams(c, day, state) {
    var ph = phases(c), out = [];
    if (ph.total === 0 || day < c.start || day >= c.examDate) return out;
    var p = phaseOf(c, day);
    if (p === 'eve') return out;
    var st = state.settings || {};
    var order = chapterOrder(c, state.mistakes);
    var N = c.chapters;
    function target(total, from, to) {
      if (day > to) return total;
      return total * sumBudget(from, day, st) / Math.max(1, sumBudget(from, to, st));
    }
    // อ่าน + โจทย์ท้ายบท
    var unread = order.filter(function (ch) { return !c.read[ch - 1]; });
    if (unread.length) {
      out.push({ c: c, kind: 'read', list: unread, deficit: target(N, c.start, ph.p1End) - (N - unread.length), unit: unitMins(c, 'read') });
    }
    // ทวนโดยเขียนสรุปจากความจำ
    if (day > ph.p1End && ph.days[1] > 0) {
      var notRev = order.filter(function (ch) { return !c.reviewed[ch - 1]; });
      var ready = notRev.filter(function (ch) { return c.read[ch - 1]; });
      if (ready.length) {
        out.push({ c: c, kind: 'review', list: ready, deficit: target(N, addDays(ph.p1End, 1), ph.p2End) - (N - notRev.length), unit: unitMins(c, 'review') });
      }
    }
    // ข้อสอบเก่า / สอบจำลอง
    if (day > ph.p2End) {
      var all = mockPlan(c, st), left = mockUnits(c, st);
      if (left.length) {
        // ชุดเต็มที่เก็บไว้ทำช่วงท้าย: เริ่มได้เมื่อผ่านรอบ 3 ไปแล้วราว 40%
        var finalsFrom = addDays(ph.p2End, Math.max(1, Math.ceil(ph.days[2] * 0.4)));
        out.push({ c: c, kind: 'mock', list: left, finalsFrom: finalsFrom, deficit: target(all.length, addDays(ph.p2End, 1), ph.last) - (all.length - left.length) });
      }
    }
    return out;
  }

  function makeTask(sm, item) {
    var c = sm.c;
    var f = fmt(c);
    if (sm.kind === 'read') return { id: c.id + ':read:' + item, courseId: c.id, kind: 'read', ch: item,
      title: 'อ่านบทที่ ' + item + (f === 'mcq' ? ' + ทำโจทย์ท้ายบท' : f === 'essay' ? ' + เขียนตอบโจทย์ท้ายบท 1 ข้อเต็ม' : ' + ทำโจทย์ท้ายบท (ปรนัย + เขียนตอบ 1 ข้อ)'),
      sub: '~' + perChapterPages(c) + ' หน้า' + (f === 'mcq' ? '' : ' · แสดงวิธีทำทุกขั้น'), mins: sm.unit };
    if (sm.kind === 'review') return { id: c.id + ':review:' + item, courseId: c.id, kind: 'review', ch: item,
      title: f === 'mcq' ? 'ทวนบทที่ ' + item + ' — เขียนสรุปจากความจำ' : 'ทวนบทที่ ' + item + ' — เขียนตอบโจทย์จากความจำ แล้วเทียบเฉลย', mins: sm.unit };
    return { id: c.id + ':mock:' + item.set + (item.part ? '-' + item.part : ''), courseId: c.id, kind: 'mock', set: item.set, part: item.part, title: mockTitle(c, item), mins: item.mins };
  }

  // งานของทั้งวัน: ใส่งานให้พอดีเวลาอ่านของวันนั้น วิชาที่ตามหลังมากสุดได้ก่อน (เลยสลับวิชาให้เอง)
  function dayTasks(state, day) {
    var st = state.settings || {};
    var B = budget(day, st);
    // วันที่มีสอบวิชาใดวิชาหนึ่ง: งานเบา ๆ เท่านั้น
    var examDay = (state.courses || []).some(function (c) { return c.examDate === day; });
    if (examDay) B = Math.min(B, 45);
    var fullOK = !examDay;
    var due = dueMistakes(state, day).length;
    B = B - Math.min(due * 4, B * 0.3);
    var tasks = [], used = 0;
    var courses = (state.courses || []).slice().sort(function (a, b) { return a.examDate < b.examDate ? -1 : 1; });
    courses.forEach(function (c) {
      if (phaseOf(c, day) === 'eve' && day >= c.start) {
        tasks.push({ id: c.id + ':eve', courseId: c.id, kind: 'eve', title: 'ทวนสรุป + ข้อผิดที่ค้าง ไม่อ่านเนื้อหาใหม่', sub: (c.notes && c.notes.length) ? 'ทวนจุดที่อาจารย์เน้น ' + c.notes.length + ' ข้อ (หน้าแผน → รายการบท)' : '', mins: 60 });
        used += 60;
      }
    });
    var all = [];
    courses.forEach(function (c) { all = all.concat(streams(c, day, state)); });
    var mockCap = isWeekend(day) ? 2 : 1, mockUsed = {};
    for (var guard = 0; guard < 40; guard++) {
      var best = null;
      all.forEach(function (sm) {
        if (!sm.list.length || sm.full) return;
        if (sm.kind === 'mock' && (mockUsed[sm.c.id] || 0) >= mockCap) return;
        var need = tasks.length ? 0.5 : 0.05;
        if (sm.deficit < need) return;
        // วันที่ทำชุดเต็มได้ ให้ชุดเต็มได้คิวก่อน (มีวันแบบนี้ไม่มาก)
        var score = sm.deficit + (sm.kind === 'mock' && pickMock(sm, day, st, fullOK) >= 0 && sm.list[pickMock(sm, day, st, fullOK)].final ? 2 : 0);
        sm.score = score;
        if (!best || score > best.score + 1e-9) best = sm;
      });
      if (!best) break;
      var idx = 0;
      if (best.kind === 'mock') idx = pickMock(best, day, st, fullOK);
      if (idx < 0) { best.full = true; continue; }
      var u = best.kind === 'mock' ? best.list[idx].mins : best.unit;
      if (tasks.length && used + u > B * 1.1) { best.full = true; continue; }
      tasks.push(makeTask(best, best.list.splice(idx, 1)[0]));
      best.deficit -= 1; used += u;
      if (best.kind === 'mock') mockUsed[best.c.id] = (mockUsed[best.c.id] || 0) + 1;
    }
    if (!tasks.length) {
      var p3 = courses.filter(function (c) { return phaseOf(c, day) === 3 && day >= c.start; })[0];
      if (p3) tasks.push({ id: p3.id + ':recap', courseId: p3.id, kind: 'recap', title: 'ทวนสรุปของตัวเอง + บทที่ผิดบ่อย', mins: 30 });
    }
    return tasks;
  }

  // เลือกหน่วยสอบจำลองของวันนี้: วันที่มีเวลาพอ (และถึงช่วงท้าย) ทำเต็มชุดก่อน วันอื่นทำครึ่งชุด
  function pickMock(sm, day, st, fullOK) {
    var canFull = fullOK && day >= sm.finalsFrom;
    var iFinal = -1, iHalf = -1;
    sm.list.forEach(function (u, i) {
      if (u.final) { if (iFinal < 0 && budget(day, st) >= u.mins * 0.9) iFinal = i; }
      else if (iHalf < 0) iHalf = i;
    });
    if (canFull && iFinal >= 0) return iFinal;
    if (iHalf >= 0) return iHalf;
    return -1;
  }

  // งานของวิชาเดียว (ใช้ในหน้าแผน/ทดสอบ)
  function courseTasks(c, day, state) {
    return dayTasks(state, day).filter(function (t) { return t.courseId === c.id; });
  }

  function signature(state) {
    var st = state.settings || {};
    return JSON.stringify((state.courses || []).map(function (c) {
      return [c.id, c.examDate, c.chapters, c.sets, c.difficulty, c.map, c.start, c.pages, c.examMinutes, c.format, c.mcqQ, c.essayQ];
    })) + '|' + (st.weekdayMins || 60) + '|' + (st.weekendMins || 180);
  }

  // งานของวันนี้: แช่แผนไว้ทั้งวัน เพื่อไม่ให้งานใหม่โผล่มาแทนงานที่ติ๊กไปแล้ว
  function dayPlan(state, day) {
    state.log = state.log || {};
    var entry = state.log[day];
    var sig = signature(state);
    if (entry && entry.sig === sig && entry.tasks) return entry;
    var done = entry && entry.done ? entry.done.slice() : [];
    var keep = entry && entry.tasks ? entry.tasks.filter(function (t) { return done.indexOf(t.id) >= 0; }) : [];
    var fresh = dayTasks(state, day).filter(function (t) { return !keep.some(function (k) { return k.id === t.id; }); });
    entry = { sig: sig, tasks: keep.concat(fresh), done: done };
    state.log[day] = entry;
    return entry;
  }

  function applyDone(sim, t, day) {
    var c = sim.courses.filter(function (x) { return x.id === t.courseId; })[0];
    if (!c) return;
    if (t.kind === 'read') c.read[t.ch - 1] = true;
    if (t.kind === 'review') c.reviewed[t.ch - 1] = true;
    if (t.kind === 'mock') c.mocks.push({ set: t.set, part: t.part || 0, score: 0, total: 1, date: day, sim: true });
  }

  // จำลองแผนล่วงหน้า (สมมติว่าทำงานครบทุกวัน) เพื่อดูภาระแต่ละวัน
  function preview(state, from, days) {
    var sim = JSON.parse(JSON.stringify(state));
    sim.log = {}; sim.mistakes = [];
    var out = [];
    for (var i = 0; i < days; i++) {
      var day = addDays(from, i);
      var ts = dayTasks(sim, day);
      var mins = 0;
      ts.forEach(function (t) { mins += t.mins; applyDone(sim, t, day); });
      out.push({ day: day, mins: Math.round(mins), count: ts.length, budget: budget(day, sim.settings) });
    }
    return out;
  }

  // เวลาพอไหม: เวลาที่ต้องใช้ทั้งหมด เทียบกับเวลาอ่านที่มีจนถึงก่อนสอบ
  function feasibility(state, from) {
    var st = state.settings || {};
    var need = 0, have = 0, lastDay = from;
    (state.courses || []).forEach(function (c) {
      if (c.examDate <= from) return;
      var unread = c.read.filter(function (x) { return !x; }).length;
      var notRev = c.reviewed.filter(function (x) { return !x; }).length;
      var mm = mockUnits(c, st).reduce(function (a, u) { return a + u.mins; }, 0);
      need += unread * unitMins(c, 'read') + notRev * unitMins(c, 'review') + mm + 60;
      var ld = addDays(c.examDate, -1);
      if (ld > lastDay) lastDay = ld;
    });
    if (need === 0) return null;
    have = sumBudget(from, lastDay, st);
    return { need: Math.round(need / 60), have: Math.round(have / 60) };
  }

  // ---------- สมุดข้อผิด ----------
  var GAPS = [1, 3, 7];
  function newMistake(m, day) {
    m.stage = 0; m.due = addDays(day, 1); m.created = day; m.cleared = false;
    return m;
  }
  function reviewMistake(m, correct, day) {
    if (correct) {
      m.stage += 1;
      if (m.stage >= 3) { m.cleared = true; m.due = null; m.clearedOn = day; }
      else m.due = addDays(day, GAPS[m.stage]);
    } else {
      m.stage = 0; m.due = addDays(day, 1);
    }
    m.last = day;
    return m;
  }
  function dueMistakes(state, day) {
    return (state.mistakes || []).filter(function (m) { return !m.cleared && m.due && m.due <= day; });
  }

  // ---------- อื่น ๆ ----------
  function streak(state, day) {
    var log = state.log || {};
    var d = day, n = 0;
    if (!(log[d] && log[d].done && log[d].done.length)) d = addDays(d, -1);
    while (log[d] && log[d].done && log[d].done.length) { n++; d = addDays(d, -1); }
    return n;
  }

  function lastScore(c) {
    if (!c.mocks.length) return null;
    var m = c.mocks[c.mocks.length - 1];
    return Math.round(m.score / m.total * 100);
  }

  function nextExam(state, day) {
    var list = (state.courses || []).filter(function (c) { return c.examDate >= day; });
    list.sort(function (a, b) { return a.examDate < b.examDate ? -1 : a.examDate > b.examDate ? 1 : (a.examTime || '') < (b.examTime || '') ? -1 : 1; });
    return list[0] || null;
  }

  function closeExams(state) {
    var list = (state.courses || []).slice().sort(function (a, b) { return a.examDate < b.examDate ? -1 : 1; });
    var out = [];
    for (var i = 1; i < list.length; i++) {
      var gap = diffDays(list[i - 1].examDate, list[i].examDate);
      if (gap <= 2) out.push([list[i - 1], list[i], gap]);
    }
    return out;
  }

  // ---------- ไฟล์ปฏิทิน (.ics) สำหรับตั้งเตือนในมือถือ ----------
  function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function icsDate(day, time) { return day.replace(/-/g, '') + 'T' + time.replace(':', '') + '00'; }
  function buildICS(state, from, url) {
    var s = state.settings || {};
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RamStudy//TH', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:RamStudy เตือนอ่านหนังสือ'];
    var stamp = icsDate(from, '00:00') + 'Z';
    var last = from;
    (state.courses || []).forEach(function (c) { if (c.examDate > last) last = c.examDate; });
    var uid = 0;
    function ev(day, time, mins, title, desc, alarmMin) {
      uid++;
      var startT = time;
      var endH = (+time.slice(0, 2)) * 60 + (+time.slice(3)) + mins;
      var endT = pad(Math.floor(endH / 60) % 24) + ':' + pad(endH % 60);
      lines.push('BEGIN:VEVENT', 'UID:ramstudy-' + day + '-' + uid + '@ramstudy', 'DTSTAMP:' + stamp,
        'DTSTART:' + icsDate(day, startT), 'DTEND:' + icsDate(day, endT),
        'SUMMARY:' + icsEscape(title), 'DESCRIPTION:' + icsEscape(desc),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(title), 'TRIGGER:-PT' + (alarmMin || 0) + 'M', 'END:VALARM', 'END:VEVENT');
    }
    var d = from;
    while (d < last) {
      var active = (state.courses || []).filter(function (c) { return d >= c.start && d < c.examDate; });
      if (active.length) {
        var codes = active.map(function (c) { return c.code; }).join(', ');
        ev(d, s.remindMorning || '07:30', 15, 'อ่านหนังสือวันนี้ (' + codes + ')', 'เปิดแอปดูงานวันนี้: ' + (url || ''), 0);
        ev(d, s.remindEvening || '20:30', 15, 'เช็กงานวันนี้ ติ๊กให้ครบ', 'งานไหนไม่เสร็จ แอปจะเกลี่ยไปวันที่เหลือให้ ' + (url || ''), 0);
      }
      d = addDays(d, 1);
    }
    (state.courses || []).forEach(function (c) {
      ev(c.examDate, c.examTime || '09:00', c.examMinutes || 120, 'สอบ ' + c.code + ' ' + (c.name || ''),
        'พกบัตรนักศึกษา บัตรประชาชน ดินสอ 2B ยางลบ', 60 * 24);
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  root.RS = {
    toStr: toStr, parse: parse, todayStr: todayStr, addDays: addDays, diffDays: diffDays, isWeekend: isWeekend, thDate: thDate,
    phases: phases, phaseOf: phaseOf, fmt: fmt, mockUnits: mockUnits, mockPlan: mockPlan, mockTitle: mockTitle, halfLabel: halfLabel, budget: budget, feasibility: feasibility, dayTasks: dayTasks, chapterOrder: chapterOrder, chapterLevel: chapterLevel,
    courseTasks: courseTasks, dayPlan: dayPlan, preview: preview,
    newMistake: newMistake, reviewMistake: reviewMistake, dueMistakes: dueMistakes,
    streak: streak, lastScore: lastScore, nextExam: nextExam, closeExams: closeExams, buildICS: buildICS
  };
})(typeof window !== 'undefined' ? window : globalThis);
