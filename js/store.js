// เก็บข้อมูลใน localStorage ของเบราว์เซอร์ (สำหรับต้นแบบเท่านั้น)
// เมื่อทำระบบจริง ให้เปลี่ยนเฉพาะไฟล์นี้ไปเรียก API/ฐานข้อมูลแทน
// หมายเหตุ: ระบบ login ในต้นแบบนี้ตรวจรหัสผ่านในเบราว์เซอร์ — ใช้สาธิตเท่านั้น ระบบจริงต้องตรวจที่เซิร์ฟเวอร์
window.FP = window.FP || {};

FP.store = (function () {
  const KEY = FP.STORAGE_KEY;
  const SESSION_KEY = FP.STORAGE_KEY + '.session';
  let db = null;
  const SCHEMA = 12;   // รุ่นโครงสร้างข้อมูล (7 = กระบวนงาน 10 ขั้น + SLA + วันยกเว้น + ปัญหา/อุปสรรครายขั้น, 8 = พิกัดโครงการ, 9 = พิกัดโครงการเดโมใน Google Sheet, 10 = ค่าสำรวจคงที่ 5,350 บาท, 11 = กฟข. ของโครงการ, 12 = เลขที่คำร้อง Y2 12 หลัก)

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // แฮชรหัสผ่านแบบง่าย (cyrb53 ×2) — ไม่ใช่การเข้ารหัสที่ปลอดภัย ใช้กับต้นแบบเท่านั้น
  function hashPw(pw, salt) {
    const s = salt + ':' + pw;
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }
  function makeUser(username, name, role, password) {
    const salt = Math.random().toString(36).slice(2, 10);
    return { username, name, role, salt, hash: hashPw(password, salt) };
  }
  function defaultUsers(settings) {
    const users = [makeUser('admin', 'ผู้ดูแลส่วนกลาง', FP.CENTRAL_ROLE, FP.DEMO_PASSWORD)];
    settings.offices.forEach((o, i) =>
      users.push(makeUser('office' + String(i + 1).padStart(2, '0'), 'เจ้าหน้าที่ ' + o.name, o.name, FP.DEMO_PASSWORD)));
    return users;
  }
  function freshDb() {
    const settings = clone(FP.DEFAULT_SETTINGS);
    // ถ้าเชื่อม Google Sheets ไว้ในไฟล์ env.local.js ให้เริ่มโดยไม่มีข้อมูลตัวอย่าง (ข้อมูลจริงจะดึงมาจากชีต)
    const connected = !!(FP.CONNECTION && FP.CONNECTION.gsheetUrl);
    return { schema: SCHEMA, settings, projects: connected ? [] : FP.sampleProjects(), users: defaultUsers(settings), deleted: [] };
  }

  function load() {
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
    if (!db || !db.settings || !Array.isArray(db.projects)) { db = freshDb(); save(); }
    db.settings = Object.assign(clone(FP.DEFAULT_SETTINGS), db.settings);
    migrate();
    return db;
  }

  // กฟข. ของโครงการ = เขตของหน่วยงานที่รับคำร้อง (คืน true ถ้าค่าเปลี่ยน)
  function setArea(p) {
    const a = FP.officeArea && FP.officeArea(p.office), v = a ? a.code : (p.area || '');
    if (p.area === v) return false;
    p.area = v; return true;
  }

  // ปรับข้อมูลรุ่นเก่าให้เข้ากับรุ่นปัจจุบัน
  function migrate() {
    let changed = false;
    // v2: ช่องค่าใช้จ่ายที่แจ้งลูกค้า
    const samples = FP.sampleProjects();
    db.projects.forEach(p => {
      FP.FEE_MILESTONES.forEach(m => {
        if (p[m.feeField] !== undefined) return;
        const s = samples.find(x => x.id === p.id);
        p[m.feeField] = s && p.dates[m.key] ? s[m.feeField] : '';
        changed = true;
      });
    });
    // v3: ผู้ใช้งานและ login (แทนตัวเลือก "ผู้ใช้งาน" เดิม)
    if (!Array.isArray(db.users) || !db.users.length) { db.users = defaultUsers(db.settings); changed = true; }
    if ('role' in db) { delete db.role; changed = true; }
    // v4: เอา SLA ออกจากระบบ
    ['sla', 'slaIsPlaceholder', 'warnRatio'].forEach(k => { if (k in db.settings) { delete db.settings[k]; changed = true; } });
    // v7: ปรับเป็นกระบวนงาน 10 ขั้นตามเอกสาร 2.2 (ต้องทำก่อนลบ key ที่ยกเลิกด้านล่าง)
    if ((db.schema || 0) < 7) {
      const fresh = FP.sampleProjects();
      const now = new Date().toISOString();
      db.projects = db.projects.map(p => {
        const s = FP.isSampleId(p.id) && fresh.find(x => x.id === p.id);
        if (s) return s;                                   // ข้อมูลตัวอย่าง: สร้างใหม่ตามขั้นตอนใหม่
        const d = p.dates = p.dates || {};
        p.notes = p.notes || {}; p.except = p.except || {};
        if (d.m7 && !d.m11) d.m11 = d.m7;                  // ส่งแฟ้ม ผกส./เริ่มก่อสร้าง → รับชำระเงิน/วางประกัน (ใกล้เคียงที่สุด)
        if (d.m9 && !d.m12) d.m12 = d.m9;                  // ติดตั้งมิเตอร์ (เดิม) → ตรวจสอบมาตรฐาน
        if (d.m10) { d.m12 = d.m12 || d.m10; d.m13 = d.m13 || d.m10; }
        delete d.m7; delete d.m9;
        // เติมขั้นที่ว่างแต่มีขั้นหลังกรอกแล้ว ด้วยวันที่ของขั้นถัดไป เพื่อให้ลำดับต่อเนื่อง
        let next = null;
        for (let i = FP.MILESTONES.length - 1; i >= 0; i--) {
          const k = FP.MILESTONES[i].key;
          if (d[k]) next = d[k]; else if (next) d[k] = next;
        }
        if (p.issue) {                                     // ปัญหา/อุปสรรคเดิม (ทั้งโครงการ) → ขั้นที่กำลังดำเนินการ
          const st = FP.calc.state(p, db.settings);
          const k = st.running ? st.running.seg.to.key : FP.MILESTONES[Math.max(0, st.li)].key;
          p.notes[k] = p.notes[k] ? p.notes[k] + ' / ' + p.issue : p.issue;
        }
        delete p.issue;
        p.updatedAt = now;                                 // ให้ซิงก์ส่งรูปแบบใหม่ขึ้น Google Sheets
        p.updatedBy = 'ระบบ (ปรับเป็นกระบวนงาน 10 ขั้น)';
        return p;
      });
      db.settings.dayMode = 'working';                     // SLA เป็นวันทำการ
      db.schema = 7; changed = true;
    }
    // v8: พิกัดโครงการ (ละติจูด/ลองจิจูด) สำหรับแผนที่หน้าภาพรวม — ข้อมูลตัวอย่างเติมพิกัดสมมติให้
    if ((db.schema || 0) < 8) {
      const fresh = FP.sampleProjects();
      db.projects.forEach(p => {
        const s = FP.isSampleId(p.id) && fresh.find(x => x.id === p.id);
        if (s && !p.lat && !p.lng) { p.lat = s.lat; p.lng = s.lng; }
      });
      db.schema = 8; changed = true;
    }
    // v9: โครงการเดโมที่อยู่ใน Google Sheet (demo001…) ใส่พิกัดสมมติชุดเดียวกับข้อมูลตัวอย่าง
    // และปรับเวลาแก้ไข เพื่อให้ซิงก์ส่งพิกัดขึ้น Sheet (เพิ่มคอลัมน์ละติจูด/ลองจิจูดให้เอง)
    if ((db.schema || 0) < 9) {
      const now = new Date().toISOString();
      db.projects.forEach(p => {
        const m = /^demo(\d+)$/.exec(String(p.id || '')), c = m && FP.SAMPLE_COORDS[Number(m[1]) - 1];
        if (!c || (p.lat !== undefined && p.lat !== '' && p.lat !== null)) return;
        p.lat = c[0]; p.lng = c[1];
        p.updatedAt = now; p.updatedBy = 'ระบบ (เพิ่มพิกัดโครงการเดโม)';
      });
      db.schema = 9; changed = true;
    }
    // v10: ค่าสำรวจหรือค่าตรวจสอบแบบเป็นอัตราคงที่ 5,350.00 บาท — ปรับทุกโครงการ และให้ซิงก์ส่งค่าใหม่ขึ้น Sheet
    if ((db.schema || 0) < 10) {
      const now = new Date().toISOString();
      db.projects.forEach(p => {
        if (FP.applyFixedFees(p) && !FP.isSampleId(p.id)) { p.updatedAt = now; p.updatedBy = 'ระบบ (ค่าสำรวจคงที่ 5,350 บาท)'; }
      });
      db.schema = 10; changed = true;
    }
    // v11: เก็บ กฟข. ของโครงการ (จากหน่วยงานที่รับคำร้อง) ให้มีในคอลัมน์ Excel/Sheet
    if ((db.schema || 0) < 11) {
      const now = new Date().toISOString();
      db.projects.forEach(p => {
        if (setArea(p) && !FP.isSampleId(p.id)) { p.updatedAt = now; p.updatedBy = 'ระบบ (เพิ่ม กฟข.)'; }
      });
      db.schema = 11; changed = true;
    }
    // v12: เลขที่คำร้องตัวอย่าง/เดโม REQ-69-001 → รูปแบบ Y2 126900000001 (12 หลัก ขึ้นต้นด้วย 12)
    if ((db.schema || 0) < 12) {
      const now = new Date().toISOString();
      db.projects.forEach(p => {
        const m = /^REQ-69-(\d{3})$/.exec(String(p.requestNo || ''));
        if (!m || !/^(sample|demo)\d+$/.test(String(p.id || ''))) return;
        p.requestNo = '126900000' + m[1];
        if (!FP.isSampleId(p.id)) { p.updatedAt = now; p.updatedBy = 'ระบบ (เลขที่คำร้อง Y2)'; }
      });
      db.schema = 12; changed = true;
    }
    db.projects.forEach(p => { if (!p.notes) { p.notes = {}; changed = true; } if (!p.except) { p.except = {}; changed = true; } });
    // v5: ยกเลิกขั้นตอน "กฟส. เริ่มสำรวจออกแบบประมาณการ" (m4) และ m7, m9 (v7)
    db.projects.forEach(p => FP.REMOVED_MILESTONES.forEach(k => { if (p.dates && k in p.dates) { delete p.dates[k]; changed = true; } }));
    // v6: เชื่อมต่อ Google Sheets และรายการโครงการที่ถูกลบ (สำหรับซิงก์)
    if (!db.settings.gsheet) { db.settings.gsheet = { url: '', key: '', auto: false, lastSync: '' }; changed = true; }
    if (!Array.isArray(db.deleted)) { db.deleted = []; changed = true; }
    if (changed) save();
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

  function newId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  const findUser = username => db.users.find(u => u.username.toLowerCase() === String(username || '').trim().toLowerCase()) || null;

  return {
    load,
    get settings() { return db.settings; },
    get projects() { return db.projects; },
    get users() { return db.users; },

    // ---------- session ----------
    currentUser() { return findUser(sessionStorage.getItem(SESSION_KEY)); },
    login(username, password) {
      const u = findUser(username);
      if (!u || u.hash !== hashPw(password, u.salt)) return null;
      sessionStorage.setItem(SESSION_KEY, u.username);
      return u;
    },
    logout() { sessionStorage.removeItem(SESSION_KEY); },

    // ---------- ผู้ใช้งาน ----------
    addUser(username, name, role, password) {
      if (findUser(username)) throw new Error('มีชื่อผู้ใช้นี้แล้ว');
      db.users.push(makeUser(username.trim(), name.trim(), role, password));
      save();
    },
    setPassword(username, password) {
      const u = findUser(username); if (!u) throw new Error('ไม่พบผู้ใช้');
      u.salt = Math.random().toString(36).slice(2, 10); u.hash = hashPw(password, u.salt); save();
    },
    checkPassword(username, password) { const u = findUser(username); return !!u && u.hash === hashPw(password, u.salt); },
    deleteUser(username) { db.users = db.users.filter(u => u.username !== username); save(); },

    // ---------- โครงการ ----------
    getProject(id) { return db.projects.find(p => p.id === id) || null; },
    upsertProject(p, byUser) {
      FP.applyFixedFees(p); setArea(p);
      p.updatedAt = new Date().toISOString();
      p.updatedBy = byUser || '';
      if (!p.id) { p.id = newId(); p.createdAt = p.updatedAt; db.projects.push(p); }
      else {
        const i = db.projects.findIndex(x => x.id === p.id);
        if (i >= 0) db.projects[i] = p; else db.projects.push(p);
      }
      save();
      return p;
    },
    deleteProject(id) {
      db.projects = db.projects.filter(p => p.id !== id);
      if (!db.deleted.includes(id)) db.deleted.push(id);   // จำไว้เพื่อลบใน Google Sheets ตอนซิงก์
      save();
    },
    // ใส่โครงการตามที่ได้รับมา (จาก Google Sheets) โดยไม่เปลี่ยนเวลาแก้ไข
    putRaw(p) {
      FP.applyFixedFees(p); setArea(p);
      const i = db.projects.findIndex(x => x.id === p.id);
      if (i >= 0) db.projects[i] = p; else db.projects.push(p);
      save();
    },
    // ลบข้อมูลตัวอย่าง (รหัสขึ้นต้นด้วย "sample") ออกจากเครื่อง — ใช้เมื่อเชื่อม Google Sheets แล้ว
    removeSamples() {
      const n = db.projects.length;
      db.projects = db.projects.filter(p => !FP.isSampleId(p.id));
      if (db.projects.length !== n) save();
      return n - db.projects.length;
    },
    get deleted() { return db.deleted.slice(); },
    clearDeleted(ids) { db.deleted = db.deleted.filter(x => !ids.includes(x)); save(); },
    setSyncInfo(iso) { db.settings.gsheet = Object.assign({}, db.settings.gsheet, { lastSync: iso }); save(); },
    saveSettings(s) { db.settings = s; save(); },

    // ---------- สำรอง/นำเข้า ----------
    exportJSON() { return JSON.stringify({ schema: db.schema, settings: db.settings, projects: db.projects, users: db.users }, null, 2); },
    importJSON(text) {
      const d = JSON.parse(text);
      if (!d || !d.settings || !Array.isArray(d.projects)) throw new Error('รูปแบบไฟล์ไม่ถูกต้อง');
      db.settings = Object.assign(clone(FP.DEFAULT_SETTINGS), d.settings);
      db.projects = d.projects;
      db.schema = d.schema || 0;
      if (Array.isArray(d.users) && d.users.length) db.users = d.users;
      migrate();
      save();
    },
    resetSample() { db = freshDb(); save(); },
    clearAll() { db.projects = []; save(); },
    newId,
  };
})();
