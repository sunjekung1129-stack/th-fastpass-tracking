/**
 * PEA Thailand FastPass — ตัวเชื่อมระหว่างหน้าเว็บกับ Google Sheets
 * วางโค้ดนี้ใน Extensions > Apps Script ของ Google Sheet แล้ว Deploy เป็น Web App
 * ดูขั้นตอนเต็มใน "วิธีตั้งค่า.md"
 */

// รหัสเชื่อมต่อ: เปลี่ยนเป็นข้อความลับของคุณเอง และใส่ค่าเดียวกันในหน้า "ตั้งค่า" ของระบบ
const API_KEY = 'เปลี่ยนเป็นรหัสลับของคุณ';
const SHEET_NAME = 'โครงการ';
const UPDATED_AT_HEADER = 'แก้ไขล่าสุดเมื่อ';
const UPDATED_BY_HEADER = 'แก้ไขล่าสุดโดย';

function doGet(e) { return handle_(e && e.parameter ? e.parameter : {}); }

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'รูปแบบข้อมูลไม่ถูกต้อง' }); }
  return handle_(body);
}

function handle_(req) {
  // ตรวจว่ายังเป็นข้อความเริ่มต้น (ขึ้นต้นด้วย "เปลี่ยน") หรือว่าง
  if (!API_KEY || String(API_KEY).indexOf('เปลี่ยน') === 0) return out_({ ok: false, error: 'ยังไม่ได้ตั้งค่า API_KEY ในสคริปต์ (บรรทัด const API_KEY)' });
  if (req.key !== API_KEY) return out_({ ok: false, error: 'รหัสเชื่อมต่อไม่ถูกต้อง' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    switch (req.action) {
      case 'ping': return out_({ ok: true, sheet: SpreadsheetApp.getActive().getName(), rows: Math.max(0, sheet_().getLastRow() - 1) });
      case 'pull': return out_(Object.assign({ ok: true }, readAll_()));
      case 'upsert': return out_({ ok: true, count: upsert_(req.headers || [], req.rows || [], req.matchHeader) });
      case 'delete': return out_({ ok: true, count: removeIds_(req.ids || []) });
      default: return out_({ ok: false, error: 'ไม่รู้จักคำสั่ง ' + req.action });
    }
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

// อ่านทุกแถวเป็นข้อความตามที่แสดงในชีต (เลี่ยงปัญหาเขตเวลาของวันที่)
function readAll_() {
  const sh = sheet_();
  const lr = sh.getLastRow(), lc = sh.getLastColumn();
  if (lr < 1 || lc < 1) return { headers: [], rows: [] };
  const v = sh.getRange(1, 1, lr, lc).getDisplayValues();
  return { headers: v[0], rows: v.slice(1).filter(r => r.some(c => c !== '')) };
}

// เพิ่มหัวคอลัมน์ที่ยังไม่มี และจัดรูปแบบแถวหัว
function ensureHeaders_(sh, headers) {
  const lc = sh.getLastColumn();
  let cur = lc ? sh.getRange(1, 1, 1, lc).getDisplayValues()[0] : [];
  const missing = headers.filter(h => cur.indexOf(h) < 0);
  if (missing.length) {
    sh.getRange(1, cur.length + 1, 1, missing.length).setValues([missing]);
    cur = cur.concat(missing);
    sh.getRange(1, 1, sh.getMaxRows(), cur.length).setNumberFormat('@');   // เก็บทุกช่องเป็นข้อความ
    sh.getRange(1, 1, 1, cur.length).setFontWeight('bold').setBackground('#efe8f6').setWrap(true);
    sh.setFrozenRows(1);
  }
  return cur;
}

// เพิ่มหรือแก้ไขแถว จับคู่ด้วยรหัสระบบ (คอลัมน์แรก) หรือเลขที่คำร้องถ้ายังไม่มีรหัส
function upsert_(headers, rows, matchHeader) {
  if (!headers.length) return 0;
  const sh = sheet_();
  const cur = ensureHeaders_(sh, headers);
  const idCol = cur.indexOf(headers[0]);
  const matchCol = matchHeader ? cur.indexOf(matchHeader) : -1;
  const lr = sh.getLastRow();
  const existing = lr > 1 ? sh.getRange(2, 1, lr - 1, cur.length).getDisplayValues() : [];
  rows.forEach(r => {
    const id = String(r[0] || '');
    let at = existing.findIndex(x => id && x[idCol] === id);
    if (at < 0 && matchCol >= 0) {
      const reqNo = String(r[headers.indexOf(matchHeader)] || '');
      at = existing.findIndex(x => !x[idCol] && reqNo && x[matchCol] === reqNo);
    }
    const line = at >= 0 ? existing[at].slice() : new Array(cur.length).fill('');
    headers.forEach((h, i) => { line[cur.indexOf(h)] = r[i] === null || r[i] === undefined ? '' : String(r[i]); });
    if (at >= 0) { sh.getRange(at + 2, 1, 1, cur.length).setValues([line]); existing[at] = line; }
    else { sh.getRange(sh.getLastRow() + 1, 1, 1, cur.length).setNumberFormat('@').setValues([line]); existing.push(line); }
  });
  return rows.length;
}

function removeIds_(ids) {
  const sh = sheet_();
  const lr = sh.getLastRow();
  if (lr < 2 || !ids.length) return 0;
  const col = sh.getRange(2, 1, lr - 1, 1).getDisplayValues().map(r => r[0]);
  let n = 0;
  for (let i = col.length - 1; i >= 0; i--) {
    if (ids.indexOf(col[i]) >= 0) { sh.deleteRow(i + 2); n++; }
  }
  return n;
}

// เมื่อมีคนแก้ข้อมูลในชีตโดยตรง: บันทึกเวลาแก้ไข เพื่อให้หน้าเว็บรู้ว่าแถวนี้ใหม่กว่า
function onEdit(e) {
  const sh = e.range.getSheet();
  if (sh.getName() !== SHEET_NAME || e.range.getRow() < 2) return;
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0];
  const atCol = head.indexOf(UPDATED_AT_HEADER) + 1, byCol = head.indexOf(UPDATED_BY_HEADER) + 1;
  if (!atCol) return;
  const editedCols = [];
  for (let c = e.range.getColumn(); c <= e.range.getLastColumn(); c++) editedCols.push(c);
  if (editedCols.every(c => c === atCol || c === byCol)) return;
  for (let r = e.range.getRow(); r <= e.range.getLastRow(); r++) {
    sh.getRange(r, atCol).setValue(new Date().toISOString());
    if (byCol) sh.getRange(r, byCol).setValue('แก้ไขใน Google Sheets');
  }
}
