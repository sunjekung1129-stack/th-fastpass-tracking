// เชื่อมข้อมูลกับ Excel (.xlsx) และ Google Sheets
// ทั้งสองแบบใช้คอลัมน์ชุดเดียวกัน (FP.PROJECT_COLUMNS) จึงสลับใช้กันได้
window.FP = window.FP || {};

// ---------- แปลงโครงการ <-> แถวตาราง ----------
FP.io = (function () {
  const COLS = FP.PROJECT_COLUMNS;
  const ID_HEADER = COLS[0].header;
  // key แบบซ้อน: "dates.m1", "notes.m1", "except.m2" → p.dates.m1 ฯลฯ
  const NESTED = ['dates', 'notes', 'except'];
  const split = key => { const i = key.indexOf('.'); return i > 0 && NESTED.includes(key.slice(0, i)) ? [key.slice(0, i), key.slice(i + 1)] : null; };
  const get = (p, key) => { const s = split(key); if (!s) return p[key]; const v = (p[s[0]] || {})[s[1]]; return v === null || v === undefined ? '' : v; };
  const put = (p, key, v) => { const s = split(key); if (!s) { p[key] = v; return; } p[s[0]] = p[s[0]] || {}; if (v === '' || v === null || v === undefined) delete p[s[0]][s[1]]; else p[s[0]][s[1]] = v; };

  function iso(y, m, d) {
    if (y > 2400) y -= 543;                       // ปี พ.ศ. → ค.ศ.
    if (!(y > 1900 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  // รับวันที่ได้หลายรูปแบบ: เลขวันที่ของ Excel, 2026-08-06, 6/8/2026, 6/8/2569
  function normDate(v) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number') {
      if (window.XLSX) { const d = XLSX.SSF.parse_date_code(v); return d ? iso(d.y, d.m, d.d) : null; }
      return null;
    }
    const s = String(v).trim();
    if (!s) return '';
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return iso(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
    if (m) return iso(+m[3], +m[2], +m[1]);
    return null;
  }
  function normNumber(v) {
    if (v === null || v === undefined || v === '') return '';
    const n = Number(String(v).replace(/[,\s฿บาท]/g, ''));
    return isNaN(n) ? null : n;
  }

  // แถวสำหรับเขียนลงตาราง (วันที่เป็นข้อความ YYYY-MM-DD)
  function projectToRow(p) { return COLS.map(c => { const v = get(p, c.key); return v === null || v === undefined ? '' : v; }); }
  const headers = () => COLS.map(c => c.header);

  // แปลงตาราง (หัวคอลัมน์ + แถว) เป็นโครงการ
  // คืนค่า [{ rowNo, project, present: Set(key), errors: [] }]
  function rowsToProjects(head, rows) {
    const idx = {};
    head.forEach((h, i) => { const k = String(h || '').trim(); const col = COLS.find(c => c.header === k); if (col) idx[col.key] = i; });
    if (!('requestNo' in idx)) throw new Error('ไม่พบคอลัมน์ "เลขที่คำร้อง" ในแถวแรกของตาราง');
    const out = [];
    rows.forEach((r, n) => {
      if (!r || !r.some(c => c !== '' && c !== null && c !== undefined)) return;
      const p = { dates: {}, notes: {}, except: {} }, errors = [], present = new Set();
      COLS.forEach(c => {
        if (!(c.key in idx)) return;
        present.add(c.key);
        const raw = r[idx[c.key]];
        if (c.type === 'date') {
          const d = normDate(raw);
          if (d === null) errors.push(`${c.header}: อ่านวันที่ "${raw}" ไม่ได้`);
          else put(p, c.key, d);
        } else if (c.type === 'number') {
          const v = normNumber(raw);
          if (v === null) errors.push(`${c.header}: "${raw}" ไม่ใช่ตัวเลข`); else put(p, c.key, v);
        } else {
          put(p, c.key, raw === null || raw === undefined ? '' : String(raw).trim());
        }
      });
      out.push({ rowNo: n + 2, project: p, present, errors });
    });
    return out;
  }

  return { COLS, ID_HEADER, normDate, normNumber, projectToRow, headers, rowsToProjects, get, put, split };
})();

// ---------- Excel ----------
FP.excel = (function () {
  const { calc } = FP;
  const MS = FP.MILESTONES, SEGS = FP.SEGMENTS;
  const serial = iso => calc.toUTC(iso) / 86400000 + 25569;   // เลขวันที่ของ Excel (ไม่ขึ้นกับเขตเวลา)

  // สร้างไฟล์ .xlsx จากรายการโครงการ (rows = [{p, s}])
  function exportWorkbook(rows, filename, opts = {}) {
    if (!window.XLSX) throw new Error('ไม่พบไลบรารี Excel (vendor/xlsx.full.min.js)');
    const cols = FP.io.COLS;
    const unit = FP.store.settings.dayMode === 'working' ? 'วันทำการ' : 'วัน';
    const calcHead = ['(คำนวณ) ขั้นตอนปัจจุบัน', '(คำนวณ) สถานะ', `(คำนวณ) เวลารวม (${unit})`, `(คำนวณ) เวลา กฟส. (${unit})`, `(คำนวณ) เวลารอลูกค้า (${unit})`]
      .concat(SEGS.map(s => `(คำนวณ) ${s.label} (${unit})`))
      .concat(['(คำนวณ) ขั้นที่เกิน SLA', '(คำนวณ) รวมวันที่เกิน SLA (วันทำการ)']);
    const aoa = [cols.map(c => c.header).concat(opts.template ? [] : calcHead)];
    rows.forEach(({ p, s }) => {
      const line = cols.map(c => {
        const v = FP.io.get(p, c.key);
        if (c.type === 'date') return v ? { t: 'n', v: serial(v), z: 'dd/mm/yyyy' } : '';
        if (c.type === 'number') return v === '' || v === null || v === undefined ? '' : { t: 'n', v: Number(v), z: c.key === 'loadKVA' || c.key.startsWith('except.') ? '#,##0' : c.key === 'lat' || c.key === 'lng' ? '0.000000' : '#,##0.00' };
        return v === null || v === undefined ? '' : String(v);
      });
      if (!opts.template) {
        const st = { pea: 'รอ กฟส. ดำเนินการ', customer: 'รอลูกค้า', done: 'จ่ายไฟแล้ว', empty: 'ยังไม่บันทึก' }[s.overall];
        line.push(s.stepLabel, st, s.totalDays, s.peaDays, s.customerDays, ...s.segs.map(x => x.days === null ? '' : x.days),
          s.slaOver.map(x => `ขั้น ${x.seg.index + 2} (+${x.over})`).join(', '), s.slaOverDays);
      }
      aoa.push(line);
    });
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = cols.map(c => ({ wch: c.width })).concat(opts.template ? [] : calcHead.map(() => ({ wch: 18 })));
    ws['!freeze'] = { xSplit: 4, ySplit: 1 };
    ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(1, aoa.length - 1), c: aoa[0].length - 1 } }) };

    const help = [
      ['วิธีใช้ไฟล์นี้'],
      [''],
      ['1. แก้ไขหรือเพิ่มแถวในแผ่นงาน "โครงการ" แล้วนำเข้าที่หน้า "รายการโครงการ" → นำเข้า Excel'],
      ['2. ห้ามแก้คอลัมน์ "รหัสระบบ (ห้ามแก้)" — แถวใหม่ให้เว้นว่างไว้ ระบบจะสร้างให้'],
      ['3. ระบบจับคู่โครงการเดิมด้วย "รหัสระบบ" หรือ "เลขที่คำร้อง"'],
      ['4. วันที่กรอกได้ทั้งแบบวันที่ของ Excel, วว/ดด/ปปปป (ค.ศ. หรือ พ.ศ.) หรือ ปปปป-ดด-วว'],
      ['5. วันที่ต้องเรียงตามลำดับขั้นตอน ห้ามข้ามขั้น และห้ามย้อนหลังวันที่ของขั้นก่อนหน้า'],
      ['   "วันยกเว้น SLA" = จำนวนวันทำการที่ไม่นับใน SLA ของขั้นนั้น (เช่น รอหน่วยงานภายนอก) ใส่คู่กับ "ปัญหา/อุปสรรค"'],
      ['6. คอลัมน์ที่ขึ้นต้นด้วย "(คำนวณ)" เป็นค่าที่ระบบคำนวณให้ ไม่ถูกนำเข้า'],
      ['7. ผู้ใช้ กฟส. นำเข้าได้เฉพาะโครงการของ กฟส. ตัวเอง'],
      [''],
      ['ขั้นตอนทั้งหมด'],
      ...MS.map((m, i) => [`${i + 1}. ${m.label} (${m.unit})${m.sla ? ` SLA ${m.sla} วันทำการ` : ''}`]),
      [''],
      [`ส่งออกเมื่อ ${new Date().toLocaleString('th-TH')}`],
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(help);
    ws2['!cols'] = [{ wch: 90 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'โครงการ');
    XLSX.utils.book_append_sheet(wb, ws2, 'วิธีใช้');
    XLSX.writeFile(wb, filename, { compression: true });
  }

  // อ่านไฟล์ .xlsx / .csv → ผลลัพธ์จาก FP.io.rowsToProjects
  async function readFile(file) {
    if (!window.XLSX) throw new Error('ไม่พบไลบรารี Excel (vendor/xlsx.full.min.js)');
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const name = wb.SheetNames.includes('โครงการ') ? 'โครงการ' : wb.SheetNames[0];
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: '' });
    if (!aoa.length) throw new Error('ไฟล์ว่างเปล่า');
    return FP.io.rowsToProjects(aoa[0], aoa.slice(1));
  }

  return { exportWorkbook, readFile };
})();

// ---------- นำเข้าแถว (ใช้ทั้ง Excel และ Google Sheets) ----------
// รวมข้อมูลจากตารางเข้ากับโครงการที่มีอยู่ คืนสรุปผล { added, updated, unchanged, skipped:[{rowNo, reason}] }
FP.importRows = function (parsed, user, source) {
  const { store, calc } = FP;
  const central = user.role === FP.CENTRAL_ROLE;
  const res = { added: 0, updated: 0, unchanged: 0, skipped: [] };
  const seen = new Set();
  parsed.forEach(({ rowNo, project: incoming, present, errors }) => {
    const label = incoming.requestNo || `แถว ${rowNo}`;
    if (errors.length) { res.skipped.push({ rowNo, label, reason: errors.join(' · ') }); return; }
    const existing = (incoming.id && store.getProject(incoming.id)) ||
      store.projects.find(p => incoming.requestNo && p.requestNo === incoming.requestNo) || null;
    if (existing && seen.has(existing.id)) { res.skipped.push({ rowNo, label, reason: 'ซ้ำกับแถวก่อนหน้าในไฟล์' }); return; }
    const merged = existing ? JSON.parse(JSON.stringify(existing)) : { id: null, dates: {}, notes: {}, except: {}, sector: FP.SECTORS[0], voltage: '22' };
    present.forEach(k => {
      if (k === 'id' || k === 'updatedAt' || k === 'updatedBy') return;
      FP.io.put(merged, k, FP.io.get(incoming, k));   // ช่องที่มีในไฟล์: ว่าง = ลบค่าเดิม
    });
    if (!central) {
      if (!merged.office) merged.office = user.role;
      if (merged.office !== user.role || (existing && existing.office !== user.role)) {
        res.skipped.push({ rowNo, label, reason: `เป็นโครงการของ ${merged.office || existing.office} (นำเข้าได้เฉพาะ ${user.role})` }); return;
      }
    }
    if (!FP.isKnownOffice(merged.office)) { res.skipped.push({ rowNo, label, reason: `ไม่รู้จักหน่วยงาน "${merged.office}" (ต้องเป็นชื่อ กฟส./กฟจ. หรือรหัส กฟข. ตามรายชื่อของ กฟภ.)` }); return; }
    if (!merged.province) merged.province = (store.settings.offices.find(o => o.name === merged.office) || {}).province || ((/^กฟจ\.(.+)$/.exec(merged.office) || [])[1]) || '';
    const errs = calc.validate(merged);
    if (errs.length) { res.skipped.push({ rowNo, label, reason: errs.join(' · ') }); return; }
    const strip = o => JSON.stringify(Object.assign({}, o, { updatedAt: '', updatedBy: '', createdAt: '' }));
    if (existing && strip(existing) === strip(merged)) { res.unchanged++; seen.add(existing.id); return; }
    const saved = store.upsertProject(merged, `${user.name} (${source})`);
    seen.add(saved.id);
    if (existing) res.updated++; else res.added++;
  });
  return res;
};

// ---------- Google Sheets (ผ่าน Google Apps Script Web App) ----------
FP.gsheet = (function () {
  const conf = () => {
    const s = FP.store.settings.gsheet || {};
    const c = FP.CONNECTION || {};
    return { url: (s.url || c.gsheetUrl || '').trim(), key: (s.key || c.gsheetKey || '').trim(),
      auto: s.url ? !!s.auto : !!c.autoSync };
  };
  const configured = () => !!conf().url;

  async function call(action, payload) {
    const { url, key } = conf();
    if (!url) throw new Error('ยังไม่ได้ตั้งค่าการเชื่อมต่อ Google Sheets');
    let res;
    try {
      if (payload) {
        // ส่งเป็น text/plain เพื่อไม่ให้เบราว์เซอร์ต้องขออนุญาต CORS ก่อน (preflight)
        res = await fetch(url, { method: 'POST', body: JSON.stringify(Object.assign({ action, key }, payload)) });
      } else {
        res = await fetch(`${url}${url.includes('?') ? '&' : '?'}action=${encodeURIComponent(action)}&key=${encodeURIComponent(key)}`);
      }
    } catch (e) { throw new Error('เชื่อมต่อไม่ได้ — ตรวจสอบอินเทอร์เน็ตและ URL ของ Web App'); }
    let data;
    try { data = await res.json(); } catch (e) { throw new Error('Web App ตอบกลับไม่ถูกต้อง — ตรวจสอบว่า Deploy เป็น "ทุกคน (Anyone)" แล้ว'); }
    if (!data.ok) throw new Error(data.error || 'เกิดข้อผิดพลาดที่ Google Sheets');
    return data;
  }

  const ping = () => call('ping');
  // matchHeader: ถ้าแถวใน Sheet ยังไม่มีรหัสระบบ ให้จับคู่ด้วยเลขที่คำร้องแทน
  const upsert = projects => (projects = projects.filter(p => !FP.isSampleId(p.id))).length === 0 ? Promise.resolve({ ok: true, count: 0 }) : call('upsert', { headers: FP.io.headers(), rows: projects.map(FP.io.projectToRow), matchHeader: 'เลขที่คำร้อง' });
  const remove = ids => call('delete', { ids });

  // ซิงก์ทั้งหมด: ดึงจาก Sheet → รวมกับในเครื่อง (ใครแก้ล่าสุดชนะ) → ส่งของที่ใหม่กว่าขึ้น Sheet → ลบรายการที่ถูกลบ
  async function syncAll() {
    const { store } = FP;
    const data = await call('pull');
    // ข้อมูลตัวอย่างใช้สาธิตเท่านั้น ห้ามส่งขึ้นชีตจริง — ลบออกจากเครื่องเมื่อเชื่อมต่อสำเร็จ
    store.removeSamples();
    const parsed = data.headers && data.headers.length ? FP.io.rowsToProjects(data.headers, data.rows || []) : [];
    const tomb = new Set(store.deleted);
    const remoteById = new Map();
    const newIds = new Set();
    let pulled = 0, pushed = 0;
    parsed.forEach(({ project: rp }) => {
      if (!rp.id && !rp.requestNo) return;              // แถวว่าง (ไม่มีทั้งรหัสระบบและเลขที่คำร้อง)
      if (!rp.id) {                                      // แถวที่เพิ่มเองใน Sheet: ใช้รหัสเดิมถ้าเลขที่คำร้องตรงกัน
        const same = rp.requestNo && store.projects.find(p => p.requestNo === rp.requestNo);
        rp.id = same ? same.id : store.newId();
        newIds.add(rp.id);
      }
      if (tomb.has(rp.id)) return;
      remoteById.set(rp.id, rp);
      const local = store.getProject(rp.id);
      if (!local || (rp.updatedAt || '') > (local.updatedAt || '')) {
        const merged = Object.assign({}, local || {}, rp, { dates: rp.dates || {}, notes: rp.notes || {}, except: rp.except || {} });
        store.putRaw(merged); pulled++;
      }
    });
    // ส่งขึ้น: โครงการที่ยังไม่มีใน Sheet, ที่ในเครื่องใหม่กว่า, และแถวใหม่จาก Sheet (เพื่อเขียนรหัสระบบกลับไป)
    const toPush = store.projects.filter(p => { if (FP.isSampleId(p.id)) return false; const r = remoteById.get(p.id); return !r || newIds.has(p.id) || (p.updatedAt || '') > (r.updatedAt || ''); });
    if (toPush.length) { await upsert(toPush); pushed = toPush.length; }
    if (tomb.size) { await remove([...tomb]); store.clearDeleted([...tomb]); }
    store.setSyncInfo(new Date().toISOString());
    return { pulled, pushed, removed: tomb.size };
  }

  return { conf, configured, ping, upsert, remove, syncAll };
})();
