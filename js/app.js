// หน้าจอของระบบ: เข้าสู่ระบบ, ภาพรวม, รายการโครงการ, รายละเอียด/บันทึกวันที่, ตั้งค่า
(function () {
  const { calc, store } = FP;
  const MS = FP.MILESTONES, SEGS = FP.SEGMENTS;
  const main = document.getElementById('main');
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- ตัวช่วยทั่วไป ----------
  const esc = s => String(s === null || s === undefined ? '' : s)
    .replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtN = (n, d = 0) => (n === null || n === undefined || isNaN(n)) ? '–'
    : Number(n).toLocaleString('th-TH', { maximumFractionDigits: d, minimumFractionDigits: d });
  const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
  const clone = o => JSON.parse(JSON.stringify(o));
  const unit = () => store.settings.dayMode === 'working' ? 'วันทำการ' : 'วัน';
  const hasVal = v => v !== '' && v !== null && v !== undefined && !isNaN(v);
  const fmtBaht = v => hasVal(v) ? Number(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' บาท' : '–';

  const svg = (d, size = 20, extra = '') => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
  const ICON = {
    folder: s => svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', s),
    clock: s => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', s),
    user: s => svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', s),
    users: s => svg('<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 3.5a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>', s),
    bolt: s => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
    check: s => svg('<path d="M20 6 9 17l-5-5"/>', s, 'stroke-width="2.6"'),
    plus: s => svg('<path d="M12 5v14M5 12h14"/>', s, 'stroke-width="2.4"'),
    arrow: s => svg('<path d="M5 12h14M13 6l6 6-6 6"/>', s),
    search: s => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', s),
    chart: s => svg('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', s),
    shield: s => svg('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>', s),
    route: s => svg('<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>', s),
    eye: s => svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', s),
    x: s => svg('<path d="M18 6 6 18M6 6l12 12"/>', s, 'stroke-width="2.6"'),
    grid: s => svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', s),
    list: s => svg('<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>', s),
    gear: s => svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', s),
    back: s => svg('<path d="M19 12H5M11 18l-6-6 6-6"/>', s, 'stroke-width="2.4"'),
    chevron: s => svg('<path d="m6 9 6 6 6-6"/>', s),
    cloud: s => svg('<path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.3 12 3.5 3.5 0 0 0 6.5 19z"/>', s),
    refresh: s => svg('<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>', s),
    upload: s => svg('<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>', s),
    download: s => svg('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>', s),
    sheet: s => svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>', s),
    logout: s => svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>', s),
    edit: s => svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', s),
    lock: s => svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', s),
    key: s => svg('<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M15 8l2 2"/>', s),
  };

  store.load();
  let leaveGuard = null;   // ฟังก์ชันเตือนก่อนออกจากหน้าที่มีข้อมูลยังไม่บันทึก
  // หน่วยงานทั้งหมดของ กฟภ. (กฟจ./กฟส. 944 แห่ง จาก js/pea-offices.js)
  const offices = () => Object.values(FP.PEA_OFFICES).flat();
  // หน่วยงานที่มีโครงการอยู่ (ใช้ในตัวกรอง/ตาราง) เรียงตามเขตแล้วตามชื่อ
  const AREA_ORDER = Object.fromEntries(FP.AREAS.map((a, i) => [a.code, i]));
  const areaIdx = n => { const a = FP.officeArea(n); return a ? AREA_ORDER[a.code] : 99; };
  const officesInUse = () => [...new Set(store.projects.map(p => p.office).filter(Boolean))]
    .sort((a, b) => areaIdx(a) - areaIdx(b) || a.localeCompare(b, 'th'));
  // ตัวเลือก กฟส. จัดกลุ่มตามเขต (optgroup)
  const officeGroups = (list, cur) => {
    const g = {};
    list.forEach(n => { const a = FP.officeArea(n); (g[a ? a.code : 'อื่น ๆ'] = g[a ? a.code : 'อื่น ๆ'] || []).push(n); });
    return Object.keys(g).sort((a, b) => (AREA_ORDER[a] ?? 99) - (AREA_ORDER[b] ?? 99)).map(k =>
      `<optgroup label="${esc(k)}">${g[k].map(n => `<option value="${esc(n)}" ${n === cur ? 'selected' : ''}>${esc(FP.officeLabel(n))}</option>`).join('')}</optgroup>`).join('');
  };
  const me = () => store.currentUser();
  const isCentral = () => { const u = me(); return !!u && u.role === FP.CENTRAL_ROLE; };
  const roleLabel = r => r === FP.CENTRAL_ROLE ? 'ส่วนกลาง' : r;
  const visibleProjects = () => isCentral() ? store.projects : store.projects.filter(p => p.office === me().role);
  // ส่วนกลางแก้ไขได้ทุกโครงการ, กฟส. แก้ไขได้เฉพาะของตัวเอง
  const canEdit = p => isCentral() || p.office === me().role;

  // ---------- สถานะ (ไอคอน + ข้อความ เสมอ ไม่ใช้สีอย่างเดียว) ----------
  const STATUS = {
    pea:      { icon: ICON.clock, text: 'รอ กฟส. ดำเนินการ' },
    customer: { icon: ICON.user,  text: 'รอลูกค้า' },
    done:     { icon: ICON.bolt,  text: 'จ่ายไฟแล้ว' },
    empty:    { icon: ICON.clock, text: 'ยังไม่บันทึก' },
  };
  const ORDER = { pea: 0, customer: 1, empty: 2, done: 3 };
  const chip = (kind, text) => `<span class="chip ${kind}"><span class="ic" aria-hidden="true">${STATUS[kind].icon(11)}</span>${esc(text || STATUS[kind].text)}</span>`;

  // ---------- ลูกเล่น: toast, ตัวเลขนับขึ้น ----------
  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = `<span class="ic">${kind === 'err' ? ICON.x(13) : ICON.check(13)}</span>${esc(msg)}`;
    document.getElementById('toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2600);
  }
  function countUp(root) {
    root.querySelectorAll('[data-count]').forEach(el => {
      const target = Number(el.dataset.count), dec = Number(el.dataset.dec || 0);
      if (reduceMotion || !target) { el.textContent = fmtN(target, dec); return; }
      const t0 = performance.now(), dur = 900;
      const step = t => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmtN(target * e, dec);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  const counter = (n, dec = 0) => `<span data-count="${n === null ? 0 : n}" data-dec="${dec}">${n === null ? '–' : fmtN(n, dec)}</span>`;

  // ---------- tooltip ----------
  const tip = document.getElementById('tooltip');
  function placeTip(x, y) {
    const r = tip.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 14;
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }
  document.addEventListener('mouseover', e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.hidden = true; return; }
    tip.textContent = t.getAttribute('data-tip'); tip.hidden = false; placeTip(e.clientX, e.clientY);
  });
  document.addEventListener('mousemove', e => { if (!tip.hidden) placeTip(e.clientX, e.clientY); });
  document.addEventListener('focusin', e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.hidden = true; return; }
    const r = t.getBoundingClientRect();
    tip.textContent = t.getAttribute('data-tip'); tip.hidden = false; placeTip(r.left, r.bottom);
  });
  document.addEventListener('focusout', () => { tip.hidden = true; });

  // ลิงก์ที่มี data-filter จะตั้งตัวกรองของหน้ารายการโครงการก่อนเปลี่ยนหน้า
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-filter]');
    if (!a) return;
    Object.assign(listFilter, { q: '', office: isCentral() ? dashOffice : '', status: '', step: '', sla: '' }, JSON.parse(a.dataset.filter));
  });
  // เมื่อเลื่อนหน้า: แถบหัวโครงการที่ติดด้านบนเปลี่ยนเป็นพื้นทึบ (จอแคบ: เงาแถบเมนู)
  window.addEventListener('scroll', () => {
    document.getElementById('topbar').classList.toggle('scrolled', scrollY > 4);
  }, { passive: true });

  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- กล่องโต้ตอบ (modal) ----------
  function modal(title, bodyHtml, buttons) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <div class="modal-head"><h2 id="modalTitle">${title}</h2><button class="icon-btn" data-close aria-label="ปิด">${ICON.x(16)}</button></div>
      <div class="modal-body">${bodyHtml}</div>
      <div class="modal-foot">${(buttons || [{ label: 'ปิด', primary: true }]).map((b, i) => `<button class="btn ${b.primary ? 'primary' : ''}" data-btn="${i}">${b.label}</button>`).join('')}</div>
    </div></div>`;
    const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('.modal-backdrop').addEventListener('click', e => { if (e.target.classList.contains('modal-backdrop')) close(); });
    root.querySelector('[data-close]').addEventListener('click', close);
    root.querySelectorAll('[data-btn]').forEach(b => b.addEventListener('click', () => {
      const def = (buttons || [])[Number(b.dataset.btn)];
      if (def && def.onClick && def.onClick(root) === false) return;
      close();
    }));
    const first = root.querySelector('.modal-foot .btn.primary') || root.querySelector('.modal-foot .btn');
    if (first) first.focus();
    return { root, close };
  }

  // ---------- แถบเมนู (ด้านซ้าย / จอแคบอยู่ด้านบน) ----------
  const NAV = [
    { k: 'dashboard', t: 'ภาพรวม', icon: ICON.grid },
    { k: 'projects', t: 'รายการโครงการ', icon: ICON.list },
    { k: 'settings', t: 'ตั้งค่า', icon: ICON.gear, central: true },
  ];
  function renderChrome(view) {
    const activeView = view === 'project' ? 'projects' : view;
    const nav = document.getElementById('nav');
    const navKey = isCentral() ? 'central' : 'office';
    const fresh = nav.dataset.k !== navKey;
    if (fresh) {   // สร้างเมนูครั้งเดียว เพื่อให้แถบไฮไลต์เลื่อนจากแท็บเดิมไปแท็บใหม่ได้
      nav.innerHTML = `<span class="nav-pill" aria-hidden="true"></span>` + NAV.filter(n => !n.central || isCentral())
        .map(n => `<a href="#/${n.k}" data-v="${n.k}">${n.icon(17)}<span>${n.t}</span></a>`).join('');
      nav.dataset.k = navKey;
    }
    nav.querySelectorAll('a[data-v]').forEach(a => {
      const on = a.dataset.v === activeView;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    placeNavPill(!fresh);
    const u = me();
    document.getElementById('userBox').innerHTML = `
      <button class="user-btn" id="userBtn" aria-haspopup="menu" aria-expanded="false">
        <span class="avatar">${ICON.user(18)}</span>
        <span class="who"><b>${esc(u.name)}</b><span>${esc(roleLabel(u.role))}</span></span>
        <span class="chev">${ICON.chevron(16)}</span>
      </button>
      <div class="menu" id="userMenu" role="menu" hidden>
        <div class="menu-head"><b>${esc(u.name)}</b><span>${esc(u.username)} · ${esc(roleLabel(u.role))}</span></div>
        <button role="menuitem" id="pwBtn">${ICON.key(16)} เปลี่ยนรหัสผ่าน</button>
        <button role="menuitem" id="logoutBtn" class="danger">${ICON.logout(16)} ออกจากระบบ</button>
      </div>`;
    const btn = document.getElementById('userBtn'), menu = document.getElementById('userMenu');
    btn.onclick = e => { e.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); };
    document.getElementById('logoutBtn').onclick = () => {
      if (leaveGuard && !leaveGuard()) return;
      leaveGuard = null; store.logout(); location.hash = '#/login'; render();
    };
    document.getElementById('pwBtn').onclick = () => { menu.hidden = true; changeOwnPassword(); };
    renderSyncBox();
  }
  document.addEventListener('click', () => { const m = document.getElementById('userMenu'); if (m && !m.hidden) { m.hidden = true; document.getElementById('userBtn').setAttribute('aria-expanded', 'false'); } });
  // แถบไฮไลต์เลื่อนไปอยู่ใต้แท็บที่เลือก
  function placeNavPill(animate) {
    const nav = document.getElementById('nav'), pill = nav.querySelector('.nav-pill'), a = nav.querySelector('a.active');
    if (!pill) return;
    if (!a) { pill.style.opacity = '0'; return; }
    if (!animate) pill.style.transition = 'none';
    pill.style.opacity = '1';
    pill.style.width = a.offsetWidth + 'px';
    pill.style.height = a.offsetHeight + 'px';
    pill.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;   // แถบข้าง: เลื่อนขึ้นลง / จอเล็ก: เลื่อนซ้ายขวา
    if (!animate) { void pill.offsetWidth; pill.style.transition = ''; }
  }
  window.addEventListener('resize', () => placeNavPill(false));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeNavPill(false));

  // ---------- สถานะการเชื่อมต่อ Google Sheets ----------
  let syncState = 'idle', syncMsg = '';
  function renderSyncBox() {
    const box = document.getElementById('syncBox');
    if (!box) return;
    if (!FP.gsheet.configured()) { box.innerHTML = ''; return; }
    const last = store.settings.gsheet.lastSync;
    const t = last ? new Date(last).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '';
    const label = syncState === 'busy' ? 'กำลังซิงก์…' : syncState === 'error' ? 'ซิงก์ไม่สำเร็จ' : last ? `ซิงก์ล่าสุด ${t} น.` : 'ยังไม่ได้ซิงก์';
    box.innerHTML = `<button class="sync-btn ${syncState}" id="syncBtn" data-tip="${esc(syncState === 'error' ? syncMsg + '\nคลิกเพื่อลองใหม่' : 'Google Sheets · คลิกเพื่อซิงก์ตอนนี้')}">
      <span class="sync-ic">${syncState === 'busy' ? ICON.refresh(15) : ICON.cloud(15)}</span>${label}</button>`;
    document.getElementById('syncBtn').onclick = () => runSync(true);
  }
  async function runSync(manual) {
    if (!FP.gsheet.configured() || syncState === 'busy') return;
    syncState = 'busy'; renderSyncBox();
    try {
      const r = await FP.gsheet.syncAll();
      syncState = 'ok';
      if (manual) toast(`ซิงก์แล้ว · รับ ${r.pulled} · ส่ง ${r.pushed}${r.removed ? ` · ลบ ${r.removed}` : ''}`);
      // วาดหน้าใหม่ด้วยข้อมูลล่าสุด ยกเว้นกำลังแก้ไขโครงการอยู่
      if (r.pulled && !leaveGuard && currentRoute().view !== 'project') render(true);
    } catch (e) {
      syncState = 'error'; syncMsg = e.message;
      if (manual) toast(e.message, 'err');
    }
    renderSyncBox();
  }
  // ส่งการเปลี่ยนแปลงขึ้น Google Sheets ทันทีถ้าเปิดซิงก์อัตโนมัติ
  async function autoPush(fn) {
    const c = FP.gsheet.conf();
    if (!c.url || !c.auto) return;
    syncState = 'busy'; renderSyncBox();
    try { await fn(); syncState = 'ok'; store.setSyncInfo(new Date().toISOString()); }
    catch (e) { syncState = 'error'; syncMsg = e.message; toast('ยังส่งขึ้น Google Sheets ไม่ได้ — จะส่งอีกครั้งเมื่อซิงก์', 'err'); }
    renderSyncBox();
  }
  function changeOwnPassword() {
    const u = me();
    const cur = prompt('รหัสผ่านปัจจุบัน'); if (cur === null) return;
    if (!store.checkPassword(u.username, cur)) { toast('รหัสผ่านปัจจุบันไม่ถูกต้อง', 'err'); return; }
    const np = prompt('รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)'); if (np === null) return;
    if (np.length < 6) { toast('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'err'); return; }
    if (prompt('ยืนยันรหัสผ่านใหม่อีกครั้ง') !== np) { toast('รหัสผ่านไม่ตรงกัน', 'err'); return; }
    store.setPassword(u.username, np); toast('เปลี่ยนรหัสผ่านแล้ว');
  }

  // ---------- ชื่อระบบ PEA Thailand FastPass ----------
  const lockup = cls => `<div class="lockup ${cls}">
      <span class="wm-pea">PEA</span>
      <span class="lk-text"><b>Thailand <strong>FastPass</strong></b><i class="wm-wire" aria-hidden="true"></i><span>ระบบติดตามงานขยายเขต 22–33 kV</span></span>
    </div>`;
  // เส้นสายไฟ 9 สถานี: ไฟวิ่งจากยื่นคำร้องไปถึงจ่ายไฟ (เล่นครั้งเดียวตอนเปิดหน้า)
  const loginWire = () => `<div class="la-wire" aria-hidden="true">
      <div class="lw-line"><span class="lw-fill"></span></div>
      ${MS.map((m, i) => i === MS.length - 1
        ? `<i class="end" style="--k:${i}">${ICON.bolt(14)}</i>`
        : `<i style="--k:${i}"></i>`).join('')}
    </div>
    <div class="lw-labels" aria-hidden="true"><span>ยื่นคำร้อง</span><span>จ่ายไฟ</span></div>`;

  // ---------- หน้า: เข้าสู่ระบบ ----------
  function viewLogin() {
    document.body.classList.add('logged-out');
    main.className = '';
    const demo = store.users.filter(u => store.checkPassword(u.username, FP.DEMO_PASSWORD));
    main.innerHTML = `
      <div class="login">
        <section class="login-art">
          ${lockup('on-dark')}
          <div>
            <h1 class="la-title">ติดตามทุกขั้นตอน<br>ตั้งแต่ยื่นคำร้องจนถึงจ่ายไฟ</h1>
            <p class="la-text">ระบบติดตามโครงการงานขยายเขตระบบจำหน่าย 22–33 kV สำหรับโครงการลงทุนภายใต้ Thailand FastPass</p>
            ${loginWire()}
            <div class="la-feats">
              <div class="la-feat"><span>${ICON.route(18)}</span>เห็นสถานะทั้ง ${MS.length} ขั้นตอนในหน้าเดียว</div>
              <div class="la-feat"><span>${ICON.chart(18)}</span>แยกเวลาของ กฟส. กับเวลารอลูกค้าอัตโนมัติ</div>
              <div class="la-feat"><span>${ICON.shield(18)}</span>แต่ละ กฟส. เห็นเฉพาะโครงการของตนเอง</div>
            </div>
          </div>
          <div class="la-foot">การไฟฟ้าส่วนภูมิภาค (กฟภ.) ร่วมกับโครงการ Thailand FastPass ของ BOI</div>
        </section>
        <section class="login-form">
          <div class="login-card">
            ${lockup('in-card')}
            <h1>เข้าสู่ระบบ</h1>
            <div class="sub">กรอกชื่อผู้ใช้และรหัสผ่านเพื่อเริ่มใช้งาน</div>
            <form id="loginForm" autocomplete="on">
              <div class="field"><label for="lu">ชื่อผู้ใช้</label><input type="text" id="lu" autocomplete="username" required autofocus></div>
              <div class="field"><label for="lp">รหัสผ่าน</label>
                <div class="pw-wrap"><input type="password" id="lp" autocomplete="current-password" required style="width:100%;padding-right:42px">
                <button type="button" id="pwToggle" aria-label="แสดงรหัสผ่าน">${ICON.eye(18)}</button></div></div>
              <div id="loginErr"></div>
              <button class="btn primary" type="submit">เข้าสู่ระบบ ${ICON.arrow(18)}</button>
            </form>
            ${demo.length ? `<details class="demo"><summary>บัญชีทดลอง (ต้นแบบ) · รหัสผ่าน ${esc(FP.DEMO_PASSWORD)}</summary>
              <div class="demo-grid">${demo.map(u => `<button type="button" data-u="${esc(u.username)}"><b>${esc(u.username)}</b><span>${esc(roleLabel(u.role))}</span></button>`).join('')}</div>
            </details>` : ''}
            <div class="login-note">ต้นแบบ: การตรวจรหัสผ่านทำในเบราว์เซอร์ ยังไม่ใช่ระบบความปลอดภัยสำหรับใช้งานจริง</div>
          </div>
        </section>
      </div>`;
    const lu = document.getElementById('lu'), lp = document.getElementById('lp');
    main.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => {
      lu.value = b.dataset.u; lp.value = FP.DEMO_PASSWORD; lp.focus();
    }));
    document.getElementById('pwToggle').addEventListener('click', () => { lp.type = lp.type === 'password' ? 'text' : 'password'; });
    document.getElementById('loginForm').addEventListener('submit', e => {
      e.preventDefault();
      const u = store.login(lu.value, lp.value);
      if (!u) {
        document.getElementById('loginErr').innerHTML = '<div class="login-error">ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง</div>';
        const card = main.querySelector('.login-card');
        card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
        lp.value = ''; lp.focus();
        return;
      }
      listFilter.office = ''; dashOffice = '';
      if (location.hash === '#/dashboard') render(); else location.hash = '#/dashboard';
      setTimeout(() => toast(`ยินดีต้อนรับ ${u.name}`), 200);
      if (FP.gsheet.conf().auto) runSync(false);
    });
  }

  const filterAttr = o => `data-filter="${esc(JSON.stringify(o))}"`;

  // ป้ายสถานะ SLA ของช่วง (x = รายการใน state.segs) — SLA นับเป็นวันทำการ หักวันยกเว้นแล้ว
  function slaTip(x) { return `SLA ${x.sla} วันทำการ ใช้ไป ${fmtN(x.used)} วันทำการ${x.except ? ` (หักวันยกเว้น ${fmtN(x.except)} วัน)` : ''}`; }
  function slaChip(x) {
    if (!x || !x.sla || x.used === null) return '';
    const tip = `data-tip="${esc(slaTip(x))}"`;
    if (x.slaStatus === 'over') return `<span class="sla-chip over" ${tip}>เกิน SLA ${fmtN(x.over)} วัน</span>`;
    if (x.phase === 'running') return x.left === 0
      ? `<span class="sla-chip due" ${tip}>ครบกำหนด SLA วันนี้</span>`
      : `<span class="sla-chip ok" ${tip}>เหลือ ${fmtN(x.left)} วันตาม SLA</span>`;
    return `<span class="sla-chip ok" ${tip}>ทัน SLA</span>`;
  }

  // ---------- หน้า: ภาพรวม ----------
  // แนวคิด: แผนภาพเส้นเดี่ยว (single-line diagram) แนวตั้ง — สายไฟหนึ่งเส้นผ่าน 10 สถานี (ขั้นตอน) ลงไปถึงการจ่ายไฟ
  let dashOffice = '';
  const MAX_CHIPS = 6;

  // ---------- แผนที่ประเทศไทย: ที่ตั้งโครงการ แยกตามเขตของ กฟภ. 12 เขต (หน้าภาพรวม) ----------
  // พื้นแผนที่ระบายสีตามเขต (ภาคละโทนสี เขต 1–3 อ่อนไปเข้ม) มีชื่อเขตกำกับ เส้นขอบเขตเข้ม เส้นจังหวัดบาง
  // หนึ่งจุด = หนึ่งโครงการ สีตามสถานะ ขอบแดง = ขั้นปัจจุบันเกิน SLA ข้างแผนที่เป็นรายชื่อแยกตามเขต
  const MAP_STATUS = { pea: 'งานของ กฟส.', customer: 'รอลูกค้าชำระเงิน', done: 'จ่ายไฟแล้ว', empty: 'ยังไม่บันทึกวันที่' };
  const AREA_TINT = {
    north: ['#efe6f8', '#e4d6f3', '#d8c6ed'],
    northeast: ['#fbf1d9', '#f6e5c0', '#f0d9a8'],
    central: ['#e0f3ec', '#cfebe1', '#bde3d5'],
    south: ['#e2ecf9', '#d1e0f5', '#bfd4f0'],
  };
  const areaTint = a => AREA_TINT[a.region][Number(a.code.slice(-1)) - 1];
  let mapApply = null;
  window.addEventListener('resize', () => { if (mapApply) mapApply(); });

  // หาจังหวัดจากตำแหน่งบนแผนที่ (ray casting บนเส้นขอบที่ย่อแล้ว) ใช้กับโครงการที่มีพิกัด
  let provRings = null;
  function provinceAt(x, y) {
    if (!provRings) provRings = FP.THMAP.provinces.map(pv => ({ th: pv.th,
      rings: pv.d.split('Z').filter(Boolean).map(r => r.replace('M', '').split('L').map(pt => pt.trim().split(' ').map(Number))) }));
    for (const pv of provRings) {
      let inside = false;
      for (const r of pv.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi, yi] = r[i], [xj, yj] = r[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return pv.th;
    }
    return null;
  }
  // เขตของโครงการ: จาก กฟข. ของหน่วยงานที่รับคำร้องก่อน ถ้าไม่รู้จักหน่วยงานใช้ตำแหน่งพิกัด แล้วจึงใช้จังหวัดที่กรอก
  function areaOfRow(r) {
    const byPin = r.x !== undefined ? provinceAt(r.x, r.y) : null;
    return FP.officeArea(r.p.office) || FP.areaOfProvince(byPin) || FP.areaOfProvince(r.p.province) || FP.areaOfProvince(officeProvince(r.p.office));
  }

  // เขตของผู้ใช้ กฟส. (จากรายชื่อหน่วยงานของ กฟภ.)
  const officeArea = name => FP.officeArea(name) || FP.areaOfProvince(officeProvince(name));

  function mapSection(rows) {
    const M = FP.THMAP;
    if (!M) return '';
    // ทุกคนเห็นแผนที่ทั้งประเทศ: ส่วนกลางเห็นทุกโครงการตามตัวกรอง กฟส. ของหน้าภาพรวม
    // ผู้ใช้ กฟส. เห็นจุดของทุกโครงการ แต่โครงการของหน่วยงานอื่นเป็นจุดสีเทา ดูได้เฉพาะตำแหน่ง (คลิกเปิดไม่ได้ ไม่แสดงชื่อ)
    const central = isCentral();
    const myArea = central ? null : officeArea(me().role);
    const u = unit(), stt = store.settings, today = calc.todayISO();
    const mapRows = central ? rows.map(r => Object.assign({ mine: true }, r))
      : store.projects.map(p => ({ p, s: calc.state(p, stt, today), mine: canEdit(p) }));
    const placed = mapRows.filter(r => hasLL(r.p)).map(r => {
      const [x, y] = M.project(Number(r.p.lat), Number(r.p.lng));
      return Object.assign({ x, y }, r);
    });
    placed.forEach(r => { r.area = areaOfRow(r); });
    const missing = mapRows.filter(r => r.mine && !hasLL(r.p));
    const minePlaced = placed.filter(r => r.mine), others = placed.filter(r => !r.mine);
    const count = k => minePlaced.filter(r => r.s.overall === k).length;
    const isOver = r => !!(r.s.running && r.s.running.slaStatus === 'over');
    const tipOf = r => `${r.p.company}\n${r.p.projectName ? r.p.projectName + '\n' : ''}${r.p.office}${r.p.province ? ' จ.' + r.p.province : ''}${r.area ? ' (' + r.area.code + ')' : ''}\n` +
      (r.s.done ? 'จ่ายไฟแล้ว' : r.s.running ? `ขั้นที่ ${r.s.li + 2} ${r.s.running.seg.doing}\nอยู่ในขั้นนี้มาแล้ว ${fmtN(r.s.running.days)} ${u}${isOver(r) ? `\nเกิน SLA ${fmtN(r.s.running.over)} วัน` : ''}` : 'ยังไม่บันทึกวันที่');
    // พื้นแผนที่: แต่ละเขตวาดสองชั้น (ชั้นเส้นขอบหนา แล้วชั้นสีพื้น) ทำให้เห็นเส้นแบ่งเขตชัด แต่เส้นจังหวัดในเขตเดียวกันบาง
    const byProv = Object.fromEntries(M.provinces.map(pv => [pv.th, pv]));
    const land = FP.AREAS.map(a => {
      const ps = a.provinces.map(n => byProv[n]).filter(Boolean);
      const tip = pv => `data-tip="${esc(`จ.${pv.th}\n${a.code}`)}"`;
      return `<g class="mp-area" data-area="${esc(a.code)}" style="--af:${areaTint(a)}">
        <g class="mp-edge">${ps.map(pv => `<path d="${pv.d}"/>`).join('')}</g>
        <g class="mp-fill">${ps.map(pv => `<path class="mp-prov" data-prov="${esc(pv.th)}" ${tip(pv)} d="${pv.d}"/>`).join('')}</g>
      </g>`;
    }).join('') + `<g class="mp-mea">${FP.MEA_PROVINCES.map(n => byProv[n]).filter(Boolean).map(pv =>
      `<path class="mp-prov" data-prov="${esc(pv.th)}" data-tip="${esc(`จ.${pv.th}\nพื้นที่ของการไฟฟ้านครหลวง (MEA)`)}" d="${pv.d}"/>`).join('')}</g>`;
    // ชื่อเขตกลางพื้นที่ของเขต (ค่าเฉลี่ยจุดกลางของจังหวัดในเขต)
    const areaLbls = FP.AREAS.map(a => {
      const cs = a.provinces.map(n => byProv[n]).filter(Boolean).map(pv => pv.c);
      const cx = cs.reduce((s, c) => s + c[0], 0) / cs.length, cy = cs.reduce((s, c) => s + c[1], 0) / cs.length;
      return `<text class="mp-alb" data-x="${cx.toFixed(1)}" data-y="${cy.toFixed(1)}" x="${cx.toFixed(1)}" y="${cy.toFixed(1)}">${esc(a.code)}</text>`;
    }).join('');
    const hasProv = new Set(minePlaced.map(r => r.p.province));
    const provLbls = M.provinces.filter(pv => hasProv.has(pv.th)).map(pv =>
      `<text class="mp-lbl" data-x="${pv.c[0]}" data-y="${pv.c[1]}" x="${pv.c[0]}" y="${pv.c[1]}">${esc(pv.th)}</text>`).join('');
    // วาดโครงการที่จ่ายไฟแล้วก่อน ให้งานที่ยังค้างอยู่ด้านบน
    const rank = { done: 0, empty: 1, customer: 2, pea: 3 };
    const otherTip = r => `โครงการของ ${FP.officeLabel(r.p.office)}${r.area ? ' (' + r.area.code + ')' : ''}\nดูได้เฉพาะตำแหน่ง`;
    const pins = others.map(r =>
      `<g class="mp-pin other" data-tip="${esc(otherTip(r))}"><g data-x="${r.x.toFixed(1)}" data-y="${r.y.toFixed(1)}" transform="translate(${r.x.toFixed(1)} ${r.y.toFixed(1)})"><circle class="mp-dot" r="5.5"/></g></g>`).join('') +
      minePlaced.slice().sort((a, b) => rank[a.s.overall] - rank[b.s.overall] || a.y - b.y).map(r =>
      `<a class="mp-pin ${r.s.overall} ${isOver(r) ? 'over' : ''}" href="#/project/${esc(r.p.id)}" data-id="${esc(r.p.id)}" data-tip="${esc(tipOf(r))}" aria-label="${esc(r.p.company)}">
        <g data-x="${r.x.toFixed(1)}" data-y="${r.y.toFixed(1)}" transform="translate(${r.x.toFixed(1)} ${r.y.toFixed(1)})"><circle class="mp-halo" r="13"/><circle class="mp-dot" r="7"/></g></a>`).join('');
    const legend = ['pea', 'customer', 'done'].map(k => `<li><i class="d-${k}"></i>${MAP_STATUS[k]}<b>${count(k)}</b></li>`).join('') +
      (minePlaced.some(isOver) ? `<li><i class="d-over"></i>ขั้นปัจจุบันเกิน SLA<b>${minePlaced.filter(isOver).length}</b></li>` : '') +
      (others.length ? `<li><i class="d-other"></i>โครงการของหน่วยงานอื่น<b>${others.length}</b></li>` : '');
    // รายชื่อแยกตามเขต: ครบทั้ง 12 เขต เรียงตามภาค
    const areaCard = (a, list) => `<li class="${list.length ? '' : 'none'}" style="--af:${a ? areaTint(a) : '#ecebef'}">
        <button type="button" class="mp-pv" ${a ? `data-zoomarea="${esc(a.code)}"` : 'disabled'} ${a ? `aria-label="ขยายแผนที่ไปที่ ${esc(a.code)}"` : ''}>
          <i class="mp-sw" aria-hidden="true"></i><b>${a ? esc(a.code) : 'ไม่ทราบเขต'}</b><span>${list.length ? list.length + ' โครงการ' : 'ไม่มีโครงการ'}</span></button>
        ${list.length ? `<ul>${list.filter(r => r.mine).map(r => `<li><a href="#/project/${esc(r.p.id)}" data-pin="${esc(r.p.id)}"><i class="d-${r.s.overall} ${isOver(r) ? 'over' : ''}"></i><span>${esc(r.p.company)}</span></a></li>`).join('')}${list.some(r => !r.mine) ? `<li class="mp-others"><i class="d-other"></i><span>${list.filter(r => r.mine).length ? 'และอีก ' : ''}${list.filter(r => !r.mine).length} โครงการของหน่วยงานอื่น</span></li>` : ''}</ul>` : ''}
      </li>`;
    let list = '';
    Object.keys(FP.REGION_LABEL).forEach(rg => {
      list += `<li class="mp-region"><h4>${FP.REGION_LABEL[rg]}</h4><ol>${FP.AREAS.filter(a => a.region === rg).map(a => areaCard(a, placed.filter(r => r.area === a))).join('')}</ol></li>`;
    });
    const noArea = placed.filter(r => !r.area);
    if (noArea.length) list += `<li class="mp-region"><h4>นอกพื้นที่ 12 เขต</h4><ol>${areaCard(null, noArea)}</ol></li>`;
    const miss = missing.length ? `<p class="mp-missing">ยังไม่ระบุพิกัด ${missing.length} โครงการ: ${missing.slice(0, 5).map(r => `<a href="#/project/${esc(r.p.id)}">${esc(r.p.company)}</a>`).join(', ')}${missing.length > 5 ? ` และอีก ${missing.length - 5} โครงการ` : ''} เปิดโครงการแล้วใส่พิกัดในส่วนข้อมูลโครงการ</p>` : '';
    return `<section class="sheet dash-map" aria-labelledby="mapTitle">
      <div class="sec-head"><h2 id="mapTitle">ที่ตั้งโครงการทั้งประเทศ แยกตามเขตของ กฟภ.</h2><p>${central ? 'หนึ่งจุดคือหนึ่งโครงการ สีจุดบอกสถานะ ชี้ที่จุดเพื่อดูรายละเอียด คลิกจุดเพื่อเปิดโครงการ'
        : `จุดสีคือโครงการของ ${esc(me().role)} คลิกเปิดได้ · จุดสีเทาคือโครงการของหน่วยงานอื่น ดูได้เฉพาะตำแหน่ง`} สีพื้นบอกเขต คลิกพื้นที่หรือชื่อเขตเพื่อขยาย</p></div>
      <ul class="mp-key" aria-label="คำอธิบายสีของจุด">${legend}</ul>
      <div class="mp">
        <div class="mp-map">
          <div class="mp-zoom" role="group" aria-label="มุมมองแผนที่">
            <button type="button" data-zoom="all" aria-pressed="true">ทั้งประเทศ</button>
            ${myArea ? `<button type="button" data-zoom="mine" aria-pressed="false">เขตของฉัน (${esc(myArea.code)})</button>` : ''}
            <button type="button" data-zoom="fit" aria-pressed="false" ${placed.length ? '' : 'disabled'}>ขยายพื้นที่ที่มีโครงการ</button>
          </div>
          <svg class="mp-svg" ${myArea ? `data-myarea="${esc(myArea.code)}"` : ''} viewBox="0 0 ${M.w} ${M.h}" role="img" aria-label="แผนที่ประเทศไทยแบ่งตามเขตของ กฟภ. แสดงที่ตั้ง ${placed.length} โครงการ">
            <g class="mp-land">${land}</g><g class="mp-lbls">${areaLbls}${provLbls}</g><g class="mp-pins">${pins}</g>
          </svg>
          <p class="mp-credit">พื้นสีเทา: กรุงเทพฯ นนทบุรี สมุทรปราการ เป็นพื้นที่ของการไฟฟ้านครหลวง · ขอบเขตจังหวัด © OpenStreetMap contributors (ODbL) ผ่าน geoBoundaries</p>
        </div>
        <div class="mp-side">
          <h3>แยกตามเขต <small>คลิกชื่อเขตเพื่อขยายแผนที่</small></h3>
          <ol class="mp-list">${list}</ol>
          ${miss}
        </div>
      </div>
    </section>`;
  }

  function wireMap(root) {
    const svg = root.querySelector('.mp-svg');
    mapApply = null;
    if (!svg) return;
    const M = FP.THMAP, full = [0, 0, M.w, M.h];
    const pins = [...svg.querySelectorAll('.mp-pin g')], lbls = [...svg.querySelectorAll('.mp-lbl, .mp-alb')];
    const landG = svg.querySelector('.mp-land');
    let cur = full.slice(), anim = 0;
    // จุดและตัวหนังสือมีขนาดคงที่บนจอไม่ว่าจะขยายแผนที่เท่าไร
    const apply = vb => {
      svg.setAttribute('viewBox', vb.map(n => n.toFixed(2)).join(' '));
      const k = vb[2] / (svg.getBoundingClientRect().width || M.w);
      pins.forEach(g => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${k.toFixed(4)})`));
      lbls.forEach(t => {
        const area = t.classList.contains('mp-alb');
        t.setAttribute('font-size', ((area ? 13 : 12) * k).toFixed(2));
        t.setAttribute('y', (Number(t.dataset.y) + (area ? 4.5 : -15) * k).toFixed(1));
      });
    };
    mapApply = () => apply(cur);
    const fitTo = (b, pad, minSide) => {   // b = [x0, y0, x1, y1] → viewBox สัดส่วนเดียวกับแผนที่เต็ม
      let w = Math.max(b[2] - b[0], minSide) + pad * 2, h = Math.max(b[3] - b[1], minSide) + pad * 2;
      const ar = M.w / M.h;
      if (w / h > ar) h = w / ar; else w = h * ar;
      return [(b[0] + b[2]) / 2 - w / 2, (b[1] + b[3]) / 2 - h / 2, w, h];
    };
    const go = target => {
      cancelAnimationFrame(anim);
      svg.classList.toggle('zoomed', target[2] < M.w * 0.8);
      if (reduceMotion) { cur = target; apply(cur); return; }
      const from = cur.slice(), t0 = performance.now(), dur = 750;
      const step = t => {
        const q = Math.min(1, (t - t0) / dur), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        cur = from.map((v, i) => v + (target[i] - v) * e); apply(cur);
        if (q < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    };
    const bboxOf = gs => gs.length ? [Math.min(...gs.map(g => +g.dataset.x)), Math.min(...gs.map(g => +g.dataset.y)), Math.max(...gs.map(g => +g.dataset.x)), Math.max(...gs.map(g => +g.dataset.y))] : null;
    const press = k => root.querySelectorAll('[data-zoom]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.zoom === k)));
    // เลือกเขต: เขตอื่นจางลง และปุ่มเขตในรายการถูกไฮไลต์
    const selArea = code => {
      svg.querySelectorAll('.mp-area').forEach(g => g.classList.toggle('sel', g.dataset.area === code));
      landG.classList.toggle('has-sel', !!code);
      root.querySelectorAll('[data-zoomarea]').forEach(b => b.closest('li').classList.toggle('sel', b.dataset.zoomarea === code));
    };
    const zoomArea = code => {
      const g = [...svg.querySelectorAll('.mp-area')].find(x => x.dataset.area === code);
      if (!g) return;
      const bb = g.querySelector('.mp-fill').getBBox();
      press(''); selArea(code); go(fitTo([bb.x, bb.y, bb.x + bb.width, bb.y + bb.height], 14, 60));
      return true;
    };
    const mine = svg.dataset.myarea || null;
    const allBtn = root.querySelector('[data-zoom="all"]'), mineBtn = root.querySelector('[data-zoom="mine"]');
    if (allBtn) allBtn.addEventListener('click', () => { press('all'); selArea(null); go(full); });
    if (mineBtn) mineBtn.addEventListener('click', () => { zoomArea(mine); press('mine'); });
    root.querySelector('[data-zoom="fit"]').addEventListener('click', () => { const b = bboxOf(pins); if (!b) return; press('fit'); selArea(null); go(fitTo(b, 28, 70)); });
    root.querySelectorAll('[data-zoomarea]').forEach(btn => btn.addEventListener('click', () => zoomArea(btn.dataset.zoomarea)));
    svg.querySelectorAll('.mp-area .mp-prov').forEach(p => p.addEventListener('click', () => {
      const code = p.closest('.mp-area').dataset.area;
      zoomArea(code); if (code === mine) press('mine');
    }));
    // ชี้ชื่อในรายการ ↔ จุดบนแผนที่ สว่างพร้อมกัน
    const hl = (id, on, raise) => {
      svg.querySelectorAll('.mp-pin').forEach(a => { if (a.dataset.id === id) { a.classList.toggle('hl', on); if (on && raise) a.parentNode.appendChild(a); } });
      root.querySelectorAll('[data-pin]').forEach(a => { if (a.dataset.pin === id) a.classList.toggle('hl', on); });
    };
    root.querySelectorAll('[data-pin]').forEach(a => {
      a.addEventListener('mouseenter', () => hl(a.dataset.pin, true, true)); a.addEventListener('mouseleave', () => hl(a.dataset.pin, false));
      a.addEventListener('focus', () => hl(a.dataset.pin, true, true)); a.addEventListener('blur', () => hl(a.dataset.pin, false));
    });
    svg.querySelectorAll('.mp-pin[data-id]').forEach(a => {
      a.addEventListener('mouseenter', () => hl(a.dataset.id, true)); a.addEventListener('mouseleave', () => hl(a.dataset.id, false));
    });
    apply(cur);
  }

  function viewDashboard() {
    const st = store.settings, today = calc.todayISO(), central = isCentral();
    if (dashOffice && !officesInUse().includes(dashOffice)) dashOffice = '';
    let ps = visibleProjects();
    if (central && dashOffice) ps = ps.filter(p => p.office === dashOffice);
    const rows = ps.map(p => ({ p, s: calc.state(p, st, today) }));
    const by = k => rows.filter(r => r.s.overall === k);
    const done = by('done'), pea = by('pea'), cust = by('customer');
    const active = pea.length + cust.length;
    const avgTotal = avg(done.map(r => r.s.totalDays));
    const avgPea = avg(done.map(r => r.s.peaDays));
    const avgCus = avg(done.map(r => r.s.customerDays));
    const u = unit();
    const scope = central ? (dashOffice ? `ข้อมูลของ ${dashOffice}` : 'ข้อมูลของทุก กฟส.') : `ข้อมูลของ ${me().role}`;

    // --- หัวหน้า: ประโยคสรุปสถานการณ์ ---
    let headline, lede;
    if (!rows.length) {
      headline = 'ยังไม่มีโครงการในระบบ';
      lede = 'เพิ่มโครงการแรกเพื่อเริ่มติดตาม ตั้งแต่วันที่ลูกค้ายื่นคำร้องจนถึงวันจ่ายไฟ';
    } else {
      headline = `จาก ${rows.length} โครงการ จ่ายไฟแล้ว ${done.length} โครงการ`;
      lede = active ? `อีก ${active} โครงการกำลังดำเนินการ เลือกสถานะด้านล่างเพื่อดูรายชื่อ` : 'ทุกโครงการจ่ายไฟครบแล้ว';
    }
    const quick = (k, label, n) => `<a class="dq ${k}" href="#/projects" ${filterAttr({ status: k })}><i aria-hidden="true"></i>${label}<b>${n}</b></a>`;
    const late = rows.filter(r => r.s.running && r.s.running.slaStatus === 'over');
    // วงกลมบอกสัดส่วนโครงการที่จ่ายไฟแล้ว (มาตรวัดค่าเดียว: รางจาง + เส้นสีเดียวกัน)
    const pct = rows.length ? Math.round(done.length / rows.length * 100) : 0;
    const R = 52, C = 2 * Math.PI * R;
    const ring = rows.length ? `<div class="dash-ring" role="img" aria-label="จ่ายไฟแล้ว ${pct}% (${done.length} จาก ${rows.length} โครงการ)"
        data-tip="${esc(`จ่ายไฟแล้ว ${done.length} จาก ${rows.length} โครงการ
กำลังดำเนินการ ${active} โครงการ`)}">
        <svg viewBox="0 0 132 132" aria-hidden="true">
          <defs><linearGradient id="rgGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".45" stop-color="#f0c766"/><stop offset="1" stop-color="#c99a35"/></linearGradient></defs>
          <circle class="rg-track" cx="66" cy="66" r="${R}"/>
          ${pct ? `<circle class="rg-arc" cx="66" cy="66" r="${R}" style="--c:${C.toFixed(1)};--off:${(C * (1 - pct / 100)).toFixed(1)}"/>` : ''}
        </svg>
        <div class="rg-text"><b><span data-count="${pct}">${pct}</span>%</b><span>จ่ายไฟแล้ว</span></div>
        <p class="rg-cap">${done.length} จาก ${rows.length} โครงการ</p>
      </div>` : '';
    const head = `<header class="dash-head mast">
      <div class="dash-title">
        <p class="dash-scope">${esc(scope)} ณ วันที่ ${calc.thDate(today, true)}</p>
        <h1>${headline}</h1>
        <p class="dash-lede">${lede}</p>
      </div>
      ${ring}
      <div class="dash-bar">
        ${rows.length ? `<nav class="dash-quick" aria-label="เปิดรายการโครงการตามสถานะ">
          ${quick('pea', 'รอ กฟส. ดำเนินการ', pea.length)}${quick('customer', 'รอลูกค้า', cust.length)}${quick('done', 'จ่ายไฟแล้ว', done.length)}
          ${late.length ? `<a class="dq late" href="#/projects" ${filterAttr({ sla: 'over' })}><i aria-hidden="true"></i>ขั้นปัจจุบันเกิน SLA<b>${late.length}</b></a>` : ''}
        </nav>` : '<span></span>'}
        <div class="dash-tools">
          ${central ? `<select id="dashOffice" aria-label="เลือก กฟส. ที่จะดู"><option value="">ทุก กฟส.</option>${officeGroups(officesInUse(), dashOffice)}</select>` : ''}
          <button type="button" class="btn primary" data-new-project>${ICON.plus(16)} เพิ่มโครงการ</button>
        </div>
      </div>
    </header>`;

    // --- แผนภาพเส้นเดี่ยวแนวตั้ง: หนึ่งแถว = หนึ่งขั้นตอน เลขขั้นอยู่ในวงกลมบนสาย ---
    // โครงการแสดงเป็นชื่อบริษัทในแถวของขั้นตอนที่กำลังรอ พร้อมจำนวนวันที่รอมาแล้ว
    const pj = (r, i) => `<a class="pj ${r.s.running && r.s.running.slaStatus === 'over' ? 'over' : ''}" style="--d:${i}" href="#/project/${esc(r.p.id)}"
        data-tip="${esc(`${r.p.company}\n${r.p.projectName}\n${r.p.office}` + (r.s.running ? `\nรอขั้นนี้มาแล้ว ${fmtN(r.s.running.days)} ${u}` + (r.s.running.sla ? `\n${slaTip(r.s.running)}${r.s.running.over ? `\nเกิน SLA ${r.s.running.over} วัน` : ''}` : '') : `\nจ่ายไฟเมื่อ ${calc.thDate(r.p.dates[MS[MS.length - 1].key])}`))}">
        <span class="pj-name">${esc(r.p.company)}</span>${r.s.running ? `<span class="pj-days">${fmtN(r.s.running.days)} ${u}</span>` : ''}</a>`;
    const chipsOf = (list, filter, none) => list.length
      ? list.slice(0, MAX_CHIPS).map(pj).join('') +
        (list.length > MAX_CHIPS ? `<a class="pj-more" href="#/projects" ${filterAttr(filter)}>ดูอีก ${list.length - MAX_CHIPS} โครงการ</a>` : '')
      : `<span class="st-none">${none}</span>`;
    const phaseAt = {};
    FP.PHASES.reduce((at, ph) => { phaseAt[at] = ph.label; return at + ph.span; }, 0);
    const phaseRow = (i, owner) => phaseAt[i] === undefined ? '' :
      `<li class="st-phase in-${owner} out-${owner}" aria-hidden="true"><span class="st-rail"></span><span class="st-phase-label">${esc(phaseAt[i])}</span></li>`;
    const ownerText = { pea: 'งานของ กฟส.', customer: 'รอลูกค้าชำระเงิน' };

    let steps = `<li class="st start idle out-${SEGS[0].owner}">
        <span class="st-rail" aria-hidden="true"><span class="st-node">1</span></span>
        <div class="st-step"><h3><span class="sr">ขั้นที่ 1 </span>${esc(MS[0].label)}</h3><p>จุดเริ่มต้นของทุกโครงการ</p></div>
        <span class="st-count"></span><div class="st-pj"></div>
      </li>`;
    SEGS.forEach((seg, i) => {
      const ms = MS[i + 1], no = i + 2;
      const inStep = rows.filter(r => r.s.running && r.s.running.seg.index === i).sort((a, b) => b.s.running.days - a.s.running.days);
      const xs = rows.map(r => r.s.segs[i]).filter(x => x.phase === 'done');
      const a = avg(xs.map(x => x.days));
      const next = SEGS[i + 1] ? SEGS[i + 1].owner : 'done';
      steps += phaseRow(i, seg.owner) + `<li class="st ${seg.owner} ${inStep.length ? 'has' : 'idle'} in-${seg.owner} out-${next}" style="--i:${i + 1}">
        <span class="st-rail" aria-hidden="true"><span class="st-node">${no}</span></span>
        <div class="st-step">
          <h3><span class="sr">ขั้นที่ ${no} </span>${esc(seg.doing)}</h3>
          <p><span class="owner-tag ${seg.owner}">${ownerText[seg.owner]}</span>${seg.sla ? `<span class="st-sla">SLA ${seg.sla} วันทำการ</span>` : ''}${a !== null
            ? `<span data-tip="${esc(`คิดจาก ${xs.length} โครงการที่ผ่านขั้นนี้แล้ว`)}">ใช้เวลาเฉลี่ย ${fmtN(a, a < 10 ? 1 : 0)} ${u}</span>` : ''}</p>
        </div>
        <a class="st-count" href="#/projects" ${filterAttr({ step: String(i) })} aria-label="${inStep.length} งาน"><b>${inStep.length}</b><span>งาน</span></a>
        <div class="st-pj">${chipsOf(inStep, { step: String(i) }, 'ไม่มีงานในขั้นนี้')}</div>
      </li>`;
    });
    const doneSorted = done.slice().sort((a, b) => String(b.p.dates[MS[MS.length - 1].key]).localeCompare(String(a.p.dates[MS[MS.length - 1].key])));
    steps += phaseAt[SEGS.length] !== undefined ? phaseRow(SEGS.length, 'done') : '';
    steps += `<li class="st end done ${done.length ? 'has' : 'idle'} in-done" style="--i:${SEGS.length + 1}">
        <span class="st-rail" aria-hidden="true"><span class="st-node">${ICON.bolt(16)}</span></span>
        <div class="st-step"><h3>จ่ายไฟแล้ว</h3><p>${avgTotal !== null ? `ตั้งแต่ยื่นคำร้องจนจ่ายไฟ เฉลี่ย ${fmtN(avgTotal)} ${u}` : 'ครบทุกขั้นตอน'}</p></div>
        <a class="st-count" href="#/projects" ${filterAttr({ step: 'done' })} aria-label="${done.length} งาน"><b>${done.length}</b><span>งาน</span></a>
        <div class="st-pj">${chipsOf(doneSorted, { step: 'done' }, 'ยังไม่มีโครงการที่จ่ายไฟ')}</div>
      </li>`;

    const diagram = `<section class="sl-panel" aria-labelledby="slTitle">
      <div class="sl-head">
        <h2 id="slTitle">ตอนนี้อยู่ระหว่างทำอะไร กี่งาน งานอะไรบ้าง</h2>
        <p>เรียงตามลำดับงานจากบนลงล่าง ชื่อบริษัทในแต่ละแถวคืองานที่อยู่ในขั้นนั้น ตัวเลขหลังชื่อคือจำนวนวันที่อยู่ในขั้นนั้นมาแล้ว คลิกชื่อเพื่อเปิดดูรายละเอียด</p>
        <ul class="sl-key" aria-label="คำอธิบายสัญลักษณ์">
          <li><i class="k-pea"></i>งานของ กฟส.</li><li><i class="k-customer"></i>รอลูกค้าชำระเงิน</li><li><i class="k-done"></i>จ่ายไฟแล้ว</li>
        </ul>
      </div>
      <div class="st-colhead" aria-hidden="true"><span></span><span>อยู่ระหว่างทำอะไร</span><span>กี่งาน</span><span>งานอะไรบ้าง</span></div>
      <ol class="st-list">${steps}<li class="st-spark" aria-hidden="true"></li></ol>
    </section>`;

    // --- รอนานที่สุด ---
    const waiting = rows.filter(r => r.s.running).sort((a, b) => b.s.running.days - a.s.running.days).slice(0, 6);
    const longest = `<section class="dash-sec">
      <div class="sec-head"><h2>รอนานที่สุดในขั้นตอนปัจจุบัน</h2>${waiting.length ? `<a href="#/projects" ${filterAttr({})}>ดูรายการทั้งหมด</a>` : ''}</div>
      ${waiting.length ? `<ol class="wait-list">${waiting.map(r => `<li><a href="#/project/${esc(r.p.id)}">
          <span class="wl-main"><b>${esc(r.p.company)}</b><span><span class="owner-tag ${r.s.running.seg.owner}">ขั้นที่ ${r.s.li + 2} ${esc(r.s.running.seg.doing)}</span>, ${esc(r.p.office)}</span></span>
          <span class="wl-days"><b>${fmtN(r.s.running.days)}</b> ${u}${r.s.running.slaStatus === 'over' ? `<small class="wl-over">เกิน SLA ${fmtN(r.s.running.over)}</small>` : ''}</span></a></li>`).join('')}</ol>`
        : `<p class="sec-empty">ไม่มีโครงการที่กำลังดำเนินการ</p>`}
    </section>`;

    // --- เวลาเฉลี่ยทั้งกระบวนการ ---
    const peaShare = avgTotal ? avgPea / avgTotal : 0;
    const journey = `<section class="dash-sec">
      <div class="sec-head"><h2>เวลาเฉลี่ยตั้งแต่ยื่นคำร้องจนจ่ายไฟ</h2></div>
      ${avgTotal !== null ? `<p class="jr-num"><b>${counter(Math.round(avgTotal))}</b> ${u}</p>
        <div class="segbar jr-bar" role="img" aria-label="เวลา กฟส. ${Math.round(peaShare * 100)} เปอร์เซ็นต์ รอลูกค้า ${100 - Math.round(peaShare * 100)} เปอร์เซ็นต์">
          <div class="part pea" style="flex:${avgPea} 1 0">${Math.round(peaShare * 100)}%</div>
          <div class="part customer" style="flex:${avgCus} 1 0">${1 - peaShare >= 0.1 ? Math.round((1 - peaShare) * 100) + '%' : ''}</div>
        </div>
        <p class="jr-text">เป็นเวลาที่ กฟส. ดำเนินการ ${fmtN(avgPea)} ${u} และรอลูกค้าชำระเงิน ${fmtN(avgCus)} ${u} คิดจาก ${done.length} โครงการที่จ่ายไฟแล้ว</p>`
        : `<p class="sec-empty">ตัวเลขนี้จะขึ้นเมื่อมีโครงการจ่ายไฟแล้วอย่างน้อยหนึ่งโครงการ</p>`}
    </section>`;

    // --- สรุปราย กฟส. (ส่วนกลาง) ---
    let byOffice = '';
    if (central && !dashOffice) {
      const all = store.projects.map(p => ({ p, s: calc.state(p, st, today) }));
      const used = officesInUse();   // แสดงเฉพาะหน่วยงานที่มีโครงการ (ไม่ใช่ทั้ง 944 แห่ง)
      const maxN = Math.max(1, ...used.map(o => all.filter(r => r.p.office === o).length));
      byOffice = `<section class="dash-sec dash-wide">
        <div class="sec-head"><h2>แยกตาม กฟส.</h2><p>คลิกแถวเพื่อดูโครงการของ กฟส. นั้น เวลาเฉลี่ยคิดจากโครงการที่จ่ายไฟแล้ว</p></div>
        <div class="table-wrap"><table class="t office-t"><thead><tr>
          <th>กฟข.</th><th>กฟส.</th><th>โครงการตามสถานะ</th><th class="num">รอ กฟส.</th><th class="num">รอลูกค้า</th><th class="num">จ่ายไฟแล้ว</th>
          <th class="num">เวลาเฉลี่ยของ กฟส.</th><th class="num">เวลาเฉลี่ยรวม</th>
        </tr></thead><tbody>${used.map(o => {
          const rs = all.filter(r => r.p.office === o), d = rs.filter(r => r.s.done);
          const n = k => rs.filter(r => r.s.overall === k).length;
          const w = k => (n(k) / maxN * 100).toFixed(1) + '%';
          return `<tr class="click" data-office="${esc(o)}">
            <td>${esc((FP.officeArea(o) || {}).code || '–')}</td><td class="cell-main">${esc(FP.officeLabel(o))}</td>
            <td><span class="ob" aria-label="${rs.length} โครงการ"><i class="pea" style="width:${w('pea')}"></i><i class="customer" style="width:${w('customer')}"></i><i class="done" style="width:${w('done')}"></i></span></td>
            <td class="num">${n('pea')}</td><td class="num">${n('customer')}</td><td class="num">${d.length}</td>
            <td class="num">${d.length ? fmtN(avg(d.map(r => r.s.peaDays)), 1) + ' ' + u : '–'}</td>
            <td class="num">${d.length ? fmtN(avg(d.map(r => r.s.totalDays)), 1) + ' ' + u : '–'}</td></tr>`;
        }).join('')}</tbody></table></div>
      </section>`;
    }

    main.innerHTML = `<div class="dash">${head}${rows.length ? mapSection(rows) : ''}${diagram}
      <div class="dash-grid">${longest}${journey}</div>${byOffice}</div>`;

    countUp(main);
    wireMap(main);
    const sel = document.getElementById('dashOffice');
    if (sel) sel.addEventListener('change', () => { dashOffice = sel.value; viewDashboard(); sizeBand(); });
    main.querySelectorAll('tr[data-office]').forEach(tr => tr.addEventListener('click', () => {
      Object.assign(listFilter, { q: '', office: tr.dataset.office, status: '', step: '' }); location.hash = '#/projects';
    }));
  }

  // ---------- หน้า: รายการโครงการ ----------
  // แต่ละแถวมีรางขั้นตอน 9 สถานีแบบเดียวกับแผนภาพหน้าภาพรวม และบอกชัดว่าอยู่ "ขั้นที่ N" รออะไร มากี่วัน
  const listFilter = { q: '', office: '', status: '', step: '', sla: '', sort: 'status' };
  const SORTS = { status: 'ตามสถานะ', wait: 'รอนานที่สุด', step: 'ใกล้จ่ายไฟที่สุด', updated: 'แก้ไขล่าสุด' };

  function viewProjects() {
    const central = isCentral();
    if (!SORTS[listFilter.sort]) listFilter.sort = 'status';
    main.innerHTML = `
      <div class="page-head mast">
        <div><h1>รายการโครงการ</h1><div class="sub">${central ? 'โครงการของทุก กฟส.' : `โครงการของ ${esc(me().role)}`} คลิกแถวเพื่อดูหรือบันทึกวันที่</div></div>
        <div class="actions">
          <label class="btn" data-tip="นำเข้าหรืออัปเดตโครงการจากไฟล์ Excel (.xlsx) หรือ CSV">${ICON.upload(16)} นำเข้า Excel
            <input type="file" id="xlsxIn" accept=".xlsx,.xls,.csv" hidden></label>
          <button class="btn" id="xlsxOut" data-tip="ส่งออกโครงการตามตัวกรองปัจจุบันเป็นไฟล์ .xlsx">${ICON.download(16)} ส่งออก Excel</button>
          <button type="button" class="btn primary" data-new-project>${ICON.plus(16)} เพิ่มโครงการ</button>
        </div>
      </div>
      <section class="sheet">
      <div class="pl-tabs" id="plTabs" role="group" aria-label="กรองตามสถานะ"></div>
      <div class="filters">
        <label class="search">${ICON.search(16)}<input type="search" id="fq" placeholder="ค้นหา เลขที่คำร้อง บริษัท หรือชื่อโครงการ" value="${esc(listFilter.q)}" aria-label="ค้นหา"></label>
        ${central ? `<select id="foffice" aria-label="กฟส."><option value="">ทุก กฟส.</option>${officeGroups(officesInUse(), listFilter.office)}</select>` : ''}
        <select id="fstep" aria-label="ขั้นตอน">
          <option value="">ทุกขั้นตอน</option>
          ${SEGS.map(s => `<option value="${s.index}" ${String(s.index) === listFilter.step ? 'selected' : ''}>ขั้นที่ ${s.index + 2} ${esc(s.doing)}</option>`).join('')}
          <option value="done" ${listFilter.step === 'done' ? 'selected' : ''}>จ่ายไฟแล้ว</option>
        </select>
        <label class="pl-sort">เรียง<select id="fsort" aria-label="เรียงลำดับ">${Object.entries(SORTS).map(([k, t]) => `<option value="${k}" ${k === listFilter.sort ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <button class="linkbtn" id="fclear">ล้างตัวกรอง</button>
        <span class="count-pill" id="countPill"></span>
      </div>
      <div id="listTable"></div>
      </section>`;

    const bind = (id, key) => { const el = document.getElementById(id); if (el) el.addEventListener('input', () => { listFilter[key] = el.value; drawTable(); }); };
    bind('fq', 'q'); bind('foffice', 'office'); bind('fstep', 'step'); bind('fsort', 'sort');
    document.getElementById('fclear').addEventListener('click', () => { Object.assign(listFilter, { q: '', office: '', status: '', step: '', sla: '' }); viewProjects(); });
    document.getElementById('plTabs').addEventListener('click', e => {
      const b = e.target.closest('button[data-status]'); if (!b) return;
      listFilter.status = b.dataset.status; listFilter.sla = ''; drawTable();   // เลือกได้ทีละปุ่ม
    });
    document.getElementById('xlsxOut').addEventListener('click', () => exportExcel(filteredRows()));
    document.getElementById('xlsxIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importExcel(f); });
    drawTable();
  }

  // ทุกตัวกรองยกเว้นปุ่มสถานะ/เกิน SLA (ใช้นับตัวเลขบนปุ่ม)
  function baseRows() {
    const st = store.settings, today = calc.todayISO();
    const q = listFilter.q.trim().toLowerCase();
    return visibleProjects()
      .map(p => ({ p, s: calc.state(p, st, today) }))
      .filter(({ p, s }) => {
        if (q && ![p.requestNo, p.boiNo, p.company, p.projectName].join(' ').toLowerCase().includes(q)) return false;
        if (isCentral() && listFilter.office && p.office !== listFilter.office) return false;
        if (listFilter.step === 'done' && !s.done) return false;
        if (listFilter.step && listFilter.step !== 'done' && !(s.running && String(s.running.seg.index) === listFilter.step)) return false;
        return true;
      });
  }

  function filteredRows() {
    const waitDays = r => r.s.running ? r.s.running.days : -1;
    const byReq = (a, b) => String(a.p.requestNo).localeCompare(String(b.p.requestNo));
    const cmp = {
      status: (a, b) => (ORDER[a.s.overall] - ORDER[b.s.overall]) || (waitDays(b) - waitDays(a)) || byReq(a, b),
      wait: (a, b) => (waitDays(b) - waitDays(a)) || byReq(a, b),
      step: (a, b) => (b.s.li - a.s.li) || (waitDays(b) - waitDays(a)) || byReq(a, b),
      updated: (a, b) => String(b.p.updatedAt || '').localeCompare(String(a.p.updatedAt || '')) || byReq(a, b),
    }[listFilter.sort] || ((a, b) => 0);
    // ปุ่มสถานะกับปุ่ม "เกิน SLA" เป็นกลุ่มเดียวกัน เลือกได้ทีละปุ่ม
    const isLate = r => !!(r.s.running && r.s.running.slaStatus === 'over');
    return baseRows().filter(r => listFilter.sla === 'over' ? isLate(r) : (!listFilter.status || r.s.overall === listFilter.status)).sort(cmp);
  }

  // รางขั้นตอน 10 สถานี: ผ่านแล้ว = เส้นเข้ม, ช่วงที่กำลังรอ = สีผู้รับผิดชอบ (รอลูกค้าเป็นเส้นประ), ยังไม่ถึง = เทาอ่อน
  function track(s) {
    let h = `<span class="trk ${s.done ? 'done' : ''}" aria-hidden="true">`;
    for (let i = 0; i < MS.length; i++) {
      const cur = !s.done && i === s.li + 1;
      h += `<i class="tn ${i <= s.li ? 'on' : ''} ${cur ? 'cur ' + s.running.seg.owner : ''}"></i>`;
      if (i < SEGS.length) h += `<i class="ts ${SEGS[i].owner} ${i < s.li ? 'on' : (!s.done && i === s.li) ? 'run' : ''}"></i>`;
    }
    return h + '</span>';
  }

  function drawTable() {
    const base = baseRows(), rows = filteredRows(), u = unit();
    const n = k => base.filter(r => r.s.overall === k).length;
    const tabOn = k => !listFilter.sla && listFilter.status === k;
    const tab = (k, label, count) => `<button type="button" class="dq ${k} ${tabOn(k) ? 'on' : ''}" data-status="${k}" aria-pressed="${tabOn(k)}">${k ? '<i aria-hidden="true"></i>' : ''}${label}<b>${count}</b></button>`;
    document.getElementById('plTabs').innerHTML = tab('', 'ทั้งหมด', base.length) + tab('pea', 'รอ กฟส. ดำเนินการ', n('pea')) +
      tab('customer', 'รอลูกค้าชำระเงิน', n('customer')) + tab('done', 'จ่ายไฟแล้ว', n('done')) + (n('empty') ? tab('empty', 'ยังไม่ได้บันทึก', n('empty')) : '') +
      `<button type="button" class="dq late ${listFilter.sla === 'over' ? 'on' : ''}" id="slaTab" aria-pressed="${listFilter.sla === 'over'}"><i aria-hidden="true"></i>ขั้นปัจจุบันเกิน SLA<b>${base.filter(r => r.s.running && r.s.running.slaStatus === 'over').length}</b></button>`;
    document.getElementById('slaTab').addEventListener('click', () => {   // เลือกปุ่มนี้แล้วปุ่มสถานะอื่นหลุด กดซ้ำกลับไป "ทั้งหมด"
      listFilter.sla = listFilter.sla === 'over' ? '' : 'over'; listFilter.status = ''; drawTable();
    });
    const total = visibleProjects().length;
    document.getElementById('countPill').textContent = rows.length === total ? `${total} โครงการ` : `แสดง ${rows.length} จาก ${total} โครงการ`;
    const el = document.getElementById('listTable');
    if (!rows.length) {
      el.innerHTML = `<div class="pl-empty"><p>ไม่พบโครงการตามตัวกรองนี้</p><button class="btn" id="fclear2">ล้างตัวกรอง</button></div>`;
      document.getElementById('fclear2').addEventListener('click', () => document.getElementById('fclear').click());
      return;
    }
    const last = MS[MS.length - 1];
    let html = '';
    rows.forEach(({ p, s }) => {
      const r = s.running, owner = r ? r.seg.owner : s.overall;
      const stepNo = s.done ? MS.length : s.li + 2;
      const stepText = s.done ? 'จ่ายไฟแล้ว' : s.li < 0 ? 'ยังไม่ได้บันทึกวันที่' : r.seg.doing;
      const since = s.li < 0 ? '' : s.done ? `จ่ายไฟเมื่อ ${calc.thDate(p.dates[last.key])}` : `ตั้งแต่ ${calc.thDate(p.dates[MS[s.li].key])}`;
      const stepSub = s.done ? `ครบ ${MS.length} ขั้นตอน` : s.li < 0 ? 'กรอกวันที่ยื่นคำร้องเพื่อเริ่มติดตาม' : `ขั้นที่ ${stepNo} จาก ${MS.length}`;
      html += `<li><a class="pl-row ${owner}" href="#/project/${esc(p.id)}">
        <div class="pl-id">
          <b class="pl-co">${esc(p.company)}</b>
          <span class="pl-name">${esc(p.projectName)}</span>
          <span class="pl-meta"><span>${p.requestNo ? esc(p.requestNo) : 'ยังไม่มีเลขที่คำร้อง'}</span>${isCentral() ? `<span>${esc(p.office)}</span>` : ''}<span>${esc(p.voltage)} kV ${fmtN(p.loadKVA)} kVA</span></span>
        </div>
        <div class="pl-prog">
          <div class="pl-step"><span class="pl-node ${owner}" aria-hidden="true">${s.done ? ICON.bolt(14) : s.li < 0 ? '–' : stepNo}</span>
            <span class="pl-step-t"><b>${esc(stepText)}</b><small><span>${stepSub}</span>${since ? `<span>${since}</span>` : ''}${r ? slaChip(r) : ''}</small></span></div>
          ${s.li >= 0 ? track(s) : ''}
        </div>
        <div class="pl-days">${r
          ? `<span class="pl-big"><b>${fmtN(r.days)}</b> ${u}</span><span>อยู่ในขั้นนี้มาแล้ว</span><span class="pl-total">รวม ${fmtN(s.totalDays)} ${u}</span>`
          : s.done ? `<span class="pl-big"><b>${fmtN(s.totalDays)}</b> ${u}</span><span>ใช้เวลาทั้งหมด</span><span class="pl-total">กฟส. ${fmtN(s.peaDays)} ลูกค้า ${fmtN(s.customerDays)}</span>` : ''}</div>
        <span class="pl-go" aria-hidden="true">${ICON.chevron(16)}</span>
      </a></li>`;
    });
    el.innerHTML = `<ol class="pl">${html}</ol>`;
  }

  // ---------- Excel ----------
  function exportExcel(rows, template) {
    try {
      const who = isCentral() ? 'ทุกกฟส' : me().role.replace(/\./g, '');
      FP.excel.exportWorkbook(rows, template ? 'FastPass-แม่แบบนำเข้า.xlsx' : `FastPass-โครงการ-${who}-${calc.todayISO()}.xlsx`, { template });
      toast(template ? 'ดาวน์โหลดแม่แบบแล้ว' : `ส่งออก Excel แล้ว (${rows.length} โครงการ)`);
    } catch (e) { toast(e.message, 'err'); }
  }
  async function importExcel(file) {
    let parsed;
    try { parsed = await FP.excel.readFile(file); }
    catch (e) { modal('นำเข้าไม่สำเร็จ', `<div class="form-error">${esc(e.message)}</div><p class="hint">ใช้ไฟล์ที่ส่งออกจากระบบ หรือดาวน์โหลดแม่แบบจากหน้า "ตั้งค่า"</p>`); return; }
    if (!parsed.length) { modal('ไม่พบข้อมูล', '<p>ไฟล์นี้ไม่มีแถวข้อมูลโครงการ</p>'); return; }
    modal('นำเข้าข้อมูลจาก Excel', `<p>พบ <b>${parsed.length}</b> แถวในไฟล์ <b>${esc(file.name)}</b></p>
      <ul class="hint" style="margin:8px 0 0;padding-left:20px">
        <li>โครงการที่มีอยู่แล้ว (รหัสระบบหรือเลขที่คำร้องตรงกัน) จะถูกอัปเดตตามไฟล์</li>
        <li>แถวที่ไม่มีในระบบ จะถูกเพิ่มเป็นโครงการใหม่</li>
        <li>แถวที่ข้อมูลไม่ถูกต้อง จะถูกข้ามและแจ้งเหตุผล</li></ul>`,
      [{ label: 'ยกเลิก' }, { label: `${ICON.upload(16)} นำเข้า`, primary: true, onClick: () => {
        const r = FP.importRows(parsed, me(), 'นำเข้า Excel');
        setTimeout(() => showImportResult(r), 0);
        if (r.added || r.updated) { render(true); autoPush(() => FP.gsheet.syncAll()); }
      } }]);
  }
  function showImportResult(r) {
    modal('ผลการนำเข้า', `<div class="import-stats">
        <div class="is-add"><b>${r.added}</b><span>เพิ่มใหม่</span></div>
        <div class="is-upd"><b>${r.updated}</b><span>อัปเดต</span></div>
        <div class="is-same"><b>${r.unchanged}</b><span>ไม่เปลี่ยนแปลง</span></div>
        <div class="is-skip"><b>${r.skipped.length}</b><span>ข้าม</span></div></div>
      ${r.skipped.length ? `<h3 class="mt" style="font-size:14px;margin-bottom:6px">แถวที่ข้าม</h3><div class="skip-list">${r.skipped.map(s =>
        `<div><b>แถว ${s.rowNo}</b> ${esc(s.label)}<div class="hint">${esc(s.reason)}</div></div>`).join('')}</div>` : ''}`);
  }

  // ---------- หน้า: รายละเอียดโครงการ ----------
  // ---------- พิกัดโครงการ ----------
  // รับ "ละติจูด, ลองจิจูด" แบบที่คัดลอกจาก Google Maps (คั่นด้วยจุลภาคหรือเว้นวรรค)
  function parseLatLng(s) {
    const m = String(s || '').trim().match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    return m ? [Number(m[1]), Number(m[2])] : null;
  }
  const hasLL = p => p.lat !== '' && p.lat !== null && p.lat !== undefined && p.lng !== '' && p.lng !== null && p.lng !== undefined && !isNaN(p.lat) && !isNaN(p.lng);
  const llText = p => hasLL(p) ? `${p.lat}, ${p.lng}` : '';
  const COORD_HINT = 'คัดลอกจาก Google Maps ได้: คลิกขวาที่ตำแหน่งโครงการ แล้วคลิกตัวเลขพิกัดบรรทัดแรก ใช้แสดงจุดบนแผนที่หน้าภาพรวม';

  // ---------- หน่วยงานที่รับคำร้อง: เลือก กฟข. (12 เขต) แล้วเลือก กฟส./กฟจ. ในเขตนั้น หรือรับที่ กฟข. เอง ----------
  const officeProvince = name => (store.settings.offices.find(o => o.name === name) || {}).province
    || ((/^กฟจ\.(.+)$/.exec(name || '') || [])[1]) || '';
  const officeOpts = (area, cur) => !area ? '<option value="">เลือก กฟข. ก่อน</option>'
    : `<option value="">เลือก กฟส.</option><option value="${esc(area)}" ${cur === area ? 'selected' : ''}>รับที่ กฟข. ${esc(area)}</option>` +
      FP.PEA_OFFICES[area].map(n => `<option ${n === cur ? 'selected' : ''}>${esc(n)}</option>`).join('');
  function officePicker(prefix, cur, lock) {
    const area = (FP.officeArea(cur) || {}).code || '';
    const unknown = cur && !area ? `<option value="${esc(cur)}" selected>${esc(cur)} (ไม่อยู่ในรายชื่อ)</option>` : '';
    return `<div class="field"><label for="${prefix}_area" class="req">กฟข.</label>
        <select id="${prefix}_area" ${lock ? 'disabled' : ''}><option value="">เลือก กฟข.</option>${FP.AREAS.map(a => `<option ${a.code === area ? 'selected' : ''}>${esc(a.code)}</option>`).join('')}</select></div>
      <div class="field"><label for="${prefix}_office" class="req">กฟส. ที่รับคำร้อง</label>
        <select id="${prefix}_office" ${lock ? 'disabled' : ''}>${unknown}${officeOpts(area, cur)}</select></div>`;
  }
  // onChange(ชื่อหน่วยงาน) เรียกเมื่อเลือกหน่วยงาน (เปลี่ยน กฟข. แล้วต้องเลือก กฟส. ใหม่)
  function wireOfficePicker(root, prefix, onChange) {
    const a = root.querySelector('#' + prefix + '_area'), o = root.querySelector('#' + prefix + '_office');
    a.addEventListener('change', () => { o.innerHTML = officeOpts(a.value, ''); onChange(''); o.focus(); });
    o.addEventListener('change', () => onChange(o.value));
  }

  // ---------- ป็อปอัพ: เพิ่มโครงการใหม่ ----------
  // กรอกข้อมูลโครงการ + วันที่ยื่นคำร้อง แล้วบันทึก จากนั้นเปิดหน้าโครงการเพื่อบันทึกขั้นตอนต่อ
  function openNewProject() {
    const central = isCentral(), today = calc.todayISO();
    const office = central ? (listFilter.office || dashOffice || '') : me().role;
    const provOf = officeProvince;
    const inp = (f, label, opts = {}) => `<div class="field ${opts.wide ? 'np-wide' : ''}"><label for="np_${f}" class="${opts.req ? 'req' : ''}">${label}</label>` +
      (opts.select ? `<select id="np_${f}" ${opts.lock ? 'disabled' : ''}>${opts.select.map(v => `<option value="${esc(v)}" ${String(opts.value) === String(v) ? 'selected' : ''}>${esc(opts.fmt ? opts.fmt(v) : v)}</option>`).join('')}</select>`
        : `<input id="np_${f}" type="${opts.type || 'text'}" value="${esc(opts.value || '')}" ${opts.attrs || ''}>`) +
      (opts.hint ? `<small class="np-hint">${opts.hint}</small>` : '') + '</div>';
    const body = `<p class="np-lede">กรอกข้อมูลโครงการและวันที่ลูกค้ายื่นคำร้อง เมื่อเพิ่มแล้วระบบจะเปิดหน้าโครงการให้บันทึกขั้นตอนถัดไป</p>
      <div class="np-err" id="npErr" role="alert"></div>
      <div class="np-grid">
        ${inp('company', 'ลูกค้า / บริษัท', { req: true })}
        ${inp('m1', 'วันที่ลูกค้ายื่นคำร้อง', { req: true, type: 'date', value: today, attrs: `max="${today}"`, hint: 'ขั้นที่ 1 ของกระบวนงาน (เลขที่คำร้อง Y2 กรอกในขั้นที่ 2)' })}
        ${inp('projectName', 'ชื่อโครงการ', { wide: true })}
        ${inp('boiNo', 'เลขที่โครงการ FastPass / บัตรส่งเสริม BOI')}
        ${inp('sector', 'อุตสาหกรรม', { select: FP.SECTORS, value: FP.SECTORS[0] })}
        ${officePicker('np', office, !central)}
        ${inp('province', 'จังหวัด', { value: provOf(office) })}
        ${inp('voltage', 'ระดับแรงดัน', { select: FP.VOLTAGES, value: '22', fmt: v => v + ' kV' })}
        ${inp('loadKVA', 'ขนาดโหลดที่ขอ (kVA)', { type: 'number', attrs: 'min="0"' })}
        ${inp('contact', 'ผู้ประสานงานลูกค้า / โทร', { wide: true })}
        ${inp('coord', 'พิกัดที่ตั้งโครงการ (ละติจูด, ลองจิจูด)', { wide: true, attrs: 'placeholder="เช่น 12.9852, 101.1847" inputmode="decimal"', hint: COORD_HINT })}
      </div>`;
    const m = modal('เพิ่มโครงการใหม่', body, [
      { label: 'ยกเลิก' },
      { label: `${ICON.plus(16)} เพิ่มโครงการ`, primary: true, onClick: root => {
        const v = id => root.querySelector('#np_' + id).value.trim();
        const p = { id: null, requestNo: '', boiNo: v('boiNo'), company: v('company'), projectName: v('projectName'),
          sector: v('sector'), office: central ? v('office') : me().role, province: v('province'), voltage: v('voltage'),
          loadKVA: v('loadKVA') === '' ? '' : Number(v('loadKVA')), contact: v('contact'),
          dates: v('m1') ? { m1: v('m1') } : {}, notes: {}, except: {}, surveyFee: '', constructionFee: '' };
        const ll = parseLatLng(v('coord'));
        if (ll) { p.lat = ll[0]; p.lng = ll[1]; } else { p.lat = ''; p.lng = ''; }
        if (!p.province && ll) { const [x, y] = FP.THMAP.project(ll[0], ll[1]); p.province = provinceAt(x, y) || ''; }   // จังหวัดจากพิกัด
        const errs = calc.validate(p);
        if (v('coord') && !ll) errs.push('อ่านพิกัดไม่ได้ ใส่เป็นตัวเลข 2 ค่าคั่นด้วยจุลภาค เช่น 12.9852, 101.1847');
        if (errs.length) {
          root.querySelector('#npErr').innerHTML = `<div class="form-error"><b>ยังเพิ่มโครงการไม่ได้</b><ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
          root.querySelector('.modal-body').scrollTop = 0;
          return false;   // ไม่ปิดป็อปอัพ ให้แก้ข้อมูลต่อได้
        }
        const saved = store.upsertProject(p, me().name);
        toast('เพิ่มโครงการแล้ว');
        autoPush(() => FP.gsheet.upsert([saved]));
        setTimeout(() => { location.hash = '#/project/' + saved.id; }, 0);
      } },
    ]);
    const root = m.root;
    root.querySelector('.modal').classList.add('modal-form');
    // เลือก กฟข. → รายการ กฟส. ในเขตนั้น / เลือกหน่วยงานแล้วเติมจังหวัดให้ ถ้าจังหวัดยังว่างหรือเป็นจังหวัดของหน่วยงานเดิม
    const provIn = root.querySelector('#np_province');
    let lastOff = office;
    wireOfficePicker(root, 'np', name => {
      if (!provIn.value.trim() || provIn.value === provOf(lastOff)) provIn.value = provOf(name);
      lastOff = name;
    });
    // ปิดป็อปอัพเมื่อเปลี่ยนหน้า (เช่น กดย้อนกลับ)
    const bd = root.querySelector('.modal-backdrop');
    const onNav = () => { window.removeEventListener('hashchange', onNav); if (bd.isConnected) m.close(); };
    window.addEventListener('hashchange', onNav);
    root.querySelector('#np_company').focus();
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-new-project]')) openNewProject();
  });

  function viewProject(id) {
    const central = isCentral();
    const p = store.getProject(id);
    if (!p || !canEdit(p)) {
      main.innerHTML = '<div class="card empty">ไม่พบโครงการนี้ หรือไม่มีสิทธิ์เข้าถึง · <a href="#/projects">กลับไปรายการโครงการ</a></div>';
      return;
    }
    let draft = clone(p);
    draft.notes = draft.notes || {}; draft.except = draft.except || {};
    // ข้อมูลที่บันทึกแล้วล็อกไว้: ขั้นที่มีวันที่ในข้อมูลที่บันทึก และข้อมูลโครงการ — กดปุ่ม "แก้ไข" ของแต่ละส่วนเพื่อปลดล็อกจนกว่าจะบันทึก
    let savedP = p, stepsUnlocked = false;
    const isLocked = key => !!(savedP.dates && savedP.dates[key]) && !stepsUnlocked;
    const field = (f, label, opts = {}) => `<div class="field"><label for="f_${f}" class="${opts.req ? 'req' : ''}">${label}</label>` +
      (opts.textarea ? `<textarea id="f_${f}" data-f="${f}" rows="3">${esc(draft[f])}</textarea>`
        : opts.select ? `<select id="f_${f}" data-f="${f}" ${opts.lock ? 'disabled' : ''}>${opts.select.map(v => `<option value="${esc(v)}" ${String(draft[f]) === String(v) ? 'selected' : ''}>${esc(opts.fmt ? opts.fmt(v) : v)}</option>`).join('')}</select>`
        : `<input id="f_${f}" type="${opts.type || 'text'}" data-f="${f}" value="${esc(draft[f])}" ${opts.type === 'number' ? 'min="0"' : ''}>`) + '</div>';

    main.innerHTML = `
      <div class="detail-bar mast" id="detailBar">
        <a class="back-btn" href="#/projects" id="backBtn" aria-label="กลับไปหน้ารายการโครงการ">
          <span class="back-ic">${ICON.back(18)}</span>
          <span class="back-txt"><small>กลับไป</small>รายการโครงการ</span>
        </a>
        <span class="db-sep" aria-hidden="true"></span>
        <div class="db-title">
          <h1>${esc(draft.company)}</h1>
          <div class="sub"><span>${draft.requestNo ? esc(draft.requestNo) : 'ยังไม่มีเลขที่คำร้อง'}</span><span>${esc(draft.office)}</span><span>${esc(draft.voltage)} kV</span>
            ${draft.updatedAt ? `<span class="meta-note">แก้ไขล่าสุด ${calc.thDate(draft.updatedAt.slice(0, 10))}${draft.updatedBy ? ' โดย ' + esc(draft.updatedBy) : ''}</span>` : ''}</div>
        </div>
        <div class="actions">
          <span class="dirty-note" id="dirtyNote" hidden>● ยังไม่บันทึก</span>
          ${central ? '<button class="btn danger" id="delBtn">ลบโครงการ</button>' : ''}
          <button class="btn primary" id="saveBtn">${ICON.check(16)} บันทึก</button>
        </div>
      </div>
      <div id="errors"></div>
      <section class="pd-hero" id="pdHero" aria-live="polite"></section>
      <div class="pd">
        <section class="pd-sec pd-steps" aria-labelledby="tlTitle">
          <div class="pd-sec-head pd-info-head"><div><h2 id="tlTitle">บันทึกวันที่แต่ละขั้นตอน</h2>
            <p>กรอกวันที่ตามลำดับจากบนลงล่าง (ห้ามย้อนหลังขั้นก่อนหน้า) ระบบนับวันและเทียบ SLA ให้เอง SLA รวมของ PEA ${FP.SLA_TOTAL} วันทำการ ถ้าล่าช้าเพราะเหตุภายนอก ใส่วันยกเว้นและปัญหา/อุปสรรคในแถวของขั้นนั้น</p>
            <p class="steps-note" id="stepsNote"></p></div>
            <button type="button" class="btn sm" id="stepsEdit">${ICON.edit(15)} แก้ไข</button></div>
          <ul class="stp-key" aria-label="ความหมายของแถบสี">
            <li class="k-done">เสร็จแล้ว ทัน SLA</li><li class="k-over">เกิน SLA</li><li class="k-pea">กำลังดำเนินการ (PEA)</li><li class="k-customer">รอผู้ขอใช้ไฟฟ้า</li><li class="k-wait">ยังไม่ถึงขั้นนี้</li>
          </ul>
          <div class="stp" id="timeline"></div>
        </section>
        <section class="pd-sec pd-info" aria-labelledby="infoTitle">
          <div class="pd-sec-head pd-info-head"><div><h2 id="infoTitle">ข้อมูลโครงการ</h2><p id="infoNote">ช่องที่มี * ต้องกรอก</p></div>
            <button type="button" class="btn sm" id="infoEdit">${ICON.edit(15)} แก้ไขข้อมูลโครงการ</button></div>
          <div class="form-grid">
            ${field('boiNo', 'เลขที่โครงการ FastPass / บัตรส่งเสริม BOI')}
            ${field('company', 'ลูกค้า / บริษัท', { req: true })}
            ${field('projectName', 'ชื่อโครงการ')}
            ${field('sector', 'อุตสาหกรรม', { select: FP.SECTORS })}
            <div class="field-row">${officePicker('f', draft.office, !central)}</div>
            ${field('province', 'จังหวัด')}
            <div class="field-row">
              ${field('voltage', 'ระดับแรงดัน', { select: FP.VOLTAGES, fmt: v => v + ' kV' })}
              ${field('loadKVA', 'ขนาดโหลดที่ขอ (kVA)', { type: 'number' })}
            </div>
            ${field('contact', 'ผู้ประสานงานลูกค้า / โทร')}
            <div class="field pd-coord"><label for="f_coord">พิกัดที่ตั้งโครงการ (ละติจูด, ลองจิจูด)</label>
              <input id="f_coord" type="text" inputmode="decimal" value="${esc(llText(draft))}" placeholder="เช่น 12.9852, 101.1847">
              <small class="np-hint" id="coordHint">${COORD_HINT}</small></div>
          </div>
          <div class="pd-fees">
            <h3>ค่าใช้จ่ายที่แจ้งลูกค้า</h3>
            <dl>${FP.FEE_MILESTONES.map(m => `<div><dt>${esc(m.feeLabel)}</dt><dd data-feev="${m.feeField}">${fmtBaht(draft[m.feeField])}</dd></div>`).join('')}</dl>
            <p>ค่าสำรวจหรือค่าตรวจสอบแบบเป็นอัตราคงที่ ${fmtBaht(FP.FEE_MILESTONES[0].feeFixed)} ระบบใส่ให้เมื่อกรอกวันที่ขั้นที่ 2 ส่วนค่าใช้จ่ายงานขยายเขต (รวมภาษีมูลค่าเพิ่ม 7%) กรอกได้ในขั้นที่ 4</p>
          </div>
        </section>
      </div>`;

    // เตือนก่อนออกจากหน้าถ้ามีข้อมูลที่ยังไม่บันทึก
    let dirty = false;
    const markDirty = v => { dirty = v; const n = document.getElementById('dirtyNote'); if (n) n.hidden = !v; };
    leaveGuard = () => !dirty || confirm('มีข้อมูลที่ยังไม่ได้บันทึก ต้องการออกจากหน้านี้โดยไม่บันทึกหรือไม่?');

    main.querySelectorAll('[data-f]').forEach(el => el.addEventListener('input', () => {
      markDirty(true);
      const f = el.dataset.f;
      draft[f] = el.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value;
    }));

    // หน่วยงานที่รับคำร้อง (กฟข. → กฟส.): เปลี่ยนแล้วเติมจังหวัดให้ ถ้าจังหวัดยังว่างหรือเป็นจังหวัดของหน่วยงานเดิม
    if (central) wireOfficePicker(main, 'f', name => {
      markDirty(true);
      const pf = document.getElementById('f_province');
      if (!draft.province || draft.province === officeProvince(draft.office)) { draft.province = officeProvince(name); pf.value = draft.province; }
      draft.office = name;
    });

    // พิกัด: แยกเป็นละติจูด/ลองจิจูด และแสดงลิงก์เปิดตำแหน่งใน Google Maps เมื่ออ่านค่าได้
    let coordBad = false;
    const coordIn = document.getElementById('f_coord'), coordHint = document.getElementById('coordHint');
    const showCoord = () => {
      coordHint.innerHTML = coordBad ? '<span class="coord-bad">อ่านพิกัดไม่ได้ ใส่ตัวเลข 2 ค่าคั่นด้วยจุลภาค เช่น 12.9852, 101.1847</span>'
        : hasLL(draft) ? `<a href="https://www.google.com/maps?q=${draft.lat},${draft.lng}" target="_blank" rel="noopener">เปิดตำแหน่งนี้ใน Google Maps</a>` : COORD_HINT;
    };
    coordIn.addEventListener('input', () => {
      markDirty(true);
      const raw = coordIn.value.trim(), ll = parseLatLng(raw);
      coordBad = !!raw && !ll;
      if (ll) { draft.lat = ll[0]; draft.lng = ll[1]; } else { draft.lat = ''; draft.lng = ''; }
      showCoord();
    });
    showCoord();

    // สไตล์เส้นของแต่ละช่วง: ผ่านแล้ว/กำลังทำ = สีผู้รับผิดชอบ (ลูกค้าเป็นเส้นประ), ยังไม่ถึง = เทาอ่อน
    const lineCls = x => !x ? '' : x.phase === 'pending' ? 'l-todo' : `l-${x.seg.owner}${x.phase === 'running' ? ' l-run' : ''}`;

    function drawHero(s, animate) {
      const u = unit(), last = MS[MS.length - 1];
      let node, kicker, title, text;
      if (s.li < 0) {
        node = `<span class="pl-node empty big">1</span>`;
        kicker = `ขั้นที่ 1 จาก ${MS.length}`;
        title = 'ยังไม่ได้เริ่มบันทึก';
        text = 'เริ่มจากกรอกวันที่ลูกค้ายื่นคำร้องในขั้นตอนแรกด้านล่าง';
      } else if (s.done) {
        node = `<span class="pl-node done big">${ICON.bolt(22)}</span>`;
        kicker = `ครบ ${MS.length} ขั้นตอน`;
        title = 'จ่ายไฟแล้ว';
        text = `เมื่อ ${calc.thDate(draft.dates[last.key], true)} ใช้เวลาทั้งหมด <b>${fmtN(s.totalDays)} ${u}</b> ตั้งแต่ยื่นคำร้อง`;
      } else {
        const r = s.running;
        node = `<span class="pl-node ${r.seg.owner} big">${s.li + 2}</span>`;
        kicker = `ขั้นที่ ${s.li + 2} จาก ${MS.length}<span class="owner-tag ${r.seg.owner}">${r.seg.owner === 'pea' ? 'งานของ กฟส.' : 'รอลูกค้าชำระเงิน'}</span>`;
        title = esc(r.seg.doing);
        text = `อยู่ในขั้นนี้มาแล้ว <b>${fmtN(r.days)} ${u}</b> ตั้งแต่ ${calc.thDate(draft.dates[MS[s.li].key], true)}` +
          (r.sla ? `<span class="pd-sla">SLA ขั้นนี้ ${r.sla} วันทำการ ใช้ไป ${fmtN(r.used)}${r.except ? ` (หักวันยกเว้น ${fmtN(r.except)})` : ''} ${slaChip(r)}</span>` : '<span class="pd-sla">ขั้นของผู้ขอใช้ไฟฟ้า ไม่นับ SLA</span>');
      }
      const stat = (k, v, cls) => `<div class="${cls || ''}"><dt>${k}</dt><dd><b>${s.li < 0 ? '–' : fmtN(v)}</b> ${u}</dd></div>`;
      // รางขั้นตอนใหญ่ 10 สถานี: วงกลม ชื่อย่อ และวันที่ (ขั้นที่เกิน SLA เป็นวงสีแดง)
      const trk = MS.map((m, i) => {
        const val = draft.dates[m.key];
        const cur = !s.done && i === s.li + 1;
        const nodeCls = val ? 'on' : cur ? 'cur ' + (s.running ? s.running.seg.owner : 'pea') : '';
        const x = s.segs[i];
        const late = i > 0 && s.segs[i - 1].slaStatus === 'over';
        return `<li class="pt ${s.done ? 'all-done' : ''} ${nodeCls} ${late ? 'late' : ''}">
          ${i < SEGS.length ? `<span class="pt-line ${s.done ? 'l-done' : lineCls(x)}" style="--k:${i}"></span>` : ''}
          <span class="pt-node">${val ? (i === MS.length - 1 ? ICON.bolt(14) : ICON.check(13)) : i + 1}</span>
          <span class="pt-name">${esc(m.short)}</span>
          <span class="pt-date">${val ? calc.thDate(val) : cur ? 'ขั้นต่อไป' : ''}</span>
        </li>`;
      }).join('');
      document.getElementById('pdHero').innerHTML = `
        <div class="pd-now">
          ${node}
          <div class="pd-now-t">
            <p class="pd-kicker">${kicker}</p>
            <h2>${title}</h2>
            <p class="pd-text">${text}</p>
          </div>
          <dl class="pd-stats">
            ${stat('เวลารวม', s.totalDays, 'tot')}${stat('งานของ กฟส.', s.peaDays, 'pea')}${stat('รอลูกค้าชำระเงิน', s.customerDays, 'customer')}
            <div class="late ${s.slaOver.length ? 'has' : ''}" data-tip="${esc(s.slaOver.length ? s.slaOver.map(x => `ขั้นที่ ${x.seg.index + 2} เกิน ${x.over} วัน`).join('\n') : 'ยังไม่มีขั้นที่เกิน SLA')}"><dt>ขั้นที่เกิน SLA</dt><dd><b>${s.li < 0 ? '–' : s.slaOver.length}</b> ขั้น</dd></div>
          </dl>
        </div>
        <div class="pd-trk-wrap"><ol class="pd-trk ${animate ? 'anim' : ''}" aria-label="ความคืบหน้า ${Math.max(0, s.li + 1)} จาก ${MS.length} ขั้นตอน">${trk}</ol></div>`;
    }

    function drawProgress(focusKey, animate, refocus) {
      const st = store.settings, today = calc.todayISO();
      // ค่าใช้จ่ายอัตราคงที่ตามวันที่ของขั้นนั้น แล้วอัปเดตสรุปค่าใช้จ่ายในส่วนข้อมูลโครงการ
      FP.applyFixedFees(draft);
      document.querySelectorAll('[data-feev]').forEach(el => { el.textContent = fmtBaht(draft[el.dataset.feev]); });
      const s = calc.state(draft, st, today);
      const u = unit();
      drawHero(s, animate);

      // ตารางขั้นตอน: หนึ่งแถว = หนึ่งขั้น แถบสีซ้ายบอกสถานะ คอลัมน์ "ใช้เวลา" คือเวลาจากขั้นก่อนหน้าถึงขั้นนี้เทียบ SLA
      const head = `<div class="stp-head" aria-hidden="true"><span>ขั้น</span><span>ขั้นตอน / ผู้รับผิดชอบ</span><span>SLA</span><span>วันที่ดำเนินการ</span><span>ใช้เวลา</span><span>วันยกเว้น</span><span>ปัญหา/อุปสรรค</span></div>`;
      let html = '';
      MS.forEach((m, i) => {
        const val = draft.dates[m.key] || '';
        const enabled = i === 0 || !!draft.dates[MS[i - 1].key] || !!val;
        const x = i > 0 ? s.segs[i - 1] : null;          // ช่วงเวลาที่ปิดด้วยขั้นนี้
        const minDate = i > 0 ? (draft.dates[MS[i - 1].key] || '') : '';
        const exc = draft.except[m.key], note = draft.notes[m.key] || '';
        // สถานะแถว → สีแถบ
        let st;
        if (val) st = x && x.slaStatus === 'over' ? 'over' : 'done';
        else if (x && x.phase === 'running') st = x.slaStatus === 'over' ? 'over run' : 'run ' + x.seg.owner;
        else if (i === 0) st = 'run customer';
        else st = 'wait';
        const locked = isLocked(m.key), on = enabled && !locked;
        const isNow = !val && enabled;
        const badge = val ? (st === 'over' ? i + 1 : (i === MS.length - 1 ? ICON.bolt(15) : ICON.check(15))) : i + 1;
        // คอลัมน์ใช้เวลา
        let used;
        if (i === 0) used = val ? '<span class="stp-muted">เริ่มนับ</span>' : '<span class="stp-muted">–</span>';
        else if (x.phase === 'done') used = `<span class="stp-days"><b>${fmtN(x.days)}</b> ${u}</span>${x.sla ? slaChip(x) : '<span class="stp-muted">เวลาของลูกค้า</span>'}`;
        else if (x.phase === 'running') used = `<span class="stp-days"><b>${fmtN(x.days)}</b> ${u}</span><span class="stp-muted">นับถึงวันนี้</span>${x.sla ? slaChip(x) : ''}`;
        else used = '<span class="stp-muted">–</span>';
        html += `<div class="stp-row ${st} ${isNow ? 'now' : ''} ${locked ? 'locked' : ''}" role="group" aria-label="ขั้นที่ ${i + 1} ${esc(m.label)}">
          <div class="stp-c stp-no"><span class="stp-badge">${badge}</span></div>
          <div class="stp-c stp-name">
            <b>${esc(m.label)}</b>${isNow ? '<span class="tl-next">กรอกขั้นนี้</span>' : ''}
            <span class="stp-unit">${esc(m.unit)}</span>
            ${m.note ? `<span class="stp-note">${esc(m.note)}</span>` : ''}
            ${m.reqNoLabel && locked ? `<div class="stp-reqno"><span>${esc(m.reqNoLabel)}</span><b class="stp-val">${esc(draft.requestNo || '–')}</b></div>` : ''}${m.reqNoLabel && !locked ? `<label class="stp-reqno"><span class="req">${esc(m.reqNoLabel)}</span><input type="text" data-reqno value="${esc(draft.requestNo || '')}" inputmode="numeric" maxlength="14" ${enabled ? '' : 'disabled'} aria-label="${esc(m.reqNoLabel)} ตัวเลข 12 หลัก ขึ้นต้นด้วย 12"><small class="reqno-hint">เลข 12xxxxxxxxxx (12 หลัก)</small></label>` : ''}
            ${m.feeFixed !== undefined ? `<div class="stp-fee fixed"><span>${esc(m.feeLabel)}</span><span class="fee-fixed" data-tip="อัตราคงที่ แก้ไขไม่ได้ ระบบใส่ให้เมื่อกรอกวันที่ขั้นนี้">${ICON.lock(14)}<b>${fmtBaht(m.feeFixed)}</b><small>อัตราคงที่</small></span></div>`
              : m.feeField && locked ? `<div class="stp-fee"><span>${esc(m.feeLabel)}</span><b class="stp-val">${fmtBaht(draft[m.feeField])}</b></div>`
              : m.feeField ? `<label class="stp-fee"><span>${esc(m.feeLabel)}</span><span class="fee-in"><input type="number" id="fee_${m.feeField}" data-fee="${m.feeField}" min="0" step="0.01" inputmode="decimal"
                value="${hasVal(draft[m.feeField]) ? draft[m.feeField] : ''}" placeholder="0.00" ${on ? '' : 'disabled'}><span>บาท</span></span></label>` : ''}
          </div>
          <div class="stp-c stp-sla" data-th="SLA">${m.sla ? `<b>${m.sla}</b> วันทำการ` : '<span class="stp-muted">ไม่มี</span>'}</div>
          <div class="stp-c stp-date" data-th="วันที่ดำเนินการ">${locked ? `<b class="stp-val">${calc.thDate(val, true)}</b><small>${ICON.lock(12)} บันทึกแล้ว</small>` : `
            <input type="date" data-ms="${m.key}" value="${val}" ${minDate ? `min="${minDate}"` : ''} max="${today}" ${enabled ? '' : 'disabled'} aria-label="วันที่ ${esc(m.label)}">
            <small>${val ? calc.thDate(val, true) : !enabled ? 'กรอกขั้นก่อนหน้าก่อน' : minDate ? `ตั้งแต่ ${calc.thDate(minDate)}` : ''}</small>`}
          </div>
          <div class="stp-c stp-used" data-th="ใช้เวลา">${used}</div>
          <div class="stp-c stp-exc" data-th="วันยกเว้น">${m.sla && locked ? (hasVal(exc) && Number(exc) ? `<b class="stp-val">${fmtN(exc)}</b><small>วัน</small>` : '<span class="stp-muted">–</span>')
            : m.sla && enabled
            ? `<input type="number" min="0" step="1" inputmode="numeric" data-exc="${m.key}" value="${hasVal(exc) ? exc : ''}" placeholder="0" ${enabled ? '' : 'disabled'} aria-label="วันยกเว้นขั้นที่ ${i + 1} (วันทำการ ไม่นับ SLA)"><small>วัน</small>`
            : '<span class="stp-muted">–</span>'}</div>
          <div class="stp-c stp-issue" data-th="ปัญหา/อุปสรรค">${on
            ? `<textarea rows="1" data-note="${m.key}" placeholder="ถ้ามี" aria-label="ปัญหา/อุปสรรคขั้นที่ ${i + 1}">${esc(note)}</textarea>`
            : (note ? `<span>${esc(note)}</span>` : '<span class="stp-muted">–</span>')}</div>
        </div>`;
      });
      html = head + html;
      const tl = document.getElementById('timeline');
      tl.innerHTML = html;
      tl.querySelectorAll('input[data-ms]').forEach(inp => inp.addEventListener('change', () => {
        const k = inp.dataset.ms, i = MS.findIndex(m => m.key === k);
        const prev = i > 0 ? draft.dates[MS[i - 1].key] : '';
        // ห้ามย้อนหลังวันที่ของขั้นก่อนหน้า และห้ามเป็นวันในอนาคต
        if (inp.value && prev && inp.value < prev) {
          toast(`ห้ามใส่วันที่ย้อนหลังขั้นที่ ${i} (${calc.thDate(prev)})`, 'err'); inp.value = draft.dates[k] || ''; return;
        }
        if (inp.value && inp.value > today) { toast('ห้ามใส่วันที่ในอนาคต', 'err'); inp.value = draft.dates[k] || ''; return; }
        const nextKey = i < MS.length - 1 ? MS[i + 1].key : null;
        if (inp.value && nextKey && draft.dates[nextKey] && draft.dates[nextKey] < inp.value)
          toast(`วันที่นี้อยู่หลังขั้นที่ ${i + 2} ที่กรอกไว้แล้ว กรุณาแก้ขั้นที่ ${i + 2} ด้วย`, 'err');
        if (inp.value) draft.dates[k] = inp.value; else delete draft.dates[k];
        markDirty(true);
        const idx = MS.findIndex(m => m.key === inp.dataset.ms);
        drawProgress(inp.value && idx < MS.length - 1 ? MS[idx + 1].key : inp.dataset.ms);
      }));
      // เลขที่คำร้อง Y2: รับเฉพาะตัวเลข แสดงสถานะทันทีว่าครบ 12 หลักและขึ้นต้นด้วย 12 หรือยัง
      tl.querySelectorAll('input[data-reqno]').forEach(inp => {
        const hint = inp.parentNode.querySelector('.reqno-hint');
        const check = () => {
          const v = FP.normReqNo(inp.value), ok = FP.Y2_PATTERN.test(v);
          inp.classList.toggle('bad', !!v && !ok); inp.classList.toggle('good', ok);
          hint.textContent = !v ? 'เลข 12xxxxxxxxxx (12 หลัก)' : ok ? 'รูปแบบถูกต้อง' : !v.startsWith('12') ? 'ต้องขึ้นต้นด้วย 12' : `ใส่แล้ว ${v.length} หลัก (ต้องมี 12 หลัก)`;
          hint.className = 'reqno-hint ' + (!v ? '' : ok ? 'ok' : 'err');
        };
        inp.addEventListener('input', () => { inp.value = inp.value.replace(/[^\d\s-]/g, ''); draft.requestNo = FP.normReqNo(inp.value); markDirty(true); check(); });
        check();
      });
      tl.querySelectorAll('input[data-fee]').forEach(inp => inp.addEventListener('input', () => {
        draft[inp.dataset.fee] = inp.value === '' ? '' : Number(inp.value);
        markDirty(true);
        const v = document.querySelector(`[data-feev="${inp.dataset.fee}"]`);
        if (v) v.textContent = fmtBaht(draft[inp.dataset.fee]);
      }));
      tl.querySelectorAll('input[data-exc]').forEach(inp => {
        inp.addEventListener('input', () => {
          const v = inp.value === '' ? '' : Math.max(0, Math.floor(Number(inp.value)));
          if (v === '' || isNaN(v)) delete draft.except[inp.dataset.exc]; else draft.except[inp.dataset.exc] = v;
          markDirty(true);
        });
        // คำนวณ SLA ใหม่หลังโฟกัสย้ายไปช่องถัดไปแล้ว แล้วคืนโฟกัสให้ช่องนั้น
        inp.addEventListener('change', () => setTimeout(() => {
          const el = document.activeElement, d = (el && el.dataset) || {};
          const sel = d.exc ? `input[data-exc="${d.exc}"]` : d.note ? `textarea[data-note="${d.note}"]` : d.ms ? `input[data-ms="${d.ms}"]` : d.fee ? `input[data-fee="${d.fee}"]` : d.reqno !== undefined ? 'input[data-reqno]' : null;
          drawProgress(null, false, sel && tl.contains(el) ? sel : null);
        }, 0));
      });
      tl.querySelectorAll('textarea[data-note]').forEach(ta => {
        const fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; };
        fit();
        ta.addEventListener('input', () => { draft.notes[ta.dataset.note] = ta.value; markDirty(true); fit(); });
      });
      // ปุ่ม "แก้ไข" ปุ่มเดียวของส่วนนี้: แสดงเมื่อมีขั้นที่บันทึกแล้วและยังล็อกอยู่
      const hasSaved = MS.some(m => savedP.dates && savedP.dates[m.key]);
      document.getElementById('stepsEdit').hidden = !hasSaved || stepsUnlocked;
      document.getElementById('stepsNote').innerHTML = !hasSaved ? '' : stepsUnlocked
        ? 'กำลังแก้ไขวันที่ที่บันทึกแล้ว · แก้เสร็จกด "บันทึก" ด้านบน'
        : `${ICON.lock(13)} ขั้นที่บันทึกแล้วล็อกไว้ กด "แก้ไข" เพื่อเปลี่ยนข้อมูล`;
      document.getElementById('stepsNote').classList.toggle('editing', stepsUnlocked);
      if (focusKey) { const f = tl.querySelector(`input[data-ms="${focusKey}"]`); if (f && !f.disabled) f.focus(); }
      if (refocus) { const f = tl.querySelector(refocus); if (f) f.focus(); }
    }
    drawProgress(null, true);
    document.getElementById('stepsEdit').addEventListener('click', () => {
      stepsUnlocked = true;
      const first = MS.find(m => savedP.dates && savedP.dates[m.key]);
      drawProgress(null, false, first ? `input[data-ms="${first.key}"]` : null);
    });

    // ข้อมูลโครงการ: ล็อกไว้จนกว่าจะกด "แก้ไขข้อมูลโครงการ" (กฟข./กฟส. ของผู้ใช้ กฟส. ล็อกเสมอ)
    function setInfoLock(lock) {
      const sec = main.querySelector('.pd-info');
      sec.classList.toggle('locked', lock);
      sec.querySelectorAll('[data-f], #f_coord, #f_area, #f_office').forEach(el => {
        el.disabled = lock || (!central && (el.id === 'f_area' || el.id === 'f_office'));
      });
      document.getElementById('infoEdit').hidden = !lock;
      document.getElementById('infoNote').innerHTML = lock ? `${ICON.lock(13)} บันทึกแล้ว กด "แก้ไขข้อมูลโครงการ" เพื่อเปลี่ยนข้อมูล` : 'กำลังแก้ไข · ช่องที่มี * ต้องกรอก แล้วกด "บันทึก" ด้านบน';
    }
    document.getElementById('infoEdit').addEventListener('click', () => {
      setInfoLock(false);
      const f = document.getElementById('f_company'); if (f) f.focus();
    });
    setInfoLock(true);

    document.getElementById('saveBtn').addEventListener('click', () => {
      Object.keys(draft.notes).forEach(k => { draft.notes[k] = String(draft.notes[k] || '').trim(); if (!draft.notes[k]) delete draft.notes[k]; });
      const errs = calc.validate(draft);
      draft.requestNo = FP.normReqNo(draft.requestNo);
      if (draft.requestNo && store.projects.some(x => x.id !== draft.id && String(x.requestNo || '').trim() === draft.requestNo))
        errs.push(`เลขที่คำร้อง ${draft.requestNo} มีในระบบแล้ว`);
      if (coordBad) errs.push('อ่านพิกัดไม่ได้ ใส่ตัวเลข 2 ค่าคั่นด้วยจุลภาค เช่น 12.9852, 101.1847');
      const box = document.getElementById('errors');
      if (errs.length) {
        box.innerHTML = `<div class="errors"><b>ยังบันทึกไม่ได้</b><ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast('กรุณาตรวจสอบข้อมูล', 'err');
        return;
      }
      box.innerHTML = '';
      const saved = store.upsertProject(clone(draft), me().name);
      markDirty(false);
      toast('บันทึกแล้ว');
      autoPush(() => FP.gsheet.upsert([saved]));
      draft = clone(saved);
      savedP = saved; stepsUnlocked = false; setInfoLock(true);   // บันทึกแล้วล็อกทั้งหมดอีกครั้ง
      drawProgress();
    });
    const delBtn = document.getElementById('delBtn');
    if (delBtn && isCentral()) delBtn.addEventListener('click', () => {   // ลบได้เฉพาะผู้ดูแลส่วนกลาง (admin)
      if (!confirm(`ลบโครงการ "${draft.company}"${draft.requestNo ? ` (${draft.requestNo})` : ''}? การลบย้อนกลับไม่ได้`)) return;
      const delId = draft.id;
      store.deleteProject(delId);
      leaveGuard = null;
      toast('ลบโครงการแล้ว');
      autoPush(async () => { await FP.gsheet.remove([delId]); store.clearDeleted([delId]); });
      location.hash = '#/projects';
    });
  }

  // ---------- หน้า: ตั้งค่า (ส่วนกลาง) ----------
  function viewSettings() {
    if (!isCentral()) { main.innerHTML = '<div class="card empty">หน้าตั้งค่าใช้ได้เฉพาะส่วนกลาง</div>'; return; }
    const st = store.settings;
    main.innerHTML = `
      <div class="page-head mast"><div><h1>ตั้งค่า</h1><div class="sub">ใช้ร่วมกันทุก กฟส.</div></div>
        <div class="actions"><button class="btn primary" id="saveSettings">${ICON.check(16)} บันทึกการตั้งค่า</button></div></div>
      <div id="errors"></div>
      <div class="grid-2">
        <div class="card integ">
          <div class="integ-head"><span class="integ-ic gs">${ICON.sheet(22)}</span>
            <div><h2>เชื่อมต่อ Google Sheets</h2><div class="card-sub" style="margin:0">ใช้ Google Sheet เป็นที่เก็บข้อมูลกลาง ทุก กฟส. เห็นข้อมูลชุดเดียวกัน</div></div>
            <span class="conn-badge ${FP.gsheet.configured() ? 'on' : ''}" id="connBadge">${FP.gsheet.configured() ? 'ตั้งค่าแล้ว' : 'ยังไม่เชื่อมต่อ'}</span></div>
          <div class="form-grid" style="margin-top:16px">
            <div class="field"><label for="gsUrl">Web App URL</label>
              <input type="text" id="gsUrl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(store.settings.gsheet.url)}" style="width:100%"></div>
            <div class="field"><label for="gsKey">รหัสเชื่อมต่อ (API_KEY ในสคริปต์)</label>
              <input type="password" id="gsKey" value="${esc(store.settings.gsheet.key)}" style="width:100%" autocomplete="off"></div>
            <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="gsAuto" ${store.settings.gsheet.auto ? 'checked' : ''}> ซิงก์อัตโนมัติเมื่อเข้าสู่ระบบ และทุกครั้งที่บันทึก/ลบ</label>
            ${FP.CONNECTION && FP.CONNECTION.gsheetUrl && !store.settings.gsheet.url ? '<div class="hint">ตอนนี้ใช้ค่าจากไฟล์ js/env.local.js ถ้ากรอกด้านบน จะใช้ค่าที่กรอกแทนเฉพาะเครื่องนี้</div>' : ''}
          </div>
          <div class="actions" style="margin-top:16px">
            <button class="btn" id="gsSave">${ICON.check(16)} บันทึกการเชื่อมต่อ</button>
            <button class="btn" id="gsTest">ทดสอบการเชื่อมต่อ</button>
            <button class="btn primary" id="gsSync">${ICON.refresh(16)} ซิงก์ตอนนี้</button>
          </div>
          <div id="gsMsg" style="margin-top:10px"></div>
          <details class="howto"><summary>วิธีตั้งค่า (ทำครั้งเดียว ~10 นาที)</summary>
            <ol>
              <li>สร้าง Google Sheet ใหม่ → เมนู <b>Extensions → Apps Script</b></li>
              <li>วางโค้ดจากไฟล์ <code>google-apps-script/Code.gs</code> (หรือกด <a href="#" id="gsDlScript">ดาวน์โหลดสคริปต์</a>) แล้วแก้ <code>API_KEY</code> เป็นรหัสลับของคุณ</li>
              <li><b>Deploy → New deployment → Web app</b> · Execute as: <b>Me</b> · Who has access: <b>Anyone</b></li>
              <li>คัดลอก Web app URL มาใส่ด้านบน พร้อมรหัสเชื่อมต่อ แล้วกด <b>ทดสอบการเชื่อมต่อ</b></li>
              <li>กด <b>ซิงก์ตอนนี้</b> เพื่อส่งข้อมูลเดิมขึ้นชีต</li>
            </ol>
            <div class="hint">รายละเอียดเต็มอยู่ในไฟล์ <code>google-apps-script/วิธีตั้งค่า.md</code> · ถ้าต้องการให้ทุกเครื่องเชื่อมอัตโนมัติ ให้ใส่ค่าในไฟล์ <code>js/env.local.js</code></div>
          </details>
        </div>
        <div class="card integ">
          <div class="integ-head"><span class="integ-ic xl">${ICON.sheet(22)}</span>
            <div><h2>Excel</h2><div class="card-sub" style="margin:0">ส่งออก แก้ไขใน Excel แล้วนำเข้ากลับ</div></div></div>
          <div class="integ-list">
            <button class="integ-row" id="xlAll"><span>${ICON.download(18)}</span><div><b>ส่งออกโครงการทั้งหมด</b><small>ไฟล์ .xlsx พร้อมระยะเวลาที่คำนวณแล้ว</small></div></button>
            <label class="integ-row"><span>${ICON.upload(18)}</span><div><b>นำเข้าจาก Excel</b><small>เพิ่มหรืออัปเดตโครงการจากไฟล์ .xlsx / .csv</small></div>
              <input type="file" id="xlIn" accept=".xlsx,.xls,.csv" hidden></label>
            <button class="integ-row" id="xlTpl"><span>${ICON.sheet(18)}</span><div><b>ดาวน์โหลดแม่แบบว่าง</b><small>หัวคอลัมน์ครบ สำหรับกรอกโครงการใหม่ทีละหลายรายการ</small></div></button>
          </div>
        </div>
      </div>
      <div class="grid-2 mt">
        <div class="card"><h2>การนับวัน</h2>
          <div class="card-sub">ใช้คำนวณระยะเวลาทุกช่วงในระบบ</div>
          <div class="radio-row" style="margin:0 0 14px">
            <label><input type="radio" name="dayMode" value="calendar" ${st.dayMode !== 'working' ? 'checked' : ''}> วันปฏิทิน</label>
            <label><input type="radio" name="dayMode" value="working" ${st.dayMode === 'working' ? 'checked' : ''}> วันทำการ (จ.–ศ. ไม่รวมวันหยุดด้านล่าง)</label>
          </div>
          <div class="field"><label for="holidays">วันหยุดราชการ/วันหยุดองค์กร (ใช้เมื่อนับวันทำการ) — บรรทัดละ 1 วัน รูปแบบ ปี ค.ศ.-เดือน-วัน เช่น 2026-12-07</label>
            <textarea id="holidays" rows="6" style="width:100%">${esc((st.holidays || []).join('\n'))}</textarea></div>
        </div>
        <div class="card"><h2>หน่วยงานของ กฟภ.</h2>
          <div class="card-sub">ใช้ในช่อง กฟข. / กฟส. ที่รับคำร้อง และสิทธิ์ผู้ใช้ · ทั้งหมด ${fmtN(offices().length)} แห่ง (กฟจ. ${fmtN(offices().filter(n => n.startsWith('กฟจ.')).length)} · กฟส. ${fmtN(offices().filter(n => n.startsWith('กฟส.')).length)}) จากรายชื่อเดียวกับระบบ EV Low Priority</div>
          <ul class="office-count">${FP.AREAS.map(a => `<li><b>${esc(a.code)}</b><span>${fmtN(FP.PEA_OFFICES[a.code].length)} แห่ง</span></li>`).join('')}</ul>
          <p class="hint">เพิ่มหรือแก้ชื่อหน่วยงานได้ในไฟล์ js/pea-offices.js</p>
        </div>
      </div>
      <div class="card mt"><h2>ผู้ใช้งาน</h2>
        <div class="card-sub">ส่วนกลางเห็นและแก้ไขได้ทุก กฟส. · ผู้ใช้ กฟส. เห็นและแก้ไขได้เฉพาะโครงการของ กฟส. ตัวเอง</div>
        <div id="usersBox"></div>
      </div>
      <div class="card mt"><h2>ข้อมูลในเครื่อง</h2>
        <div class="card-sub">ข้อมูลเก็บไว้ในเบราว์เซอร์เครื่องนี้ — สำรองเป็นไฟล์ได้</div>
        <div class="actions">
          <button class="btn" id="expJson">สำรองข้อมูล (JSON)</button>
          <label class="btn">นำเข้าข้อมูล (JSON)<input type="file" id="impJson" accept=".json,application/json" hidden></label>
          <button class="btn" id="resetSample">รีเซ็ตเป็นข้อมูลตัวอย่าง</button>
          <button class="btn danger" id="clearAll">ล้างข้อมูลโครงการทั้งหมด</button>
        </div>
      </div>`;

    drawUsers();

    // --- Google Sheets ---
    const gsMsg = (html) => { document.getElementById('gsMsg').innerHTML = html; };
    const saveConn = () => {
      store.saveSettings(Object.assign({}, store.settings, { gsheet: Object.assign({}, store.settings.gsheet, {
        url: document.getElementById('gsUrl').value.trim(), key: document.getElementById('gsKey').value.trim(),
        auto: document.getElementById('gsAuto').checked }) }));
      const on = FP.gsheet.configured(), b = document.getElementById('connBadge');
      b.className = 'conn-badge ' + (on ? 'on' : ''); b.textContent = on ? 'ตั้งค่าแล้ว' : 'ยังไม่เชื่อมต่อ';
      renderSyncBox();
    };
    document.getElementById('gsSave').addEventListener('click', () => { saveConn(); toast('บันทึกการเชื่อมต่อแล้ว'); });
    document.getElementById('gsTest').addEventListener('click', async () => {
      saveConn(); gsMsg('<span class="hint">กำลังทดสอบ…</span>');
      try { const r = await FP.gsheet.ping(); gsMsg(`<div class="ok-note">${ICON.check(16)} เชื่อมต่อสำเร็จ · ไฟล์ "${esc(r.sheet)}" · มีข้อมูล ${r.rows} แถว</div>`); }
      catch (e) { gsMsg(`<div class="form-error">${esc(e.message)}</div>`); }
    });
    document.getElementById('gsSync').addEventListener('click', async () => {
      saveConn(); gsMsg('<span class="hint">กำลังซิงก์…</span>');
      await runSync(true);
      gsMsg(syncState === 'error' ? `<div class="form-error">${esc(syncMsg)}</div>` : `<div class="ok-note">${ICON.check(16)} ซิงก์เรียบร้อย</div>`);
    });
    document.getElementById('gsDlScript').addEventListener('click', e => {
      e.preventDefault();
      fetch('google-apps-script/Code.gs').then(r => r.text()).then(t => download('Code.gs', t, 'text/plain;charset=utf-8'))
        .catch(() => toast('เปิดไฟล์ google-apps-script/Code.gs ในโฟลเดอร์ระบบแทน', 'err'));
    });
    // --- Excel ---
    const allRows = () => store.projects.map(p => ({ p, s: calc.state(p, store.settings, calc.todayISO()) }));
    document.getElementById('xlAll').addEventListener('click', () => exportExcel(allRows()));
    document.getElementById('xlTpl').addEventListener('click', () => exportExcel([], true));
    document.getElementById('xlIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importExcel(f); });

    document.getElementById('saveSettings').addEventListener('click', () => {
      const errs = [];
      const s = clone(store.settings);
      s.dayMode = main.querySelector('input[name=dayMode]:checked').value;
      const hol = document.getElementById('holidays').value.split(/\s+/).map(x => x.trim()).filter(Boolean);
      const badHol = hol.filter(h => !/^\d{4}-\d{2}-\d{2}$/.test(h));
      if (badHol.length) errs.push('รูปแบบวันหยุดไม่ถูกต้อง: ' + badHol.join(', '));
      s.holidays = hol.sort();
      const box = document.getElementById('errors');
      if (errs.length) { box.innerHTML = `<div class="errors"><b>ยังบันทึกไม่ได้</b><ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`; toast('กรุณาตรวจสอบข้อมูล', 'err'); return; }
      store.saveSettings(s);
      render();
      toast('บันทึกการตั้งค่าแล้ว');
    });
    document.getElementById('expJson').addEventListener('click', () => {
      download(`fastpass-backup-${calc.todayISO()}.json`, store.exportJSON(), 'application/json'); toast('สำรองข้อมูลแล้ว');
    });
    document.getElementById('impJson').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        if (!confirm('นำเข้าข้อมูลจากไฟล์นี้? ข้อมูลปัจจุบัน (รวมผู้ใช้งาน) จะถูกแทนที่ทั้งหมด')) return;
        try { store.importJSON(t); render(); toast('นำเข้าข้อมูลแล้ว'); } catch (err) { toast('นำเข้าไม่สำเร็จ: ' + err.message, 'err'); }
      });
    });
    document.getElementById('resetSample').addEventListener('click', () => {
      if (confirm('แทนที่ข้อมูลทั้งหมด (โครงการ การตั้งค่า และผู้ใช้งาน) ด้วยข้อมูลตัวอย่าง?')) { store.resetSample(); render(); toast('รีเซ็ตข้อมูลแล้ว'); }
    });
    document.getElementById('clearAll').addEventListener('click', () => {
      if (confirm('ลบโครงการทั้งหมด? (การตั้งค่าและผู้ใช้งานยังอยู่)')) { store.clearAll(); render(); toast('ล้างข้อมูลโครงการแล้ว'); }
    });
  }

  function drawUsers(msg) {
    const box = document.getElementById('usersBox');
    const self = me().username;
    box.innerHTML = `
      <div class="table-wrap"><table class="t"><thead><tr><th>ชื่อผู้ใช้</th><th>ชื่อ</th><th>สิทธิ์</th><th></th></tr></thead><tbody>
        ${store.users.map(u => `<tr>
          <td><b>${esc(u.username)}</b>${u.username === self ? ' <span class="hint">(คุณ)</span>' : ''}</td>
          <td>${esc(u.name)}</td>
          <td><span class="role-tag ${u.role === FP.CENTRAL_ROLE ? 'central' : ''}">${esc(roleLabel(u.role))}</span></td>
          <td style="text-align:right;white-space:nowrap">
            <button class="btn sm" data-reset="${esc(u.username)}">ตั้งรหัสผ่านใหม่</button>
            ${u.username === self ? '' : `<button class="btn sm danger" data-del="${esc(u.username)}">ลบ</button>`}
          </td></tr>`).join('')}
      </tbody></table></div>
      <div class="user-add">
        <div class="field"><label for="nu_user">ชื่อผู้ใช้ใหม่</label><input type="text" id="nu_user" placeholder="เช่น office07" style="width:100%"></div>
        <div class="field"><label for="nu_name">ชื่อ</label><input type="text" id="nu_name" placeholder="ชื่อ-สกุล / ตำแหน่ง" style="width:100%"></div>
        <div class="field"><label for="nu_role">สิทธิ์</label><select id="nu_role" style="width:100%"><option value="${esc(FP.CENTRAL_ROLE)}">${esc(roleLabel(FP.CENTRAL_ROLE))}</option>${officeGroups(offices(), '')}</select></div>
        <div class="field"><label for="nu_pw">รหัสผ่าน</label><input type="password" id="nu_pw" placeholder="อย่างน้อย 6 ตัวอักษร" style="width:100%"></div>
        <button class="btn primary" id="nu_add">${ICON.plus(16)} เพิ่มผู้ใช้</button>
      </div>
      <div style="margin-top:8px">${msg || ''}</div>`;

    document.getElementById('nu_add').addEventListener('click', () => {
      const u = document.getElementById('nu_user').value.trim();
      const n = document.getElementById('nu_name').value.trim();
      const r = document.getElementById('nu_role').value;
      const pw = document.getElementById('nu_pw').value;
      const err = !/^[A-Za-z0-9._-]{3,}$/.test(u) ? 'ชื่อผู้ใช้ต้องเป็น a–z, 0–9, จุด, ขีด อย่างน้อย 3 ตัว'
        : !n ? 'กรุณากรอกชื่อ' : pw.length < 6 ? 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' : '';
      if (err) { drawUsers(`<div class="form-error">${esc(err)}</div>`); return; }
      try { store.addUser(u, n, r, pw); drawUsers(); toast(`เพิ่มผู้ใช้ ${u} แล้ว`); }
      catch (e) { drawUsers(`<div class="form-error">${esc(e.message)}</div>`); }
    });
    box.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', () => {
      const pw = prompt(`รหัสผ่านใหม่ของ ${b.dataset.reset} (อย่างน้อย 6 ตัวอักษร)`);
      if (pw === null) return;
      if (pw.length < 6) { toast('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'err'); return; }
      store.setPassword(b.dataset.reset, pw);
      toast(`ตั้งรหัสผ่านใหม่ให้ ${b.dataset.reset} แล้ว`);
    }));
    box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (!confirm(`ลบผู้ใช้ ${b.dataset.del}?`)) return;
      store.deleteUser(b.dataset.del); drawUsers(); toast(`ลบผู้ใช้ ${b.dataset.del} แล้ว`);
    }));
  }

  // ---------- router ----------
  function currentRoute() {
    const [view, arg] = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/');
    return { view, arg };
  }
  // keepScroll = true: วาดหน้าเดิมใหม่ (เช่น หลังซิงก์) โดยไม่เลื่อนขึ้นบนและไม่เล่นแอนิเมชันเปิดหน้า
  function render(keepScroll) {
    tip.hidden = true;
    leaveGuard = null;
    lastHash = location.hash;
    if (!me()) { viewLogin(); return; }
    document.body.classList.remove('logged-out');
    let { view, arg } = currentRoute();
    if (view === 'login') { view = 'dashboard'; history.replaceState(null, '', '#/dashboard'); lastHash = location.hash; }
    // ลิงก์เดิม #/project/new → เปิดป็อปอัพเพิ่มโครงการบนหน้ารายการโครงการ
    const openNew = view === 'project' && arg === 'new';
    if (openNew) { view = 'projects'; history.replaceState(null, '', '#/projects'); lastHash = location.hash; setTimeout(openNewProject, 0); }
    const y = scrollY;
    renderChrome(view);
    main.className = 'main';
    if (view === 'projects') viewProjects();
    else if (view === 'project') viewProject(arg);
    else if (view === 'settings') viewSettings();
    else viewDashboard();
    sizeBand();
    if (keepScroll === true) { window.scrollTo(0, y); return; }
    void main.offsetWidth;
    if (view !== 'dashboard' && view !== '') main.classList.add('page-enter');   // หน้าภาพรวมมีจังหวะเปิดของตัวเอง
    window.scrollTo(0, 0);
  }
  // ความสูงแถบหัวสีม่วง = ถึงขอบล่างของหัวเรื่องหน้า + 56px (ให้แผ่นเนื้อหาแรกซ้อนทับขึ้นมา)
  function sizeBand() {
    const m = main.querySelector('.mast');
    let band = 0;
    // หน้าโครงการ: แถบม่วงเฉพาะแถบชื่อโครงการ (ด้านล่างเป็นพื้นขาว) — แถบชื่อติดด้านบนเมื่อเลื่อน
    // จึงคำนวณจากตำแหน่งปกติ (padding ของ main + margin) ไม่ใช้ offsetTop ซึ่งเปลี่ยนตามการเลื่อน
    if (m && m.classList.contains('detail-bar')) {
      const top = parseFloat(getComputedStyle(main).paddingTop) + parseFloat(getComputedStyle(m).marginTop);
      band = Math.round(top + m.offsetHeight + 14);
    } else if (m) band = Math.round(m.offsetTop + m.offsetHeight + 56);
    main.style.setProperty('--band', band + 'px');
    // ขอบล่างของแถบหัว (นับจากบนสุดของหน้า) ให้แถบเมนูซ้ายไล่สีจบที่ระดับเดียวกัน → รอยต่อสีต่อเนื่อง
    document.documentElement.style.setProperty('--band-end', Math.round(main.offsetTop + band) + 'px');
  }
  window.addEventListener('resize', sizeBand);
  if (document.fonts) document.fonts.ready.then(sizeBand);
  // เปลี่ยนหน้า: ถ้าหน้าปัจจุบันมีข้อมูลยังไม่บันทึก ให้ถามก่อน ถ้าไม่ยืนยันก็อยู่หน้าเดิม
  let lastHash = location.hash, revertingHash = false;
  window.addEventListener('hashchange', () => {
    if (revertingHash) { revertingHash = false; return; }
    if (leaveGuard && !leaveGuard()) { revertingHash = true; location.hash = lastHash; return; }
    render();
  });
  window.addEventListener('beforeunload', e => {
    const d = document.getElementById('dirtyNote');
    if (leaveGuard && d && !d.hidden) { e.preventDefault(); e.returnValue = ''; }
  });
  render();
  if (me() && FP.gsheet.conf().auto) runSync(false);
})();
