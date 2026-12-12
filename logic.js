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

  function cap(day, settings) { return isWeekend(day) ? (settings.weekendWeight || 2) : 1; }

  function sumCaps(from, to, settings) {
    var s = 0, d = from;
    while (d <= to) { s += cap(d, settings); d = addDays(d, 1); }
    return s;
  }

  // แบ่งงานที่เหลือให้วันนี้ ตามสัดส่วนน้ำหนักวัน (วันหยุดอ่านได้มากกว่า)
  function share(remaining, day, deadline, settings) {
    if (remaining <= 0) return 0;
    if (deadline < day) deadline = day;
    var total = sumCaps(day, deadline, settings);
    return Math.min(remaining, Math.ceil(remaining * cap(day, settings) / total - 1e-9));
  }

  // งานของวิชาหนึ่งในวันหนึ่ง (จากสถานะปัจจุบัน)
  function courseTasks(c, day, state) {
    var ph = phases(c);
    var tasks = [];
    if (ph.total === 0 || day >= c.examDate || day < c.start) return tasks;
    var settings = state.settings || {};
    var order = chapterOrder(c, state.mistakes);
    var p = phaseOf(c, day);

    if (p === 'eve') {
      tasks.push({ id: c.id + ':eve', courseId: c.id, kind: 'eve', title: 'ทวนสรุป + ข้อผิดที่ค้าง ไม่อ่านเนื้อหาใหม่', mins: 60 });
      return tasks;
    }

    // รอบ 1: อ่าน + โจทย์ท้ายบท (ค้างเมื่อไหร่ เกลี่ยไปวันที่เหลือ)
    var unread = order.filter(function (ch) { return !c.read[ch - 1]; });
    var readDeadline = day > ph.p1End ? ph.last : ph.p1End;
    var nRead = share(unread.length, day, readDeadline, settings);
    // งานค้างไม่ให้กองวันเดียว: เกินจังหวะปกติ 1.5 เท่า ให้ล้นไปวันหลัง
    var rate = c.chapters / sumCaps(ph.start, ph.p1End, settings);
    nRead = Math.min(nRead, Math.max(1, Math.ceil(rate * cap(day, settings) * 1.5 - 1e-9)));
    var perCh = Math.max(1, Math.round((c.pages || c.chapters * 20) / c.chapters));
    unread.slice(0, nRead).forEach(function (ch) {
      tasks.push({ id: c.id + ':read:' + ch, courseId: c.id, kind: 'read', ch: ch, title: 'อ่านบทที่ ' + ch + ' + ทำโจทย์ท้ายบท', sub: '~' + perCh + ' หน้า', mins: Math.round(perCh * 2.2) });
    });

    // รอบ 2: ทวนโดยเขียนสรุปจากความจำ
    if (day > ph.p1End) {
      var notRev = order.filter(function (ch) { return !c.reviewed[ch - 1]; });
      var revDeadline = day > ph.p2End ? ph.last : ph.p2End;
      var nRev = share(notRev.length, day, revDeadline, settings);
      if (ph.days[1] > 0) {
        var rrate = c.chapters / sumCaps(addDays(ph.p1End, 1), ph.p2End, settings);
        nRev = Math.min(nRev, Math.max(1, Math.ceil(rrate * cap(day, settings) * 1.5 - 1e-9)));
      }
      notRev.filter(function (ch) { return c.read[ch - 1]; }).slice(0, nRev).forEach(function (ch) {
        tasks.push({ id: c.id + ':review:' + ch, courseId: c.id, kind: 'review', ch: ch, title: 'ทวนบทที่ ' + ch + ' — เขียนสรุปจากความจำ', mins: 20 });
      });
    }

    // รอบ 3: ข้อสอบเก่า/สอบจำลอง
    if (day > ph.p2End) {
      var doneSets = c.mocks.length;
      var left = Math.max(0, (c.sets || 0) - doneSets);
      var nMock = Math.min(isWeekend(day) ? 2 : 1, share(left, day, ph.last, settings)); // วันธรรมดาไม่เกิน 1 ชุด
      for (var k = 0; k < nMock; k++) {
        var setNo = doneSets + 1 + k;
        tasks.push({ id: c.id + ':mock:' + setNo, courseId: c.id, kind: 'mock', set: setNo, title: 'สอบจำลองชุดที่ ' + setNo + ' · จับเวลา', mins: c.examMinutes || 60 });
      }
    }
    if (!tasks.length && p === 3) {
      tasks.push({ id: c.id + ':recap', courseId: c.id, kind: 'recap', title: 'ทวนสรุปของตัวเอง + บทที่ผิดบ่อย', mins: 30 });
    }
    return tasks;
  }

  function signature(state) {
    return JSON.stringify((state.courses || []).map(function (c) {
      return [c.id, c.examDate, c.chapters, c.sets, c.difficulty, c.map, c.start, c.pages];
    })) + '|' + ((state.settings || {}).weekendWeight || 2);
  }

  // งานของวันนี้: แช่แผนไว้ทั้งวัน เพื่อไม่ให้งานใหม่โผล่มาแทนงานที่ติ๊กไปแล้ว
  function dayPlan(state, day) {
    state.log = state.log || {};
    var entry = state.log[day];
    var sig = signature(state);
    if (entry && entry.sig === sig && entry.tasks) return entry;
    var done = entry && entry.done ? entry.done.slice() : [];
    var keep = entry && entry.tasks ? entry.tasks.filter(function (t) { return done.indexOf(t.id) >= 0; }) : [];
    var fresh = [];
    (state.courses || []).forEach(function (c) {
      courseTasks(c, day, state).forEach(function (t) {
        if (!keep.some(function (k) { return k.id === t.id; })) fresh.push(t);
      });
    });
    entry = { sig: sig, tasks: keep.concat(fresh), done: done };
    state.log[day] = entry;
    return entry;
  }

  // จำลองแผนล่วงหน้า (สมมติว่าทำงานครบทุกวัน) เพื่อดูภาระแต่ละวัน
  function preview(state, from, days) {
    var sim = JSON.parse(JSON.stringify(state));
    sim.log = {};
    var out = [];
    for (var i = 0; i < days; i++) {
      var day = addDays(from, i);
      var mins = 0, count = 0;
      sim.courses.forEach(function (c) {
        courseTasks(c, day, sim).forEach(function (t) {
          mins += t.mins; count++;
          if (t.kind === 'read') c.read[t.ch - 1] = true;
          if (t.kind === 'review') c.reviewed[t.ch - 1] = true;
          if (t.kind === 'mock') c.mocks.push({ set: t.set, score: 0, total: 1, date: day, sim: true });
        });
      });
      out.push({ day: day, mins: mins, count: count });
    }
    return out;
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
    phases: phases, phaseOf: phaseOf, chapterOrder: chapterOrder, chapterLevel: chapterLevel,
    courseTasks: courseTasks, dayPlan: dayPlan, preview: preview,
    newMistake: newMistake, reviewMistake: reviewMistake, dueMistakes: dueMistakes,
    streak: streak, lastScore: lastScore, nextExam: nextExam, closeExams: closeExams, buildICS: buildICS
  };
})(typeof window !== 'undefined' ? window : globalThis);
