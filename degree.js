// RamStudy — หลักสูตรและการคำนวณ GPA (ไม่มีส่วน UI)
(function (root) {
  'use strict';

  function list(codes, cr) { return codes.map(function (c) { return { code: c, cr: cr }; }); }

  // แบบตรวจสอบครบหลักสูตร คณะบริหารธุรกิจ ปีการศึกษา 2564
  // หลักสูตรปริญญาบัญชีบัณฑิต วิชาเอกการบัญชีและการเงิน (132 หน่วยกิต)
  var TEMPLATES = {
    'acc-fin-2564': {
      name: 'บช.บ. วิชาเอกการบัญชีและการเงิน (2564)',
      total: 132,
      groups: [
        { id: 'gen', name: 'หมวดวิชาศึกษาทั่วไป', required: 33, courses: [
          { code: 'ENG1001', cr: 3 }, { code: 'ENG1002', cr: 3 }, { code: 'ENG2001', cr: 3 }, { code: 'ENG2002', cr: 3 },
          { code: 'HPR1001', cr: 1 }, { code: 'INT1004', cr: 3 }, { code: 'LIS1001', cr: 2 }, { code: 'MTH1103', cr: 3 },
          { code: 'POL1101', cr: 3 }, { code: 'PSY1001', cr: 3 }, { code: 'RAM1000', cr: 3 }, { code: 'THA1003', cr: 3 }] },
        { id: 'core', name: 'หมวดวิชาแกนทางธุรกิจ', required: 39, courses: list(
          ['ACC1101', 'ACC1102', 'ECO1121', 'ECO1122', 'ENS3202', 'FIN2101', 'LAW2116', 'MGT2101', 'MGT2102', 'MGT3101', 'MGT3102', 'MKT2101', 'STA2016'], 3) },
        { id: 'major', name: 'วิชาเอกบังคับ', required: 48, courses: list(
          ['ACC2201', 'ACC2202', 'ACC3200', 'ACC3205', 'ACC3211', 'ACC3212', 'ACC3220', 'ACC4200', 'ACC4203', 'ACC4209', 'ACC4246', 'ACC4252', 'FIN2202', 'FIN3205', 'FIN3208', 'FIN3211'], 3)
          .concat([{ code: 'ACC3240', cr: 3, note: 'ผล S/U ไม่คิดในเกรดเฉลี่ย' }]) },
        { id: 'elective', name: 'วิชาเอกเลือก (เลือกเรียน 2 วิชา)', required: 6, pick: 2, courses: list(
          ['FIN3204', 'FIN3206', 'FIN3207', 'FIN3209', 'FIN3210', 'FIN3212', 'FIN3318', 'FIN4213', 'FIN4314', 'FIN4315', 'FIN4316', 'FIN4317', 'FIN4319', 'FIN4320', 'FIN4321', 'FIN4322', 'FIN4323', 'FIN4324', 'FIN4325'], 3) },
        { id: 'free', name: 'วิชาเลือกเสรี', required: 6, custom: true, courses: [] }
      ]
    }
  };

  var POINTS = { 'A': 4, 'B+': 3.5, 'B': 3, 'C+': 2.5, 'C': 2, 'D+': 1.5, 'D': 1, 'F': 0 };
  var GRADES = ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F', 'S', 'U', 'W'];
  function passed(g) { return g === 'S' || (POINTS[g] != null && g !== 'F'); }
  function norm(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function pretty(code) { var m = /^([A-Z]+)(\d+)$/.exec(code); return m ? m[1] + ' ' + m[2] : code; }

  function template(deg) { return TEMPLATES[(deg && deg.template) || 'acc-fin-2564']; }

  // รายวิชาทั้งหมดของแต่ละหมวด รวมวิชาที่เพิ่มเอง
  function groups(deg) {
    var t = template(deg);
    return t.groups.map(function (g) {
      var extra = ((deg && deg.extra) || []).filter(function (x) { return x.group === g.id; });
      return Object.assign({}, g, { courses: g.courses.concat(extra.map(function (x) { return { code: x.code, cr: x.cr, custom: true }; })) });
    });
  }

  function summary(deg) {
    var grades = (deg && deg.grades) || {};
    var gs = groups(deg), t = template(deg);
    var gpaCr = 0, pts = 0, earned = 0;
    var perGroup = gs.map(function (g) {
      var got = 0, count = 0;
      g.courses.forEach(function (c) {
        var gr = grades[c.code];
        if (POINTS[gr] != null) { gpaCr += c.cr; pts += POINTS[gr] * c.cr; }
        if (passed(gr)) { got += c.cr; count += c.cr > 0 ? 1 : 0; }
      });
      var counted = Math.min(got, g.required);
      earned += counted;
      return { id: g.id, got: got, counted: counted, count: count, required: g.required, pick: g.pick };
    });
    return {
      gpa: gpaCr ? pts / gpaCr : null, gpaCr: gpaCr, points: pts,
      earned: earned, total: t.total, remaining: Math.max(0, t.total - earned), groups: perGroup
    };
  }

  // GPA ถ้าวิชาที่กำลังเรียนได้เกรดตามที่คาด
  function projected(deg, expect) {
    var s = summary(deg), cr = s.gpaCr, pts = s.points;
    Object.keys(expect || {}).forEach(function (code) {
      var g = expect[code];
      if (POINTS[g] == null) return;
      var c = findCourse(deg, code);
      var credit = c ? c.cr : 3;
      cr += credit; pts += POINTS[g] * credit;
    });
    return cr ? pts / cr : null;
  }

  // ต้องได้เกรดเฉลี่ยเท่าไหร่ในหน่วยกิตที่เหลือ เพื่อให้จบด้วย GPA เป้าหมาย
  function neededAvg(deg, targetGpa) {
    var s = summary(deg);
    if (!s.remaining) return null;
    return (targetGpa * (s.gpaCr + s.remaining) - s.points) / s.remaining;
  }

  function findCourse(deg, code) {
    var out = null;
    groups(deg).forEach(function (g) { g.courses.forEach(function (c) { if (c.code === code) out = c; }); });
    return out;
  }

  // วางรายการเกรด เช่น "ENG 1002 D, HPR1001: A" หรือทีละบรรทัด
  function parseGrades(text) {
    var out = {}, re = /([A-Za-z]{2,4})\s*-?\s*(\d{4})\s*[:=\-]?\s*(B\+|C\+|D\+|[ABCDFSUW])(?![A-Za-z0-9+])/gi, m;
    while ((m = re.exec(text))) out[norm(m[1] + m[2])] = m[3].toUpperCase();
    return out;
  }

  // ---------- แผนรายเทอม ----------
  var SEM_NAME = { '1': 'ภาค 1', '2': 'ภาค 2', 'S': 'ฤดูร้อน' };
  var TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function termKey(t) { return t.year * 10 + ({ '1': 1, '2': 2, 'S': 3 })[t.sem]; }
  function termId(year, sem) { return year + '-' + sem; }
  function termCap(t) { return t.sem === 'S' ? 3 : 7; }
  function termLabel(t) { return SEM_NAME[t.sem] + '/' + t.year; }
  function nextTerm(year, sem) { return sem === '1' ? [year, '2'] : sem === '2' ? [year, 'S'] : [year + 1, '1']; }
  // รอบสอบ: ภาค 1 สอบ ต.ค. ซ่อม ม.ค. · ภาค 2 สอบ มี.ค. ซ่อม ส.ค. · ฤดูร้อน สอบ พ.ค. ซ่อม ส.ค. (รอบเดียวกับซ่อมภาค 2)
  function rounds(t) {
    var ce = t.year - 543;
    if (t.sem === '1') return { main: { y: ce, m: 10 }, repair: { y: ce + 1, m: 1 } };
    if (t.sem === '2') return { main: { y: ce + 1, m: 3 }, repair: { y: ce + 1, m: 8 } };
    return { main: { y: ce + 1, m: 5 }, repair: { y: ce + 1, m: 8 } };
  }
  function monthLabel(r) { return TH_M[r.m - 1] + ' ' + (r.y + 543); }
  function roundKey(r) { return r.y * 100 + r.m; }

  // แผนแนะนำ (ลงเต็มทุกภาค): รอบปกติ = วิชายาก, รอบซ่อม = วิชาที่มั่นใจ, ส.ค. 2571 ว่างไว้เป็นรอบซ่อมเผื่อตก
  var SUGGEST = {
    'acc-fin-2564': [
      ['2569', '2', [['FIN3205', 'main'], ['FIN2202', 'main'], ['ACC2201', 'main'], ['ACC3211', 'main'], ['ENG1001', 'repair'], ['MGT3101', 'repair'], ['#free', 'repair']]],
      ['2569', 'S', [['LAW2116', 'main'], ['STA2016', 'main'], ['#free', 'main']]],
      ['2570', '1', [['ACC3220', 'main'], ['FIN3211', 'main'], ['ACC4246', 'main'], ['#elective', 'main'], ['ENG2001', 'repair'], ['MGT3102', 'repair'], ['ENS3202', 'repair']]],
      ['2570', '2', [['ACC4200', 'main'], ['ACC4203', 'main'], ['ACC4209', 'main'], ['ACC4252', 'main'], ['#elective', 'main'], ['ENG2002', 'main']]]
    ]
  };
  function suggestTerms(deg) {
    var plan = SUGGEST[deg.template || 'acc-fin-2564'] || [];
    var grades = deg.grades || {};
    return plan.map(function (p) {
      return {
        id: termId(+p[0], p[1]), year: +p[0], sem: p[1],
        courses: p[2].filter(function (c) { return c[0].charAt(0) === '#' || !passed(grades[c[0]]); })
          .map(function (c) { return c[0].charAt(0) === '#' ? { slot: c[0].slice(1), code: null, round: c[1] } : { code: c[0], round: c[1] }; })
      };
    });
  }
  function sortTerms(terms) { return terms.slice().sort(function (a, b) { return termKey(a) - termKey(b); }); }

  // วิชาที่ยังต้องเรียนแต่ยังไม่ได้อยู่ในแผน
  function unscheduled(deg) {
    var grades = deg.grades || {}, terms = deg.terms || [];
    var inPlan = {}, slotCount = { elective: 0, free: 0 };
    terms.forEach(function (t) { t.courses.forEach(function (c) { if (c.code) inPlan[c.code] = 1; if (c.slot && !c.code) slotCount[c.slot]++; }); });
    var out = [];
    groups(deg).forEach(function (g) {
      if (g.pick || g.custom) {
        var need = g.pick || Math.ceil(g.required / 3);
        var have = g.courses.filter(function (c) { return passed(grades[c.code]) || inPlan[c.code]; }).length;
        var slots = slotCount[g.pick ? 'elective' : 'free'];
        for (var i = 0; i < need - have - slots; i++) out.push({ slot: g.pick ? 'elective' : 'free', group: g.name });
        return;
      }
      g.courses.forEach(function (c) { if (c.cr > 0 && !passed(grades[c.code]) && !inPlan[c.code]) out.push({ code: c.code, group: g.name }); });
    });
    return out;
  }
  // ภาระแต่ละรอบสอบ (นับเฉพาะวิชาที่ยังไม่ผ่าน)
  function examLoad(deg) {
    var grades = deg.grades || {}, map = {};
    (deg.terms || []).forEach(function (t) {
      var r = rounds(t);
      t.courses.forEach(function (c) {
        if (c.code && passed(grades[c.code])) return;
        if (c.retake) return;
        var rr = c.round === 'repair' ? r.repair : r.main;
        var k = roundKey(rr);
        map[k] = map[k] || { r: rr, n: 0 };
        map[k].n++;
      });
    });
    return Object.keys(map).sort().map(function (k) { return map[k]; });
  }
  function slotLabel(slot) { return slot === 'elective' ? 'วิชาเอกเลือก (FIN)' : 'วิชาเลือกเสรี'; }

  root.RSDeg = { TEMPLATES: TEMPLATES, GRADES: GRADES, POINTS: POINTS, passed: passed, norm: norm, pretty: pretty, groups: groups, summary: summary, projected: projected, neededAvg: neededAvg, findCourse: findCourse, parseGrades: parseGrades, template: template,
    termKey: termKey, termId: termId, termCap: termCap, termLabel: termLabel, nextTerm: nextTerm, rounds: rounds, monthLabel: monthLabel, roundKey: roundKey,
    suggestTerms: suggestTerms, sortTerms: sortTerms, unscheduled: unscheduled, examLoad: examLoad, slotLabel: slotLabel };
})(typeof window !== 'undefined' ? window : globalThis);
