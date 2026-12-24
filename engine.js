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
  ['งบกำไรขาดทุน', [
    ['rev', 'รายได้รวม'],
    ['cogs', 'ต้นทุนขาย/บริการ'],
    ['int', 'ต้นทุนทางการเงิน (ดอกเบี้ยจ่าย)'],
    ['tax', 'ภาษีเงินได้'],
    ['np', 'กำไร (ขาดทุน) สุทธิ']]]];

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

const DEFAULT_LIMITS = {cur: 1.2, quick: 0.8, cash: 0.2, de: 2, reta: 10, icr: 3, debt: 1, npm: 3, roa: 3, ar: 60, inv: 90, lcov: 1, lcash: 3, leq: 20, pass: 70, cond: 50};
const nn = (...a) => a.every(x => x !== null && x !== undefined && Number.isFinite(x));
const div = (a, b) => nn(a, b) && b !== 0 ? a / b : null;
const baht = n => nn(n) ? Math.round(n).toLocaleString('th-TH') : '–';
const dec = (n, d = 2) => nn(n) ? n.toFixed(d) : '–';

function analyze(s) {
  const L = s.limits, A = s.fin[0], B = s.fin[1], amt = s.amount > 0 ? s.amount : null, n = s.months > 0 ? s.months : null;
  const checks = [], flags = [], tips = [], M = [];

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

  // ---- ตัวเลขหลัก: งบแสดงฐานะการเงิน งบกำไรขาดทุน และคำขอกู้ (วงเงิน งวด ดอกเบี้ย) ----
  const ebit = nn(A.np, A.tax, A.int) ? A.np + A.tax + A.int : null;
  const growth = nn(A.rev, B.rev) && B.rev > 0 ? (A.rev / B.rev - 1) * 100 : null;

  // ---- คะแนน: เต็มเมื่อถึงเกณฑ์ ครึ่งเมื่อถึงขั้นต่ำ น้ำหนักรวม 100 ----
  const put = (cat, name, w, v, show, good, ok, how) => M.push({cat, name, w, show: v === null ? 'ข้อมูลไม่พอ' : show, how,
    st: v === null ? 'na' : good ? 'good' : ok ? 'mid' : 'bad', pts: v === null ? null : good ? w : ok ? w / 2 : 0});
  const Q = 'สภาพคล่อง', D = 'โครงสร้างทุน', P = 'ความสามารถชำระหนี้เดิม', R = 'ความสามารถทำกำไร', E = 'ประสิทธิภาพ', N = 'วงเงินที่ขอ';
  const ratioCl = x => !nn(x, A.cl) ? null : A.cl === 0 ? Infinity : x / A.cl;
  const cur = ratioCl(A.ca), quick = ratioCl(nn(A.ca, A.inv) ? A.ca - A.inv : null), cash = ratioCl(A.cash);
  const rs = v => v === Infinity ? 'ไม่มีหนี้หมุนเวียน' : dec(v) + ' เท่า';
  put(Q, 'อัตราส่วนสภาพคล่อง', 7, cur, rs(cur), cur >= L.cur, cur >= 1, `เกณฑ์ ≥ ${L.cur} · สินทรัพย์หมุนเวียน ÷ หนี้สินหมุนเวียน`);
  put(Q, 'สภาพคล่องหมุนเร็ว', 6, quick, rs(quick), quick >= L.quick, quick >= L.quick * .6, `เกณฑ์ ≥ ${L.quick} · (สินทรัพย์หมุนเวียน − สินค้าคงเหลือ) ÷ หนี้สินหมุนเวียน`);
  put(Q, 'อัตราส่วนเงินสด', 5, cash, rs(cash), cash >= L.cash, cash >= L.cash / 2, `เกณฑ์ ≥ ${L.cash} · เงินสด ÷ หนี้สินหมุนเวียน`);
  const neg = nn(A.eq) && A.eq <= 0, de = neg ? -1 : div(A.tl, A.eq), reta = nn(A.re, A.ta) && A.ta > 0 ? A.re / A.ta * 100 : null;
  put(D, 'หนี้สินต่อทุน (D/E)', 12, de, neg ? 'ทุนติดลบ' : dec(de) + ' เท่า', !neg && de <= L.de, !neg && de <= L.de * 1.5, `เกณฑ์ ≤ ${L.de} · หนี้สินรวม ÷ ส่วนของผู้ถือหุ้น`);
  put(D, 'กำไรสะสมต่อสินทรัพย์', 7, reta, dec(reta, 1) + '%', reta >= L.reta, reta > 0, `เกณฑ์ ≥ ${L.reta}% · กำไรสะสม ÷ สินทรัพย์รวม`);
  const icr = !nn(ebit, A.int) ? null : A.int === 0 ? (ebit >= 0 ? Infinity : -1) : ebit / A.int;
  put(P, 'ความสามารถจ่ายดอกเบี้ย', 9, icr, icr === Infinity ? 'ไม่มีดอกเบี้ย' : A.int === 0 ? 'ขาดทุนก่อนดอกเบี้ย' : dec(icr) + ' เท่า', icr >= L.icr, icr >= 1.5, `เกณฑ์ ≥ ${L.icr} · กำไรก่อนดอกเบี้ยและภาษี ÷ ดอกเบี้ยจ่าย`);
  const due = nn(A.int, A.cpltd) ? A.int + A.cpltd : null, earn = nn(A.np, A.int) ? A.np + A.int : null;
  const debt = !nn(due, earn) ? null : due === 0 ? (earn >= 0 ? Infinity : -1) : earn / due;
  put(P, 'กำไรต่อหนี้ที่ครบกำหนดใน 1 ปี', 5, debt, debt === Infinity ? 'ไม่มีหนี้ครบกำหนด' : due === 0 ? 'ขาดทุน' : dec(debt) + ' เท่า', debt >= L.debt, debt >= L.debt / 2, `เกณฑ์ ≥ ${L.debt} · (กำไรสุทธิ + ดอกเบี้ย) ÷ (ดอกเบี้ย + เงินกู้ระยะยาวครบกำหนดใน 1 ปี)`);
  put(R, 'กำไรสุทธิ 2 ปี', 5, nn(A.np, B.np) ? 1 : null, A.np > 0 && B.np > 0 ? 'กำไรทั้ง 2 ปี' : A.np > 0 ? 'พลิกเป็นกำไร' : B.np > 0 ? 'ปีล่าสุดขาดทุน' : 'ขาดทุน 2 ปี', A.np > 0 && B.np > 0, A.np > 0, 'กำไรทั้ง 2 ปี = เต็ม · เฉพาะปีล่าสุด = ครึ่ง');
  const npm = nn(A.np, A.rev) && A.rev > 0 ? A.np / A.rev * 100 : null, roa = nn(A.np, A.ta) && A.ta > 0 ? A.np / A.ta * 100 : null;
  put(R, 'อัตรากำไรสุทธิ', 4, npm, dec(npm, 1) + '%', npm >= L.npm, npm > 0, `เกณฑ์ ≥ ${L.npm}% · กำไรสุทธิ ÷ รายได้`);
  put(R, 'ผลตอบแทนต่อสินทรัพย์ (ROA)', 4, roa, dec(roa, 1) + '%', roa >= L.roa, roa > 0, `เกณฑ์ ≥ ${L.roa}% · กำไรสุทธิ ÷ สินทรัพย์รวม`);
  put(R, 'การเติบโตของรายได้', 3, growth, dec(growth, 1) + '%', growth >= 0, growth >= -10, 'เกณฑ์ ≥ 0% เทียบปีก่อน');
  const days = (x, y) => !nn(x, y) ? null : x === 0 ? 0 : y > 0 ? x / y * 365 : null;
  const arD = days(A.ar, A.rev), invD = days(A.inv, A.cogs);
  put(E, 'ระยะเก็บหนี้', 4, arD, dec(arD, 0) + ' วัน', arD <= L.ar, arD <= L.ar * 1.5, `เกณฑ์ ≤ ${L.ar} วัน · ลูกหนี้ ÷ รายได้ × 365`);
  put(E, 'ระยะขายสินค้า', 4, invD, invD === 0 ? 'ไม่มีสินค้าคงเหลือ' : dec(invD, 0) + ' วัน', invD <= L.inv, invD <= L.inv * 1.5, `เกณฑ์ ≤ ${L.inv} วัน · สินค้าคงเหลือ ÷ ต้นทุนขาย × 365`);

  // วงเงินที่ขอ: ให้คะแนนตามสัดส่วน วงเงินเปลี่ยนคะแนนจึงเปลี่ยน
  const slide = (name, w, v, show, zero, full, how) => { const f = v === null ? null : Math.max(0, Math.min(1, (v - zero) / (full - zero)));
    M.push({cat: N, name, w, show: v === null ? 'ข้อมูลไม่พอ' : show, how, st: f === null ? 'na' : f === 1 ? 'good' : f >= .5 ? 'mid' : 'bad', pts: f === null ? null : Math.round(w * f * 10) / 10}); };
  const perLoan = nn(n) ? Math.min(1, 12 / n) + (s.rate || 0) / 200 : null, pay12 = nn(amt, perLoan) ? amt * perLoan : null, inst = nn(amt, n) ? amt / n : null;
  const lcov = nn(earn, due, pay12) ? earn / (due + pay12) : null, lcash = nn(A.cash, inst) ? A.cash / inst : null, leq = !nn(amt, A.eq) ? null : neg ? 999 : amt / A.eq * 100;
  slide('กำไรต่อหนี้ที่ครบกำหนดรวมเงินกู้ที่ขอ', 12, lcov, dec(lcov) + ' เท่า', 0, L.lcov, `เต็มเมื่อ ≥ ${L.lcov} ลดตามสัดส่วนจนเป็น 0 · (กำไรสุทธิ + ดอกเบี้ย) ÷ (ดอกเบี้ย + เงินกู้ระยะยาวครบกำหนดใน 1 ปี + เงินกู้ที่ขอที่ต้องชำระใน 1 ปี)`);
  slide('วงเงินที่ขอต่อทุน', 7, leq, neg ? 'ทุนติดลบ' : dec(leq, 1) + '%', L.leq * 3, L.leq, `เต็มเมื่อ ≤ ${L.leq}% เป็น 0 เมื่อ ≥ ${L.leq * 3}% · วงเงินที่ขอ ÷ ส่วนของผู้ถือหุ้น`);
  slide('เงินสดต่อค่างวด', 6, lcash, dec(lcash, 1) + ' งวด', 0, L.lcash, `เต็มเมื่อ ≥ ${L.lcash} งวด ลดตามสัดส่วน · เงินสด ÷ ค่างวดต่อเดือน`);

  const tot = M.reduce((a, m) => a + m.w, 0), have = M.filter(m => m.pts !== null), wh = have.reduce((a, m) => a + m.w, 0);
  const cov = Math.round(wh / tot * 100), score = wh && nn(inst) ? Math.round(have.reduce((a, m) => a + m.pts, 0) / wh * 1000) / 10 : null;
  const cats = [N, Q, D, P, R, E].map(c => {
    const x = M.filter(m => m.cat === c), y = x.filter(m => m.pts !== null), w = y.reduce((a, m) => a + m.w, 0);
    return {name: c, max: x.reduce((a, m) => a + m.w, 0), pct: w ? Math.round(y.reduce((a, m) => a + m.pts, 0) / w * 100) : null};
  });

  // ---- สัญญาณเตือน (มุม CFA/credit) ----
  const fl = (lv, t, d) => flags.push({lv, t, d});
  if (neg) fl(2, 'ส่วนของผู้ถือหุ้นติดลบ', 'หนี้สินมากกว่าสินทรัพย์ ความเสี่ยงผิดนัดสูง');
  if (icr !== null && icr < 1) fl(2, 'กำไรไม่พอจ่ายดอกเบี้ย', A.int === 0 ? 'ขาดทุนก่อนดอกเบี้ยและภาษี' : `กำไรก่อนดอกเบี้ยและภาษีเป็น ${dec(icr)} เท่าของดอกเบี้ยจ่าย`);
  if (nn(lcov) && lcov < L.lcov) fl(1, 'กำไรไม่พอหนี้ที่ครบกำหนดรวมเงินกู้ที่ขอ', `กำไรเป็น ${dec(lcov)} เท่าของหนี้ที่ต้องชำระใน 1 ปี`);
  if (nn(A.np, B.np) && A.np <= 0 && B.np <= 0) fl(1, 'ขาดทุนต่อเนื่อง 2 ปี', 'ขอแผนฟื้นตัวที่ตรวจสอบได้');
  if (nn(A.re) && A.re < 0) fl(1, 'ขาดทุนสะสม', `${baht(-A.re)} บาท`);
  if (nn(A.dir, A.eq) && A.eq > 0 && A.dir > A.eq * .2) fl(1, 'เงินให้กู้ยืมกรรมการ/ผู้เกี่ยวข้องสูง', `${dec(A.dir / A.eq * 100, 0)}% ของทุน อาจมีเงินไหลออกจากกิจการ`);
  const arg = nn(A.ar, B.ar) && B.ar > 0 ? (A.ar / B.ar - 1) * 100 : null;
  if (nn(arg, growth) && arg > growth + 20) fl(1, 'ลูกหนี้โตเร็วกว่ารายได้', `ลูกหนี้ ${dec(arg, 0)}% เทียบรายได้ ${dec(growth, 0)}%`);
  if (nn(growth) && growth < -20) fl(1, 'รายได้ลดลงมาก', `${dec(growth, 0)}% จากปีก่อน`);
  if (bad.length) fl(1, 'ตัวเลขในงบไม่กระทบกัน', bad.map(c => c.name).join(' · '));
  flags.sort((a, b) => b.lv - a.lv);

  // Altman Z'' (กิจการนอกตลาด) ใช้ประกอบ ไม่รวมในคะแนน
  const z = nn(A.ca, A.cl, A.ta, A.re, ebit, A.eq, A.tl) && A.ta > 0 && A.tl > 0
    ? 6.56 * (A.ca - A.cl) / A.ta + 3.26 * A.re / A.ta + 6.72 * ebit / A.ta + 1.05 * A.eq / A.tl : null;
  const extra = [
    ['กำไรก่อนดอกเบี้ยและภาษี (EBIT)', baht(ebit) + ' บาท'], ['เงินทุนหมุนเวียนสุทธิ', nn(A.ca, A.cl) ? baht(A.ca - A.cl) + ' บาท' : '–'],
    ['อัตรากำไรขั้นต้น', nn(A.rev, A.cogs) && A.rev > 0 ? dec((A.rev - A.cogs) / A.rev * 100, 1) + '%' : '–'],
    ['ผลตอบแทนผู้ถือหุ้น (ROE)', nn(A.np, A.eq) && A.eq > 0 ? dec(A.np / A.eq * 100, 1) + '%' : '–'],
    ['การหมุนของสินทรัพย์', nn(A.rev, A.ta) && A.ta > 0 ? dec(A.rev / A.ta) + ' รอบ' : '–'],
    ["Altman Z''", nn(z) ? `${dec(z)} (${z > 2.6 ? 'เสี่ยงต่ำ' : z >= 1.1 ? 'พื้นที่สีเทา' : 'เสี่ยงสูง'})` : '–']];

  // ---- คำแนะนำ ----
  const tip = (t, d) => tips.push({t, d});
  const fit = nn(earn, due, perLoan) ? Math.floor((earn / L.lcov - due) / perLoan / 1000) * 1000 : null, fitEq = nn(A.eq) && !neg ? Math.floor(A.eq * L.leq / 100 / 1000) * 1000 : null;
  const lim = Math.min(...[fit, fitEq].filter(x => nn(x) && x > 0));
  if (nn(amt) && Number.isFinite(lim) && amt > lim) tip(`ลดวงเงินเหลือไม่เกิน ${baht(lim)} บาท`, `จากที่ขอ ${baht(amt)} บาท เพื่อให้คะแนนวงเงินดีขึ้น`);
  if (nn(lcash) && lcash < L.lcash) tip('สำรองเงินสดก่อนกู้', `เงินสดพอ ${dec(lcash, 1)} งวด ควรมีอย่างน้อย ${L.lcash} งวด หรือประมาณ ${baht(inst * L.lcash)} บาท`);
  if (nn(cur) && cur < L.cur && A.cl > 0) tip('เพิ่มสภาพคล่อง', `ต้องมีสินทรัพย์หมุนเวียนเพิ่มประมาณ ${baht(L.cur * A.cl - A.ca)} บาท หรือย้ายหนี้ระยะสั้นเป็นระยะยาว จึงจะถึง ${L.cur} เท่า`);
  if (neg || (nn(de) && de > L.de)) tip('เสริมทุน', `เพิ่มทุนหรือแปลงเงินกู้กรรมการเป็นทุนประมาณ ${baht((A.tl - L.de * A.eq) / (1 + L.de))} บาท (กรณีแปลงหนี้เป็นทุน) เพื่อให้ D/E ไม่เกิน ${L.de} เท่า`);
  if (icr !== null && icr < L.icr) tip('ลดภาระดอกเบี้ย', 'ชำระหนี้ดอกเบี้ยสูงก่อน หรือเจรจาอัตราดอกเบี้ยใหม่');
  if (nn(lcov) ? lcov < L.lcov : debt !== null && debt < L.debt) tip('แสดงแหล่งเงินชำระหนี้', 'กำไรปีล่าสุดไม่พอหนี้ที่ครบกำหนดใน 1 ปี แนบรายการเดินบัญชีหรือสัญญารายได้');
  if (nn(arD) && arD > L.ar) tip('เร่งเก็บหนี้', `เก็บหนี้เฉลี่ย ${dec(arD, 0)} วัน แนบรายงานอายุลูกหนี้`);
  if (nn(invD) && invD > L.inv) tip('ลดสินค้าคงเหลือ', `ใช้เวลาขายเฉลี่ย ${dec(invD, 0)} วัน แยกสินค้าล้าสมัยออก`);
  if (nn(A.dir, A.eq) && A.eq > 0 && A.dir > A.eq * .2) tip('เรียกคืนเงินให้กู้ยืมกรรมการ', 'พร้อมแนบสัญญาและกำหนดรับชำระ');
  if (nn(A.np) && A.np <= 0) tip('ชี้แจงผลขาดทุน', 'แยกรายการครั้งเดียวออกจากผลดำเนินงานปกติ พร้อมงบภายในล่าสุดและคำสั่งซื้อในมือ');

  // ---- ข้อสรุป ----
  const crit = flags.filter(f => f.lv === 2);
  let v;
  if (!nn(inst)) v = ['na', 'ข้อมูลยังไม่พอสรุป', 'กรอกวงเงินที่ขอและจำนวนงวดก่อน เพราะใช้คิดคะแนน'];
  else if (score === null || cov < 70) v = ['na', 'ข้อมูลยังไม่พอสรุป', `กรอกแล้ว ${cov}% ของน้ำหนักคะแนน ถ้าไม่มีรายการให้ใส่ 0`];
  else if (crit.length || score < L.cond) v = ['fail', 'ฐานะการเงินยังไม่ผ่าน ควรแก้ไขก่อน', crit.length ? crit.map(f => f.t).join(', ') : `คะแนนต่ำกว่า ${L.cond}`];
  else if (score < L.pass || cov < 100 || bad.length) v = ['mid', 'ฐานะการเงินผ่านแบบมีเงื่อนไข',
    [score < L.pass && `คะแนนต่ำกว่า ${L.pass}`, cov < 100 && 'ข้อมูลในงบยังไม่ครบ', bad.length && 'ตัวเลขในงบไม่กระทบกัน ต้องตรวจก่อน'].filter(Boolean).join(' · ')];
  else v = ['good', 'ฐานะการเงินผ่านเกณฑ์', 'ดูจากตัวเลขในงบและวงเงินที่ขอ ยังไม่รวมความเห็นผู้สอบบัญชี เครดิตบูโร เงื่อนไขกองทุน เอกสาร และหลักสูตร'];

  return {verdict: v, score, cov, cats, M, checks, flags, tips, extra, cur, de: neg ? null : de, neg, icr, npm, debt, lcov, z};
}
if (typeof module !== 'undefined') module.exports = {analyze, DEFAULT_LIMITS, FIELDS, SECTORS};
