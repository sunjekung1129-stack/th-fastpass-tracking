// การตั้งค่าคงที่ของระบบติดตามโครงการ PEA Thailand FastPass (22–33 kV)
window.FP = window.FP || {};

// กระบวนงานการขอใช้ไฟฟ้าระดับแรงดัน 22–33 kV สำหรับโครงการลงทุนสำคัญ Thailand FastPass (เอกสาร 2.2)
// 10 ขั้นตอน — วันที่ที่บันทึก = วันที่ขั้นนั้นดำเนินการเสร็จ ต้องกรอกตามลำดับและห้ามย้อนหลังขั้นก่อนหน้า
// actor = ผู้ดำเนินการขั้นนี้, unit = หน่วยงานผู้รับผิดชอบตามเอกสาร
// sla   = ระยะเวลามาตรฐาน (วันทำการ) นับจากวันที่ของขั้นก่อนหน้าถึงวันที่ของขั้นนี้ (เฉพาะขั้นของ PEA)
// note  = งานคู่ขนานที่อาจทำให้ล่าช้า (ใช้ "วันยกเว้น" หักออกจากการนับ SLA ได้)
// หมายเหตุ: key 'm4', 'm7', 'm9' ถูกยกเลิกแล้ว — ห้ามนำกลับมาใช้ใหม่ (key ไม่จำเป็นต้องเรียงตามเลข)
FP.MILESTONES = [
  { key: 'm1',  actor: 'customer', label: 'ยื่นขอใช้ไฟฟ้าพร้อมจัดส่งเอกสาร',                     short: 'ยื่นคำร้อง',
    unit: 'ผู้ขอใช้ไฟฟ้า' },
  { key: 'm2',  actor: 'pea',      label: 'รับคำร้องและแจ้งค่าสำรวจหรือค่าตรวจสอบแบบ',            short: 'แจ้งค่าสำรวจ',      sla: 1,
    unit: 'กนล. กฟน./กฟข./กฟส.(L/M)', feeField: 'surveyFee', feeLabel: 'ค่าสำรวจหรือค่าตรวจสอบแบบที่แจ้ง' },
  { key: 'm3',  actor: 'customer', label: 'ชำระเงินค่าสำรวจหรือค่าตรวจสอบแบบ',                   short: 'ชำระค่าสำรวจ',
    unit: 'ผู้ขอใช้ไฟฟ้า' },
  { key: 'm5',  actor: 'pea',      label: 'สำรวจ ประมาณการค่าใช้จ่าย และแจ้งค่าใช้จ่ายงานขยายเขต', short: 'แจ้งค่าขยายเขต',    sla: 5,
    unit: 'กนล. กฟข.', feeField: 'constructionFee', feeLabel: 'ค่าใช้จ่ายงานขยายเขตที่แจ้ง',
    note: 'หน่วยงานภายนอก (อปท.) พิจารณาอนุญาตใช้พื้นที่/เขตทาง (ถ้ามี)' },
  { key: 'm6',  actor: 'customer', label: 'ชำระค่าใช้จ่ายพร้อมวางหลักประกัน',                    short: 'ชำระค่าขยายเขต',
    unit: 'ผู้ขอใช้ไฟฟ้า' },
  { key: 'm11', actor: 'pea',      label: 'รับชำระเงินค่าใช้จ่ายและวางประกันการใช้ไฟฟ้า',          short: 'รับชำระ/วางประกัน', sla: 1,
    unit: 'กฟข./กฟส.(L/M)' },
  { key: 'm8',  actor: 'pea',      label: 'ก่อสร้างระบบจำหน่ายไฟฟ้าแล้วเสร็จ',                    short: 'ก่อสร้างเสร็จ',     sla: 27,
    unit: 'กฟข./กฟส.(L/M)' },
  { key: 'm12', actor: 'pea',      label: 'ตรวจสอบมาตรฐานการติดตั้งระบบไฟฟ้า',                   short: 'ตรวจสอบมาตรฐาน',   sla: 2,
    unit: 'กฟข./กฟส.(L/M)', note: 'ผู้ขอใช้ไฟฟ้าปรับปรุงระบบไฟฟ้าภายใน (ถ้ามี)' },
  { key: 'm13', actor: 'pea',      label: 'จัดทำสัญญาซื้อขายไฟฟ้า',                               short: 'ทำสัญญา',          sla: 1,
    unit: 'ผสบ./กฟข.' },
  { key: 'm10', actor: 'pea',      label: 'ติดตั้งมิเตอร์พร้อมจ่ายไฟฟ้า',                          short: 'จ่ายไฟ',            sla: 3,
    unit: 'กฟข./กฟส.(L/M)' },
];
FP.REMOVED_MILESTONES = ['m4', 'm7', 'm9'];
FP.SLA_TOTAL = FP.MILESTONES.reduce((a, m) => a + (m.sla || 0), 0);   // 40 วันทำการ

// 9 ช่วงเวลา ระหว่างขั้น i → i+1 (ช่วงที่ i ปิดด้วยขั้นที่ i+2 ตามเลขในเอกสาร)
// owner = ฝ่ายที่ต้องรับผิดชอบเวลาในช่วงนั้น (ใช้แยกเวลา PEA กับเวลารอลูกค้า)
// waiting = ข้อความสถานะสั้น, doing = ประโยค "อยู่ระหว่าง…" ใช้บนหน้าภาพรวม รายการ และรายละเอียด
FP.SEGMENTS = [
  { key: 's1', owner: 'pea',      waiting: 'รอ PEA แจ้งค่าสำรวจ',            doing: 'อยู่ระหว่างรับคำร้องและแจ้งค่าสำรวจ/ค่าตรวจสอบแบบ' },
  { key: 's2', owner: 'customer', waiting: 'รอลูกค้าชำระค่าสำรวจ',            doing: 'อยู่ระหว่างรอลูกค้าชำระค่าสำรวจ/ค่าตรวจสอบแบบ' },
  { key: 's3', owner: 'pea',      waiting: 'กำลังสำรวจและประมาณการ',          doing: 'อยู่ระหว่างสำรวจ ประมาณการ และแจ้งค่าใช้จ่ายงานขยายเขต' },
  { key: 's4', owner: 'customer', waiting: 'รอลูกค้าชำระค่าขยายเขต',           doing: 'อยู่ระหว่างรอลูกค้าชำระค่าใช้จ่ายและวางหลักประกัน' },
  { key: 's5', owner: 'pea',      waiting: 'รอรับชำระเงิน/วางประกัน',          doing: 'อยู่ระหว่างรับชำระเงินและวางประกันการใช้ไฟฟ้า' },
  { key: 's6', owner: 'pea',      waiting: 'กำลังก่อสร้างระบบจำหน่าย',         doing: 'อยู่ระหว่างก่อสร้างระบบจำหน่ายไฟฟ้า' },
  { key: 's7', owner: 'pea',      waiting: 'รอตรวจสอบมาตรฐาน',               doing: 'อยู่ระหว่างตรวจสอบมาตรฐานการติดตั้งระบบไฟฟ้า' },
  { key: 's8', owner: 'pea',      waiting: 'รอจัดทำสัญญา',                   doing: 'อยู่ระหว่างจัดทำสัญญาซื้อขายไฟฟ้า' },
  { key: 's9', owner: 'pea',      waiting: 'รอติดตั้งมิเตอร์/จ่ายไฟ',           doing: 'อยู่ระหว่างติดตั้งมิเตอร์และเตรียมจ่ายไฟ' },
].map((s, i) => Object.assign(s, {
  index: i,
  from: FP.MILESTONES[i],
  to: FP.MILESTONES[i + 1],
  sla: FP.MILESTONES[i + 1].sla || null,
  label: FP.MILESTONES[i].short + ' → ' + FP.MILESTONES[i + 1].short,
}));

// milestone ที่มีช่องค่าใช้จ่ายที่แจ้งลูกค้า (บาท)
FP.FEE_MILESTONES = FP.MILESTONES.filter(m => m.feeField);

FP.OWNER_LABEL = { pea: 'กฟส.', customer: 'ลูกค้า' };

FP.SECTORS = [
  'อิเล็กทรอนิกส์ขั้นสูง',
  'เทคโนโลยีอากาศยาน',
  'เครื่องจักรความแม่นยำสูงและระบบอัตโนมัติ',
  'พลาสติกรีไซเคิล',
  'อื่น ๆ',
];

FP.VOLTAGES = ['22', '33'];

// ค่าเริ่มต้นของการตั้งค่า
FP.DEFAULT_SETTINGS = {
  dayMode: 'working',           // 'working' = วันทำการ (จ.–ศ. ไม่รวมวันหยุดที่ระบุ — ใช้นับ SLA เสมอ), 'calendar' = วันปฏิทิน
  holidays: [],                 // ['2026-12-05', ...]
  gsheet: { url: '', key: '', auto: false, lastSync: '' },   // ค่าว่าง = ใช้ค่าจาก js/env.local.js (หรือ js/env.js)
  offices: [
    { name: 'กฟส.ปลวกแดง',  province: 'ระยอง' },
    { name: 'กฟส.บ้านค่าย',  province: 'ระยอง' },
    { name: 'กฟส.ศรีราชา',   province: 'ชลบุรี' },
    { name: 'กฟส.บ้านบึง',   province: 'ชลบุรี' },
    { name: 'กฟส.บางปะกง',  province: 'ฉะเชิงเทรา' },
    { name: 'กฟส.บางปะอิน', province: 'พระนครศรีอยุธยา' },
  ],
};

FP.CENTRAL_ROLE = '__central';
FP.DEMO_PASSWORD = 'fastpass';   // รหัสผ่านของบัญชีทดลองที่สร้างอัตโนมัติ (ต้นแบบเท่านั้น)

// กลุ่มขั้นตอนสำหรับแสดงในหน้าภาพรวม (span = จำนวนสถานี รวมสถานี "จ่ายไฟแล้ว")
FP.PHASES = [
  { label: 'รับคำร้อง สำรวจ และประมาณการ', span: 3 },
  { label: 'ชำระเงินและก่อสร้างระบบจำหน่าย', span: 3 },
  { label: 'ตรวจสอบ ทำสัญญา และจ่ายไฟ', span: 4 },
];
FP.STORAGE_KEY = 'peaFastPass.v1';

// คอลัมน์ข้อมูลโครงการ — ใช้ร่วมกันทั้งไฟล์ Excel และ Google Sheets (หัวคอลัมน์ภาษาไทย)
// type: text | number | date ; key ที่ขึ้นต้นด้วย "dates." / "except." / "notes." คือวันที่ / วันยกเว้น SLA / ปัญหา-อุปสรรค ของแต่ละขั้นตอน
FP.PROJECT_COLUMNS = [
  { key: 'id', header: 'รหัสระบบ (ห้ามแก้)', type: 'text', width: 18 },
  { key: 'requestNo', header: 'เลขที่คำร้อง', type: 'text', width: 16 },
  { key: 'boiNo', header: 'เลขที่ FastPass/BOI', type: 'text', width: 16 },
  { key: 'company', header: 'ลูกค้า/บริษัท', type: 'text', width: 34 },
  { key: 'projectName', header: 'ชื่อโครงการ', type: 'text', width: 30 },
  { key: 'sector', header: 'อุตสาหกรรม', type: 'text', width: 26 },
  { key: 'office', header: 'กฟส.', type: 'text', width: 16 },
  { key: 'province', header: 'จังหวัด', type: 'text', width: 14 },
  { key: 'voltage', header: 'แรงดัน (kV)', type: 'text', width: 10 },
  { key: 'loadKVA', header: 'โหลด (kVA)', type: 'number', width: 11 },
  { key: 'surveyFee', header: 'ค่าสำรวจออกแบบที่แจ้ง (บาท)', type: 'number', width: 16 },
  { key: 'constructionFee', header: 'ค่าก่อสร้างขยายเขตที่แจ้ง (บาท)', type: 'number', width: 18 },
].concat(FP.MILESTONES.map((m, i) => ({ key: 'dates.' + m.key, header: `${i + 1}. ${m.label}`, type: 'date', width: 16 })))
 .concat(FP.MILESTONES.filter(m => m.sla).map(m => ({ key: 'except.' + m.key, header: `${FP.MILESTONES.indexOf(m) + 1}. วันยกเว้น SLA (${m.short})`, type: 'number', width: 12 })))
 .concat(FP.MILESTONES.map((m, i) => ({ key: 'notes.' + m.key, header: `${i + 1}. ปัญหา/อุปสรรค (${m.short})`, type: 'text', width: 30 })))
 .concat([
  { key: 'contact', header: 'ผู้ประสานงานลูกค้า/โทร', type: 'text', width: 22 },
  { key: 'updatedBy', header: 'แก้ไขล่าสุดโดย', type: 'text', width: 20 },
  { key: 'updatedAt', header: 'แก้ไขล่าสุดเมื่อ', type: 'text', width: 22 },
]);
