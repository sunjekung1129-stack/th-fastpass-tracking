// การตั้งค่าคงที่ของระบบติดตามโครงการ PEA Thailand FastPass (22–33 kV)
window.FP = window.FP || {};

// 9 เหตุการณ์ (milestone) ที่ กฟส. ต้องบันทึกวันที่ — ต้องกรอกตามลำดับ
// actor = ผู้ที่ทำให้เหตุการณ์นี้เกิดขึ้น
// หมายเหตุ: key 'm4' (กฟส. เริ่มสำรวจออกแบบประมาณการ) ถูกยกเลิกแล้ว — ห้ามนำ key นี้กลับมาใช้ใหม่
FP.MILESTONES = [
  { key: 'm1',  actor: 'customer', label: 'ลูกค้ายื่นคำร้อง',                              short: 'ยื่นคำร้อง' },
  { key: 'm2',  actor: 'pea',      label: 'กฟส. แจ้งค่าใช้จ่ายสำรวจออกแบบประมาณการ',     short: 'แจ้งค่าสำรวจ',
    feeField: 'surveyFee', feeLabel: 'ค่าสำรวจออกแบบประมาณการที่แจ้ง' },
  { key: 'm3',  actor: 'customer', label: 'ลูกค้าชำระค่าสำรวจออกแบบประมาณการ',           short: 'ชำระค่าสำรวจ' },
  { key: 'm5',  actor: 'pea',      label: 'กฟส. แจ้งค่าใช้จ่ายงานก่อสร้างขยายเขต',        short: 'แจ้งค่าก่อสร้าง',
    feeField: 'constructionFee', feeLabel: 'ค่าก่อสร้างขยายเขตที่แจ้ง' },
  { key: 'm6',  actor: 'customer', label: 'ลูกค้าชำระค่าก่อสร้างขยายเขต',                 short: 'ชำระค่าก่อสร้าง' },
  { key: 'm7',  actor: 'pea',      label: 'ส่งแฟ้มงานให้ ผกส./เริ่มก่อสร้างขยายเขต',       short: 'ส่งแฟ้ม ผกส./เริ่มก่อสร้าง' },
  { key: 'm8',  actor: 'pea',      label: 'ก่อสร้างแล้วเสร็จ',                             short: 'ก่อสร้างเสร็จ' },
  { key: 'm9',  actor: 'pea',      label: 'ติดตั้งมิเตอร์',                                short: 'ติดตั้งมิเตอร์' },
  { key: 'm10', actor: 'pea',      label: 'จ่ายไฟ',                                        short: 'จ่ายไฟ' },
];
FP.REMOVED_MILESTONES = ['m4'];

// 8 ช่วงเวลา ระหว่าง milestone i → i+1
// owner = ฝ่ายที่ต้องรับผิดชอบเวลาในช่วงนั้น (ใช้แยกเวลา PEA กับเวลารอลูกค้า)
// waiting = ข้อความสถานะเมื่อโครงการค้างอยู่ในช่วงนี้ (สั้น)
// doing   = ประโยค "อยู่ระหว่าง…" ใช้บนหน้าภาพรวม รายการ และรายละเอียด
FP.SEGMENTS = [
  { key: 's1', owner: 'pea',      waiting: 'รอ กฟส. แจ้งค่าสำรวจ',               doing: 'อยู่ระหว่าง กฟส. แจ้งค่าสำรวจออกแบบ' },
  { key: 's2', owner: 'customer', waiting: 'รอลูกค้าชำระค่าสำรวจ',               doing: 'อยู่ระหว่างรอลูกค้าชำระค่าสำรวจออกแบบ' },
  { key: 's3', owner: 'pea',      waiting: 'กำลังสำรวจออกแบบประมาณการ',          doing: 'อยู่ระหว่างสำรวจออกแบบประมาณการ' },
  { key: 's4', owner: 'customer', waiting: 'รอลูกค้าชำระค่าก่อสร้าง',              doing: 'อยู่ระหว่างรอลูกค้าชำระค่าก่อสร้างขยายเขต' },
  { key: 's5', owner: 'pea',      waiting: 'รอส่งแฟ้มงานให้ ผกส./เริ่มก่อสร้าง',   doing: 'อยู่ระหว่างส่งแฟ้มงานให้ ผกส. เพื่อเริ่มก่อสร้าง' },
  { key: 's6', owner: 'pea',      waiting: 'กำลังก่อสร้าง',                      doing: 'อยู่ระหว่างก่อสร้างขยายเขต' },
  { key: 's7', owner: 'pea',      waiting: 'รอติดตั้งมิเตอร์',                     doing: 'อยู่ระหว่างติดตั้งมิเตอร์' },
  { key: 's8', owner: 'pea',      waiting: 'รอจ่ายไฟ',                           doing: 'อยู่ระหว่างเตรียมจ่ายไฟ' },
].map((s, i) => Object.assign(s, {
  index: i,
  from: FP.MILESTONES[i],
  to: FP.MILESTONES[i + 1],
  label: FP.MILESTONES[i].short + ' → ' + FP.MILESTONES[i + 1].short,
}));

// milestone ที่มีช่องค่าใช้จ่ายที่แจ้งลูกค้า (บาท)
FP.FEE_MILESTONES = FP.MILESTONES.filter(m => m.feeField);

FP.OWNER_LABEL ={ pea: 'กฟส.', customer: 'ลูกค้า' };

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
  dayMode: 'calendar',          // 'calendar' = วันปฏิทิน, 'working' = วันทำการ (จ.–ศ. ไม่รวมวันหยุดที่ระบุ)
  holidays: [],                 // ['2026-12-05', ...]
  gsheet: { url: '', key: '', auto: false, lastSync: '' },   // ค่าว่าง = ใช้ค่าจาก js/connection.js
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
  { label: 'สำรวจออกแบบประมาณการ', span: 3 },
  { label: 'ก่อสร้างขยายเขต', span: 3 },
  { label: 'ติดตั้งมิเตอร์และจ่ายไฟ', span: 3 },
];
FP.STORAGE_KEY = 'peaFastPass.v1';

// คอลัมน์ข้อมูลโครงการ — ใช้ร่วมกันทั้งไฟล์ Excel และ Google Sheets (หัวคอลัมน์ภาษาไทย)
// type: text | number | date ; key ที่ขึ้นต้นด้วย "dates." คือวันที่ของแต่ละขั้นตอน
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
].concat(FP.MILESTONES.map(m => ({ key: 'dates.' + m.key, header: m.label, type: 'date', width: 16 })))
 .concat([
  { key: 'contact', header: 'ผู้ประสานงานลูกค้า/โทร', type: 'text', width: 22 },
  { key: 'issue', header: 'ปัญหา/อุปสรรค', type: 'text', width: 34 },
  { key: 'updatedBy', header: 'แก้ไขล่าสุดโดย', type: 'text', width: 20 },
  { key: 'updatedAt', header: 'แก้ไขล่าสุดเมื่อ', type: 'text', width: 22 },
]);
