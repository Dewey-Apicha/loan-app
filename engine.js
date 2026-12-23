// สูตรวิเคราะห์สินเชื่อทั้งหมดอยู่ในไฟล์นี้ (ไม่แตะหน้าจอ) ค่า null = ยังไม่กรอก ซึ่งต่างจาก 0
const FIELDS = [
  ['งบแสดงฐานะการเงิน', [
    ['cash', 'เงินสดและรายการเทียบเท่าเงินสด'],
    ['ar', 'ลูกหนี้การค้าและลูกหนี้อื่น'],
    ['inv', 'สินค้าคงเหลือ'],
    ['dir', 'เงินให้กู้ยืมกรรมการ/บุคคลที่เกี่ยวข้องกัน'],
    ['ca', 'รวมสินทรัพย์หมุนเวียน'],
    ['ta', 'รวมสินทรัพย์'],
    ['cpltd', 'เงินกู้ระยะยาวที่ครบกำหนดใน 1 ปี'],
    ['cl', 'รวมหนี้สินหมุนเวียน'],
    ['tl', 'รวมหนี้สิน'],
    ['re', 'กำไร (ขาดทุน) สะสม'],
    ['eq', 'รวมส่วนของผู้ถือหุ้น']]],
  ['งบกำไรขาดทุนและกระแสเงินสด', [
    ['rev', 'รายได้รวม'],
    ['cogs', 'ต้นทุนขาย/บริการ'],
    ['dep', 'ค่าเสื่อมราคาและค่าตัดจำหน่าย'],
    ['int', 'ต้นทุนทางการเงิน (ดอกเบี้ยจ่าย)'],
    ['tax', 'ภาษีเงินได้'],
    ['np', 'กำไร (ขาดทุน) สุทธิ'],
    ['cfo', 'กระแสเงินสดจากการดำเนินงาน (ถ้ามี)']]]];

// ค่าเริ่มต้นเป็นสมมติฐานของนักวิเคราะห์ ไม่ใช่สถิติอุตสาหกรรมและไม่ใช่เกณฑ์ของกองทุน
const SECTORS = {
  mfg: ['การผลิต/โรงงาน', 2, 1.2, 'คำสั่งซื้อล่วงหน้า การพึ่งพาลูกค้ารายใหญ่ และสินค้าคงเหลือล้าสมัย'],
  con: ['ก่อสร้าง/รับเหมา', 2.5, 1.2, 'งานในมือ งวดงานที่ยังไม่เรียกเก็บ เงินประกันผลงาน และความล่าช้าของผู้ว่าจ้าง'],
  trade: ['ค้าส่ง/ค้าปลีก', 2.5, 1.2, 'อัตรากำไรขั้นต้น การหมุนของสินค้า และเครดิตเทอมกับผู้ขาย'],
  svc: ['บริการทั่วไป', 2, 1.1, 'อายุสัญญาบริการ และสัดส่วนค่าแรงต่อรายได้'],
  sec: ['รักษาความปลอดภัย/ทำความสะอาด', 2, 1.1, 'การต่อสัญญาจ้าง รอบรับเงินเทียบกับรอบจ่ายค่าแรง และการขึ้นค่าแรงขั้นต่ำ'],
  health: ['โรงพยาบาล/สุขภาพ', 1.5, 1.1, 'ลูกหนี้ประกัน/ประกันสังคม และภาระลงทุนเครื่องมือ'],
  hotel: ['โรงแรม/ท่องเที่ยว/อาหาร', 2, 1, 'ฤดูกาล อัตราเข้าพัก และกระแสเงินสดช่วงนอกฤดู'],
  agri: ['เกษตร/แปรรูปเกษตร', 2, 1.2, 'ราคาวัตถุดิบ ฤดูกาล และความเสี่ยงสภาพอากาศ'],
  trans: ['ขนส่ง/โลจิสติกส์', 2.5, 1, 'ราคาน้ำมัน ภาระเช่าซื้อรถ และอายุสัญญาขนส่ง'],
  edu: ['สถานฝึกอบรม/การศึกษา', 2, 1.1, 'จำนวนผู้เรียน ความต่อเนื่องของหลักสูตร และใบอนุญาต']};

const DEFAULT_LIMITS = {dscr: 1.25, cur: 1.2, quick: 0.8, de: 2, icr: 3, npm: 3, pass: 70, cond: 50, maxAmt: 1e6, maxMonths: 12};
const nn = (...a) => a.every(x => x !== null && x !== undefined && Number.isFinite(x));
const div = (a, b) => nn(a, b) && b !== 0 ? a / b : null;
const baht = n => nn(n) ? Math.round(n).toLocaleString('th-TH') : '–';
const dec = (n, d = 2) => nn(n) ? n.toFixed(d) : '–';

function analyze(s) {
  const L = s.limits, A = s.fin[0], B = s.fin[1], amt = s.amount, n = s.months;
  const gates = [], checks = [], flags = [], tips = [], M = [];
  const gate = (st, name, why, ref) => gates.push({st, name, why, ref});

  // ---- เกณฑ์ตามระเบียบ/คู่มือ ----
  const yes = (k, name, bad, ref) => gate(s[k] === 'yes' ? 'pass' : s[k] === 'no' ? 'fail' : 'todo', name,
    s[k] === 'yes' ? 'ตรวจแล้ว' : s[k] === 'no' ? bad : 'ยังไม่ได้ยืนยัน', ref);
  yes('thai', 'บุคคลหรือนิติบุคคลสัญชาติไทย', 'ไม่มีสิทธิกู้', 'ระเบียบฯ 2551 ข้อ 9');
  yes('solvent', 'ไม่เป็นบุคคลล้มละลาย', 'ไม่มีสิทธิกู้', 'ระเบียบฯ 2551 ข้อ 9');
  yes('nodebt', 'ไม่เป็นลูกหนี้ของกองทุน', 'ต้องปิดหนี้เดิมก่อน', 'ระเบียบฯ 2551 ข้อ 9');
  yes('trade', 'หลักสูตรอยู่ในสาขาอาชีพที่ประกาศส่งเสริม', 'ไม่เข้าเงื่อนไขคัดเลือก', 'ระเบียบฯ 2551 ข้อ 14');
  gate(!nn(amt) ? 'todo' : amt > 0 && amt <= L.maxAmt ? 'pass' : 'fail', `วงเงินไม่เกิน ${baht(L.maxAmt)} บาทต่อครั้ง`,
    nn(amt) ? `ขอ ${baht(amt)} บาท` : 'ยังไม่ได้กรอก', 'ประกาศวงเงินกู้ยืม');
  gate(!nn(n) ? 'todo' : n > 0 && n <= L.maxMonths ? 'pass' : 'fail', `ชำระคืนไม่เกิน ${L.maxMonths} เดือน`,
    nn(n) ? `ขอ ${n} งวด` : 'ยังไม่ได้กรอก', 'ประชาสัมพันธ์ปี 2569 (ตรวจกับประกาศล่าสุด)');
  yes('sso', 'ไม่ค้างส่งเงินสมทบประกันสังคม และจำนวนลูกจ้างตรงกัน', 'ให้ชำระ/แก้ข้อมูลให้ตรงก่อนเสนอ', 'คู่มือฯ หน้า 21');
  {
    const young = nn(s.age) && s.age < 1;
    let st = 'pass', why = 'เป็นไปตามข้อกำหนด';
    if (s.coll === 'none') { st = 'todo'; why = 'ยังไม่ระบุหลักประกัน'; }
    else if (s.coll === 'person' && s.entity === 'person') { st = 'fail'; why = 'บุคคลค้ำประกันใช้ได้เฉพาะผู้กู้ที่เป็นนิติบุคคล'; }
    else if (young && s.coll !== 'bank') { st = 'fail'; why = 'ดำเนินกิจการไม่ถึง 1 ปี ต้องใช้หนังสือค้ำประกันธนาคาร'; }
    else if (!nn(s.age)) { st = 'todo'; why = 'ยังไม่ระบุอายุกิจการ'; }
    gate(st, 'หลักประกันถูกประเภท', why, 'ระเบียบฯ ข้อ 17 และคู่มือฯ หน้า 21');
  }
  const DOCS = {fs: 'งบการเงินที่ผ่านผู้สอบบัญชี ย้อนหลัง 2 ปี', bureau: 'เครดิตบูโร อายุไม่เกิน 30 วัน', cert: 'หนังสือรับรองนิติบุคคล อายุไม่เกิน 3 เดือน',
    budget: 'รายละเอียดหลักสูตรและประมาณการค่าใช้จ่าย', jobs: 'ตำแหน่งงานของลูกจ้างที่เข้าอบรม', sps: 'สปส.1-10 เดือนล่าสุด'};
  const miss = Object.keys(DOCS).filter(k => !s.docs[k] && !(s.entity === 'person' && (k === 'fs' || k === 'cert')));
  gate(miss.length ? 'todo' : 'pass', 'เอกสารหลักครบ', miss.length ? 'ขาด: ' + miss.map(k => DOCS[k]).join(' · ') : 'ครบทุกรายการ', 'One page การให้กู้ยืมเงิน');

  // ---- ตรวจความถูกต้องของงบ (มุม CPA) ----
  const near = (a, b, base) => Math.abs(a - b) <= Math.max(2, Math.abs(base) * 0.001);
  [A, B].forEach((f, i) => {
    const y = s.years[i] || (i ? 'ปีก่อน' : 'ปีล่าสุด');
    const chk = (ok, name, why) => checks.push({ok, name: `${name} (${y})`, why});
    if (nn(f.ta, f.tl, f.eq)) chk(near(f.ta, f.tl + f.eq, f.ta), 'สินทรัพย์ = หนี้สิน + ส่วนของผู้ถือหุ้น', `ต่างกัน ${baht(f.ta - f.tl - f.eq)} บาท`);
    if (nn(f.ca, f.ta)) chk(f.ca <= f.ta, 'สินทรัพย์หมุนเวียนไม่เกินสินทรัพย์รวม', `${baht(f.ca)} / ${baht(f.ta)}`);
    if (nn(f.cl, f.tl)) chk(f.cl <= f.tl, 'หนี้สินหมุนเวียนไม่เกินหนี้สินรวม', `${baht(f.cl)} / ${baht(f.tl)}`);
    if (nn(f.cash, f.ar, f.inv, f.ca)) chk(f.cash + f.ar + f.inv <= f.ca * 1.001 + 2, 'เงินสด + ลูกหนี้ + สินค้า ไม่เกินสินทรัพย์หมุนเวียน', `รวม ${baht(f.cash + f.ar + f.inv)}`);
  });
  if (nn(A.re, B.re, A.np)) checks.push({ok: near(A.re - B.re, A.np, A.re), name: 'กำไรสะสมเปลี่ยนแปลงตรงกับกำไรสุทธิ',
    why: `ต่างกัน ${baht(A.re - B.re - A.np)} บาท หากต่าง ให้ถามเรื่องเงินปันผลหรือการปรับปรุงงวดก่อน`});
  const bad = checks.filter(c => !c.ok);

  // ---- ตัวเลขหลัก ----
  const ebit = nn(A.np, A.tax, A.int) ? A.np + A.tax + A.int : null;
  const ebitda = nn(ebit, A.dep) ? ebit + A.dep : null;
  const cfads = nn(ebitda, A.tax) ? ebitda - A.tax : null;
  const pay12 = nn(amt, n) && n > 0 ? amt * Math.min(1, 12 / n) + amt * (s.rate || 0) / 200 : null;
  const oldDebt = nn(A.int, A.cpltd) ? A.int + A.cpltd : null;
  const dscrAt = (cf, loan) => nn(cf, oldDebt, loan) && oldDebt + loan > 0 ? cf / (oldDebt + loan) : null;
  const dscr = dscrAt(cfads, pay12), stress = dscrAt(nn(cfads) ? cfads - Math.abs(ebitda) * 0.2 : null, pay12);
  const perLoan = nn(pay12) && amt > 0 ? pay12 / amt : 1;
  const cap = nn(cfads, oldDebt) ? Math.max(0, Math.min(L.maxAmt, Math.floor((cfads / L.dscr - oldDebt) / perLoan / 1000) * 1000)) : null;
  const inst = nn(amt, n) && n > 0 ? amt / n : null;
  const growth = nn(A.rev, B.rev) && B.rev > 0 ? (A.rev / B.rev - 1) * 100 : null;

  // ---- คะแนน: เต็มเมื่อถึงเกณฑ์ ครึ่งเมื่อถึงขั้นต่ำ ----
  const put = (cat, name, w, v, show, good, ok, how) => M.push({cat, name, w, show: v === null ? 'ข้อมูลไม่พอ' : show, how,
    st: v === null ? 'na' : good ? 'good' : ok ? 'mid' : 'bad', pts: v === null ? null : good ? w : ok ? w / 2 : 0});
  const P = 'ความสามารถชำระหนี้', Q = 'สภาพคล่อง', D = 'โครงสร้างทุน', R = 'ผลประกอบการ', T = 'ความน่าเชื่อถือของงบ', U = 'ความเหมาะสมของการฝึก';
  put(P, 'DSCR หลังรวมเงินกู้กองทุน', 22, dscr, dec(dscr) + ' เท่า', dscr >= L.dscr, dscr >= 1, `เกณฑ์ ≥ ${L.dscr} · (EBITDA − ภาษี) ÷ (ดอกเบี้ย + เงินต้นครบกำหนด + เงินกู้กองทุน) ไม่รวมเงินเบิกเกินบัญชีและตั๋วสัญญาใช้เงินที่ต่ออายุได้`);
  const icr = !nn(ebit, A.int) ? null : A.int === 0 ? (ebit >= 0 ? Infinity : -1) : ebit / A.int;
  put(P, 'ความสามารถจ่ายดอกเบี้ย', 5, icr, icr === Infinity ? 'ไม่มีดอกเบี้ย' : A.int === 0 ? 'ขาดทุนก่อนดอกเบี้ย' : dec(icr) + ' เท่า', icr >= L.icr, icr >= 1.5, `เกณฑ์ ≥ ${L.icr} · EBIT ÷ ดอกเบี้ยจ่าย`);
  const cover = nn(A.cash, inst) && inst > 0 ? A.cash / inst : null;
  put(P, 'เงินสดต่อค่างวด', 8, cover, dec(cover, 1) + ' งวด', cover >= 3, cover >= 1, 'เกณฑ์ ≥ 3 งวด · เงินสด ÷ ค่างวดต่อเดือน');
  const ratioCl = x => !nn(x, A.cl) ? null : A.cl === 0 ? Infinity : x / A.cl;
  const cur = ratioCl(A.ca), quick = ratioCl(nn(A.ca, A.inv) ? A.ca - A.inv : null);
  const rs = v => v === Infinity ? 'ไม่มีหนี้หมุนเวียน' : dec(v) + ' เท่า';
  put(Q, 'อัตราส่วนสภาพคล่อง', 8, cur, rs(cur), cur >= L.cur, cur >= 1, `เกณฑ์ ≥ ${L.cur} · สินทรัพย์หมุนเวียน ÷ หนี้สินหมุนเวียน`);
  put(Q, 'สภาพคล่องหมุนเร็ว', 7, quick, rs(quick), quick >= L.quick, quick >= L.quick * .6, `เกณฑ์ ≥ ${L.quick} · (สินทรัพย์หมุนเวียน − สินค้าคงเหลือ) ÷ หนี้สินหมุนเวียน`);
  const neg = nn(A.eq) && A.eq <= 0, de = neg ? -1 : div(A.tl, A.eq), le = neg ? -1 : div(amt, A.eq);
  put(D, 'หนี้สินต่อทุน (D/E)', 10, de, neg ? 'ทุนติดลบ' : dec(de) + ' เท่า', !neg && de <= L.de, !neg && de <= L.de * 1.5, `เกณฑ์ ≤ ${L.de} · หนี้สินรวม ÷ ส่วนของผู้ถือหุ้น`);
  put(D, 'เงินกู้ที่ขอต่อทุน', 5, le, neg ? 'ทุนติดลบ' : dec(le * 100, 1) + '%', !neg && le <= .2, !neg && le <= .5, 'เกณฑ์ ≤ 20% · วงเงินที่ขอ ÷ ส่วนของผู้ถือหุ้น');
  put(R, 'กำไรสุทธิ 2 ปี', 8, nn(A.np, B.np) ? 1 : null, A.np > 0 && B.np > 0 ? 'กำไรทั้ง 2 ปี' : A.np > 0 ? 'พลิกเป็นกำไร' : B.np > 0 ? 'ปีล่าสุดขาดทุน' : 'ขาดทุน 2 ปี', A.np > 0 && B.np > 0, A.np > 0, 'กำไรทั้ง 2 ปี = เต็ม · เฉพาะปีล่าสุด = ครึ่ง');
  const npm = nn(A.np, A.rev) && A.rev > 0 ? A.np / A.rev * 100 : null;
  put(R, 'อัตรากำไรสุทธิ', 4, npm, dec(npm, 1) + '%', npm >= L.npm, npm > 0, `เกณฑ์ ≥ ${L.npm}% · กำไรสุทธิ ÷ รายได้`);
  put(R, 'การเติบโตของรายได้', 3, growth, dec(growth, 1) + '%', growth >= 0, growth >= -10, 'เกณฑ์ ≥ 0% เทียบปีก่อน');
  const op = {clean: 1, emph: .6, qual: .5, adv: 0, disc: 0}[s.opinion];
  const OPN = {clean: 'ไม่มีเงื่อนไข', emph: 'ไม่มีเงื่อนไข แต่เน้นเรื่องดำเนินงานต่อเนื่อง', qual: 'มีเงื่อนไข', adv: 'งบไม่ถูกต้อง', disc: 'ไม่แสดงความเห็น', '': 'ยังไม่ระบุ'}[s.opinion];
  put(T, 'ความเห็นผู้สอบบัญชี', 6, op === undefined ? null : op, OPN, op === 1, op > 0, 'อ่านจากหน้ารายงานของผู้สอบบัญชี');
  put(T, 'ตัวเลขในงบกระทบกัน', 4, checks.length ? 1 : null, bad.length ? `ไม่ตรง ${bad.length} จาก ${checks.length} จุด` : `ตรงทั้ง ${checks.length} จุด`, !bad.length, bad.length === 1, 'ตรวจการบวกและความสัมพันธ์ของยอดในงบ');
  const rep = nn(s.seats, s.emp) && s.emp > 0 ? s.seats / s.emp : null;
  put(U, 'ผู้เข้าอบรมรวมต่อลูกจ้าง', 6, rep, dec(rep, 1) + ' เท่า', rep <= 2, rep <= 4, 'นับซ้ำทุกหลักสูตร · เกณฑ์ ≤ 2 เท่า (คู่มือฯ หน้า 60 ให้ตั้งข้อสังเกตเมื่อสูงหลายเท่า)');
  put(U, 'ชั่วโมงอบรมต่อวัน', 4, nn(s.hpd) ? s.hpd : null, dec(s.hpd, 1) + ' ชม.', s.hpd <= 8, s.hpd <= 10, 'เกณฑ์ ≤ 8 ชั่วโมง ให้สอดคล้องความเป็นจริง (คู่มือฯ หน้า 61)');

  const tot = M.reduce((a, m) => a + m.w, 0), have = M.filter(m => m.pts !== null), wh = have.reduce((a, m) => a + m.w, 0);
  const cov = Math.round(wh / tot * 100), score = wh ? Math.round(have.reduce((a, m) => a + m.pts, 0) / wh * 100) : null;
  const cats = [P, Q, D, R, T, U].map(c => {
    const x = M.filter(m => m.cat === c), y = x.filter(m => m.pts !== null), w = y.reduce((a, m) => a + m.w, 0);
    return {name: c, max: x.reduce((a, m) => a + m.w, 0), pct: w ? Math.round(y.reduce((a, m) => a + m.pts, 0) / w * 100) : null};
  });

  // ---- สัญญาณเตือน (มุม CFA/credit) ----
  const fl = (lv, t, d) => flags.push({lv, t, d});
  if (neg) fl(2, 'ส่วนของผู้ถือหุ้นติดลบ', 'หนี้สินมากกว่าสินทรัพย์ ความเสี่ยงผิดนัดสูง');
  if (dscr !== null && dscr < 1) fl(2, 'กระแสเงินสดไม่พอชำระหนี้', `DSCR ${dec(dscr)} เท่า ต่ำกว่า 1 เมื่อรวมเงินกู้ก้อนนี้`);
  if (op === 0) fl(2, 'ความเห็นผู้สอบบัญชีใช้เป็นฐานตัดสินใจไม่ได้', OPN);
  if (s.bureau === 'npl') fl(2, 'เครดิตบูโรมีหนี้ค้างเกิน 90 วัน', 'ขอหลักฐานปิดหนี้หรือปรับโครงสร้างหนี้ก่อนพิจารณา');
  if (s.bureau === 'late') fl(1, 'เครดิตบูโรมีประวัติชำระล่าช้า', 'ขอคำชี้แจงและหลักฐานการชำระปัจจุบัน');
  if (nn(A.np, B.np) && A.np <= 0 && B.np <= 0) fl(1, 'ขาดทุนต่อเนื่อง 2 ปี', 'ขอแผนฟื้นตัวและประมาณการกระแสเงินสด');
  if (nn(A.np, A.cfo) && A.np > 0 && A.cfo < 0) fl(1, 'มีกำไรแต่กระแสเงินสดดำเนินงานติดลบ', 'ตรวจลูกหนี้ค้างนานและการรับรู้รายได้');
  if (nn(A.dir, A.eq) && A.eq > 0 && A.dir > A.eq * .2) fl(1, 'เงินให้กู้ยืมกรรมการ/ผู้เกี่ยวข้องสูง', `${dec(A.dir / A.eq * 100, 0)}% ของทุน อาจมีเงินไหลออกจากกิจการ`);
  const arg = nn(A.ar, B.ar) && B.ar > 0 ? (A.ar / B.ar - 1) * 100 : null;
  if (nn(arg, growth) && arg > growth + 20) fl(1, 'ลูกหนี้โตเร็วกว่ารายได้', `ลูกหนี้ ${dec(arg, 0)}% เทียบรายได้ ${dec(growth, 0)}%`);
  if (nn(growth) && growth < -20) fl(1, 'รายได้ลดลงมาก', `${dec(growth, 0)}% จากปีก่อน`);
  if (bad.length) fl(1, 'ตัวเลขในงบไม่กระทบกัน', bad.map(c => c.name).join(' · '));
  if (amt === L.maxAmt) fl(1, `ขอเต็มเพดาน ${baht(amt)} บาท`, 'คู่มือฯ หน้า 60 ให้ตรวจว่าคำนวณจากความจำเป็นจริง ไม่ใช่ตั้งวงเงินไว้ก่อน');
  if (nn(s.room, s.emp) && s.room > s.emp) fl(1, 'ผู้เข้าอบรมต่อรุ่นมากกว่าลูกจ้างทั้งหมด', `${s.room} คนต่อรุ่น เทียบลูกจ้าง ${s.emp} คน`);
  flags.sort((a, b) => b.lv - a.lv);

  // Altman Z'' (กิจการนอกตลาด) ใช้ประกอบ ไม่รวมในคะแนน
  const z = nn(A.ca, A.cl, A.ta, A.re, ebit, A.eq, A.tl) && A.ta > 0 && A.tl > 0
    ? 6.56 * (A.ca - A.cl) / A.ta + 3.26 * A.re / A.ta + 6.72 * ebit / A.ta + 1.05 * A.eq / A.tl : null;
  const extra = [
    ['EBITDA', baht(ebitda) + ' บาท'], ['DSCR เมื่อ EBITDA ลด 20%', dec(stress) + ' เท่า'],
    ["Altman Z''", nn(z) ? `${dec(z)} (${z > 2.6 ? 'เสี่ยงต่ำ' : z >= 1.1 ? 'พื้นที่สีเทา' : 'เสี่ยงสูง'})` : '–'],
    ['อัตรากำไรขั้นต้น', nn(A.rev, A.cogs) && A.rev > 0 ? dec((A.rev - A.cogs) / A.rev * 100, 1) + '%' : '–'],
    ['ระยะเก็บหนี้', nn(A.ar, A.rev) && A.rev > 0 ? dec(A.ar / A.rev * 365, 0) + ' วัน' : '–'],
    ['ระยะขายสินค้า', nn(A.inv, A.cogs) && A.cogs > 0 ? dec(A.inv / A.cogs * 365, 0) + ' วัน' : '–'],
    ['ค่าใช้จ่ายต่อผู้เข้าอบรม', nn(amt, s.seats) && s.seats > 0 ? baht(amt / s.seats) + ' บาท' : '–']];

  // ---- คำแนะนำเพิ่มโอกาส ----
  const tip = (t, d) => tips.push({t, d});
  gates.filter(g => g.st === 'fail').forEach(g => tip('แก้ก่อนยื่น: ' + g.name, g.why));
  if (nn(cap, amt) && cap < amt) cap > 0 ? tip(`ลดวงเงินเหลือไม่เกิน ${baht(cap)} บาท`, `กระแสเงินสดปัจจุบันรองรับวงเงินนี้ที่ DSCR ${L.dscr} เท่า จากที่ขอ ${baht(amt)} บาท`)
    : tip('ยังไม่ควรก่อหนี้เพิ่มจากกระแสเงินสดปัจจุบัน', 'พิจารณาแบ่งฝึกเป็นระยะ ใช้เงินทุนกิจการ หรือปรับโครงสร้างหนี้เดิมก่อน');
  if (nn(cap, amt) && cap < amt && s.coll !== 'bank') tip('เสริมด้วยหนังสือค้ำประกันธนาคาร', 'วงเงินค้ำไม่น้อยกว่าเงินกู้ และอายุเกินวันสิ้นสุดสัญญาอย่างน้อย 1 ปี ช่วยลดความเสียหาย แต่ไม่แทนความสามารถชำระหนี้');
  if (nn(cur) && cur < L.cur && A.cl > 0) tip('เพิ่มสภาพคล่อง', `ต้องมีสินทรัพย์หมุนเวียนเพิ่มประมาณ ${baht(L.cur * A.cl - A.ca)} บาท หรือย้ายหนี้ระยะสั้นเป็นระยะยาว จึงจะถึง ${L.cur} เท่า`);
  if (neg || (nn(de) && de > L.de)) tip('เสริมทุน', `เพิ่มทุนหรือแปลงเงินกู้กรรมการเป็นทุนประมาณ ${baht((A.tl - L.de * A.eq) / (1 + L.de))} บาท (กรณีแปลงหนี้เป็นทุน) เพื่อให้ D/E ไม่เกิน ${L.de} เท่า`);
  if (nn(cover) && cover < 3) tip('แสดงแหล่งเงินชำระงวด', `ค่างวดประมาณ ${baht(inst)} บาทต่อเดือน แนบรายการเดินบัญชี 6 เดือนหรือสัญญารายได้`);
  if (nn(A.dir, A.eq) && A.dir > 0 && A.eq > 0 && A.dir > A.eq * .2) tip('เรียกคืนเงินให้กู้ยืมกรรมการ', 'พร้อมแนบสัญญาและกำหนดรับชำระ');
  if (nn(A.np) && A.np <= 0) tip('ชี้แจงผลขาดทุน', 'แยกรายการครั้งเดียวออกจากผลดำเนินงานปกติ พร้อมงบภายในล่าสุดและคำสั่งซื้อในมือ');
  if (nn(rep) && rep > 2) tip('ปรับแผนฝึกให้สมเหตุผล', `ผู้เข้าอบรมรวม ${dec(rep, 1)} เท่าของลูกจ้าง ลดหลักสูตรซ้ำ หรืออธิบายเหตุผลรายตำแหน่ง`);
  if (nn(s.hpd) && s.hpd > 8) tip('แก้ตารางอบรม', `${s.hpd} ชั่วโมงต่อวันไม่สอดคล้องกับความเป็นจริง`);
  if (amt === L.maxAmt) tip('แจกแจงที่มาของวงเงิน', 'คำนวณต้นทุนรายหลักสูตร × รุ่น × คน พร้อมใบเสนอราคา');
  if (s.bureau === 'late') tip('แนบหนังสือชี้แจงเครดิตบูโร', 'พร้อมหลักฐานว่าปัจจุบันชำระปกติ');
  if (miss.length) tip('ส่งเอกสารให้ครบ', miss.map(k => DOCS[k]).join(' · '));
  if (s.repeat === 'yes') tip('ผู้กู้รายเดิม: แสดงผลครั้งก่อน', 'แนบประวัติชำระคืน ผลการฝึก และใช้หลักสูตรใหม่ ไม่ซ้ำเดิมทุกหลักสูตร (คู่มือฯ หน้า 59)');

  // ---- ข้อสรุป ----
  const rule = gates.filter(g => g.st === 'fail'), todo = gates.filter(g => g.st === 'todo'), crit = flags.filter(f => f.lv === 2);
  let v;
  if (rule.length) v = ['fail', 'ยังไม่ผ่านเงื่อนไขกองทุน', 'ต้องแก้ ' + rule.map(g => g.name).join(', ')];
  else if (score === null || cov < 70 || dscr === null) v = ['na', 'ข้อมูลยังไม่พอสรุป', dscr === null ? 'ต้องกรอกข้อมูลที่ใช้คำนวณ DSCR ให้ครบ (ถ้าไม่มีให้ใส่ 0)' : `กรอกแล้ว ${cov}% ของน้ำหนักคะแนน`];
  else if (crit.length || score < L.cond) v = ['fail', 'ควรแก้ไขก่อนเสนอ', crit.length ? crit.map(f => f.t).join(', ') : `คะแนนต่ำกว่า ${L.cond}`];
  else if (score < L.pass || todo.length || dscr < L.dscr || s.bureau === '' || bad.length) v = ['mid', 'เสนอได้แบบมีเงื่อนไข',
    [score < L.pass && `คะแนนต่ำกว่า ${L.pass}`, dscr < L.dscr && 'DSCR ต่ำกว่าเกณฑ์', todo.length && `รอตรวจ ${todo.length} เงื่อนไข`, s.bureau === '' && 'ยังไม่ระบุผลเครดิตบูโร', bad.length && 'ตัวเลขในงบไม่กระทบกัน ต้องตรวจก่อน'].filter(Boolean).join(' · ')];
  else v = ['good', 'เหมาะสมที่จะเสนอที่ประชุม', 'ผ่านเงื่อนไขกองทุนและเกณฑ์วิเคราะห์ที่ตั้งไว้'];

  return {verdict: v, score, cov, cats, M, gates, checks, flags, tips, extra, dscr, stress, cap, inst, ebitda, cfads, oldDebt, z};
}
if (typeof module !== 'undefined') module.exports = {analyze, DEFAULT_LIMITS, FIELDS, SECTORS};
