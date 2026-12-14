// การคำนวณวันที่ ระยะเวลา และสถานะ SLA (วันทำการ หักวันยกเว้น) ของแต่ละโครงการ
window.FP = window.FP || {};

FP.calc = (function () {
  const DAY = 86400000;
  const MS = FP.MILESTONES;
  const SEGS = FP.SEGMENTS;

  // ใช้เวลา UTC เที่ยงคืนทั้งหมด เพื่อไม่ให้ timezone ทำให้วันเพี้ยน
  function toUTC(iso) {
    if (!iso) return null;
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }
  function fmtISO(t) { return new Date(t).toISOString().slice(0, 10); }
  function todayISO() {
    const n = new Date();
    return fmtISO(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
  }
  function addDays(iso, n) { return fmtISO(toUTC(iso) + n * DAY); }

  const thFmt = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });
  const thFmtLong = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  function thDate(iso, long) {
    if (!iso) return '–';
    return (long ? thFmtLong : thFmt).format(new Date(toUTC(iso)));
  }

  // จำนวนวันจาก a ถึง b (นับแบบ b − a)
  // โหมดวันทำการ: นับวันใน (a, b] ที่ไม่ใช่เสาร์–อาทิตย์และไม่อยู่ในรายการวันหยุด
  function between(a, b, settings) {
    const ta = toUTC(a), tb = toUTC(b);
    if (settings.dayMode !== 'working') return Math.round((tb - ta) / DAY);
    if (tb < ta) return -between(b, a, settings);
    const hol = new Set(settings.holidays || []);
    let c = 0;
    for (let t = ta + DAY; t <= tb; t += DAY) {
      const w = new Date(t).getUTCDay();
      if (w === 0 || w === 6) continue;
      if (hol.has(fmtISO(t))) continue;
      c++;
    }
    return c;
  }

  // ดัชนี milestone สุดท้ายที่กรอกต่อเนื่องจากขั้นแรก (−1 = ยังไม่มี)
  function lastIndex(p) {
    let li = -1;
    for (let i = 0; i < MS.length; i++) {
      if (p.dates && p.dates[MS[i].key]) li = i; else break;
    }
    return li;
  }

  // วันยกเว้นของขั้น (ไม่นับใน SLA) — จำนวนเต็มไม่ติดลบ
  function exceptOf(p, key) {
    const v = Number(((p.except || {})[key]));
    return isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }

  // สถานะของโครงการ ณ วันที่ today
  // overall: 'empty' = ยังไม่บันทึก, 'pea' = รอ กฟส. ดำเนินการ, 'customer' = รอลูกค้า, 'done' = จ่ายไฟแล้ว
  // แต่ละช่วงมีผล SLA: sla (วันทำการ), used = วันทำการที่ใช้ − วันยกเว้น, slaStatus 'ok' | 'over' | null (ไม่มี SLA)
  function state(p, settings, today) {
    today = today || todayISO();
    const li = lastIndex(p);
    const working = { dayMode: 'working', holidays: settings.holidays || [] };   // SLA นับเป็นวันทำการเสมอ
    const segs = SEGS.map((s, i) => {
      const a = p.dates[MS[i].key], b = p.dates[MS[i + 1].key];
      let phase = 'pending', days = null, end = null;
      if (i < li) { phase = 'done'; end = b; days = between(a, b, settings); }
      else if (i === li && li < MS.length - 1) { phase = 'running'; end = today; days = Math.max(0, between(a, today, settings)); }
      const out = { seg: s, phase, days, sla: s.sla, except: exceptOf(p, s.to.key), used: null, slaStatus: null, over: 0, left: null };
      if (s.sla && end) {
        out.used = Math.max(0, Math.max(0, between(a, end, working)) - out.except);
        out.over = Math.max(0, out.used - s.sla);
        out.left = Math.max(0, s.sla - out.used);
        out.slaStatus = out.over > 0 ? 'over' : 'ok';
      }
      return out;
    });
    const done = li === MS.length - 1;
    const running = segs.find(x => x.phase === 'running') || null;
    const sum = owner => segs.filter(x => x.days !== null && (!owner || x.seg.owner === owner))
      .reduce((acc, x) => acc + x.days, 0);
    const overall = li < 0 ? 'empty' : done ? 'done' : running.seg.owner;

    const slaOver = segs.filter(x => x.slaStatus === 'over');
    return {
      li, done, running, segs, overall, slaOver,
      slaOverDays: slaOver.reduce((a, x) => a + x.over, 0),
      totalDays: sum(), peaDays: sum('pea'), customerDays: sum('customer'),
      stepLabel: li < 0 ? 'ยังไม่ได้บันทึก' : done ? 'จ่ายไฟแล้ว' : running.seg.waiting,
    };
  }

  // ตรวจความถูกต้องก่อนบันทึก
  function validate(p, today) {
    today = today || todayISO();
    const errors = [];
    // เลขที่คำร้อง (คำร้อง Y2) กรอกในขั้นที่ 2 — บังคับเมื่อขั้นที่ 2 มีวันที่แล้ว
    const reqMs = MS.find(m => m.reqNoLabel);
    if (reqMs && p.dates && p.dates[reqMs.key] && !String(p.requestNo || '').trim())
      errors.push(`กรุณากรอก${reqMs.reqNoLabel} ในขั้นที่ ${MS.indexOf(reqMs) + 1}`);
    if (String(p.requestNo || '').trim() && !FP.Y2_PATTERN.test(FP.normReqNo(p.requestNo)))
      errors.push(`เลขที่คำร้อง Y2 "${p.requestNo}" ไม่ถูกต้อง ต้องเป็นตัวเลข 12 หลัก ขึ้นต้นด้วย 12`);
    if (!p.company || !p.company.trim()) errors.push('กรุณากรอกชื่อลูกค้า/บริษัท');
    if (!p.office) errors.push('กรุณาเลือก กฟข. และ กฟส. ที่รับคำร้อง');
    else if (FP.isKnownOffice && !FP.isKnownOffice(p.office)) errors.push(`ไม่รู้จักหน่วยงาน "${p.office}" กรุณาเลือก กฟข. และ กฟส. ที่รับคำร้องใหม่`);
    if (!p.dates.m1) errors.push('กรุณากรอกวันที่ลูกค้ายื่นคำร้อง');
    let gap = false;
    for (let i = 0; i < MS.length; i++) {
      const d = p.dates[MS[i].key];
      if (!d) { gap = true; continue; }
      if (gap) { errors.push(`"${MS[i].label}" มีวันที่ แต่ขั้นตอนก่อนหน้ายังไม่ได้กรอก — กรุณากรอกตามลำดับ`); break; }
      if (d > today) errors.push(`"${MS[i].label}" เป็นวันในอนาคต (${thDate(d)})`);
      if (i > 0) {
        const prev = p.dates[MS[i - 1].key];
        if (prev && d < prev) errors.push(`ขั้นที่ ${i + 1} "${MS[i].label}" (${thDate(d)}) ย้อนหลังขั้นที่ ${i} (${thDate(prev)}) — ห้ามใส่วันที่ย้อนหลังขั้นก่อนหน้า`);
      }
    }
    MS.forEach((m, i) => {
      const v = (p.except || {})[m.key];
      if (v === '' || v === null || v === undefined) return;
      if (!m.sla) { errors.push(`ขั้นที่ ${i + 1} ไม่มี SLA จึงไม่ต้องใส่วันยกเว้น`); return; }
      if (isNaN(v) || Number(v) < 0 || !Number.isInteger(Number(v))) errors.push(`วันยกเว้นของขั้นที่ ${i + 1} ต้องเป็นจำนวนเต็มไม่ติดลบ`);
    });
    // พิกัด: ไม่บังคับ แต่ถ้าใส่ต้องครบทั้งสองค่าและอยู่ในประเทศไทย
    const has = v => v !== '' && v !== null && v !== undefined;
    if (has(p.lat) || has(p.lng)) {
      const B = (FP.THMAP && FP.THMAP.bounds) || { lat0: 5.5, lat1: 20.5, lng0: 97.3, lng1: 105.7 };
      if (!has(p.lat) || !has(p.lng) || isNaN(p.lat) || isNaN(p.lng)) errors.push('พิกัดต้องมีทั้งละติจูดและลองจิจูด เช่น 12.9852, 101.1847');
      else if (p.lat < B.lat0 || p.lat > B.lat1 || p.lng < B.lng0 || p.lng > B.lng1) errors.push(`พิกัด ${p.lat}, ${p.lng} อยู่นอกประเทศไทย ตรวจสอบว่าใส่ละติจูดก่อนลองจิจูด`);
    }
    FP.FEE_MILESTONES.filter(m => m.feeFixed === undefined).forEach(m => {
      const v = p[m.feeField];
      if (v === '' || v === null || v === undefined) return;
      if (isNaN(v) || Number(v) < 0) errors.push(`${m.feeLabel} ต้องเป็นตัวเลขไม่ติดลบ`);
      else if (!p.dates[m.key]) errors.push(`กรอก${m.feeLabel}แล้ว แต่ยังไม่ได้กรอกวันที่ "${m.label}"`);
    });
    return errors;
  }

  return { toUTC, fmtISO, todayISO, addDays, thDate, between, lastIndex, exceptOf, state, validate };
})();
