// RamStudy — ส่วนหน้าจอ
(function () {
  'use strict';
  var RS = window.RS;
  var KEY = 'ramstudy.v1';
  var TARGET_DEFAULT = 75;
  var VERSION = '2.0';

  // ---------- ที่เก็บข้อมูล ----------
  var memoryOnly = false;
  function blank() {
    return { v: 1, courses: [], mistakes: [], log: {}, settings: { weekdayMins: 60, weekendMins: 180, remindMorning: '07:30', remindEvening: '20:30', target: TARGET_DEFAULT }, timer: null, ui: {} };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var s = JSON.parse(raw);
      var b = blank();
      Object.keys(b).forEach(function (k) { if (s[k] == null) s[k] = b[k]; });
      Object.keys(b.settings).forEach(function (k) { if (s.settings[k] == null) s.settings[k] = b.settings[k]; });
      return s;
    } catch (e) { memoryOnly = true; return blank(); }
  }
  var S = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { memoryOnly = true; }
  }

  // ---------- ตัวช่วย ----------
  var ui = { tips: {}, mockCourse: null, aiOpen: false };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function today() { return RS.todayStr(); }
  function course(id) { return S.courses.filter(function (c) { return c.id === id; })[0]; }
  function $(sel) { return document.querySelector(sel); }
  function target() { return +S.settings.target || TARGET_DEFAULT; }

  var ICON = {
    home: '<path d="M3 11l9-8 9 8v10H3z"/>',
    plan: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    mist: '<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z"/><path d="M10 9l4 4M14 9l-4 4"/>',
    mock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    fire: '<path d="M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-9z"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v5"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>'
  };
  function icon(name, size, stroke) {
    return '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="' + (stroke || 'currentColor') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[name] + '</svg>';
  }

  // ทริกของแต่ละส่วน (ปุ่ม ⓘ)
  var TIPS = {
    hero: 'นับถอยหลังวันสอบวิชาที่ใกล้ที่สุด แถบเหลืองคือคะแนนสอบจำลองล่าสุด ต้องเลยเส้นขาว (เป้า) ถึงถือว่าพร้อม',
    tasks: 'อ่านจบแล้วให้ปิดหนังสือ เขียนสรุปจากความจำก่อนค่อยติ๊ก งานไหนไม่เสร็จ แอปจะเกลี่ยไปวันที่เหลือให้เอง',
    week: 'เวลาอ่านแต่ละวันถ้าทำตามแผน (นาที) แอปใส่งานให้พอดีเวลาอ่านที่ตั้งไว้ สลับวิชาให้เอง วิชาไหนตามหลังจะได้คิวก่อน ปรับเวลาได้ในหน้าตั้งค่า',
    phases: 'น้ำเงิน = อ่าน + โจทย์ท้ายบท, ส้ม = ทวนโดยเขียนสรุปจากความจำ, เขียว = ข้อสอบเก่า/สอบจำลอง ส่วนที่ทึบคือที่ทำไปแล้ว',
    difficulty: 'วิชายากจะได้เวลาอ่านรอบแรกมากขึ้น วิชาง่ายจะได้เวลาทำข้อสอบเก่ามากขึ้น ไม่แน่ใจให้เลือกปานกลาง',
    map: 'ยังไม่เคยเรียนก็ข้ามไปก่อนได้ แอปจะเรียงตามลำดับบทและดันบทที่ผิดบ่อยขึ้นมาเอง หรือใช้ AI ช่วยนับจากรูปข้อสอบเก่ากับสารบัญ',
    stages: 'ทำถูก รอบทวนถัดไปจะห่างขึ้น (1 → 3 → 7 วัน) ถูกครบ 3 รอบถือว่าจำได้แล้ว ถ้าผิด เริ่มนับใหม่',
    reasons: 'เลือกสาเหตุให้ตรง ถ้าส่วนใหญ่เป็น "ไม่รู้เนื้อหา" ต้องอ่านเพิ่ม ถ้าเป็น "อ่านโจทย์พลาด" แค่ต้องอ่านโจทย์ช้าลง',
    format: 'ปรนัย: ฝึกทำข้อสอบเยอะ ๆ และตัดตัวเลือก · อัตนัย: แอปจะให้เขียนตอบเต็มตั้งแต่รอบแรก ทวนด้วยการเขียนตอบจากความจำ และสอบจำลองแบบให้คะแนนตามขั้นตอน',
    timer: 'ทำรวดเดียวตามเวลาจริง ห้ามเปิดหนังสือ คะแนนนี้คือตัววัดความพร้อมที่หลอกตัวเองไม่ได้',
    remind: 'ดาวน์โหลดไฟล์ปฏิทินไปเปิดในมือถือ จะได้นัดเตือนเช้า-ค่ำทุกวันจนถึงวันสอบ และเตือนก่อนสอบ 1 วัน'
  };
  function tipBtn(id) { return '<button class="tipbtn" data-act="tip" data-id="' + id + '" aria-label="วิธีใช้ส่วนนี้" aria-expanded="' + (!!ui.tips[id]) + '">i</button>'; }
  function tipBox(id) { return ui.tips[id] ? '<div class="tip">' + esc(TIPS[id]) + '</div>' : ''; }

  var DAILY = [
    'เริ่มแค่ 10 นาทีพอ ส่วนที่ยากที่สุดคือการเริ่ม พอเริ่มแล้วจะอ่านต่อได้เอง',
    'อ่านก่อน แล้วค่อยเล่นเกม ถ้าเล่นก่อน แทบไม่มีใครหยุดกลางคันแล้วไปอ่านได้',
    'ตอนอ่าน วางมือถือไว้อีกห้อง แค่มีมือถือวางบนโต๊ะก็ดึงสมาธิไปแล้ว',
    'โจทย์ถามว่า "ข้อใดไม่ถูกต้อง" ให้วงคำว่า "ไม่" ก่อนตอบทุกครั้ง',
    'อ่านจบบท ปิดหนังสือแล้วเขียนสรุป ส่วนที่เขียนไม่ออกคือส่วนที่ยังไม่รู้จริง',
    'ข้อสอบเก่ามีไว้ดูแนวและฝึกคิด อย่าท่องคำตอบ เพราะโจทย์จริงมักเปลี่ยนตัวเลข',
    'เปิดหนังสือค้างไว้ที่หน้าที่จะอ่านตั้งแต่ก่อนนอน ตื่นมาจะได้ไม่ต้องตัดสินใจ',
    'ในห้องสอบ ทำข้อที่มั่นใจก่อน ข้อยากข้ามไว้แล้วค่อยกลับมา',
    'วันก่อนสอบไม่อ่านเนื้อหาใหม่ ทวนแค่สรุปกับข้อผิด แล้วนอนให้พอ',
    'ออกจากระบบเกมทุกครั้งที่เลิกเล่น แค่ต้องพิมพ์รหัสใหม่ก็ช่วยให้ไม่เผลอเปิดได้เยอะ'
  ];

  var REASONS = [
    { id: 'know', label: 'ไม่รู้เนื้อหา', color: 'var(--accent)' },
    { id: 'mix', label: 'จำสลับ', color: 'var(--amber)' },
    { id: 'read', label: 'อ่านโจทย์พลาด', color: 'var(--red)' },
    { id: 'calc', label: 'คำนวณผิด', color: 'var(--gray)' },
    { id: 'miss', label: 'ตอบไม่ครบประเด็น', color: '#A78BFA', essay: true },
    { id: 'steps', label: 'ไม่แสดงวิธีทำ/ขั้นตอนผิด', color: '#2DD4BF', essay: true },
    { id: 'time', label: 'เขียนไม่ทันเวลา', color: '#F472B6', essay: true }
  ];
  function reason(id) { return REASONS.filter(function (r) { return r.id === id; })[0] || REASONS[0]; }

  function toast(msg) {
    document.querySelectorAll('.toast').forEach(function (x) { x.remove(); });
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  // ---------- หน้าต่างล่าง (modal) ----------
  var modalHandlers = {};
  function openModal(html, handlers) {
    modalHandlers = handlers || {};
    $('#modal').innerHTML = '<div class="overlay" data-act="modal-bg"><div class="sheet" role="dialog" aria-modal="true">' + html + '</div></div>';
    var f = $('#modal input, #modal select, #modal button');
    if (f) f.focus();
  }
  function closeModal() { $('#modal').innerHTML = ''; modalHandlers = {}; }

  // ---------- เส้นทาง ----------
  function route() {
    var h = (location.hash || '#today').slice(1).split('/');
    return { name: h[0] || 'today', id: h[1] };
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

  function nav(active) {
    var due = RS.dueMistakes(S, today()).length;
    var prac = ui.practiceTab || 'mistakes';
    var items = [
      ['today', 'home', 'วันนี้', ['today']],
      ['plan', 'plan', 'แผน', ['plan', 'course', 'map', 'chapters']],
      [prac, 'mist', 'ฝึก', ['mistakes', 'mock'], due],
      ['degree', 'cap', 'หลักสูตร', ['degree', 'terms']],
      ['settings', 'gear', 'ตั้งค่า', ['settings']]
    ];
    $('#nav').innerHTML = items.map(function (it) {
      var on = it[3].indexOf(active) >= 0;
      var badge = it[4] ? '<span class="badge" aria-label="ข้อผิดถึงรอบ ' + it[4] + ' ข้อ">' + (it[4] > 9 ? '9+' : it[4]) + '</span>' : '';
      return '<a href="#' + it[0] + '" class="' + (on ? 'on' : '') + '"' + (on ? ' aria-current="page"' : '') + '><span class="ic">' + icon(it[1]) + badge + '</span>' + it[2] + '</a>';
    }).join('');
  }
  function practiceTabs(active) {
    var due = RS.dueMistakes(S, today()).length;
    return '<div class="seg" role="tablist" aria-label="ฝึก" style="margin-bottom:2px">' +
      '<a role="tab" href="#mistakes" class="segl' + (active === 'mistakes' ? ' on' : '') + '" aria-selected="' + (active === 'mistakes') + '">ข้อผิด' + (due ? ' (' + due + ')' : '') + '</a>' +
      '<a role="tab" href="#mock" class="segl' + (active === 'mock' ? ' on' : '') + '" aria-selected="' + (active === 'mock') + '">สอบจำลอง</a></div>';
  }

  // ---------- หน้า: วันนี้ ----------
  function viewToday() {
    var d = today();
    var plan = RS.dayPlan(S, d);
    // บทที่ติ๊กไว้จากที่อื่นแล้ว (รายการบท / อ่านเอง) ให้นับว่างานในแผนเสร็จด้วย
    plan.tasks.forEach(function (t) {
      var c0 = course(t.courseId);
      if (!c0 || plan.done.indexOf(t.id) >= 0) return;
      if ((t.kind === 'read' && c0.read[t.ch - 1]) || (t.kind === 'review' && c0.reviewed[t.ch - 1])) plan.done.push(t.id);
    });
    save();
    var streak = RS.streak(S, d);
    var h = '<div class="between"><div><div class="sub">' + RS.thDate(d, true) + '</div><h1>วันนี้อ่านอะไรดี</h1></div>' +
      (streak ? '<span class="pill" style="background:var(--amber-bg);color:var(--amber-text);font-weight:600;font-size:13px">' + icon('fire', 16) + 'อ่านติดกัน ' + streak + ' วัน</span>' : '') + '</div>';

    if (!S.courses.length) {
      return h + '<div class="card empty"><b style="color:var(--ink);font-size:16px">เริ่มจากเพิ่มวิชาที่จะสอบ</b><br>ใส่วันสอบ จำนวนบท และจำนวนชุดข้อสอบเก่า<br>แอปจะวางแผนย้อนจากวันสอบให้ทุกวัน<br><br>' +
        '<a class="btn" href="#course/new">' + icon('plus', 18) + 'เพิ่มวิชา</a></div>' +
        '<div class="note gray"><b>วิธีที่แอปพาอ่าน</b><br>รอบ 1 อ่าน + ทำโจทย์ท้ายบท (40%) → รอบ 2 ทวนโดยเขียนสรุปจากความจำ (20%) → รอบ 3 ข้อสอบเก่าและสอบจำลองจับเวลา (40%) ข้อไหนผิด จดลงสมุดข้อผิด แอปจะเด้งกลับมาให้ทวนเอง</div>';
    }

    var nx = RS.nextExam(S, d);
    if (nx) {
      var dn = RS.diffDays(d, nx.examDate);
      var sc = RS.lastScore(nx);
      h += '<section class="hero" aria-label="สอบวิชาถัดไป"><div class="between"><span class="lt">สอบวิชาถัดไป</span>' + tipBtn('hero') + '</div>' +
        '<div class="row" style="align-items:flex-end;gap:14px"><div class="big">' + (dn === 0 ? 'วันนี้' : 'D-' + dn) + '</div><div style="padding-bottom:4px"><div style="font-size:16px;font-weight:600">' + esc(nx.code) + '</div><div class="lt">' + RS.thDate(nx.examDate) + (nx.examTime ? ' · ' + esc(nx.examTime) + ' น.' : '') + '</div></div></div>' +
        (sc == null ? '<div class="lt">ยังไม่มีคะแนนสอบจำลอง จะเริ่มในรอบ 3</div>' :
          '<div><div class="between lt" style="font-size:12px"><span>สอบจำลองล่าสุด ' + sc + '%</span><span>เป้า ' + target() + '%</span></div><div class="bar" style="margin-top:6px"><i style="width:' + Math.min(100, sc) + '%"></i><span class="mark" style="left:' + target() + '%"></span></div></div>') +
        '</section>' + tipBox('hero');
    }

    // งานเมื่อวานที่ค้าง
    var y = S.log[RS.addDays(d, -1)];
    if (y && y.tasks) {
      var missed = y.tasks.filter(function (t) { return y.done.indexOf(t.id) < 0; }).length;
      if (missed) h += '<div class="note amber">เมื่อวานค้าง ' + missed + ' งาน แอปเกลี่ยไปวันที่เหลือให้แล้ว ไม่ต้องรีบอ่านชดเชยทีเดียว</div>';
    }

    var due = RS.dueMistakes(S, d);
    var total = plan.tasks.length + (due.length ? 1 : 0);
    var doneN = plan.done.length;
    var mins = plan.tasks.reduce(function (a, t) { return a + (plan.done.indexOf(t.id) < 0 ? t.mins : 0); }, 0) + due.length * 4;
    h += '<div class="between"><h2>งานวันนี้ ' + tipBtn('tasks') + '</h2><span class="sub">เสร็จ ' + doneN + '/' + total + (mins ? ' · เหลือ ~' + fmtMins(mins) : '') + '</span></div>' + tipBox('tasks');
    h += '<div class="bar" style="height:6px"><i style="width:' + (total ? Math.round(doneN / total * 100) : 0) + '%"></i></div>';

    if (!plan.tasks.length && !due.length) {
      h += '<div class="card empty">วันนี้ไม่มีงานอ่าน พักได้เลย<br>หรืออยากอ่านต่อ กด "อ่านเองวันนี้" ด้านล่าง</div>';
    }
    h += '<div class="list">';
    plan.tasks.forEach(function (t) {
      var c = course(t.courseId) || { code: '?' };
      var on = plan.done.indexOf(t.id) >= 0;
      var phase = t.clip ? 'ดูคลิป' : t.own ? 'อ่านเอง' : { read: 'รอบ 1 อ่าน + โจทย์', review: 'รอบ 2 ทวน', mock: 'รอบ 3 สอบจำลอง', eve: 'วันก่อนสอบ', recap: 'รอบ 3 ทวน' }[t.kind];
      var lvl = t.ch ? RS.chapterLevel(c, t.ch) : '';
      h += '<div class="task' + (on ? ' done' : '') + '"><button class="check' + (on ? ' on' : '') + '" data-act="task" data-id="' + esc(t.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'ยกเลิกติ๊ก' : 'ทำเสร็จแล้ว') + ': ' + esc(t.title) + '">' + (on ? icon('check', 18, '#fff') : '') + '</button>' +
        '<div class="grow"><div class="row" style="gap:6px;flex-wrap:wrap"><span class="code">' + esc(c.code) + '</span><span class="chip">' + phase + '</span>' + (lvl === 'key' ? '<span class="chip" style="background:var(--accent-bg);color:var(--accent)">บทออกบ่อย</span>' : '') + '</div><div class="t">' + esc(t.title) + '</div>' + (t.sub ? '<div class="sub" style="font-size:12px">' + esc(t.sub) + '</div>' : '') + '</div>' +
        '<span class="sub" style="font-size:12px;white-space:nowrap">' + fmtMins(t.mins) + '</span></div>';
    });
    if (due.length) {
      h += '<a class="task" href="#mistakes" style="text-decoration:none;color:inherit"><span class="check" style="border-color:var(--red-line);color:var(--red);font-weight:700">' + due.length + '</span>' +
        '<div class="grow"><div class="row" style="gap:6px"><span class="code" style="color:var(--red)">ข้อผิด</span><span class="chip">ถึงรอบทวน</span></div><div class="t">ทวนข้อผิด ' + due.length + ' ข้อ</div></div><span class="sub" style="font-size:12px">เปิด ›</span></a>';
    }
    h += '</div>';
    h += '<button class="btn ghost" data-act="own-open" style="align-self:stretch">' + icon('plus', 18) + 'อ่านเองวันนี้ (เลือกวิชา/บทเอง)</button>';

    var tipIdx = RS.diffDays('2026-01-01', d) % DAILY.length;
    if ((S.ui.tipHidden || '') !== d) {
      h += '<div class="note blue row" style="align-items:flex-start">' + icon('bulb', 18) + '<div class="grow"><b>ทริกวันนี้</b><br>' + esc(DAILY[(tipIdx + DAILY.length) % DAILY.length]) + '</div><button class="iconbtn" style="width:36px;height:36px;margin:-6px -8px 0 0;color:var(--accent)" data-act="hide-tip" aria-label="ซ่อนทริกวันนี้">' + icon('close', 16) + '</button></div>';
    }
    return h;
  }

  function fmtMins(m) { return m >= 60 ? (Math.round(m / 6) / 10).toString().replace(/\.0$/, '') + ' ชม.' : m + ' นาที'; }

  function setTaskDone(t, done) {
    var d = today();
    var plan = RS.dayPlan(S, d);
    var c = course(t.courseId);
    var i = plan.done.indexOf(t.id);
    if (done && i < 0) plan.done.push(t.id);
    if (!done && i >= 0) plan.done.splice(i, 1);
    if (!done && t.own) plan.tasks = plan.tasks.filter(function (x) { return x.id !== t.id; });
    if (c) {
      if (t.kind === 'read') c.read[t.ch - 1] = done;
      if (t.kind === 'review') c.reviewed[t.ch - 1] = done;
    }
    save(); render();
  }

  function onTask(id) {
    var plan = RS.dayPlan(S, today());
    var t = plan.tasks.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    var on = plan.done.indexOf(id) >= 0;
    if (on) {
      if (t.kind === 'mock') { toast('ลบคะแนนชุดนี้ได้ที่หน้าสอบจำลอง'); return; }
      setTaskDone(t, false); return;
    }
    if (t.kind === 'read' || t.kind === 'review') { confirmStudy(t, false); return; }
    if (t.kind === 'mock') { openScore(t.courseId, { set: t.set, part: t.part || 0 }, function () { setTaskDone(t, true); }); return; }
    setTaskDone(t, true);
  }

  // ---------- อ่านเองนอกแผน ----------
  function openOwnRead(cid, kind) {
    if (!S.courses.length) { toast('เพิ่มวิชาก่อน'); go('#course/new'); return; }
    var c = course(cid) || course(ui.ownCourse) || (RS.nextExam(S, today()) || S.courses[0]);
    if (ui.ownCourse !== c.id) ui.clipSel = [];
    ui.ownCourse = c.id;
    kind = kind || ui.ownKind || 'read';
    if (ui.ownKind !== kind) ui.clipSel = [];
    ui.ownKind = kind;
    var sel = ui.clipSel || (ui.clipSel = []);
    var html = '<div class="between"><h2 style="margin:0">อ่านเองวันนี้</h2><button class="iconbtn" data-act="m-close" aria-label="ปิด">' + icon('close') + '</button></div>' +
      '<label class="f">วิชา<select class="in" id="ownCourse">' + S.courses.map(function (x) { return '<option value="' + x.id + '"' + (x.id === c.id ? ' selected' : '') + '>' + esc(x.code) + (x.name ? ' ' + esc(x.name) : '') + '</option>'; }).join('') + '</select></label>' +
      '<div class="seg" role="group" aria-label="ทำอะไร">' + [['read', 'อ่าน + โจทย์'], ['review', 'ทวน'], ['clip', 'ดูคลิป']].map(function (x) {
        return '<button type="button" data-act="own-kind" data-id="' + x[0] + '" class="' + (kind === x[0] ? 'on' : '') + '" aria-pressed="' + (kind === x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="sub" style="font-size:12px">' + (kind === 'clip' ? 'คลิปนี้สอนบทไหนบ้าง (เลือกได้หลายบท)' : 'เลือกบท' + (kind === 'review' ? ' (ทวนได้เฉพาะบทที่อ่านแล้ว)' : '')) + '</div>' +
      '<div class="chgrid">' + c.read.map(function (r, i) {
        var ch = i + 1, rv = c.reviewed[i], lvl = RS.chapterLevel(c, ch);
        var dis = kind === 'review' && !r;
        var picked = kind === 'clip' && sel.indexOf(ch) >= 0;
        var st = rv ? 'ทวนแล้ว' : r ? 'อ่านแล้ว' : 'ยังไม่อ่าน';
        return '<button type="button" class="chbtn' + (r ? ' read' : '') + (rv ? ' rev' : '') + (lvl === 'key' ? ' key' : '') + (picked ? ' picked' : '') + '" data-act="own-ch" data-id="' + ch + '"' + (dis ? ' disabled' : '') + (kind === 'clip' ? ' aria-pressed="' + picked + '"' : '') + ' aria-label="บทที่ ' + ch + ' ' + st + (lvl === 'key' ? ' บทออกบ่อย' : '') + '"><b>' + ch + '</b><span>' + (picked ? 'เลือกแล้ว' : rv ? 'ทวนแล้ว' : r ? 'อ่านแล้ว' : lvl === 'key' ? 'ออกบ่อย' : '') + '</span></button>';
      }).join('') + '</div>' +
      '<div class="legend"><span><b style="background:var(--green-btn)"></b>อ่านแล้ว</span><span><b style="border:2px solid var(--accent);background:transparent"></b>บทออกบ่อย</span></div>' +
      (kind === 'clip' ?
        '<div class="note gray" style="font-size:12px">ดูให้ได้ผล: เปิด 1.25–1.5 เท่า · จดจุดที่อาจารย์เน้น · ดูจบแล้วปิดคลิป เขียนสรุปจากความจำ แล้วทำโจทย์ของเรื่องนั้นทันที</div>' +
        '<label class="f">จุดที่อาจารย์เน้น (ไม่ใส่ก็ได้)<textarea class="in" id="clipNote" placeholder="เช่น อาจารย์บอกว่าเรื่อง NPV ออกทุกปี ให้แม่นสูตร">' + esc(ui.clipNote || '') + '</textarea></label>' +
        '<button class="btn big" data-act="clip-done"' + (sel.length ? '' : ' disabled style="opacity:.5"') + '>ดูจบแล้ว' + (sel.length ? ' (บท ' + sel.slice().sort(function (a, b) { return a - b; }).join(', ') + ')' : '') + '</button>' : '');
    openModal(html, {
      'own-kind': function (el) { keepClipNote(); openOwnRead(ui.ownCourse, el.dataset.id); },
      'own-ch': function (el) {
        var ch = +el.dataset.id;
        if (kind === 'clip') {
          keepClipNote();
          var i = sel.indexOf(ch); if (i >= 0) sel.splice(i, 1); else sel.push(ch);
          openOwnRead(c.id, 'clip'); return;
        }
        var t = kind === 'read' ?
          { id: c.id + ':read:' + ch, courseId: c.id, kind: 'read', ch: ch, title: 'อ่านบทที่ ' + ch + ' + ทำโจทย์ท้ายบท', mins: 45, own: true } :
          { id: c.id + ':review:' + ch, courseId: c.id, kind: 'review', ch: ch, title: 'ทวนบทที่ ' + ch, mins: 20, own: true };
        if (kind === 'read' && c.read[ch - 1]) t.title = 'อ่านบทที่ ' + ch + ' อีกรอบ';
        confirmStudy(t, true);
      },
      'clip-done': function () { keepClipNote(); if (sel.length) confirmClip(c, sel.slice().sort(function (a, b) { return a - b; }), (ui.clipNote || '').trim()); }
    });
  }
  function keepClipNote() { var n = $('#clipNote'); if (n) ui.clipNote = n.value; }

  // ดูคลิปจบ: ถ้าเขียนสรุป + ทำโจทย์แล้ว นับว่าอ่านบทนั้นแล้ว ถ้าดูอย่างเดียว บันทึกว่าดูคลิป (นับวันที่อ่านติดกัน แต่ยังไม่นับว่าอ่านแล้ว)
  function confirmClip(c, chs, note) {
    var label = 'บท ' + chs.join(', ');
    function saveNote() {
      if (!note) return;
      c.notes = c.notes || [];
      c.notes.push({ date: today(), chs: chs, text: note });
    }
    function done(full) {
      var plan = RS.dayPlan(S, today());
      if (full) {
        chs.forEach(function (ch) {
          var id = c.id + ':read:' + ch;
          if (!plan.tasks.some(function (x) { return x.id === id; })) plan.tasks.push({ id: id, courseId: c.id, kind: 'read', ch: ch, title: 'ดูคลิป + ทำโจทย์บทที่ ' + ch, mins: 45, own: true, clip: true });
          if (plan.done.indexOf(id) < 0) plan.done.push(id);
          c.read[ch - 1] = true;
        });
      } else {
        var id2 = c.id + ':clip:' + Date.now().toString(36);
        plan.tasks.push({ id: id2, courseId: c.id, kind: 'clip', chs: chs, title: 'ดูคลิป ' + label, sub: 'ยังต้องเขียนสรุป + ทำโจทย์ (แอปยังจัดงานบทนี้ให้)', mins: 60, own: true, clip: true });
        plan.done.push(id2);
      }
      saveNote();
      ui.clipSel = []; ui.clipNote = '';
      save(); closeModal(); render();
      toast(full ? 'นับว่าอ่าน ' + label + ' แล้ว แอปจะปรับแผนให้' : 'บันทึกว่าดูคลิปแล้ว อย่าลืมทำโจทย์ของ ' + label);
    }
    openModal('<h2 style="margin:0">ดูคลิป ' + esc(c.code) + ' ' + esc(label) + ' จบแล้ว</h2>' +
      '<p style="margin:0;line-height:1.6">ปิดคลิปแล้ว<b>เขียนสรุปจากความจำ และทำโจทย์ของเรื่องนี้</b>แล้วหรือยัง? ถ้าทำแล้ว แอปจะนับว่าบทนี้อ่านแล้ว</p>' +
      '<button class="btn big" data-act="c-full">ทำครบแล้ว นับว่าอ่านแล้ว</button>' +
      '<button class="btn big ghost" data-act="c-watch">ดูอย่างเดียว ยังไม่ได้ทำโจทย์</button>' +
      '<button class="btn big plain" data-act="m-close">ยกเลิก</button>', {
      'c-full': function () { done(true); },
      'c-watch': function () { done(false); }
    });
  }
  // ถามเรื่องเขียนสรุปจากความจำก่อนนับว่าเสร็จ (ใช้ทั้งงานในแผนและงานที่อ่านเอง)
  function confirmStudy(t, isOwn) {
    var what = t.kind === 'read' ? 'บทที่ ' + t.ch + ' และทำโจทย์ท้ายบทแล้ว' : 'บทที่ ' + t.ch + ' โดยไม่เปิดหนังสือแล้ว';
    function finish(thenMist) {
      closeModal();
      if (isOwn) {
        var plan = RS.dayPlan(S, today());
        if (!plan.tasks.some(function (x) { return x.id === t.id; })) plan.tasks.push(t);
      }
      setTaskDone(t, true);
      if (thenMist) openMistakeForm(t.courseId, t.ch); else toast(isOwn ? 'บันทึกแล้ว แอปจะเกลี่ยแผนวันหลังให้เอง' : 'เก่งมาก ติ๊กให้แล้ว');
    }
    openModal('<h2 style="margin:0">ก่อนนับว่าเสร็จ</h2><p style="margin:0;line-height:1.6">ปิดหนังสือแล้ว<b>เขียนสรุป' + esc(what) + '</b>ใช่ไหม? ส่วนที่เขียนไม่ออก คือส่วนที่ต้องกลับไปอ่านอีกรอบ</p>' +
      (t.kind === 'read' ? '<p class="sub" style="margin:0">ทำโจทย์ท้ายบทผิดข้อไหน จดลงสมุดข้อผิดด้วย แอปจะเด้งกลับมาให้ทวน</p>' : '') +
      '<button class="btn big" data-act="m-yes">เขียนแล้ว นับว่าเสร็จ</button>' +
      (t.kind === 'read' ? '<button class="btn big ghost" data-act="m-yes-mist">เสร็จแล้ว และจะจดข้อผิด</button>' : '') +
      '<button class="btn big plain" data-act="m-close">ยัง ไปเขียนก่อน</button>', {
      'm-yes': function () { finish(false); },
      'm-yes-mist': function () { finish(true); }
    });
  }

  // ---------- หน้า: รายการบท ----------
  function viewChapters(id) {
    var c = course(id);
    if (!c) return '<div class="card empty">ไม่พบวิชานี้</div>';
    var h = '<div class="row"><a class="iconbtn" href="#plan" aria-label="ย้อนกลับ" style="margin-left:-12px">' + icon('back') + '</a><div class="grow"><h1 style="margin:0">รายการบท ' + esc(c.code) + '</h1><div class="sub">อ่านแล้ว ' + count(c.read) + '/' + c.chapters + ' · ทวนแล้ว ' + count(c.reviewed) + '/' + c.chapters + '</div></div></div>' +
      '<div class="note gray">ติ๊กบทที่อ่านไปแล้วเองได้ เช่น บทที่อ่านก่อนมีแอป แอปจะตัดบทนั้นออกจากแผนแล้วเกลี่ยงานที่เหลือใหม่ ถ้าอ่านวันนี้ ใช้ปุ่ม "อ่านเองวันนี้" ในหน้าวันนี้จะนับรวมในงานวันนี้ด้วย</div>' +
      '<div class="card" style="padding:4px 12px">';
    var order = RS.chapterOrder(c, S.mistakes);
    for (var i = 0; i < c.chapters; i++) {
      var ch = i + 1, lvl = RS.chapterLevel(c, ch), r = !!c.read[i], rv = !!c.reviewed[i];
      h += '<div class="between" style="min-height:56px;border-bottom:1px solid var(--line-soft);gap:8px"><div class="grow"><b>บทที่ ' + ch + '</b> ' +
        (lvl === 'key' ? '<span class="chip" style="background:var(--accent-bg);color:var(--accent)">ออกบ่อย</span>' : lvl === 'low' ? '<span class="chip">ออกน้อย</span>' : '') +
        '<div class="sub" style="font-size:11px">ลำดับในแผน: ' + (order.indexOf(ch) + 1) + '</div></div>' +
        '<button class="btn sm ' + (r ? 'green' : 'plain') + '" data-act="ch-read" data-id="' + ch + '" aria-pressed="' + r + '">' + (r ? icon('check', 14, '#fff') + 'อ่านแล้ว' : 'อ่านแล้ว?') + '</button>' +
        '<button class="btn sm ' + (rv ? 'green' : 'plain') + '" data-act="ch-rev" data-id="' + ch + '" aria-pressed="' + rv + '"' + (r ? '' : ' disabled style="opacity:.4"') + '>' + (rv ? icon('check', 14, '#fff') + 'ทวนแล้ว' : 'ทวนแล้ว?') + '</button></div>';
    }
    h += '</div>';
    var notes = (c.notes || []).slice().reverse();
    h += '<h2>จุดที่อาจารย์เน้น (' + notes.length + ')</h2>';
    if (!notes.length) h += '<div class="card empty" style="padding:16px">ยังไม่มี จดได้ตอนกด "อ่านเองวันนี้ → ดูคลิป"</div>';
    else h += '<div class="card" style="padding:4px 14px">' + notes.map(function (n, i) {
      return '<div class="between" style="min-height:48px;border-bottom:1px solid var(--line-soft);align-items:flex-start;padding:8px 0;gap:8px"><div class="grow"><span class="code">บท ' + n.chs.join(', ') + '</span> <span class="sub" style="font-size:11px">' + RS.thDate(n.date) + '</span><div style="font-size:14px;line-height:1.5;white-space:pre-line">' + esc(n.text) + '</div></div><button class="iconbtn" data-act="note-del" data-id="' + (notes.length - 1 - i) + '" aria-label="ลบโน้ตนี้">' + icon('close', 16) + '</button></div>';
    }).join('') + '</div>';
    return h;
  }

  // ---------- หน้า: แผน ----------
  function viewPlan() {
    var d = today();
    var h = '<div class="between"><div><div class="sub">' + S.courses.length + ' วิชา · ' + S.courses.reduce(function (a, c) { return a + (+c.credits || 0); }, 0) + ' หน่วยกิต</div><h1>แผนอ่าน</h1></div><a class="btn" href="#course/new">' + icon('plus', 18) + 'เพิ่มวิชา</a></div>';
    if (!S.courses.length) return h + '<div class="card empty">ยังไม่มีวิชา กด "เพิ่มวิชา" เพื่อเริ่ม</div>';

    var pv = RS.preview(S, d, 7);
    var max = Math.max.apply(null, pv.map(function (p) { return Math.max(p.mins, p.budget); }).concat([60]));
    var fz = RS.feasibility(S, d);
    if (fz) {
      var ratio = fz.need / Math.max(1, fz.have);
      h += '<div class="note ' + (ratio > 0.9 ? 'red' : ratio > 0.7 ? 'amber' : 'green') + '">' +
        (ratio > 0.9 ? '<b>เวลาอาจไม่พอ</b> ต้องใช้ราว ' + fz.need + ' ชม. แต่เวลาอ่านที่ตั้งไว้มี ' + fz.have + ' ชม. ลองเพิ่มเวลาอ่านในหน้าตั้งค่า หรือใส่แผนที่ข้อสอบแล้วเน้นเฉพาะบทหลัก'
          : 'ต้องใช้ราว <b>' + fz.need + ' ชม.</b> จากเวลาอ่านที่มี ' + fz.have + ' ชม. ก่อนสอบ' + (ratio > 0.7 ? ' ค่อนข้างตึง อย่าทิ้งหลายวันติดกัน' : ' มีเวลาเผื่อพอ')) + '</div>';
    }
    h += '<div class="card"><div class="between" style="margin-bottom:8px"><span class="sub" style="font-size:12px">7 วันข้างหน้า (นาทีต่อวัน ถ้าทำตามแผน)</span>' + tipBtn('week') + '</div>' + tipBox('week') +
      '<div class="week" style="margin-top:6px">' + pv.map(function (p, i) {
        return '<div class="' + (i === 0 ? 'today' : '') + '" title="เวลาที่ตั้งไว้ ' + p.budget + ' นาที"><span>' + p.mins + '</span><i style="height:' + Math.round(p.mins / max * 56) + 'px"></i><span>' + RS.thDate(p.day).split(' ').slice(0, 2).join(' ') + '</span></div>';
      }).join('') + '</div></div>';

    RS.closeExams(S).forEach(function (x) {
      h += '<div class="note red row" style="align-items:flex-start">' + icon('warn', 18) + '<span>' + esc(x[0].code) + ' กับ ' + esc(x[1].code) + ' สอบห่างกัน ' + x[2] + ' วัน ควรเริ่มอ่าน ' + esc(x[1].code) + ' ให้เร็วกว่าปกติ (ตั้งวันเริ่มอ่านให้เร็วขึ้นในหน้าแก้ไขวิชา)</span></div>';
    });

    h += '<div class="between"><h2>รายวิชา ' + tipBtn('phases') + '</h2></div>' + tipBox('phases');
    var list = S.courses.slice().sort(function (a, b) { return a.examDate < b.examDate ? -1 : 1; });
    list.forEach(function (c) {
      var dn = RS.diffDays(d, c.examDate);
      var ph = RS.phases(c);
      var p = RS.phaseOf(c, d);
      var readF = frac(c.read), revF = frac(c.reviewed), mockF = c.sets ? Math.min(1, c.mocks.length / c.sets) : 0;
      var sc = RS.lastScore(c);
      var nowTxt = p === 1 ? 'ตอนนี้: อ่าน + โจทย์ (' + count(c.read) + '/' + c.chapters + ' บท)' :
        p === 2 ? 'ตอนนี้: รอบ 2 ทวน (' + count(c.reviewed) + '/' + c.chapters + ' บท)' :
        p === 3 ? 'ตอนนี้: สอบจำลอง ' + c.mocks.length + '/' + c.sets + ' ชุด' + (sc != null ? ' · ล่าสุด ' + sc + '%' : '') :
        p === 'eve' ? 'พรุ่งนี้สอบ — ทวนเบา ๆ' : p === 'exam' ? 'วันนี้สอบ สู้ ๆ' : p === 'done' ? 'สอบไปแล้ว' : 'ยังไม่ถึงวันเริ่มอ่าน (' + RS.thDate(c.start) + ')';
      var w = ph.days || [4, 2, 4];
      h += '<div class="card" style="display:flex;flex-direction:column;gap:8px"><div class="between" style="align-items:flex-start"><div><div style="font-size:14px;font-weight:700;color:var(--accent)">' + esc(c.code) + '</div><div class="sub" style="color:var(--ink2)">' + esc(c.name || '') + '</div></div>' +
        '<div style="text-align:right"><div style="font-size:17px;font-weight:700;line-height:1.1">' + (dn > 0 ? 'D-' + dn : dn === 0 ? 'วันนี้' : 'จบแล้ว') + '</div><div class="sub" style="font-size:12px">' + RS.thDate(c.examDate) + '</div></div></div>' +
        '<div class="segs">' + seg(w[0] || 1, 'var(--accent)', readF) + seg(w[1] || 0.5, 'var(--amber)', revF) + seg(w[2] || 1, 'var(--green)', mockF) + '</div>' +
        '<div class="between sub" style="font-size:12px"><span>' + nowTxt + '</span><span>' + (c.map ? 'มีแผนที่ข้อสอบ' : 'ยังไม่มีแผนที่ข้อสอบ') + '</span></div>' +
        '<div class="row" style="flex-wrap:wrap"><a class="btn sm ghost" href="#chapters/' + c.id + '">รายการบท</a><a class="btn sm ghost" href="#map/' + c.id + '">แผนที่ข้อสอบ</a><a class="btn sm plain" href="#course/' + c.id + '">แก้ไขวิชา</a></div></div>';
    });
    h += '<div class="legend"><span><b style="background:var(--accent)"></b>อ่าน + โจทย์ท้ายบท</span><span><b style="background:var(--amber)"></b>ทวน</span><span><b style="background:var(--green)"></b>สอบจำลอง</span></div>';
    return h;
  }
  function count(a) { return a.filter(Boolean).length; }
  function frac(a) { return a.length ? count(a) / a.length : 0; }
  function seg(w, color, f) {
    var pct = Math.round(f * 100);
    return '<i style="flex:' + w + ' 1 0;background:linear-gradient(90deg,' + color + ' ' + pct + '%,var(--track) ' + pct + '%)"></i>';
  }

  // ---------- หน้า: เพิ่ม/แก้ไขวิชา ----------
  function viewCourse(id) {
    var isNew = id === 'new';
    var c = isNew ? { code: '', name: '', credits: 3, examDate: RS.addDays(today(), 14), examTime: '09:30', chapters: 10, pages: 250, sets: 5, difficulty: 'mid', start: today(), examMinutes: 150, format: 'mcq', mcqQ: 80, essayQ: 5, fullScore: 100 } : course(id);
    if (!c) return '<div class="card empty">ไม่พบวิชานี้</div>';
    if (ui.diffFor !== id) { ui.diff = c.difficulty; ui.fmt = c.format || 'mcq'; }
    ui.diffFor = id;
    function f(label, name, val, type, extra) {
      return '<label class="f">' + label + '<input class="in" name="' + name + '" type="' + (type || 'text') + '" value="' + esc(val) + '" ' + (extra || '') + '></label>';
    }
    var h = '<div class="row"><a class="iconbtn" href="#plan" aria-label="ย้อนกลับ" style="margin-left:-12px">' + icon('back') + '</a><h1 style="margin:0">' + (isNew ? 'เพิ่มวิชาที่จะสอบ' : 'แก้ไข ' + esc(c.code)) + '</h1></div>' +
      '<form id="courseForm" style="display:flex;flex-direction:column;gap:12px" autocomplete="off">' +
      '<div class="grid2">' + f('รหัสวิชา', 'code', c.code, 'text', 'required placeholder="ACC1101" style="text-transform:uppercase"') + f('หน่วยกิต', 'credits', c.credits, 'number', 'min="0" max="12" inputmode="numeric"') + '</div>' +
      f('ชื่อวิชา', 'name', c.name, 'text', 'placeholder="ชื่อวิชา (ไม่ใส่ก็ได้)"') +
      '<div class="grid2">' + f('วันสอบ (ตามตารางสอบ)', 'examDate', c.examDate, 'date', 'required') + f('เวลาสอบ', 'examTime', c.examTime, 'time') + '</div>' +
      '<div class="grid3">' + f('จำนวนบท', 'chapters', c.chapters, 'number', 'required min="1" max="40" inputmode="numeric"') + f('จำนวนหน้า', 'pages', c.pages, 'number', 'min="1" inputmode="numeric"') + f('ข้อสอบเก่า (ชุด)', 'sets', c.sets, 'number', 'min="0" max="30" inputmode="numeric"') + '</div>' +
      '<div class="grid2">' + f('เริ่มอ่านวันที่', 'start', c.start, 'date', 'required') +
      f('เวลาทำข้อสอบ (นาที)', 'examMinutes', c.examMinutes || 150, 'number', 'min="10" max="300" inputmode="numeric"') + '</div>' +
      '<div><div class="between" style="margin-bottom:6px"><span style="font-size:13px;font-weight:500;color:var(--ink2)">รูปแบบข้อสอบ</span>' + tipBtn('format') + '</div>' + tipBox('format') +
      '<div class="seg" role="group" aria-label="รูปแบบข้อสอบ">' + [['mcq', 'ปรนัย'], ['essay', 'อัตนัย'], ['mixed', 'ผสม']].map(function (x) {
        return '<button type="button" class="' + (ui.fmt === x[0] ? 'on' : '') + '" data-act="fmt" data-id="' + x[0] + '" aria-pressed="' + (ui.fmt === x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="grid3" style="margin-top:10px">' +
      '<div data-fmt="mcq mixed">' + f('ปรนัย (ข้อ)', 'mcqQ', c.mcqQ || 80, 'number', 'min="1" max="300" inputmode="numeric"') + '</div>' +
      '<div data-fmt="essay mixed">' + f('อัตนัย (ข้อ)', 'essayQ', c.essayQ || 5, 'number', 'min="1" max="30" inputmode="numeric"') + '</div>' +
      '<div data-fmt="essay mixed">' + f('คะแนนเต็ม', 'fullScore', c.fullScore || 100, 'number', 'min="1" max="500" inputmode="numeric"') + '</div>' +
      '</div></div>' +
      '<div><div class="between" style="margin-bottom:6px"><span style="font-size:13px;font-weight:500;color:var(--ink2)">วิชานี้ยากแค่ไหนสำหรับเรา</span>' + tipBtn('difficulty') + '</div>' + tipBox('difficulty') +
      '<div class="seg" role="group" aria-label="ความยาก">' + [['easy', 'ง่าย'], ['mid', 'ปานกลาง'], ['hard', 'ยาก']].map(function (x) {
        return '<button type="button" class="' + (ui.diff === x[0] ? 'on' : '') + '" data-act="diff" data-id="' + x[0] + '" aria-pressed="' + (ui.diff === x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div></div>' +
      '<div id="planPreview"></div>' +
      '<button class="btn big" type="submit">' + (isNew ? 'ถัดไป: แผนที่ข้อสอบ' : 'บันทึก') + '</button>' +
      (isNew ? '' : '<button class="btn big plain" type="button" data-act="course-del" data-id="' + c.id + '" style="color:var(--red)">ลบวิชานี้</button>') +
      '</form>';
    return h;
  }
  function readCourseForm() {
    var fm = $('#courseForm'); if (!fm) return null;
    var g = function (n) { return fm.elements[n].value.trim(); };
    return {
      code: g('code').toUpperCase(), name: g('name'), credits: +g('credits') || 0, examDate: g('examDate'), examTime: g('examTime'),
      chapters: Math.max(1, Math.min(40, +g('chapters') || 1)), pages: +g('pages') || 0, sets: Math.max(0, +g('sets') || 0),
      start: g('start') || today(), examMinutes: +g('examMinutes') || 150, difficulty: ui.diff || 'mid',
      format: ui.fmt || 'mcq', mcqQ: +g('mcqQ') || 80, essayQ: +g('essayQ') || 5, fullScore: +g('fullScore') || 100
    };
  }
  function updatePreview() {
    document.querySelectorAll('[data-fmt]').forEach(function (d) { d.style.display = d.dataset.fmt.split(' ').indexOf(ui.fmt || 'mcq') >= 0 ? '' : 'none'; });
    var el = $('#planPreview'); if (!el) return;
    var v = readCourseForm();
    if (!v || !v.examDate) { el.innerHTML = ''; return; }
    var c = { start: v.start, examDate: v.examDate, difficulty: v.difficulty };
    var ph = RS.phases(c);
    if (ph.total < 1) { el.innerHTML = '<div class="note red">วันสอบต้องอยู่หลังวันเริ่มอ่าน</div>'; return; }
    var txt = 'เหลือ ' + ph.total + ' วัน\nรอบ 1 อ่าน + โจทย์ท้ายบท ' + ph.days[0] + ' วัน (' + v.chapters + ' บท)' + (v.format === 'mcq' ? '\nรอบ 2 ทวนโดยเขียนสรุป ' : '\nรอบ 2 ทวนโดยเขียนตอบจากความจำ ') + ph.days[1] + ' วัน\nรอบ 3 ข้อสอบเก่า + สอบจำลอง ' + ph.days[2] + ' วัน' + (ph.hasEve ? '\nวันก่อนสอบ: ทวนเบา ๆ' : '');
    var warn = '<div class="sub" style="font-size:12px;margin-top:6px">แอปจะใส่งานวิชานี้ลงในเวลาอ่านต่อวันที่ตั้งไว้ (วันทำงาน ' + S.settings.weekdayMins + ' นาที · เสาร์-อาทิตย์ ' + S.settings.weekendMins + ' นาที) สลับกับวิชาอื่นให้เอง</div>';
    el.innerHTML = '<div class="note blue"><b>แอปจะวางแผนให้แบบนี้</b><div class="segs" style="margin:8px 0">' +
      '<i style="flex:' + ph.days[0] + ' 1 0;background:var(--accent)"></i><i style="flex:' + (ph.days[1] || 0.01) + ' 1 0;background:var(--amber)"></i><i style="flex:' + (ph.days[2] || 0.01) + ' 1 0;background:var(--green)"></i></div>' +
      '<div style="white-space:pre-line;color:var(--ink)">' + esc(txt) + '</div></div>' + warn;
  }
  function saveCourse(id) {
    var v = readCourseForm();
    if (!v.code) { toast('ใส่รหัสวิชาก่อน'); return; }
    if (!v.examDate || RS.diffDays(v.start, v.examDate) < 1) { toast('วันสอบต้องอยู่หลังวันเริ่มอ่าน'); return; }
    var c;
    if (id === 'new') {
      c = Object.assign({ id: uid(), map: null, read: [], reviewed: [], mocks: [] }, v);
      S.courses.push(c);
    } else {
      c = course(id); Object.assign(c, v);
    }
    resize(c);
    save();
    if (id === 'new') { toast('เพิ่ม ' + c.code + ' แล้ว'); go('#map/' + c.id); } else { toast('บันทึกแล้ว'); go('#plan'); }
  }
  function resize(c) {
    function fit(a, fill) { a = a || []; a = a.slice(0, c.chapters); while (a.length < c.chapters) a.push(fill); return a; }
    c.read = fit(c.read, false); c.reviewed = fit(c.reviewed, false);
    if (c.map) c.map = fit(c.map, 0);
  }

  // ---------- หน้า: แผนที่ข้อสอบ ----------
  function viewMap(id) {
    var c = course(id);
    if (!c) return '<div class="card empty">ไม่พบวิชานี้</div>';
    var h = '<div class="row"><a class="iconbtn" href="#plan" aria-label="ย้อนกลับ" style="margin-left:-12px">' + icon('back') + '</a><div class="grow"><h1 style="margin:0">แผนที่ข้อสอบ ' + esc(c.code) + '</h1><div class="sub">บทไหนออกเยอะ อ่านให้แม่นก่อน</div></div>' + tipBtn('map') + '</div>' + tipBox('map');

    if (!c.map) {
      h += '<div class="card" style="display:flex;flex-direction:column;gap:10px"><b>เลือกวิธีทำแผนที่ข้อสอบ</b>' +
        '<button class="btn big ghost" data-act="map-start" data-id="' + c.id + '" style="justify-content:flex-start;height:auto;padding:12px 14px;text-align:left;flex-direction:column;align-items:flex-start;gap:2px"><span>นับเอง</span><span class="sub" style="font-weight:400">เปิดข้อสอบเก่า นับว่าแต่ละบทออกกี่ข้อ (ดูหัวข้อในสารบัญช่วยจับคู่)</span></button>' +
        '<button class="btn big ghost" data-act="map-ai" data-id="' + c.id + '" style="justify-content:flex-start;height:auto;padding:12px 14px;text-align:left;flex-direction:column;align-items:flex-start;gap:2px"><span>ให้ AI ช่วยนับ</span><span class="sub" style="font-weight:400">ส่งรูปสารบัญกับข้อสอบเก่าให้ Claude แล้ววางตัวเลขที่ได้กลับมา</span></button>' +
        '<button class="btn big plain" data-act="map-skip" style="justify-content:flex-start;height:auto;padding:12px 14px;text-align:left;flex-direction:column;align-items:flex-start;gap:2px"><span>ยังไม่รู้ ข้ามไปก่อน</span><span class="sub" style="font-weight:400">อ่านตามลำดับบท แล้วแอปดันบทที่ผิดบ่อยขึ้นมาเอง (แนะนำถ้าไม่เคยเรียน)</span></button></div>';
      if (ui.aiOpen) h += aiBox(c);
      return h;
    }

    var total = c.map.reduce(function (a, b) { return a + b; }, 0);
    var max = Math.max.apply(null, c.map.concat([1]));
    var key = [], keySum = 0;
    c.map.forEach(function (n, i) { if (total && n / total >= 0.10) { key.push(i + 1); keySum += n; } });
    h += '<div class="hero" style="padding:12px 16px;font-size:14px;line-height:1.6">' + (total ? (key.length ? key.length + ' บทหลัก (บท ' + key.join(', ') + ') = ' + Math.round(keySum / total * 100) + '% ของข้อสอบ แอปจะให้อ่านบทเหล่านี้ก่อน' : 'ยังไม่มีบทไหนเกิน 10% ของข้อสอบ อ่านตามลำดับได้เลย') : (RS.fmt(c) === 'mcq' ? 'กด + ใส่จำนวนข้อที่แต่ละบทออก รวมทุกชุดที่มี' : 'อัตนัยให้นับเป็นคะแนน: ข้อที่ออกจากบทนี้ได้กี่คะแนน รวมทุกชุด (ข้อที่ถามหลายบท แบ่งคะแนนตามส่วน)')) + '</div>' +
      '<div class="legend"><span><b style="background:var(--accent)"></b>ต้องแม่น (≥10%)</span><span><b style="background:var(--mid)"></b>อ่านให้เข้าใจ</span><span><b style="background:var(--low)"></b>อ่านผ่าน ๆ (&lt;6%)</span><span class="sub">รวม ' + total + ' ข้อ</span></div>' +
      '<div class="card" style="padding:6px 12px">';
    c.map.forEach(function (n, i) {
      var lvl = RS.chapterLevel(c, i + 1);
      var col = lvl === 'key' ? 'var(--accent)' : lvl === 'mid' ? 'var(--mid)' : 'var(--low)';
      h += '<div class="maprow"><span class="lbl">บท ' + (i + 1) + '</span><div class="grow" style="height:10px;background:var(--track);border-radius:999px"><div style="height:10px;border-radius:999px;background:' + col + ';width:' + Math.round(n / max * 100) + '%"></div></div><span class="n">' + n + '</span>' +
        '<button class="step" data-act="map-dec" data-id="' + i + '" aria-label="ลดจำนวนข้อบท ' + (i + 1) + '">−</button><button class="step" data-act="map-inc" data-id="' + i + '" aria-label="เพิ่มจำนวนข้อบท ' + (i + 1) + '">+</button></div>';
    });
    h += '</div><button class="btn sm plain" data-act="map-ai" data-id="' + c.id + '" style="align-self:flex-start">วางตัวเลขจาก AI</button>' + (ui.aiOpen ? aiBox(c) : '') +
      '<a class="btn big" href="#today" data-act="map-done">สร้างแผนอ่านตามลำดับนี้</a>' +
      '<button class="btn sm plain" data-act="map-clear" style="align-self:center;color:var(--red)">ลบแผนที่ข้อสอบ (กลับไปอ่านตามลำดับบท)</button>';
    return h;
  }
  function aiPrompt(c) {
    return 'นี่คือสารบัญวิชา ' + c.code + (c.name ? ' ' + c.name : '') + ' (มี ' + c.chapters + ' บท) และข้อสอบเก่า ' + (c.sets || '') + ' ชุด ' +
      'ช่วยจับคู่ข้อสอบแต่ละข้อว่ามาจากบทไหน แล้วนับรวมทุกชุดว่าแต่ละบทออกกี่ข้อ ' +
      'ตอบบรรทัดสุดท้ายเป็นตัวเลขคั่นด้วยจุลภาค เรียงจากบทที่ 1 ถึงบทที่ ' + c.chapters + ' เท่านั้น เช่น 6,14,8,...';
  }
  function aiBox(c) {
    return '<div class="card" style="display:flex;flex-direction:column;gap:10px"><b>ให้ AI ช่วยนับ</b>' +
      '<ol style="margin:0;padding-left:20px;font-size:14px;line-height:1.7"><li>เปิด Claude ถ่ายรูปสารบัญ + ข้อสอบเก่าทุกชุดแนบไป</li><li>คัดลอกข้อความด้านล่างส่งไปด้วย</li><li>นำตัวเลขบรรทัดสุดท้ายมาวางในช่อง แล้วกดใช้ตัวเลขนี้</li></ol>' +
      '<textarea class="in" id="aiPrompt" readonly style="font-size:13px">' + esc(aiPrompt(c)) + '</textarea>' +
      '<button class="btn sm ghost" data-act="ai-copy" style="align-self:flex-start">คัดลอกข้อความ</button>' +
      '<label class="f">วางตัวเลขที่ได้ (' + c.chapters + ' ตัว)<input class="in" id="aiNums" placeholder="6,14,8,12,..." inputmode="numeric"></label>' +
      '<button class="btn" data-act="ai-apply" data-id="' + c.id + '">ใช้ตัวเลขนี้</button></div>';
  }

  // ---------- หน้า: สมุดข้อผิด ----------
  function viewMistakes() {
    var d = today();
    var all = S.mistakes;
    var open = all.filter(function (m) { return !m.cleared; });
    var due = RS.dueMistakes(S, d);
    var cleared = all.length - open.length;
    var h = practiceTabs('mistakes') + '<div class="between"><div><div class="sub">ทวนซ้ำหลัง 1 · 3 · 7 วัน</div><h1>สมุดข้อผิด</h1></div><button class="btn red" data-act="mist-add">' + icon('plus', 18) + 'จดข้อผิด</button></div>';
    h += '<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="stats"><div><b style="color:var(--red)">' + due.length + '</b><span class="sub" style="font-size:12px">ทวนวันนี้</span></div><div><b>' + open.length + '</b><span class="sub" style="font-size:12px">ยังค้าง</span></div><div><b style="color:var(--green)">' + cleared + '</b><span class="sub" style="font-size:12px">ปลดแล้ว</span></div></div>';
    if (all.length) {
      var counts = REASONS.map(function (r) { return all.filter(function (m) { return m.reason === r.id; }).length; });
      var top = counts.indexOf(Math.max.apply(null, counts));
      h += '<div class="between"><span style="font-size:12px;font-weight:600;color:var(--ink2)">ผิดเพราะอะไรบ่อยสุด</span>' + tipBtn('reasons') + '</div>' + tipBox('reasons') +
        '<div class="segs" style="height:10px">' + REASONS.map(function (r, i) { return counts[i] ? '<i style="flex:' + counts[i] + ' 1 0;height:10px;background:' + r.color + '"></i>' : ''; }).join('') + '</div>' +
        '<div class="legend">' + REASONS.map(function (r, i) { return '<span><b style="background:' + r.color + '"></b>' + r.label + ' ' + counts[i] + '</span>'; }).join('') + '</div>' +
        '<div class="sub" style="font-size:12px">' + adviceFor(REASONS[top].id) + '</div>';
    }
    h += '</div>';

    h += '<div class="between"><h2>ถึงรอบทวนวันนี้ ' + tipBtn('stages') + '</h2></div>' + tipBox('stages');
    if (!due.length) h += '<div class="card empty">' + (open.length ? 'วันนี้ไม่มีข้อที่ถึงรอบ ข้อถัดไปถึงรอบ ' + RS.thDate(open.map(function (m) { return m.due; }).sort()[0]) : 'ยังไม่มีข้อผิด ทำโจทย์แล้วผิดข้อไหน กด "จดข้อผิด"') + '</div>';
    h += '<div class="list">' + due.map(mistakeCard).join('') + '</div>';

    var later = open.filter(function (m) { return m.due > d; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    if (later.length) {
      h += '<h2>รอถึงรอบ (' + later.length + ')</h2><div class="card" style="padding:4px 14px">' + later.map(function (m) {
        var c = course(m.courseId) || { code: '?' };
        return '<div class="between" style="min-height:48px;border-bottom:1px solid var(--line-soft);gap:10px"><div class="grow"><span class="code">' + esc(c.code) + ' · บท ' + m.chapter + '</span><div style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(m.text) + '</div></div><span class="sub" style="font-size:12px;white-space:nowrap">' + RS.thDate(m.due) + '</span><button class="iconbtn" data-act="mist-del" data-id="' + m.id + '" aria-label="ลบข้อนี้">' + icon('close', 16) + '</button></div>';
      }).join('') + '</div>';
    }
    return h;
  }
  function adviceFor(r) {
    return { miss: 'ส่วนใหญ่ตอบไม่ครบประเด็น → ทำโครงคำตอบของแต่ละแบบโจทย์ แล้วไล่เช็กให้ครบทุกหัวข้อก่อนส่ง', steps: 'ส่วนใหญ่ไม่แสดงวิธีทำ → เขียนสูตร แทนค่า และคำนวณให้เห็นทุกขั้น อัตนัยให้คะแนนตามขั้นตอนด้วย', time: 'ส่วนใหญ่เขียนไม่ทัน → แบ่งเวลาต่อข้อ เกินเวลาให้ข้ามไปก่อน แล้วฝึกสอบจำลองแบบจับเวลาให้มากขึ้น', know: 'ส่วนใหญ่ผิดเพราะไม่รู้เนื้อหา → กลับไปอ่านบทนั้นอีกรอบก่อนทำโจทย์ต่อ', mix: 'ส่วนใหญ่ผิดเพราะจำสลับ → ทำตารางเปรียบเทียบสิ่งที่ชอบสลับกันไว้ทวน', read: 'ส่วนใหญ่ผิดเพราะอ่านโจทย์พลาด → วงคำว่า "ไม่/ยกเว้น/ทุกข้อ" ก่อนตอบ', calc: 'ส่วนใหญ่ผิดเพราะคำนวณ → ฝึกโจทย์คำนวณเพิ่ม และทวนสูตรก่อนสอบ' }[r];
  }
  function mistakeCard(m) {
    var c = course(m.courseId) || { code: '?' };
    var r = reason(m.reason);
    return '<div class="card" style="display:flex;flex-direction:column;gap:8px"><div class="between"><span class="code">' + esc(c.code) + ' · บท ' + m.chapter + '</span><span class="reason" style="background:' + r.color + '">' + r.label + '</span></div>' +
      '<div style="font-size:14px;line-height:1.55;white-space:pre-line">' + esc(m.text) + '</div>' +
      '<div class="dots"><span class="' + (m.stage >= 1 ? 'on' : '') + '">1 วัน</span><span class="' + (m.stage >= 2 ? 'on' : '') + '">3 วัน</span><span class="' + (m.stage >= 3 ? 'on' : '') + '">7 วัน</span></div>' +
      '<div class="sub" style="font-size:12px">ลองทำข้อนี้ใหม่โดยไม่ดูเฉลย แล้วตอบตามจริง</div>' +
      '<div class="row"><button class="btn green grow" data-act="mist-right" data-id="' + m.id + '">ทำถูกแล้ว</button><button class="btn ghost grow" data-act="mist-wrong" data-id="' + m.id + '" style="color:var(--red);border-color:var(--red-line)">ยังผิดอยู่</button></div></div>';
  }
  function openMistakeForm(courseId, ch) {
    if (!S.courses.length) { toast('เพิ่มวิชาก่อน'); go('#course/new'); return; }
    var cid = courseId || (ui.mockCourse || S.courses[0].id);
    var html = '<div class="between"><h2 style="margin:0">จดข้อผิด</h2><button class="iconbtn" data-act="m-close" aria-label="ปิด">' + icon('close') + '</button></div>' +
      '<div class="grid2"><label class="f">วิชา<select class="in" id="mCourse">' + S.courses.map(function (c) { return '<option value="' + c.id + '"' + (c.id === cid ? ' selected' : '') + '>' + esc(c.code) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f">บทที่<input class="in" id="mCh" type="number" min="1" inputmode="numeric" value="' + (ch || 1) + '"></label></div>' +
      '<label class="f">ผิดเรื่องอะไร (เขียนสั้น ๆ ด้วยคำของตัวเอง)<textarea class="in" id="mText" placeholder="เช่น จำสลับค่าเสื่อมราคา (เดบิต) กับค่าเสื่อมราคาสะสม (เครดิต)"></textarea></label>' +
      '<div><div style="font-size:13px;font-weight:500;color:var(--ink2);margin-bottom:6px">ผิดเพราะ</div><div class="seg" id="mReason" style="grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr))">' +
      REASONS.map(function (r, i) { return '<button type="button" data-act="m-reason" data-id="' + r.id + '" class="' + (i === 0 ? 'on' : '') + '" aria-pressed="' + (i === 0) + '">' + r.label + '</button>'; }).join('') + '</div></div>' +
      '<button class="btn big red" data-act="m-save">บันทึก (เด้งให้ทวนพรุ่งนี้)</button>';
    var picked = 'know';
    openModal(html, {
      'm-reason': function (el) {
        picked = el.dataset.id;
        document.querySelectorAll('#mReason button').forEach(function (b) { var on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      },
      'm-save': function () {
        var text = $('#mText').value.trim();
        if (!text) { toast('เขียนสั้น ๆ ว่าผิดเรื่องอะไร'); return; }
        S.mistakes.push(RS.newMistake({ id: uid(), courseId: $('#mCourse').value, chapter: Math.max(1, +$('#mCh').value || 1), text: text, reason: picked }, today()));
        save(); closeModal(); toast('จดแล้ว จะเด้งให้ทวนพรุ่งนี้'); render();
      }
    });
  }

  // ---------- หน้า: สอบจำลอง ----------
  function viewMock() {
    var h = practiceTabs('mock') + '<div><div class="sub">จับเวลาเหมือนจริง · ห้ามเปิดหนังสือ</div><h1>สอบจำลอง</h1></div>';
    if (!S.courses.length) return h + '<div class="card empty">เพิ่มวิชาก่อน แล้วค่อยมาบันทึกคะแนน</div>';
    if (!course(ui.mockCourse)) ui.mockCourse = (RS.nextExam(S, today()) || S.courses[0]).id;
    var c = course(ui.mockCourse);
    h += '<div class="tabs" role="group" aria-label="เลือกวิชา">' + S.courses.map(function (x) { return '<button data-act="mock-course" data-id="' + x.id + '" class="' + (x.id === c.id ? 'on' : '') + '" aria-pressed="' + (x.id === c.id) + '">' + esc(x.code) + '</button>'; }).join('') + '</div>';
    var sc = RS.lastScore(c), t = target();
    if (sc == null) h += '<div class="note gray">ยังไม่มีคะแนน แผนจะเริ่มให้สอบจำลองในรอบ 3 แต่ถ้าอยากวัดตัวเองก่อนก็เริ่มได้เลย</div>';
    else {
      var ok = sc >= t;
      var two = c.mocks.length >= 2 && RS.lastScore({ mocks: c.mocks.slice(0, -1) }) >= t;
      h += '<div class="note ' + (ok ? 'green' : 'amber') + '"><b>' + (ok ? (two ? 'พร้อมสอบ · ผ่านเป้า 2 ชุดติด' : 'ผ่านเป้าแล้ว · ล่าสุด ' + sc + '%') : 'ยังไม่ถึงเป้า · ล่าสุด ' + sc + '% (ขาดอีก ' + (t - sc) + '%)') + '</b><br>' +
        (ok ? (two ? 'รักษาระดับไว้ ทวนสมุดข้อผิดต่อจนถึงวันสอบ' : 'ทำอีก 1 ชุดให้ผ่านซ้ำ จะมั่นใจได้ว่าไม่ใช่ฟลุค') : 'ทวนข้อผิดของชุดนี้ให้ครบ แล้วค่อยทำชุดถัดไป') + '</div>';
      h += '<div class="card"><div class="between" style="font-size:13px;margin-bottom:8px"><b>คะแนนแต่ละชุด</b><span class="sub" style="font-size:12px">เส้นประ = เป้า ' + t + '%</span></div>' +
        '<div class="chart"><div class="target" style="bottom:' + Math.round(t * 1.3) + 'px"></div>' + c.mocks.map(function (m) {
          var v = Math.round(m.score / m.total * 100);
          return '<div class="col"><span>' + v + '%</span><i style="height:' + Math.round(v * 1.3) + 'px;background:' + (v >= t ? 'var(--green)' : 'var(--accent)') + '"></i></div>';
        }).join('') + '</div><div class="xl" style="margin-top:4px">' + c.mocks.map(function (m, i) { return '<span>' + (m.set || i + 1) + (m.part ? (m.part === 1 ? 'ก' : 'ข') : '') + '</span>'; }).join('') + '</div>' + (c.mocks.some(function (m) { return m.part; }) ? '<div class="sub" style="font-size:11px;margin-top:4px">ก = ครึ่งแรก, ข = ครึ่งหลัง</div>' : '') + '</div>';
    }
    var tm = S.timer && S.timer.courseId === c.id ? S.timer : null;
    var units = RS.mockUnits(c, S.settings);
    var nu = tm && tm.unit ? tm.unit : units[0];
    if (!nu) {
      h += '<div class="note gray">ทำข้อสอบเก่าครบทุกชุดแล้ว ถ้ามีชุดเพิ่ม แก้จำนวนชุดในหน้าแก้ไขวิชา</div>';
    } else {
      var label = RS.mockTitle(c, nu);
      var nq = 0, pace = '';
      if (RS.fmt(c) === 'essay') {
        var eq = c.essayQ || 5, h1 = Math.ceil(eq / 2);
        nq = nu.part === 1 ? h1 : nu.part === 2 ? eq - h1 : eq;
        if (nq > 0) pace = 'อัตนัย ' + nq + ' ข้อ · ข้อละ ~' + Math.floor(nu.examMins / nq) + ' นาที';
      }
      h += '<div class="between"><h2>ถัดไป ' + tipBtn('timer') + '</h2></div>' + tipBox('timer');
      if (tm) {
        h += '<div class="card" style="display:flex;flex-direction:column;gap:10px;align-items:center"><div class="sub" style="text-align:center">' + esc(c.code) + ' · ' + esc(label) + '</div><div id="timer" style="font-size:40px;font-weight:700;font-variant-numeric:tabular-nums">--:--</div>' +
          (nq ? '<div id="pace" class="sub" data-q="' + nq + '"></div>' : '') +
          '<div class="row" style="width:100%"><button class="btn red grow" data-act="timer-stop">ส่งคำตอบ + กรอกคะแนน</button><button class="btn plain" data-act="timer-cancel">ยกเลิก</button></div></div>';
      } else {
        h += '<div class="card" style="display:flex;flex-direction:column;gap:10px"><div><div style="font-size:15px;font-weight:600">' + esc(label) + '</div><div class="sub">จับเวลา ' + nu.examMins + ' นาที' + (pace ? ' · ' + pace : '') + (nu.part ? ' · ชุดฝึกแบ่งครึ่งให้พอดีเวลาวันทำงาน' : nu.final ? ' · ชุดนี้เก็บไว้วัดผลจริง ทำวันหยุด' : '') + '</div></div>' +
          '<button class="btn" data-act="timer-start">เริ่มจับเวลา</button></div>' +
          '<button class="btn sm plain" data-act="mock-add" style="align-self:flex-start">บันทึกคะแนนโดยไม่จับเวลา</button>';
        if (RS.fmt(c) !== 'mcq') {
          h += '<div class="note gray"><b>ตอนตรวจอัตนัย</b> เทียบกับเฉลยทีละข้อ: เขียนครบทุกประเด็นไหม · แสดงสูตรและวิธีทำทุกขั้นไหม · คำตอบสุดท้ายถูกไหม · ทันเวลาไหม ให้คะแนนตัวเองแบบเข้ม ๆ</div>';
        }
      }
    }
    if (c.mocks.length) {
      h += '<h2>ประวัติ</h2><div class="card" style="padding:4px 14px">' + c.mocks.map(function (m, i) {
        return '<div class="between" style="min-height:48px;border-bottom:1px solid var(--line-soft)"><span>ชุด ' + (m.set || i + 1) + (m.part ? (m.part === 1 ? ' ครึ่งแรก' : ' ครึ่งหลัง') : '') + ' · ' + RS.thDate(m.date) + '</span><span class="row"><b>' + m.score + '/' + m.total + '</b><button class="iconbtn" data-act="mock-del" data-id="' + i + '" aria-label="ลบคะแนนชุดนี้">' + icon('close', 16) + '</button></span></div>';
      }).join('') + '</div>';
    }
    return h;
  }
  function openScore(courseId, unit, after) {
    var c = course(courseId);
    var f = RS.fmt(c);
    var defTotal = f === 'mcq' ? (c.mcqQ || 80) : (c.fullScore || 100);
    if (unit.part && f !== 'mixed') defTotal = unit.part === 1 ? Math.ceil(defTotal / 2) : defTotal - Math.ceil(defTotal / 2);
    if (unit.part && f === 'mixed') defTotal = unit.part === 1 ? (c.mcqQ || 40) : (c.fullScore || 60);
    var byPoints = f === 'essay' || (f === 'mixed' && unit.part !== 1);
    var unitName = byPoints ? 'คะแนน' : 'ข้อ';
    openModal('<div class="between"><h2 style="margin:0">' + esc(c.code) + ' · ' + esc(RS.mockTitle(c, unit)) + '</h2><button class="iconbtn" data-act="m-close" aria-label="ปิด">' + icon('close') + '</button></div>' +
      '<div class="grid2"><label class="f">ได้ (' + unitName + ')<input class="in" id="sScore" type="number" min="0" step="0.5" inputmode="decimal"></label><label class="f">เต็ม (' + unitName + ')<input class="in" id="sTotal" type="number" min="1" inputmode="numeric" value="' + defTotal + '"></label></div>' +
      (byPoints ? '<p class="sub" style="margin:0">ตรวจกับเฉลยแบบเข้ม: ขาดประเด็นหรือไม่แสดงวิธีทำ ให้หักคะแนนตามจริง</p>' : '') +
      '<p class="sub" style="margin:0">ข้อที่ผิด จดลงสมุดข้อผิดด้วย จะได้รู้ว่าต้องทวนบทไหน</p>' +
      '<button class="btn big" data-act="s-save">บันทึกคะแนน</button>', {
      's-save': function () {
        var sc = +$('#sScore').value, t = +$('#sTotal').value;
        if (!(t > 0) || !(sc >= 0) || sc > t || $('#sScore').value === '') { toast('ใส่คะแนนให้ถูกต้อง'); return; }
        c.mocks.push({ set: unit.set, part: unit.part || 0, score: sc, total: t, date: today() });
        S.timer = null; save(); closeModal();
        var pct = Math.round(sc / t * 100);
        toast(pct >= target() ? 'ผ่านเป้า ' + pct + '% เยี่ยมมาก' : 'ได้ ' + pct + '% ทวนข้อผิดแล้วลองชุดต่อไป');
        ui.mockCourse = c.id;
        if (after) after(); else render();
      }
    });
  }
  var timerInt = null;
  function tickTimer() {
    var el = $('#timer');
    if (!el || !S.timer) return;
    var end = S.timer.start + S.timer.minutes * 60000;
    var left = Math.max(0, Math.round((end - Date.now()) / 1000));
    el.textContent = Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
    el.style.color = left === 0 ? 'var(--red)' : '';
    var pe = $('#pace');
    if (pe && +pe.dataset.q) {
      var q = +pe.dataset.q, per = S.timer.minutes * 60 / q;
      var gone = S.timer.minutes * 60 - left;
      var now = Math.min(q, Math.floor(gone / per) + 1);
      pe.textContent = 'ข้อละ ~' + Math.floor(per / 60) + ' นาที · ตอนนี้ควรอยู่ข้อที่ ' + now + ' จาก ' + q;
    }
    if (left === 0 && !S.timer.alerted) { S.timer.alerted = true; save(); toast('หมดเวลา! ส่งคำตอบแล้วกรอกคะแนน'); if (navigator.vibrate) navigator.vibrate([300, 100, 300]); }
  }

  // ---------- หน้า: หลักสูตร / GPA ----------
  var D = window.RSDeg;
  function degree() {
    if (!S.degree) { S.degree = { template: 'acc-fin-2564', grades: {}, extra: [], expect: {}, target: 2.5 }; save(); }
    S.degree.grades = S.degree.grades || {}; S.degree.extra = S.degree.extra || []; S.degree.expect = S.degree.expect || {};
    return S.degree;
  }
  function inPlanCodes() { return S.courses.map(function (c) { return D.norm(c.code); }); }
  function gradeSelect(code, val, cls) {
    return '<select class="in gsel ' + (cls || '') + '" data-code="' + code + '" aria-label="เกรด ' + D.pretty(code) + '" style="width:88px;height:36px;flex-shrink:0">' +
      '<option value="">—</option>' + D.GRADES.map(function (g) { return '<option' + (g === val ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select>';
  }
  function gradeWord(avg) {
    if (avg <= 0) return 'ได้แน่นอน แม้จะได้ D ทุกวิชาที่เหลือ';
    if (avg > 4) return 'เป็นไปไม่ได้แล้ว (ต้องเฉลี่ยเกิน 4.00)';
    var steps = [[1, 'D'], [1.5, 'D+'], [2, 'C'], [2.5, 'C+'], [3, 'B'], [3.5, 'B+'], [4, 'A']];
    for (var i = 0; i < steps.length; i++) if (avg <= steps[i][0] + 1e-9) return 'เฉลี่ยประมาณ ' + steps[i][1] + ' ขึ้นไปทุกวิชา';
    return '';
  }
  function viewDegree() {
    var deg = degree(), t = D.template(deg), s = D.summary(deg);
    var inPlan = inPlanCodes();
    var h = degreeTabs('degree') + '<div class="between"><div><div class="sub">' + esc(t.name) + '</div><h1>หลักสูตร</h1></div><button class="btn ghost sm" data-act="deg-import">วางรายการเกรด</button></div>';
    h += '<section class="hero" aria-label="เกรดเฉลี่ยสะสม"><div class="lt">เกรดเฉลี่ยสะสม (GPA)</div>' +
      '<div class="row" style="align-items:flex-end;gap:14px"><div class="big">' + (s.gpa == null ? '—' : s.gpa.toFixed(2)) + '</div><div style="padding-bottom:4px"><div style="font-size:16px;font-weight:600">ผ่าน ' + s.earned + '/' + s.total + ' หน่วยกิต</div><div class="lt">เหลือ ' + s.remaining + ' หน่วยกิต · คิดเกรดจาก ' + s.gpaCr + ' หน่วยกิต</div></div></div>' +
      '<div class="bar"><i style="width:' + Math.round(s.earned / s.total * 100) + '%"></i></div></section>';
    if (!Object.keys(deg.grades).length) {
      h += '<div class="note blue">ยังไม่มีเกรด เลือกเกรดทีละวิชาด้านล่าง หรือกด <b>วางรายการเกรด</b> แล้ววางทีเดียวทั้งหมด เช่น "ENG1002 D, HPR1001 A, ..."</div>';
    }

    // เทอมนี้: วิชาที่อยู่ในแผนอ่านแต่ยังไม่มีเกรด
    var cur = inPlan.filter(function (code) { return !deg.grades[code]; });
    if (cur.length) {
      var proj = D.projected(deg, deg.expect);
      h += '<div class="card" style="display:flex;flex-direction:column;gap:8px"><div class="between"><b>เทอมนี้ (กำลังเรียน)</b><span class="sub" style="font-size:12px">ถ้าได้เกรดตามนี้</span></div>' +
        cur.map(function (code) {
          return '<div class="between" style="min-height:44px"><span><b>' + D.pretty(code) + '</b></span>' +
            '<select class="in esel" data-code="' + code + '" aria-label="คาดว่าจะได้ ' + D.pretty(code) + '" style="width:88px;height:36px">' + '<option value="">คาดว่า…</option>' + ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'].map(function (g) { return '<option' + (deg.expect[code] === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></div>';
        }).join('') +
        '<div class="note ' + (proj != null && s.gpa != null && proj < s.gpa ? 'amber' : 'gray') + '" style="margin-top:2px">GPA หลังเทอมนี้ ≈ <b>' + (proj == null ? '—' : proj.toFixed(2)) + '</b>' + (s.gpa != null && proj != null ? ' (ตอนนี้ ' + s.gpa.toFixed(2) + ')' : '') + '</div></div>';
    }

    // เป้าหมาย GPA ตอนจบ
    var need = D.neededAvg(deg, +deg.target || 2.5);
    h += '<div class="card" style="display:flex;flex-direction:column;gap:8px"><div class="between"><b>เป้า GPA ตอนจบ</b><select class="in" id="degTarget" style="width:88px;height:36px">' +
      [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5].map(function (v) { return '<option value="' + v + '"' + (+deg.target === v ? ' selected' : '') + '>' + v.toFixed(2) + '</option>'; }).join('') + '</select></div>' +
      (need == null ? '<div class="sub">ครบหลักสูตรแล้ว</div>' : '<div style="font-size:14px;line-height:1.6">อีก ' + s.remaining + ' หน่วยกิตที่เหลือ ต้องได้เกรดเฉลี่ย <b>' + Math.max(0, need).toFixed(2) + '</b><br><span class="sub">' + gradeWord(need) + '</span></div>') +
      '<div class="sub" style="font-size:11px">เกณฑ์ GPA ขั้นต่ำสำหรับการจบ ให้เช็กกับข้อบังคับของมหาวิทยาลัย</div></div>';

    // หมวดวิชา
    D.groups(deg).forEach(function (g) {
      var gs = s.groups.filter(function (x) { return x.id === g.id; })[0];
      var rows = g.courses;
      var hideMore = false;
      if (g.pick && !ui.showElec) {
        var shown = rows.filter(function (c) { return deg.grades[c.code] || inPlan.indexOf(c.code) >= 0; });
        hideMore = shown.length < rows.length;
        rows = shown;
      }
      h += '<div class="card" style="padding:12px 14px 6px"><div class="between"><b>' + esc(g.name) + '</b><span class="sub" style="font-size:12px">' + gs.got + '/' + g.required + ' หน่วยกิต' + (g.pick ? ' · เลือกแล้ว ' + gs.count + '/' + g.pick + ' วิชา' : '') + '</span></div>' +
        '<div class="bar" style="height:6px;margin:8px 0 4px"><i style="width:' + Math.min(100, Math.round(gs.got / g.required * 100)) + '%"></i></div>';
      rows.forEach(function (c) {
        var gr = deg.grades[c.code] || '';
        var st = gr ? (D.passed(gr) ? '' : '<span class="chip" style="background:var(--red-bg);color:var(--red-text)">ยังไม่ผ่าน</span>') : (inPlan.indexOf(c.code) >= 0 ? '<span class="chip" style="background:var(--accent-bg);color:var(--accent)">กำลังเรียน</span>' : '');
        h += '<div class="between" style="min-height:42px;border-top:1px solid var(--line-soft);gap:8px"><div class="grow"><b style="font-size:14px">' + D.pretty(c.code) + '</b> <span class="sub" style="font-size:12px">' + c.cr + ' หน่วยกิต' + (c.note ? ' · ' + esc(c.note) : '') + '</span> ' + st + '</div>' +
          (c.custom ? '<button class="iconbtn" style="width:36px;height:36px" data-act="deg-del" data-id="' + c.code + '" aria-label="ลบ ' + D.pretty(c.code) + '">' + icon('close', 14) + '</button>' : '') +
          gradeSelect(c.code, gr) + '</div>';
      });
      if (g.pick) h += '<button class="btn sm plain" data-act="deg-elec" style="margin:6px 0">' + (ui.showElec ? 'ซ่อนวิชาที่ยังไม่ได้เลือก' : 'ดูวิชาเอกเลือกทั้งหมด (' + g.courses.length + ')') + '</button>';
      if (g.custom) h += '<button class="btn sm plain" data-act="deg-add" data-id="' + g.id + '" style="margin:6px 0">' + icon('plus', 16) + 'เพิ่มวิชา</button>';
      if (g.custom && !g.courses.length) h += '<div class="sub" style="font-size:12px;padding-bottom:6px">ยังไม่มี กดเพิ่มวิชาที่ลงเป็นวิชาเลือกเสรี</div>';
      h += '</div>';
    });
    h += '<div class="sub" style="font-size:12px;line-height:1.6">วิชาเลือกเสรี 6 หน่วยกิตคิดจาก 132 − 33 − 39 − 54 ถ้าด้านหลังแบบตรวจสอบมีเงื่อนไขอื่น บอกได้ จะปรับให้ · เกรดเก็บไว้ในเครื่องนี้เท่านั้น สำรองได้ในหน้าตั้งค่า</div>';
    return h;
  }
  function openDegImport() {
    openModal('<div class="between"><h2 style="margin:0">วางรายการเกรด</h2><button class="iconbtn" data-act="m-close" aria-label="ปิด">' + icon('close') + '</button></div>' +
      '<p class="sub" style="margin:0;line-height:1.6">รูปแบบ: รหัสวิชา ตามด้วยเกรด คั่นด้วยจุลภาคหรือขึ้นบรรทัดใหม่ เช่น<br>ENG1002 D, HPR 1001 A, ACC3240 S</p>' +
      '<textarea class="in" id="degPaste" style="min-height:140px" placeholder="ENG1002 D, HPR1001 A, ..."></textarea>' +
      '<button class="btn big" data-act="deg-apply">ใช้เกรดเหล่านี้</button>', {
      'deg-apply': function () {
        var deg = degree();
        var got = D.parseGrades($('#degPaste').value);
        var codes = Object.keys(got);
        if (!codes.length) { toast('ไม่พบรหัสวิชากับเกรด ลองดูรูปแบบตัวอย่าง'); return; }
        var unknown = [];
        codes.forEach(function (code) {
          if (!D.findCourse(deg, code)) { deg.extra.push({ code: code, cr: 3, group: 'free' }); unknown.push(D.pretty(code)); }
          deg.grades[code] = got[code];
        });
        save(); closeModal(); render();
        toast('ใส่เกรดแล้ว ' + codes.length + ' วิชา' + (unknown.length ? ' · ' + unknown.join(', ') + ' ไม่อยู่ในหลักสูตร เลยใส่ไว้ในวิชาเลือกเสรี (3 หน่วยกิต)' : ''));
      }
    });
  }
  function openDegAdd(groupId) {
    openModal('<div class="between"><h2 style="margin:0">เพิ่มวิชาเลือกเสรี</h2><button class="iconbtn" data-act="m-close" aria-label="ปิด">' + icon('close') + '</button></div>' +
      '<div class="grid2"><label class="f">รหัสวิชา<input class="in" id="daCode" placeholder="เช่น HIS1001" style="text-transform:uppercase"></label><label class="f">หน่วยกิต<input class="in" id="daCr" type="number" min="0" max="12" value="3" inputmode="numeric"></label></div>' +
      '<button class="btn big" data-act="da-save">เพิ่ม</button>', {
      'da-save': function () {
        var deg = degree(), code = D.norm($('#daCode').value);
        if (!/^[A-Z]{2,4}\d{4}$/.test(code)) { toast('รหัสวิชาเช่น HIS1001'); return; }
        if (D.findCourse(deg, code)) { toast(D.pretty(code) + ' มีอยู่แล้ว'); return; }
        deg.extra.push({ code: code, cr: Math.max(0, +$('#daCr').value || 3), group: groupId });
        save(); closeModal(); render();
      }
    });
  }

  // ---------- หน้า: แผนรายเทอม ----------
  function degreeTabs(active) {
    return '<div class="seg" role="tablist" aria-label="หลักสูตร" style="margin-bottom:2px">' +
      '<a role="tab" href="#degree" class="segl' + (active === 'degree' ? ' on' : '') + '" aria-selected="' + (active === 'degree') + '">รายวิชา / GPA</a>' +
      '<a role="tab" href="#terms" class="segl' + (active === 'terms' ? ' on' : '') + '" aria-selected="' + (active === 'terms') + '">แผนรายเทอม</a></div>';
  }
  function terms() {
    var deg = degree();
    if (!deg.terms) { deg.terms = D.suggestTerms(deg); save(); }
    return deg.terms;
  }
  function findTerm(id) { return terms().filter(function (t) { return t.id === id; })[0]; }
  function courseName(c) { return c.code ? D.pretty(c.code) : D.slotLabel(c.slot); }
  function viewTerms() {
    var deg = degree(), ts = D.sortTerms(terms()), grades = deg.grades;
    var load = D.examLoad(deg), un = D.unscheduled(deg);
    var last = load.length ? load[load.length - 1] : null;
    var h = degreeTabs('terms');
    h += '<section class="hero"><div class="lt">ถ้าเป็นไปตามแผน</div><div style="font-size:20px;font-weight:700">' + (last ? 'สอบวิชาสุดท้าย ' + D.monthLabel(last.r) : 'ยังไม่มีวิชาในแผน') + '</div>' +
      '<div class="lt">' + (un.length ? '<b style="color:var(--gold)">ยังไม่ได้วางแผนอีก ' + un.length + ' วิชา</b> · ' : 'วางครบทุกวิชาแล้ว · ') + 'ภาคปกติลงได้ 7 วิชา ฤดูร้อน 3 วิชา</div></section>';
    // ภาระแต่ละรอบสอบ
    h += '<div class="card"><div class="between" style="margin-bottom:6px"><b style="font-size:13px">จำนวนวิชาที่ต้องสอบแต่ละรอบ</b><span class="sub" style="font-size:11px">เกิน 5 วิชาจะเป็นสีแดง</span></div><div class="row" style="flex-wrap:wrap;gap:6px">' +
      load.map(function (x) { return '<span class="chip" style="font-size:11px;padding:3px 8px;' + (x.n > 5 ? 'background:var(--red-bg);color:var(--red-text)' : x.n >= 5 ? 'background:var(--amber-bg);color:var(--amber-text)' : '') + '">' + D.monthLabel(x.r) + ' · <b>' + x.n + '</b></span>'; }).join('') + '</div></div>';
    if (un.length) {
      h += '<div class="note amber">ยังไม่ได้ใส่ในแผน: ' + un.map(function (u) { return u.code ? D.pretty(u.code) : D.slotLabel(u.slot); }).join(', ') + ' · กด "+ เพิ่มวิชา" ในภาคที่ต้องการ</div>';
    }
    ts.forEach(function (t) {
      var r = D.rounds(t), cap = D.termCap(t), n = t.courses.length;
      h += '<div class="card" style="display:flex;flex-direction:column;gap:6px"><div class="between"><b style="font-size:15px">' + D.termLabel(t) + '</b><span class="sub" style="font-size:12px;' + (n > cap ? 'color:var(--red)' : '') + '">ลงทะเบียน ' + n + '/' + cap + ' วิชา</span></div>';
      if (n > cap) h += '<div class="note red">เกินเพดาน ' + cap + ' วิชา ย้ายบางวิชาไปภาคอื่น</div>';
      ['main', 'repair'].forEach(function (rd) {
        var rr = r[rd];
        var list = t.courses.map(function (c, i) { return { c: c, i: i }; }).filter(function (x) { return x.c.round === rd; });
        var pending = list.filter(function (x) { return x.c.code && !D.passed(grades[x.c.code]) && !x.c.retake; });
        h += '<div class="between" style="margin-top:4px"><span style="font-size:12px;font-weight:600;color:var(--accent)">' + (rd === 'main' ? 'รอบปกติ' : 'รอบซ่อม') + ' · สอบ ' + D.monthLabel(rr) + (rd === 'repair' && t.sem !== '1' ? ' <span class="sub" style="font-size:10px">(ซ่อมภาค 2 + ฤดูร้อน)</span>' : '') + '</span>' +
          (pending.length ? '<button class="btn sm ghost" style="height:30px" data-act="term-toplan" data-id="' + t.id + '|' + rd + '">เข้าแผนอ่าน</button>' : '') + '</div>';
        if (!list.length) h += '<div class="sub" style="font-size:12px">— ไม่มีวิชา —</div>';
        list.forEach(function (x) { h += termRow(t, x.c, x.i); });
      });
      h += '<div class="row" style="flex-wrap:wrap"><button class="btn sm plain" data-act="term-add" data-id="' + t.id + '">' + icon('plus', 14) + 'เพิ่มวิชา</button>' +
        (n === 0 ? '<button class="btn sm plain" data-act="term-delsem" data-id="' + t.id + '" style="color:var(--red)">ลบภาคนี้</button>' : '') + '</div></div>';
    });
    h += '<div class="row" style="flex-wrap:wrap"><button class="btn ghost" data-act="term-addsem">' + icon('plus', 16) + 'เพิ่มภาคถัดไป</button><button class="btn plain" data-act="term-reset">ใช้แผนแนะนำใหม่</button></div>' +
      '<div class="note gray">วิธีใช้: กดชื่อรอบที่ป้าย <b>ปกติ/ซ่อม</b> เพื่อสลับว่าจะสอบรอบไหน · ผลสอบเลือก <b>ไม่ผ่าน</b> ถ้าเป็นรอบปกติ แอปย้ายไปรอบซ่อมให้ ถ้าซ่อมไม่ผ่าน จะขึ้นปุ่มย้ายไปลงใหม่ภาคถัดไป · ปุ่ม <b>เข้าแผนอ่าน</b> เพิ่มวิชาของรอบนั้นเข้าแผนอ่านรายวัน (วันสอบตั้งเป็นวันที่ 15 ของเดือนไว้ก่อน แก้ได้)</div>';
    return h;
  }
  function termRow(t, c, i) {
    var deg = degree(), gr = c.code ? deg.grades[c.code] : '';
    var ref = t.id + '|' + i;
    var name;
    if (c.code) name = '<b style="font-size:14px">' + D.pretty(c.code) + '</b>';
    else if (c.slot === 'elective') {
      var used = {}; terms().forEach(function (tt) { tt.courses.forEach(function (cc) { if (cc.code) used[cc.code] = 1; }); });
      var opts = D.groups(deg).filter(function (g) { return g.pick; })[0].courses.filter(function (cc) { return !used[cc.code] && !D.passed(deg.grades[cc.code]); });
      name = '<select class="in slotsel" data-ref="' + ref + '" style="height:34px;width:150px" aria-label="เลือกวิชาเอกเลือก"><option value="">วิชาเอกเลือก…</option>' + opts.map(function (cc) { return '<option value="' + cc.code + '">' + D.pretty(cc.code) + '</option>'; }).join('') + '</select>';
    } else name = '<button class="btn sm plain" data-act="term-freecode" data-id="' + ref + '">วิชาเลือกเสรี: ใส่รหัส</button>';
    var status = '';
    if (c.retake) status = '<div class="sub" style="font-size:11px;color:var(--red)">ซ่อมไม่ผ่าน ต้องลงใหม่ <button class="btn sm red" style="height:26px;padding:0 8px;font-size:11px" data-act="term-retake" data-id="' + ref + '">ย้ายไปภาคถัดไป</button></div>';
    else if (c.failedMain) status = '<div class="sub" style="font-size:11px;color:var(--amber-text)">รอบปกติไม่ผ่าน → สอบซ่อม</div>';
    var inStudy = c.code && S.courses.some(function (x) { return D.norm(x.code) === c.code; });
    return '<div class="between" style="min-height:42px;border-top:1px solid var(--line-soft);gap:6px;padding-top:4px"><div class="grow">' + name +
      (inStudy ? ' <span class="chip" style="background:var(--accent-bg);color:var(--accent)">อยู่ในแผนอ่าน</span>' : '') + status + '</div>' +
      '<button class="btn sm plain" style="height:32px;padding:0 8px;min-width:48px" data-act="term-round" data-id="' + ref + '" aria-label="สลับรอบสอบ">' + (c.round === 'main' ? 'ปกติ' : 'ซ่อม') + '</button>' +
      (c.code ? '<select class="in rsel" data-ref="' + ref + '" style="width:84px;height:34px" aria-label="ผลสอบ ' + courseName(c) + '"><option value="">ผล…</option>' + ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'S'].map(function (g) { return '<option' + (gr === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '<option value="X">ไม่ผ่าน</option></select>' : '') +
      '<button class="iconbtn" style="width:32px;height:32px" data-act="term-move" data-id="' + ref + '" aria-label="ย้ายไปภาคอื่น">↪</button>' +
      '<button class="iconbtn" style="width:32px;height:32px" data-act="term-del" data-id="' + ref + '" aria-label="เอาออกจากแผน">' + icon('close', 14) + '</button></div>';
  }
  function refOf(ref) { var p = ref.split('|'); var t = findTerm(p[0]); return { t: t, i: +p[1], c: t && t.courses[+p[1]] }; }
  function ensureTerm(year, sem) {
    var id = D.termId(year, sem), t = findTerm(id);
    if (!t) { t = { id: id, year: year, sem: sem, courses: [] }; terms().push(t); }
    return t;
  }
  function placeNext(fromTerm, c) {
    var y = fromTerm.year, s = fromTerm.sem;
    for (var k = 0; k < 9; k++) {
      var n = D.nextTerm(y, s); y = n[0]; s = n[1];
      var t = ensureTerm(y, s);
      if (t.courses.length < D.termCap(t)) { t.courses.push(c); return t; }
    }
    return null;
  }
  function addTermCoursesToStudy(t, rd) {
    var deg = degree(), r = D.rounds(t)[rd], n = 0;
    var exam = r.y + '-' + ('0' + r.m).slice(-2) + '-15';
    var start = RS.addDays(exam, -91); if (start < today()) start = today();
    t.courses.forEach(function (c) {
      if (c.round !== rd || !c.code || c.retake || D.passed(deg.grades[c.code])) return;
      if (S.courses.some(function (x) { return D.norm(x.code) === c.code; })) return;
      var co = { id: uid(), code: c.code, name: '', credits: 3, examDate: exam, examTime: '09:00', chapters: 10, pages: 250, sets: 5, difficulty: 'mid', start: start, examMinutes: 150, format: 'mcq', mcqQ: 80, essayQ: 5, fullScore: 100, map: null, read: [], reviewed: [], mocks: [] };
      resize(co); S.courses.push(co); n++;
    });
    save();
    return n;
  }

  // ---------- หน้า: ตั้งค่า ----------
  function viewSettings() {
    var s = S.settings;
    return '<div><div class="sub">RamStudy · เวอร์ชัน ' + VERSION + '</div><h1>ตั้งค่า</h1></div>' +
      '<div class="card" style="display:flex;flex-direction:column;gap:12px"><b>เวลาอ่าน</b>' +
      '<div class="grid2"><label class="f">วันทำงาน (จ.–ศ.)<select class="in" id="setWeekday">' + opts([30, 45, 60, 90, 120], s.weekdayMins) + '</select></label>' +
      '<label class="f">เสาร์-อาทิตย์<select class="in" id="setWeekend">' + opts([60, 90, 120, 180, 240, 300], s.weekendMins) + '</select></label></div>' +
      '<div class="sub" style="font-size:12px;line-height:1.6">ตั้งตามที่ทำได้จริง ไม่ใช่ที่อยากทำ เริ่มน้อยแต่ทำทุกวันดีกว่าตั้งเยอะแล้วทำไม่ไหว อ่านได้มากขึ้นค่อยเพิ่มทีหลัง</div>' +
      '<label class="f">เป้าคะแนนสอบจำลอง (%)<input class="in" id="setTarget" type="number" min="50" max="100" inputmode="numeric" value="' + esc(s.target) + '"></label></div>' +
      '<div class="card" style="display:flex;flex-direction:column;gap:12px"><div class="between"><b>การเตือน</b>' + tipBtn('remind') + '</div>' + tipBox('remind') +
      '<div class="grid2"><label class="f">เตือนตอนเช้า<input class="in" id="setMorning" type="time" value="' + esc(s.remindMorning) + '"></label><label class="f">เตือนตอนค่ำ<input class="in" id="setEvening" type="time" value="' + esc(s.remindEvening) + '"></label></div>' +
      '<button class="btn" data-act="ics">ดาวน์โหลดไฟล์ปฏิทินเตือนอ่าน (.ics)</button>' +
      '<div class="sub" style="font-size:12px;line-height:1.6">เปิดไฟล์ในมือถือแล้วเลือกเพิ่มลงปฏิทิน ถ้าแก้วันสอบหรือเวลาเตือน ให้ดาวน์โหลดใหม่ (ลบปฏิทินเก่าก่อน)</div></div>' +
      '<div class="card" style="display:flex;flex-direction:column;gap:10px"><b>ข้อมูล</b>' +
      '<div class="sub" style="font-size:12px;line-height:1.6">ข้อมูลเก็บไว้ในเครื่องนี้เท่านั้น' + (memoryOnly ? ' <b style="color:var(--red)">(ตอนนี้เบราว์เซอร์ไม่ให้บันทึก ข้อมูลจะหายเมื่อปิดหน้า)</b>' : '') + ' ถ้าจะย้ายเครื่องหรือล้างเบราว์เซอร์ ให้สำรองไฟล์ไว้ก่อน</div>' +
      '<div class="row"><button class="btn ghost grow" data-act="export">สำรองข้อมูล</button><label class="btn ghost grow" style="cursor:pointer">นำเข้าข้อมูล<input type="file" id="importFile" accept="application/json,.json" class="sr"></label></div>' +
      '<button class="btn plain" data-act="reset" style="color:var(--red)">ลบข้อมูลทั้งหมด</button></div>' +
      '<div class="note gray">วิธีติดตั้งบนมือถือ: เปิดหน้านี้ใน Chrome (Android) แล้วเลือก "เพิ่มลงในหน้าจอหลัก" หรือใน Safari (iPhone) กดปุ่มแชร์ → "เพิ่มไปยังหน้าจอโฮม"</div>';
  }
  function opts(list, cur) {
    if (list.indexOf(+cur) < 0) list = list.concat([+cur]).sort(function (a, b) { return a - b; });
    return list.map(function (v) { return '<option value="' + v + '"' + (+cur === v ? ' selected' : '') + '>' + (v >= 60 ? (v / 60) + ' ชม.' : v + ' นาที') + '</option>'; }).join('');
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  // ---------- วาดหน้าจอ ----------
  function render() {
    var r = route();
    var views = { today: viewToday, plan: viewPlan, course: function () { return viewCourse(r.id || 'new'); }, map: function () { return viewMap(r.id); }, chapters: function () { return viewChapters(r.id); }, mistakes: viewMistakes, mock: viewMock, degree: viewDegree, terms: viewTerms, settings: viewSettings };
    var v = views[r.name] || viewToday;
    $('#app').innerHTML = v();
    if (r.name === 'mistakes' || r.name === 'mock') ui.practiceTab = r.name;
    nav(r.name);
    if (r.name === 'course') updatePreview();
    clearInterval(timerInt);
    if ($('#timer')) { tickTimer(); timerInt = setInterval(tickTimer, 1000); }
  }

  // ---------- เหตุการณ์ ----------
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act, id = el.dataset.id;
    if (act === 'modal-bg') { if (e.target === el) closeModal(); return; }
    if (modalHandlers[act]) { e.preventDefault(); modalHandlers[act](el); return; }
    var r = route(), c;
    switch (act) {
      case 'm-close': closeModal(); break;
      case 'tip': ui.tips[id] = !ui.tips[id]; render(); break;
      case 'hide-tip': S.ui.tipHidden = today(); save(); render(); break;
      case 'task': onTask(id); break;
      case 'own-open': openOwnRead(); break;
      case 'deg-import': openDegImport(); break;
      case 'term-round': var q1 = refOf(id); q1.c.round = q1.c.round === 'main' ? 'repair' : 'main'; save(); render(); break;
      case 'term-del': var q2 = refOf(id); q2.t.courses.splice(q2.i, 1); save(); render(); break;
      case 'term-delsem': degree().terms = terms().filter(function (x) { return x.id !== id; }); save(); render(); break;
      case 'term-addsem':
        var ls = D.sortTerms(terms()); var lt = ls[ls.length - 1]; var nx = lt ? D.nextTerm(lt.year, lt.sem) : [2570, '1'];
        ensureTerm(nx[0], nx[1]); save(); render(); break;
      case 'term-reset':
        openModal('<h2 style="margin:0">ใช้แผนแนะนำใหม่?</h2><p style="margin:0">แผนรายเทอมที่จัดไว้จะถูกแทนด้วยแผนแนะนำ (เกรดไม่หาย)</p><button class="btn big" data-act="m-reset-terms">ใช้แผนแนะนำ</button><button class="btn big plain" data-act="m-close">ยกเลิก</button>', {
          'm-reset-terms': function () { var dg = degree(); dg.terms = D.suggestTerms(dg); save(); closeModal(); render(); }
        });
        break;
      case 'term-retake':
        var q3 = refOf(id); var cc = q3.c; q3.t.courses.splice(q3.i, 1);
        var nt = placeNext(q3.t, { code: cc.code, slot: cc.slot, round: 'main' });
        save(); render(); toast(nt ? 'ย้าย ' + courseName(cc) + ' ไป ' + D.termLabel(nt) + ' แล้ว' : 'ไม่มีภาคที่ว่าง'); break;
      case 'term-move':
        var q4 = refOf(id);
        var ts4 = D.sortTerms(terms());
        openModal('<div class="between"><h2 style="margin:0">ย้าย ' + esc(courseName(q4.c)) + ' ไปภาค</h2><button class="iconbtn" data-act="m-close" aria-label="ปิด">' + icon('close') + '</button></div>' +
          ts4.filter(function (x) { return x.id !== q4.t.id; }).map(function (x) { var full = x.courses.length >= D.termCap(x); return '<button class="btn big ' + (full ? 'plain' : 'ghost') + '" data-act="m-move" data-id="' + x.id + '"' + (full ? ' disabled style="opacity:.5"' : '') + '>' + D.termLabel(x) + ' · ' + x.courses.length + '/' + D.termCap(x) + (full ? ' (เต็ม)' : '') + '</button>'; }).join(''), {
          'm-move': function (el) { var to = findTerm(el.dataset.id); var mv = q4.t.courses.splice(q4.i, 1)[0]; mv.failedMain = false; mv.retake = false; to.courses.push(mv); save(); closeModal(); render(); }
        });
        break;
      case 'term-add':
        var t5 = findTerm(id), un5 = D.unscheduled(degree());
        openModal('<div class="between"><h2 style="margin:0">เพิ่มวิชาใน ' + D.termLabel(t5) + '</h2><button class="iconbtn" data-act="m-close" aria-label="ปิด">' + icon('close') + '</button></div>' +
          (un5.length ? '<div class="sub">วิชาที่ยังไม่ได้วางแผน</div><div class="row" style="flex-wrap:wrap;gap:6px">' + un5.map(function (u, k) { return '<button class="btn sm ghost" data-act="m-add" data-id="' + k + '">' + (u.code ? D.pretty(u.code) : D.slotLabel(u.slot)) + '</button>'; }).join('') + '</div>' : '<div class="empty">วางแผนครบทุกวิชาแล้ว</div>') +
          '<div class="sub">เลือกรอบสอบ</div><div class="seg" id="addRound"><button type="button" class="on" data-act="m-rd" data-id="main">รอบปกติ</button><button type="button" data-act="m-rd" data-id="repair">รอบซ่อม</button></div>', (function () {
            var rd = 'main';
            return {
              'm-rd': function (el) { rd = el.dataset.id; document.querySelectorAll('#addRound button').forEach(function (b) { b.classList.toggle('on', b === el); }); },
              'm-add': function (el) {
                if (t5.courses.length >= D.termCap(t5)) { toast('ภาคนี้เต็มแล้ว (' + D.termCap(t5) + ' วิชา)'); return; }
                var u = un5[+el.dataset.id];
                t5.courses.push(u.code ? { code: u.code, round: rd } : { slot: u.slot, code: null, round: rd });
                save(); closeModal(); render();
              }
            };
          })());
        break;
      case 'term-freecode':
        var q6 = refOf(id);
        openModal('<div class="between"><h2 style="margin:0">รหัสวิชาเลือกเสรี</h2><button class="iconbtn" data-act="m-close" aria-label="ปิด">' + icon('close') + '</button></div>' +
          '<label class="f">รหัสวิชา<input class="in" id="fcCode" placeholder="เช่น HIS1001" style="text-transform:uppercase"></label><button class="btn big" data-act="m-fc">บันทึก</button>', {
          'm-fc': function () {
            var dg = degree(), code = D.norm($('#fcCode').value);
            if (!/^[A-Z]{2,4}\d{4}$/.test(code)) { toast('รหัสวิชาเช่น HIS1001'); return; }
            if (!D.findCourse(dg, code)) dg.extra.push({ code: code, cr: 3, group: 'free' });
            q6.c.code = code; save(); closeModal(); render();
          }
        });
        break;
      case 'term-toplan':
        var p7 = id.split('|'); var n7 = addTermCoursesToStudy(findTerm(p7[0]), p7[1]);
        toast(n7 ? 'เพิ่ม ' + n7 + ' วิชาเข้าแผนอ่านแล้ว · แก้วันสอบจริงและรูปแบบข้อสอบในหน้าแผน' : 'วิชาของรอบนี้อยู่ในแผนอ่านแล้ว');
        render(); break;
      case 'deg-add': openDegAdd(id); break;
      case 'deg-elec': ui.showElec = !ui.showElec; render(); break;
      case 'deg-del': var dg = degree(); dg.extra = dg.extra.filter(function (x) { return x.code !== id; }); delete dg.grades[id]; save(); render(); break;
      case 'note-del': c = course(r.id); c.notes.splice(+id, 1); save(); render(); break;
      case 'ch-read': case 'ch-rev':
        c = course(r.id); var ci = +id - 1;
        if (act === 'ch-read') { c.read[ci] = !c.read[ci]; if (!c.read[ci]) c.reviewed[ci] = false; }
        else if (c.read[ci]) c.reviewed[ci] = !c.reviewed[ci];
        save(); render(); break;
      case 'fmt': ui.fmt = id; document.querySelectorAll('.seg [data-act="fmt"]').forEach(function (b) { var on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); updatePreview(); break;
      case 'diff': ui.diff = id; document.querySelectorAll('.seg [data-act="diff"]').forEach(function (b) { var on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); updatePreview(); break;
      case 'course-del':
        c = course(id);
        openModal('<h2 style="margin:0">ลบ ' + esc(c.code) + '?</h2><p style="margin:0">แผนอ่าน คะแนนสอบจำลอง และข้อผิดของวิชานี้จะหายทั้งหมด</p><button class="btn big red" data-act="m-del">ลบวิชา</button><button class="btn big plain" data-act="m-close">ยกเลิก</button>', {
          'm-del': function () { S.courses = S.courses.filter(function (x) { return x.id !== id; }); S.mistakes = S.mistakes.filter(function (m) { return m.courseId !== id; }); save(); closeModal(); go('#plan'); }
        });
        break;
      case 'map-start': c = course(r.id); c.map = Array(c.chapters).fill(0); ui.aiOpen = false; save(); render(); break;
      case 'map-ai': ui.aiOpen = !ui.aiOpen; render(); break;
      case 'map-skip': ui.aiOpen = false; toast('โอเค อ่านตามลำดับบทไปก่อน'); go('#today'); break;
      case 'map-clear': c = course(r.id); c.map = null; save(); render(); break;
      case 'map-inc': case 'map-dec':
        c = course(r.id); c.map[+id] = Math.max(0, c.map[+id] + (act === 'map-inc' ? 1 : -1)); save(); render(); break;
      case 'map-done': ui.aiOpen = false; toast('จัดลำดับบทตามแผนที่ข้อสอบแล้ว'); break;
      case 'ai-copy':
        var ta = $('#aiPrompt');
        (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(function () { toast('คัดลอกแล้ว'); }, function () { ta.select(); toast('กดค้างที่ข้อความเพื่อคัดลอก'); });
        break;
      case 'ai-apply':
        c = course(id);
        var nums = ($('#aiNums').value.match(/\d+/g) || []).map(Number);
        if (nums.length !== c.chapters) { toast('ต้องมีตัวเลข ' + c.chapters + ' ตัว (ตอนนี้มี ' + nums.length + ' ตัว)'); return; }
        c.map = nums; ui.aiOpen = false; save(); toast('ใส่แผนที่ข้อสอบแล้ว ตรวจดูอีกที'); render(); break;
      case 'mist-add': openMistakeForm(); break;
      case 'mist-right': case 'mist-wrong':
        var m = S.mistakes.filter(function (x) { return x.id === id; })[0];
        RS.reviewMistake(m, act === 'mist-right', today()); save();
        toast(act === 'mist-right' ? (m.cleared ? 'ปลดข้อนี้แล้ว จำได้จริง' : 'ถูก! ทวนอีกครั้ง ' + RS.thDate(m.due)) : 'ไม่เป็นไร พรุ่งนี้ลองใหม่');
        render(); break;
      case 'mist-del': S.mistakes = S.mistakes.filter(function (x) { return x.id !== id; }); save(); render(); break;
      case 'mock-course': ui.mockCourse = id; render(); break;
      case 'timer-start':
        c = course(ui.mockCourse);
        var u0 = RS.mockUnits(c, S.settings)[0];
        if (!u0) return;
        S.timer = { courseId: c.id, start: Date.now(), minutes: u0.examMins, unit: u0 }; save(); render(); break;
      case 'timer-cancel': S.timer = null; save(); render(); break;
      case 'timer-stop': case 'mock-add':
        c = course(ui.mockCourse);
        var un = (S.timer && S.timer.courseId === c.id && S.timer.unit) || RS.mockUnits(c, S.settings)[0] || { set: c.mocks.length + 1, part: 0 };
        var tid = c.id + ':mock:' + un.set + (un.part ? '-' + un.part : '');
        openScore(c.id, un, function () {
          var plan = RS.dayPlan(S, today());
          if (plan.tasks.some(function (t) { return t.id === tid; }) && plan.done.indexOf(tid) < 0) plan.done.push(tid);
          save(); render();
        });
        break;
      case 'mock-del': c = course(ui.mockCourse); c.mocks.splice(+id, 1); save(); render(); break;
      case 'ics':
        saveSettings();
        if (!S.courses.length) { toast('เพิ่มวิชาก่อน'); return; }
        download('ramstudy-reminders.ics', RS.buildICS(S, today(), location.href.split('#')[0]), 'text/calendar;charset=utf-8');
        toast('ดาวน์โหลดแล้ว เปิดไฟล์เพื่อเพิ่มลงปฏิทิน'); break;
      case 'export': download('ramstudy-backup-' + today() + '.json', JSON.stringify(S, null, 1), 'application/json'); break;
      case 'reset':
        openModal('<h2 style="margin:0">ลบข้อมูลทั้งหมด?</h2><p style="margin:0">วิชา แผน ข้อผิด และคะแนนทั้งหมดจะหาย กู้คืนไม่ได้ถ้าไม่ได้สำรองไว้</p><button class="btn big red" data-act="m-reset">ลบทั้งหมด</button><button class="btn big plain" data-act="m-close">ยกเลิก</button>', {
          'm-reset': function () { S = blank(); save(); closeModal(); go('#today'); }
        });
        break;
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target.id === 'courseForm') { e.preventDefault(); saveCourse(route().id || 'new'); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.closest('#courseForm')) updatePreview();
  });
  function saveSettings() {
    var w = $('#setWeekend'); if (!w) return;
    S.settings.weekendMins = +w.value;
    S.settings.weekdayMins = +$('#setWeekday').value;
    S.settings.target = Math.max(50, Math.min(100, +$('#setTarget').value || TARGET_DEFAULT));
    S.settings.remindMorning = $('#setMorning').value || '07:30';
    S.settings.remindEvening = $('#setEvening').value || '20:30';
    save();
  }
  document.addEventListener('change', function (e) {
    if (e.target.id === 'ownCourse') { openOwnRead(e.target.value, ui.ownKind); return; }
    if (e.target.classList.contains('gsel')) {
      var dg1 = degree(), code1 = e.target.dataset.code;
      if (e.target.value) { dg1.grades[code1] = e.target.value; delete dg1.expect[code1]; } else delete dg1.grades[code1];
      save(); render(); return;
    }
    if (e.target.classList.contains('esel')) {
      var dg2 = degree();
      if (e.target.value) dg2.expect[e.target.dataset.code] = e.target.value; else delete dg2.expect[e.target.dataset.code];
      save(); render(); return;
    }
    if (e.target.id === 'degTarget') { degree().target = +e.target.value; save(); render(); return; }
    if (e.target.classList.contains('slotsel') && e.target.value) { var q8 = refOf(e.target.dataset.ref); q8.c.code = e.target.value; save(); render(); return; }
    if (e.target.classList.contains('rsel')) {
      var q9 = refOf(e.target.dataset.ref), dg9 = degree(), v9 = e.target.value, c9 = q9.c;
      if (v9 === 'X') {
        delete dg9.grades[c9.code];
        if (c9.round === 'main' && !c9.failedMain) { c9.failedMain = true; c9.round = 'repair'; toast(D.pretty(c9.code) + ' ย้ายไปสอบซ่อม ' + D.monthLabel(D.rounds(q9.t).repair)); }
        else { c9.retake = true; toast(D.pretty(c9.code) + ' ต้องลงใหม่ภาคถัดไป'); }
      } else if (v9) { dg9.grades[c9.code] = v9; c9.retake = false; }
      else { delete dg9.grades[c9.code]; c9.retake = false; }
      save(); render(); return;
    }
    if (['setWeekday', 'setWeekend', 'setTarget', 'setMorning', 'setEvening'].indexOf(e.target.id) >= 0) { saveSettings(); toast('บันทึกแล้ว'); }
    if (e.target.id === 'importFile' && e.target.files[0]) {
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var d = JSON.parse(rd.result);
          if (!d || !Array.isArray(d.courses)) throw new Error('bad');
          S = Object.assign(blank(), d); save(); toast('นำเข้าข้อมูลแล้ว'); go('#today');
        } catch (err) { toast('ไฟล์นี้ใช้ไม่ได้'); }
      };
      rd.readAsText(e.target.files[0]);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('#modal').innerHTML) closeModal(); });
  window.addEventListener('hashchange', function () { closeModal(); render(); window.scrollTo(0, 0); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });

  render();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
      // เช็กเวอร์ชันใหม่ทุกครั้งที่กลับมาเปิดแอป
      document.addEventListener('visibilitychange', function () { if (!document.hidden) reg.update().catch(function () {}); });
    }).catch(function () {});
    // มีเวอร์ชันใหม่ → โหลดหน้าใหม่ให้เองครั้งเดียว
    var reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController && !reloaded) { reloaded = true; location.reload(); }
    });
  }
})();
