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

  root.RSDeg = { TEMPLATES: TEMPLATES, GRADES: GRADES, POINTS: POINTS, passed: passed, norm: norm, pretty: pretty, groups: groups, summary: summary, projected: projected, neededAvg: neededAvg, findCourse: findCourse, parseGrades: parseGrades, template: template };
})(typeof window !== 'undefined' ? window : globalThis);
