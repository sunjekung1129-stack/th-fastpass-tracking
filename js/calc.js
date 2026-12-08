// การคำนวณวันที่ ระยะเวลา และสถานะ SLA ของแต่ละโครงการ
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

  // สถานะของโครงการ ณ วันที่ today
  // overall: 'empty' = ยังไม่บันทึก, 'pea' = รอ กฟส. ดำเนินการ, 'customer' = รอลูกค้า, 'done' = จ่ายไฟแล้ว
  function state(p, settings, today) {
    today = today || todayISO();
    const li = lastIndex(p);
    const segs = SEGS.map((s, i) => {
      const a = p.dates[MS[i].key], b = p.dates[MS[i + 1].key];
      let phase = 'pending', days = null;
      if (i < li) { phase = 'done'; days = between(a, b, settings); }
      else if (i === li && li < MS.length - 1) { phase = 'running'; days = Math.max(0, between(a, today, settings)); }
      return { seg: s, phase, days };
    });
    const done = li === MS.length - 1;
    const running = segs.find(x => x.phase === 'running') || null;
    const sum = owner => segs.filter(x => x.days !== null && (!owner || x.seg.owner === owner))
      .reduce((acc, x) => acc + x.days, 0);
    const overall = li < 0 ? 'empty' : done ? 'done' : running.seg.owner;

    return {
      li, done, running, segs, overall,
      totalDays: sum(), peaDays: sum('pea'), customerDays: sum('customer'),
      stepLabel: li < 0 ? 'ยังไม่ได้บันทึก' : done ? 'จ่ายไฟแล้ว' : running.seg.waiting,
    };
  }

  // ตรวจความถูกต้องก่อนบันทึก
  function validate(p, today) {
    today = today || todayISO();
    const errors = [];
    if (!p.requestNo || !p.requestNo.trim()) errors.push('กรุณากรอกเลขที่คำร้อง');
    if (!p.company || !p.company.trim()) errors.push('กรุณากรอกชื่อลูกค้า/บริษัท');
    if (!p.office) errors.push('กรุณาเลือก กฟส.');
    if (!p.dates.m1) errors.push('กรุณากรอกวันที่ลูกค้ายื่นคำร้อง');
    let gap = false;
    for (let i = 0; i < MS.length; i++) {
      const d = p.dates[MS[i].key];
      if (!d) { gap = true; continue; }
      if (gap) { errors.push(`"${MS[i].label}" มีวันที่ แต่ขั้นตอนก่อนหน้ายังไม่ได้กรอก — กรุณากรอกตามลำดับ`); break; }
      if (d > today) errors.push(`"${MS[i].label}" เป็นวันในอนาคต (${thDate(d)})`);
      if (i > 0) {
        const prev = p.dates[MS[i - 1].key];
        if (prev && d < prev) errors.push(`"${MS[i].label}" (${thDate(d)}) อยู่ก่อน "${MS[i - 1].label}" (${thDate(prev)})`);
      }
    }
    FP.FEE_MILESTONES.forEach(m => {
      const v = p[m.feeField];
      if (v === '' || v === null || v === undefined) return;
      if (isNaN(v) || Number(v) < 0) errors.push(`${m.feeLabel} ต้องเป็นตัวเลขไม่ติดลบ`);
      else if (!p.dates[m.key]) errors.push(`กรอก${m.feeLabel}แล้ว แต่ยังไม่ได้กรอกวันที่ "${m.label}"`);
    });
    return errors;
  }

  return { toUTC, fmtISO, todayISO, addDays, thDate, between, lastIndex, state, validate };
})();
