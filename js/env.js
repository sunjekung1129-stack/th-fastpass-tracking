// ค่าตั้งต้นของระบบ (env) — ไฟล์นี้ขึ้น GitHub ได้ จึงต้องเป็นค่าว่างเสมอ
// ค่าจริง (URL ของ Google Apps Script Web App และรหัสเชื่อมต่อ) ให้ใส่ใน js/env.local.js
// ซึ่งอยู่ใน .gitignore (ไม่ถูกส่งขึ้น GitHub) แล้วแจกทั้งโฟลเดอร์รวม env.local.js ให้ กฟส.
// คัดลอกไฟล์นี้เป็น js/env.local.js แล้วแก้ค่าได้เลย
// (ถ้าตั้งค่าในหน้า "ตั้งค่า" ของเครื่องใด ค่านั้นจะใช้แทนค่าในไฟล์เฉพาะเครื่องนั้น)
// วิธีสร้าง Web App ดูที่ google-apps-script/วิธีตั้งค่า.md
window.FP = window.FP || {};
FP.CONNECTION = {
  gsheetUrl: '',     // URL ของ Web App (ลงท้ายด้วย /exec)
  gsheetKey: '',     // ต้องตรงกับ API_KEY ในสคริปต์ Code.gs
  autoSync: true,    // ซิงก์อัตโนมัติเมื่อเข้าสู่ระบบ และทุกครั้งที่บันทึก/ลบ
};
