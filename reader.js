// อ่านตัวเลขงบการเงินจาก PDF/ภาพ ภายในเบราว์เซอร์ ไม่ส่งเอกสารออกจากเครื่อง
// ลำดับงาน: ไฟล์ -> คำพร้อมตำแหน่ง (words) -> บรรทัด -> จับคู่ชื่อรายการ -> ตัวเลขตามคอลัมน์ปี
const thDigits = s => s.replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d));
// โครงอักษร: ตัดวรรณยุกต์และสระบน/ล่าง เพราะ PDF ไทยมักทำตัวเหล่านี้หาย
const sk = s => s.replace(/ำ/g, 'า').replace(/[^ก-ฮะาเแโใไ]/g, '');

const LABELS = {
  bs: [['cash', 'เงินสดและรายการเทียบเท่าเงินสด', 'เงินสดและเงินฝากธนาคาร', 'เงินสดและเงินฝากสถาบันการเงิน'],
    ['ar', 'ลูกหนี้การค้าและลูกหนี้อื่น', 'ลูกหนี้การค้าและลูกหนี้หมุนเวียนอื่น', 'ลูกหนี้การค้า', 'ลูกหนี้การค้าสุทธิ', 'ลูกหนี้การค้าและลูกหนี้อื่นสุทธิ'],
    ['inv', 'สินค้าคงเหลือ', 'สินค้าคงเหลือสุทธิ'], ['ca', 'รวมสินทรัพย์หมุนเวียน'], ['ta', 'รวมสินทรัพย์', 'รวมสินทรัพย์ทั้งสิ้น'],
    ['cl', 'รวมหนี้สินหมุนเวียน'], ['tl', 'รวมหนี้สิน', 'รวมหนี้สินทั้งสิ้น'],
    ['eq', 'รวมส่วนของผู้ถือหุ้น', 'รวมส่วนของผู้ถือหุ้นสุทธิ', 'รวมส่วนของผู้เป็นหุ้นส่วน', 'รวมส่วนของเจ้าของ'],
    ['re', 'กำไรขาดทุนสะสม', 'กำไรสะสม', 'ขาดทุนสะสม', 'กำไรสะสมยังไม่ได้จัดสรร', 'กำไรขาดทุนสะสมยังไม่ได้จัดสรร', 'ยังไม่ได้จัดสรร'],
    [null, 'ลูกหนี้หมุนเวียนอื่น', 'รวมสินทรัพย์ไม่หมุนเวียน', 'รวมหนี้สินไม่หมุนเวียน', 'รวมหนี้สินและส่วนของผู้ถือหุ้น', 'รวมหนี้สินและส่วนของผู้เป็นหุ้นส่วน', 'สินทรัพย์หมุนเวียนอื่น', 'หนี้สินหมุนเวียนอื่น', 'เจ้าหนี้การค้าและเจ้าหนี้อื่น', 'เจ้าหนี้การค้าและเจ้าหนี้หมุนเวียนอื่น', 'เจ้าหนี้การค้า', 'จัดสรรแล้ว', 'กำไรสะสมจัดสรรแล้ว']],
  is: [['rev', 'รวมรายได้', 'รวมรายได้ทั้งสิ้น'], ['cogs', 'ต้นทุนขาย', 'ต้นทุนขายและบริการ', 'ต้นทุนขายและต้นทุนการให้บริการ', 'ต้นทุนการให้บริการ', 'ต้นทุนบริการ', 'ต้นทุนงานก่อสร้าง', 'ต้นทุนการรับจ้าง', 'ต้นทุนขายสินค้า'],
    ['int', 'ต้นทุนทางการเงิน', 'ค่าใช้จ่ายทางการเงิน', 'ดอกเบี้ยจ่าย'], ['tax', 'ภาษีเงินได้', 'ค่าใช้จ่ายภาษีเงินได้', 'ภาษีเงินได้นิติบุคคล', 'รายได้ภาษีเงินได้', 'ค่าใช้จ่ายรายได้ภาษีเงินได้', 'รายได้ค่าใช้จ่ายภาษีเงินได้', 'ผลประโยชน์ค่าใช้จ่ายภาษีเงินได้', 'ค่าใช้จ่ายผลประโยชน์ภาษีเงินได้', 'ผลประโยชน์ภาษีเงินได้'],
    ['pbt', 'กำไรก่อนภาษีเงินได้', 'กำไรขาดทุนก่อนภาษีเงินได้', 'ขาดทุนก่อนภาษีเงินได้', 'กำไรก่อนค่าใช้จ่ายภาษีเงินได้', 'กำไรขาดทุนก่อนค่าใช้จ่ายภาษีเงินได้', 'ขาดทุนก่อนค่าใช้จ่ายภาษีเงินได้'],
    ['np', 'กำไรขาดทุนสุทธิ', 'กำไรสุทธิ', 'ขาดทุนสุทธิ', 'กำไรขาดทุนสุทธิสำหรับปี', 'กำไรสุทธิสำหรับปี', 'ขาดทุนสุทธิสำหรับปี', 'กำไรขาดทุนสำหรับปี', 'กำไรสำหรับปี', 'ขาดทุนสำหรับปี'], ['dep', 'ค่าเสื่อมราคาและค่าตัดจำหน่าย', 'ค่าเสื่อมราคา'],
    [null, 'กำไรขั้นต้น', 'กำไรขาดทุนขั้นต้น', 'กำไรก่อนต้นทุนทางการเงินและภาษีเงินได้', 'กำไรขาดทุนก่อนต้นทุนทางการเงินและค่าใช้จ่ายภาษีเงินได้', 'กำไรขาดทุนต่อหุ้น', 'กำไรเบ็ดเสร็จรวมสำหรับปี', 'รวมค่าใช้จ่าย', 'รายได้อื่น', 'รวมต้นทุน']],
  cf: [['dep', 'ค่าเสื่อมราคาและค่าตัดจำหน่าย', 'ค่าเสื่อมราคา', 'ค่าเสื่อมราคาและตัดจำหน่าย'],
    ['cfo', 'เงินสดสุทธิได้มาจากกิจกรรมดำเนินงาน', 'เงินสดสุทธิได้มาจากใช้ไปในกิจกรรมดำเนินงาน', 'เงินสดสุทธิใช้ไปในกิจกรรมดำเนินงาน', 'เงินสดสุทธิจากกิจกรรมดำเนินงาน', 'กระแสเงินสดสุทธิจากกิจกรรมดำเนินงาน', 'กระแสเงินสดสุทธิได้มาจากใช้ไปในกิจกรรมดำเนินงาน', 'เงินสดสุทธิได้มาจากการดำเนินงาน'],
    [null, 'เงินสดสุทธิได้มาจากกิจกรรมลงทุน', 'เงินสดสุทธิใช้ไปในกิจกรรมลงทุน', 'เงินสดสุทธิได้มาจากใช้ไปในกิจกรรมลงทุน', 'เงินสดสุทธิได้มาจากกิจกรรมจัดหาเงิน', 'เงินสดสุทธิใช้ไปในกิจกรรมจัดหาเงิน', 'เงินสดสุทธิได้มาจากใช้ไปในกิจกรรมจัดหาเงิน', 'เงินสดได้มาจากการดำเนินงาน', 'เงินสดจากการดำเนินงาน']],
  note: [['dep', 'ค่าเสื่อมราคาและค่าตัดจำหน่าย', 'ค่าเสื่อมราคา', 'ค่าเสื่อมราคาสำหรับปี']]};
const FLAT = Object.fromEntries(Object.entries(LABELS).map(([t, a]) => [t, a.flatMap(([k, ...n]) => n.map(x => [k, sk(x)]))]));

function editSim(a, b) {
  if (a === b) return 1; const m = Math.max(a.length, b.length); if (!m || Math.abs(a.length - b.length) > m * .2) return 0;
  let p = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return 1 - p[b.length] / m;
}
function matchLabel(type, label) {
  const s = sk(label.replace(/หมาย\s*เหตุ.*$/, '')); if (s.length < 5) return null;
  if (type === 'bs') {
    if (/ถงกาหนดชาระ|ครบกาหนดชาระ/.test(s) && /ปี?|งวด/.test(s) && !/จากสวน|สทธจาก|หกสวน|หลงจากหนง|เกนหนงป|เกนกวาหนง/.test(s) && !/^รวม/.test(s)) return {k: 'cpltd', sim: 1};
    if (/^เงนให(กยม|กย)/.test(s)) return {k: 'dir', sim: 1};
  }
  let best = {k: null, sim: 0}, other = 0; for (const [k, n] of FLAT[type] || []) { const v = editSim(s, n); if (v > best.sim) { if (k !== best.k) other = best.sim; best = {k, sim: v}; } else if (k !== best.k && v > other) other = v; }
  return best.k && (best.sim >= .84 || (s.length >= 8 && best.sim >= .7 && best.sim - other >= .12)) ? best : null;
}
// คืนจำนวนเงิน หรือ undefined ถ้าไม่ใช่ตัวเลข
function money(t) {
  t = thDigits(t).replace(/\s/g, '').replace(/^[,.'|]+|[,.'|]+$/g, ''); if (t.replace(/\D/g, '').length > 15) return undefined; if (/^[-–—]$/.test(t)) return 0;
  const neg = /^\(.*\)?$|^[-–]/.test(t), x = t.replace(/^[(\-–]+|\)+$/g, '');
  if (/^\d{1,3}([.,]\d{3})+([.,]\d{2})?$/.test(x)) { const d = /[.,]\d{2}$/.test(x) ? x.slice(-2) : ''; const w = (d ? x.slice(0, -3) : x).replace(/[.,]/g, ''); return (neg ? -1 : 1) * Number(w + (d ? '.' + d : '')); }
  return /^\d+(\.\d{1,2})?$/.test(x) ? (neg ? -1 : 1) * Number(x) : undefined;
}
// words: {s,x0,x1,y,h,c} -> บรรทัด โดยรวมชิ้นอักษรที่อยู่ชิดกัน
function toLines(words) {
  const L = [], nums = words.filter(w => w.ocr && big(w.s)), H = nums.map(w => w.h).sort((a, b) => a - b)[nums.length >> 1];
  // หน้าสแกน: ใช้แถวตัวเลขเป็นหลัก เพราะสระและวรรณยุกต์ทำให้ชื่อรายการแตกเป็นหลายบรรทัด
  if (H) { for (const w of nums.sort((a, b) => a.y - b.y)) { const l = L.find(l => Math.abs(l.y - w.y) < H * .7); l ? l.w.push(w) : L.push({y: w.y, h: H, w: [w]}); }
    const rest = []; for (const w of words) if (!nums.includes(w)) { const l = L.reduce((a, b) => Math.abs(b.y - w.y) < Math.abs(a.y - w.y) ? b : a); Math.abs(l.y - w.y) < H * 1.1 ? l.w.push(w) : rest.push(w); } words = rest; }
  for (const w of [...words].filter(w => w.s.trim()).sort((a, b) => a.y - b.y)) { const l = L.find(l => Math.abs(l.y - w.y) < Math.max(l.h, w.h) * .5); l ? l.w.push(w) : L.push({y: w.y, h: w.h, w: [w]}); }
  if (words.some(w => w.ocr) || H) { // เศษสระ/พยัญชนะที่ OCR แยกเป็นบรรทัดสั้น ๆ ให้กลับเข้าบรรทัดหลักที่ใกล้ที่สุด
    const len = l => l.w.reduce((s, w) => s + sk(w.s).length, 0), hs = L.flatMap(l => l.w).filter(w => w.s.length > 2).map(w => w.h).sort((a, b) => a - b), ys = L.filter(l => len(l) >= 12).map(l => l.y).sort((a, b) => a - b), gaps = ys.slice(1).map((y, i) => y - ys[i]).sort((a, b) => a - b), h = Math.min((H || hs[hs.length >> 1] || 0) * 1.4, (gaps[Math.floor(gaps.length * .6)] || 1e9) * .65);
    for (const l of [...L].sort((a, b) => len(a) - len(b))) { const o = L.filter(o => o !== l && Math.abs(o.y - l.y) < h && len(o) > len(l) && !(l.w.some(w => big(w.s)) && o.w.some(w => big(w.s)))).sort((a, b) => Math.abs(a.y - l.y) - Math.abs(b.y - l.y))[0]; if (o) { o.w.push(...l.w); L.splice(L.indexOf(l), 1); } }
  }
  return L.sort((a, b) => a.y - b.y).map(l => { const t = []; for (const w of l.w.sort((a, b) => a.x0 - b.x0)) { const p = t.at(-1); if (p && w.x0 - p.x1 < w.h * .22) { p.s += w.s; p.x1 = Math.max(p.x1, w.x1); p.c = Math.min(p.c, w.c); } else t.push({...w}); } return {y: l.y, t, text: t.map(x => x.s).join(' ')}; });
}
const cleanName = s => s.replace(/\s+/g, ' ').replace(/ํ\s*า/g, 'ำ').replace(/([ก-๙]) (?=[ก-๙])/g, '$1').replace(/^(บริษัท|ห้างหุ้นส่วนจำกัด|ห้างหุ้นส่วนสามัญ)/, '$1 ').replace(/\s*(จำกัด(\s*\(มหาชน\))?)$/, ' $1').replace(/ +/g, ' ').trim().slice(0, 120);
const TITLES = [['aud', 'รายงานของผู้สอบบัญชี'], ['aud', 'รายงานผู้สอบบัญชี'], ['note', 'หมายเหตุประกอบงบการเงิน'], ['eqc', 'งบแสดงการเปลี่ยนแปลง'], ['cf', 'งบกระแสเงินสด'], ['bs', 'งบแสดงฐานะการเงิน'], ['bs', 'งบฐานะการเงิน'], ['eqc', 'งบการเปลี่ยนแปลงส่วนของผู้ถือหุ้น'], ['bs', 'งบดุล'], ['is', 'งบกำไรขาดทุน']].map(([k, s]) => [k, sk(s)]);
function pageType(lines, inNotes) {
  for (const [i, l] of lines.slice(0, 14).entries()) {
    const s = sk(l.text); if (/เปนสวนหนง|สวนหนงของงบ/.test(s)) continue;
    let best = null, top = 0; for (const [k, n] of TITLES) { const v = n.length < 5 ? (s === n || s.startsWith(n + 'ณ') ? 1 : 0) : Math.max(editSim(s.slice(0, n.length), n), editSim(s.slice(0, n.length + 1), n)); if (v > top) { top = v; best = k; } }
    // ในหมายเหตุมีคำว่า "งบฐานะการเงิน" เป็นหัวตารางได้ หัวงบจริงต้องมีวันที่ตามมา
    if (top >= .78 && !(inNotes && best !== 'aud' && !lines.slice(i, i + 5).some(l => /ณวนท|สาหรบ(ป|รอบ|งวด)/.test(sk(l.text))))) return best;
  }
  return null;
}
const yearOf = s => { const m = thDigits(s).match(/^(?:\D*|\d{1,2}\D+)(2[05]\d\d)$/); return m ? (+m[1] < 2400 ? +m[1] + 543 : +m[1]) : null; };
// "31 ธันวาคม 2568 และ 2567" เป็นวันที่ของงบ ไม่ใช่หัวคอลัมน์
const dateLine = l => /2[05]\d\d\s*(?:และ|แล[^\d\s]{0,2})\s*[^\d]{0,12}(?:\d{1,2}\s*[^\d]{0,14})?2[05]\d\d/.test(thDigits(l.text));
// ไม่พบหัวคอลัมน์: หาตำแหน่งคอลัมน์จากขอบขวาของตัวเลข แล้วใช้ปีจากหัวงบ
function guessCols(lines) {
  const pairs = lines.map(l => l.t.filter(t => /\d[.,]\d{3}/.test(t.s) && money(t.s) !== undefined)).filter(a => a.length >= 2).map(a => a.slice(-2)); if (pairs.length < 3) return null;
  const mid = a => a.sort((x, y) => x - y)[a.length >> 1], ys = [...new Set(lines.slice(0, 14).flatMap(l => (thDigits(l.text).match(/2[05]\d\d/g) || []).map(y => +y < 2400 ? +y + 543 : +y)))].filter(y => y > 2550 && y < 2650).sort((a, b) => b - a); if (!ys.length) return null;
  const c = [0, 1].map(i => ({y: i ? ys[1] || ys[0] - 1 : ys[0], x: mid(pairs.map(p => p[i].x1)), mid: mid(pairs.map(p => (p[i].x0 + p[i].x1) / 2))}));
  c.gap = c[1].mid - c[0].mid; c.all = c.slice(); c.unsure = true; return c.gap > 0 ? c : null;
}
// รวมผลอ่านตัวเลขรอบสอง (p.alt) เข้ากับบรรทัด: แต่ละตัวเลขเก็บค่าที่อ่านได้ทั้งสองรอบ
const big = s => /\d[.,]\d{3}/.test(thDigits(s)) && money(s) !== undefined;
function pageLines(p) {
  const lines = toLines(p.words); if (!p.alt) return lines;
  for (const a of toLines(p.alt)) for (const n of a.t) {
    if (!/\d[.,]\d{3}/.test(n.s)) continue; const l = lines.map(l => [Math.abs(l.y - a.y), l]).sort((x, y) => x[0] - y[0])[0]; if (!l || l[0] > n.h * .7) continue;
    const hit = l[1].t.filter(t => Math.min(t.x1, n.x1) - Math.max(t.x0, n.x0) > Math.min(t.x1 - t.x0, n.x1 - n.x0) * .5 && /\d/.test(t.s) && !/[ก-ฮ]{2}/.test(t.s)); if (!hit.length) { if (!l[1].t.some(t => Math.min(t.x1, n.x1) - Math.max(t.x0, n.x0) > n.h * .5)) { l[1].t.push({...n, alt: null, lone: true}); l[1].t.sort((a, b) => a.x0 - b.x0); } continue; }
    const each = hit.filter(t => big(t.s)); if (each.length > 1) { if (each.map(t => t.s).join('').replace(/[.,\s]/g, '') === n.s.replace(/[.,\s]/g, '')) each.forEach(t => t.agree = true); continue; } // ผลรอบสองติดกันสองคอลัมน์
    if (!big(n.s)) continue;
    const s = hit.map(t => t.s).join(''), v = money(s), w = money(n.s), k = {s: v === undefined || !big(s) ? n.s : s, x0: Math.min(...hit.map(t => t.x0)), x1: Math.max(...hit.map(t => t.x1)), h: n.h, y: n.y, c: Math.min(...hit.map(t => t.c))};
    if (big(s) && v === w) k.agree = true; else if (big(s)) k.alt = n.s; else k.lone = true;
    l[1].t.splice(l[1].t.indexOf(hit[0]), hit.length, k);
  }
  return lines;
}
// ตรวจผลบวกในคอลัมน์: ค่าที่บวกกันได้พอดีถือว่าอ่านถูก และใช้เลือกค่าเมื่ออ่านสองรอบได้ไม่ตรงกัน
function foot(cells) { // [{v, alt}] เรียงจากบนลงล่าง
  const near = (a, b) => Math.abs(a - b) <= 1, sums = () => { const ok = new Set(), n = cells.length;
    for (let i = 2; i < n; i++) { const v = cells[i].v; if (!v) continue;
      let s = 0; for (let k = 1; k <= 14 && i - k >= 0; k++) { s += cells[i - k].v; if (k > 1 && near(Math.abs(s), Math.abs(v))) { for (let q = i - k; q <= i; q++) ok.add(cells[q]); break; } }
      for (let j = 0; j < i - 1; j++) for (const g of [1, -1]) if (cells[j].v && cells[i - 1].v && near(cells[j].v + g * cells[i - 1].v, v)) [cells[j], cells[i - 1], cells[i]].forEach(c => ok.add(c)); }
    return ok; };
  let ok = sums();
  for (const c of cells) if (c.alt !== undefined && !ok.has(c)) { const v = c.v; c.v = c.alt; const o = sums(); if (o.has(c) && o.size > ok.size) ok = o; else c.v = v; }
  ok.forEach(c => c.ok = true);
}
const s0 = s => thDigits(s);
const NEXT = /^(ท|ชาระ|ภายใน|ถงกาหนด|กาหนด|หนงป)/, NETOF = /จากสวน|สทธจาก|หกสวน|สทธสวน/, LTD = /ระยะยาว|สญญาเชา|เชาซอ|เชาการเงน|หนก/, DEPN = /(คาเสอม|คาตดจาหนาย).{0,60}งบกาไรขาดท/;
function extract(pages) { // pages: [{tag, words, ocr, alt}]
  const out = {name: null, cpa: null, opinion: null, rows: [], types: new Set()}, reps = [], names = []; let rep = null, cols = null, last = null;
  const open = () => { reps.push(rep = {aud: '', audLines: [], year: 0, seen: new Set()}); cols = null; last = null; }; open();
  for (const p of pages) {
    const lines = pageLines(p); let type = pageType(lines, last === 'note');
    if (!type && last === 'aud' && !lines.some(l => /^งบ/.test(sk(l.text)))) type = 'aud';
    const carried = !type && (last === 'note' || lines.some((l, i) => DEPN.test(sk(l.text) + sk(lines[i + 1]?.text || '')))); if (carried) type = 'note'; if (!type) { last = null; continue; }
    // ไฟล์เดียวอาจมีงบหลายปี เริ่มฉบับใหม่เมื่อพบรายงานผู้สอบบัญชีหรืองบฐานะการเงินอีกชุด
    if ((type === 'aud' && [...rep.seen].some(x => x !== 'aud')) || (type === 'bs' && rep.seen.has('note'))) open();
    if (type !== last && type !== 'aud') cols = null; last = type; rep.seen.add(type); out.types.add(type);
    if (type === 'aud') { rep.ocr ||= p.ocr; rep.aud += lines.map(l => sk(l.text)).join('\n') + '\n'; rep.audLines.push(...lines.map(l => l.text)); continue; }
    if (!carried) { const l = lines.slice(0, 6).find(l => /(บริษัท|ห้างหุ้นส่วน)/.test(l.text) || /^(บรษท|หางหนสวน)/.test(sk(l.text))); if (l) names.push(cleanName(l.text.replace(/^[^ก-ฮ]+/, ''))); }
    const width = Math.max(...p.words.map(w => w.x1)), unitOf = s => /ลานบาท/.test(s) ? 1e6 : /พนบาท/.test(s) ? 1e3 : 1;
    const header = l => { if (dateLine(l)) return null; const ys = l.t.flatMap(t => { const y = yearOf(t.s); return y ? [{y, x: t.x1, mid: (t.x0 + t.x1) / 2}] : []; });
      if (!(ys.length >= 2 && new Set(ys.map(y => y.y)).size === 2 && Math.abs(ys.at(-1).mid - ys.at(-2).mid) > width * .08 && ys[0].mid > width * .35)) return null;
      const c = ys.slice(-2); c.note = Math.min(...l.t.filter(t => /[ก-ฮ]/.test(t.s) && t.x0 > width * .35 && t.x1 < ys[0].x).map(t => t.x0 - t.h * .6), Infinity); c.gap = Math.abs(c[1].mid - c[0].mid); c.all = ys; return c; }; // มีงบรวมด้วย -> ใช้คู่ขวาซึ่งเป็นงบเฉพาะกิจการ
    const split = (l, c) => { const x = Math.min(...c.all.map(q => q.mid)) - c.gap * .5, mid = t => (t.x0 + t.x1) / 2; return {nums: l.t.filter(t => mid(t) > x && money(t.s) !== undefined), label: l.t.filter(t => mid(t) <= x && !(t.x0 >= c.note) && money(t.s) === undefined).map(t => t.s).join('').replace(/\s*(และ|แล)\s*$/, '')}; };
    const pick = (nums, c, C) => nums.map(t => [Math.min(Math.abs(t.x1 - c.x), Math.abs((t.x0 + t.x1) / 2 - c.mid)), t]).filter(a => a[0] < C.gap * .5).sort((a, b) => a[0] - b[0])[0]?.[1];
    const shaky = (t, q) => p.ocr && !q?.ok; // อ่านสองรอบตรงกันก็ยังผิดเหมือนกันได้ จึงเชื่อเฉพาะค่าที่ผลบวกลงตัว
    if (type === 'note') { // ค่าเสื่อมราคาที่ตัดเป็นค่าใช้จ่าย มักแยกอยู่หลายหมายเหตุ
      lines.forEach((l, i) => {
        const s = sk(l.text); if (!DEPN.test(s + sk(lines[i + 1]?.text || '')) || !/คาเสอม|คาตดจาหนาย/.test(s)) return;
        const yy = [s0(l.text), s0(lines[i + 1]?.text || '')].join(' ').match(/2[05]\d\d/g)?.map(yearOf).slice(-2) || [];
        let c = null, a = [], tot = null, u = 1; for (const q of lines.slice(i + 1, i + 14)) {
          if (!c) { if (/บาท/.test(sk(q.text))) u = unitOf(sk(q.text)); c = header(q); if (c) continue;
            const n = q.t.filter(t => big(t.s)).slice(-2); if (n.length < 2 || yy.length < 2 || yy[0] === yy[1]) { if (n.length || q.t.length > 8) { if (n.length) break; } continue; } // หัวตารางอ่านไม่ออก: ใช้ปีในประโยคนำ
            c = n.map((t, k) => ({y: yy[k], x: t.x1, mid: (t.x0 + t.x1) / 2})); c.gap = c[1].mid - c[0].mid; c.all = c.slice(); }
          const {nums, label} = split(q, c), v = c.map(k => pick(nums.filter(t => big(t.s) || /^[-–—]$/.test(t.s)), k, c)); if (!v[0] && !v[1]) { if (a.length && sk(label).length > 5) break; continue; } if (/^รวม/.test(sk(label))) { tot = v; break; } a.push(v); }
        if (!c || !(tot || a.length)) { rep.depMiss = true; return; } rep.year = Math.max(rep.year, ...c.map(k => k.y));
        c.forEach((k, j) => { const cell = t => ({v: t ? money(t.s) : 0, alt: t?.alt ? money(t.alt) : undefined}), parts = a.map(r => cell(r[j])), total = tot && tot[j] ? cell(tot[j]) : null; if (total) foot([{v: 0}, ...parts, total]);
          const v = total ? total.v : parts.reduce((s, x) => s + x.v, 0), ts = tot ? [tot[j]] : a.map(r => r[j]); out.rows.push({rep, k: 'dep', y: k.y, v: Math.abs(v) * u, src: p.tag, type: 'sum', label: s + k.y + i, low: total ? shaky(tot[j], total) : !ts.every(t => t && !shaky(t)) || a.length > 1}); });
      });
      if (carried) continue;
    }
    if (type === 'eqc') continue;
    const unit = unitOf(sk(lines.slice(0, 14).map(l => l.text).join(' ')));
    if (!cols && !lines.some(header)) cols = guessCols(lines);
    let pend = '', kids = false; const found = [], cells = [[], []];
    for (const l of lines) {
      const h = header(l); if (h) { cols = h; pend = ''; kids = false; continue; } if (!cols) continue; rep.year = Math.max(rep.year, ...cols.map(c => c.y));
      const {nums, label} = split(l, cols), own = sk(label), full = sk(pend + label), ts = cols.map(c => pick(nums, c, cols));
      const q = ts.map((t, i) => { if (!t) return null; const x = {v: money(t.s), alt: t.alt ? money(t.alt) : undefined}; cells[i].push(x); return x; });
      if (!ts[0] && !ts[1]) { if (own.length >= 4) { pend = NEXT.test(own) && pend ? pend + label : label; kids = matchLabel(type, pend)?.k === 'cpltd'; } continue; }
      let m = pend && NEXT.test(own) ? matchLabel(type, pend + label) : matchLabel(type, label) || (pend ? matchLabel(type, pend + label) : null);
      if (kids && !NEXT.test(own)) { if (LTD.test(own) && !/^รวม/.test(own)) m = {k: 'cpltd', sim: 1}; else { kids = false; pend = ''; m = matchLabel(type, label); } } else kids = false;
      if (m?.k === 'cpltd' && NETOF.test(full)) m = null; if (m?.k === 'cpltd' && /^ลกหน|^เงนให/.test(full)) m = null; pend = kids ? pend : ''; if (!m) continue;
      cols.forEach((c, i) => { if (ts[i]) found.push({m, y: c.y, t: ts[i], q: q[i], own, full, raw: label, unsure: !!cols.unsure}); });
    }
    cells.forEach(foot);
    for (const {m, y, t, q, own, full, raw, unsure} of found) {
      let v = q.v * unit; const lossOnly = /ขาดทน|ใชไป/.test(own) && !/กาไร|ไดมา/.test(own);
      if (lossOnly && v > 0) v = -v; if (['cogs', 'int', 'dep'].includes(m.k)) v = Math.abs(v);
      if (m.k === 'tax') v = /^(รายได|ผลประโยชน)/.test(own) && /คาใชจาย/.test(own) || /^[^ก-ฮ]*\(\s*ค/.test(raw) ? -v : /^(รายได|ผลประโยชน)/.test(own) ? -Math.abs(v) : Math.abs(v);
      out.rows.push({rep, u: unit, k: m.k, y, v, src: p.tag, type, label: own || full, low: !!(shaky(t, q) || m.sim < .92 || type === 'note' || unsure)});
    }
  }
  // ปีเดียวกันอยู่ในงบสองฉบับ: ใช้ฉบับล่าสุดซึ่งอาจจัดประเภทรายการใหม่แล้ว
  reps.sort((a, b) => b.year - a.year); const rows = [];
  for (const k of new Set(out.rows.map(r => r.k))) for (const y of new Set(out.rows.map(r => r.y))) {
    const all = out.rows.filter(r => r.k === k && r.y === y), top = reps.find(x => all.some(r => r.rep === x)); let a = all.filter(r => r.rep === top); if (!a.length) continue;
    if (k === 'dep') { a = ['cf', 'is', 'sum', 'note'].map(t => a.filter(r => r.type === t)).find(x => x.length); if (a[0].type !== 'sum') a = a.slice(0, 1); }
    if (['cpltd', 'dir', 'cogs', 'dep'].includes(k)) { const u = a.filter((r, i) => a.findIndex(q => q.label === r.label) === i); rows.push({...u[0], v: u.reduce((s, r) => s + r.v, 0), src: [...new Set(u.map(r => r.src))].join(', '), low: u.some(r => r.low) || (k === 'dep' && a[0].type === 'sum' && !!top.depMiss), n: u.length}); }
    else rows.push(...a.filter((r, i) => a.findIndex(q => q.v === r.v) === i));
  }
  // ยอดรวมไม่ตรงกันแปลว่าอาจอ่านผิดบรรทัดหรือผิดหลัก จึงให้ผู้ใช้ตรวจทั้งชุดของปีนั้น
  for (const y of new Set(rows.map(r => r.y))) {
    const at = k => rows.find(r => r.k === k && r.y === y), v = k => at(k)?.v, off = (a, b) => Math.abs(a - b) > 2 * (at('ta').u || 1), flag = ty => rows.forEach(r => { if (r.y === y && r.type === ty) r.low = true; });
    // เครื่องหมายภาษี: กำไรก่อนภาษี - ภาษี = กำไรสุทธิ
    if ([v('pbt'), v('tax'), v('np')].every(Number.isFinite)) { const x = v('pbt') - v('np'); if (Math.abs(Math.abs(x) - Math.abs(v('tax'))) <= 2 * (at('tax').u || 1)) at('tax').v = x; else { at('tax').low = at('np').low = true; out.mismatch = true; } }
    if ([v('ta'), v('tl'), v('eq')].every(Number.isFinite) && off(v('ta'), v('tl') + v('eq'))) { flag('bs'); out.mismatch = true; }
    if (v('ca') > v('ta') * 1.001 || v('cl') > v('tl') * 1.001) { flag('bs'); out.mismatch = true; }
    if (v('cogs') > v('rev') * 3 || Math.abs(v('np')) > Math.abs(v('rev')) * 3) { flag('is'); out.mismatch = true; }
  }
  out.rows = rows.filter(r => r.k !== 'pbt').map(({rep, ...r}) => r);
  if (names.length) { const tidy = names.filter(x => !/[0-9๐-๙A-Za-z]/.test(x)); if (tidy.length) names.splice(0, names.length, ...tidy); const n = s => names.filter(x => sk(x) === sk(s)).length; out.name = names.reduce((a, b) => n(b) > n(a) ? b : a); }
  const A = reps.find(x => x.aud);
  if (A) {
    const {aud, audLines} = A, flat = aud.replace(/\n/g, ''), near = (x, min) => { const n = sk(x); for (let i = 0; i + n.length * .8 < flat.length; i++) if (flat[i] === n[0] && [n.length - 2, n.length, n.length + 2].some(k => editSim(flat.slice(i, i + k), n) >= min)) return true; return false; }, has = r => r.test(aud), head = s => { const n = sk(s); return aud.split('\n').some(l => { const v = editSim(l, n); return v >= .85 && v > editSim(l, sk('เกณฑ์ในการแสดงความเห็น')); }); };
    out.opinion = has(/เกณฑในการไมแสดงความเหน/) || head('เกณฑ์ในการไม่แสดงความเห็น') ? 'disc' : has(/เกณฑในการแสดงความเหนวางบการเงนไมถกตอง/) || head('เกณฑ์ในการแสดงความเห็นว่างบการเงินไม่ถูกต้อง') ? 'adv' : has(/เกณฑในการแสดงความเหนอยางมเงอนไข/) || head('เกณฑ์ในการแสดงความเห็นอย่างมีเงื่อนไข') || head('ความเห็นอย่างมีเงื่อนไข') || near('เกณฑ์ในการแสดงความเห็นอย่างมีเงื่อนไข', .82) || near('ยกเว้นผลกระทบของเรื่องที่กล่าวไว้ใน', .8) ? 'qual' : has(/^ความไมแนนอนทมสาระสาคญ.{0,40}(ดาเนนงานตอเนอง)?$/m) ? 'emph' : has(/ถกตองตามทควร/) ? 'clean' : null;
    out.opinionLow = !!A.ocr && ['clean', 'emph'].includes(out.opinion);
    const i = audLines.findIndex(t => /ผสอบบญชรบอนญาต|ทะเบยน/.test(sk(t)) && !/ประจาตวผเสย/.test(sk(t)) && /(ทะเบยน|เลขท)/.test(sk(t)) && /\d{3,5}/.test(thDigits(t)));
    if (i >= 0) { const no = thDigits(audLines[i]).match(/\d{3,5}/)[0], nm = audLines.slice(Math.max(0, i - 3), i + 1).map(t => t.replace(/[()|]/g, '').trim()).find(t => /^(นาย|นาง|น\.ส)/.test(t)); out.cpa = `${nm ? nm.split(/ผู้สอบ/)[0].trim() + ' ' : ''}ทะเบียน ${no}`; }
  }
  return out;
}

const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/', OCRJS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/';
const addScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no({th: 'โหลดตัวอ่านเอกสารไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'}); }; document.head.append(s); });
function pageList(t, max) { if (!t.trim()) return Array.from({length: max}, (_, i) => i + 1); const s = new Set(); for (const p of thDigits(t).split(',')) { const m = p.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/); if (m) for (let i = Math.max(1, +m[1]); i <= Math.min(+(m[2] || m[1]), max); i++) s.add(i); } return [...s].sort((a, b) => a - b); }

// ---------- เตรียมภาพสแกน: หมุนให้ตั้งตรงและแก้หน้าเอียง ----------
function turn(src, deg) {
  const a = deg * Math.PI / 180, s = Math.abs(Math.sin(a)), k = Math.abs(Math.cos(a)), c = document.createElement('canvas'); c.width = Math.round(src.width * k + src.height * s); c.height = Math.round(src.width * s + src.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.rotate(a); g.drawImage(src, -src.width / 2, -src.height / 2); return c;
}
// มุมเอียงที่ทำให้บรรทัดตัวอักษรคมที่สุด (องศา) และความชัดของบรรทัด
function skew(src) {
  const f = Math.min(1, 900 / Math.max(src.width, src.height)), c = document.createElement('canvas'); c.width = src.width * f | 0; c.height = src.height * f | 0;
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(src, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, mx = W * .05, my = H * .05;
  let sum = 0, n = 0; for (let i = 0; i < d.length; i += 16) { sum += d[i] + d[i + 1] + d[i + 2]; n += 3; } const cut = sum / n * .78, X = [], Y = [];
  for (let y = my | 0; y < H - my; y++) for (let x = mx | 0; x < W - mx; x++) { const i = (y * W + x) * 4; if ((d[i] + d[i + 1] + d[i + 2]) / 3 < cut) { X.push(x - W / 2); Y.push(y - H / 2); } }
  if (X.length < 200) return {deg: 0, sharp: 0};
  const R = Math.ceil(Math.hypot(W, H) / 2), score = deg => { const s = Math.sin(deg * Math.PI / 180), k = Math.cos(deg * Math.PI / 180), b = new Float64Array(2 * R + 2); for (let i = 0; i < X.length; i++) b[Math.round(Y[i] * k + X[i] * s) + R]++; let q = 0; for (let i = 1; i < b.length; i++) q += (b[i] - b[i - 1]) ** 2; return q / X.length; };
  let best = 0, top = score(0); const flat = top; const probe = a => { const v = score(a); if (v > top * 1.01) { top = v; best = a; } };
  for (let a = -7; a <= 7; a += .5) if (a) probe(a); const near = best; for (let a = near - .4; a <= near + .41; a += .1) probe(a);
  return {deg: best, sharp: Math.max(top, flat)};
}
// ลบเส้นตาราง เส้นใต้ และขอบกระดาษ ซึ่งทำให้อ่านตัวเลขในตารางหาย
function unrule(c) {
  const g = c.getContext('2d', {willReadFrequently: true}), im = g.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width, H = c.height, dark = new Uint8Array(W * H), hit = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) dark[i] = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 420 ? 1 : 0;
  const scan = (n, m, at, min) => { for (let a = 0; a < n; a++) { let from = -1, gap = 0; for (let b = 0; b <= m; b++) { const on = b < m && dark[at(a, b)]; if (on) { if (from < 0) from = b; gap = 0; } else if (from >= 0 && (++gap > 2 || b === m)) { const to = b - gap; if (to - from >= min) for (let q = from; q <= to; q++) hit[at(a, q)] = 1; from = -1; gap = 0; } } } };
  scan(H, W, (y, x) => y * W + x, W * .05); scan(W, H, (x, y) => y * W + x, H * .035);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hit[y * W + x]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = ((y + a) * W + x + b) * 4; if (q >= 0 && q < d.length) d[q] = d[q + 1] = d[q + 2] = 255; }
  g.putImageData(im, 0, 0); return c;
}
// นับคำที่พบบ่อยในเอกสารบริษัท ใช้ตัดสินว่าหน้าตั้งตรงแล้ว
const COMMON = ['บริษัท', 'จำกัด', 'การเงิน', 'รวม', 'และ', 'ของ', 'บาท', 'ตาม', 'บัญชี', 'สินทรัพย์', 'หนี้สิน', 'กำไร', 'รายได้', 'มูลค่า', 'ผู้ถือหุ้น', 'กรรมการ', 'หมายเหตุ', 'ธันวาคม', 'เงินสด', 'รายการ'].map(sk);
const known = words => { const s = sk(words.map(w => w.s).join('')); return COMMON.filter(w => s.includes(w)).length; };
// พื้นที่ภาพต่อหน้า: หน้าสแกนต้องอ่านจากภาพ แม้มีข้อความที่เครื่องสแกนฝังมาซึ่งมักเพี้ยน
async function isScan(pg, vp) {
  const O = pdfjsLib.OPS, op = await pg.getOperatorList(), st = []; let m = [1, 0, 0, 1, 0, 0], area = 0; const img = new Set([O.paintImageXObject, O.paintInlineImageXObject, O.paintImageMaskXObject, O.paintJpegXObject].filter(x => x !== undefined));
  op.fnArray.forEach((fn, i) => { const a = op.argsArray[i]; if (fn === O.save) st.push(m); else if (fn === O.restore) m = st.pop() || [1, 0, 0, 1, 0, 0]; else if (fn === O.transform) m = pdfjsLib.Util.transform(m, a); else if (fn === O.paintFormXObjectBegin) { st.push(m); if (a?.[0]) m = pdfjsLib.Util.transform(m, a[0]); } else if (fn === O.paintFormXObjectEnd) m = st.pop() || m; else if (img.has(fn)) area += Math.abs(m[0] * m[3] - m[1] * m[2]); });
  return area > vp.width * vp.height * .5;
}

const MAX_OCR = 200; // จำนวนหน้าสแกนสูงสุดต่อครั้ง
async function readFiles(files, {pages, forceOcr, signal, say}) {
  const out = [], workers = [], docs = []; let ocrCount = 0, done = 0, total = 0, lastTurn = 0, t0 = 0, digits = null, dq = Promise.resolve(), first = null, limit = false; const stop = () => { if (signal.aborted) throw {code: 'cancelled'}; };
  const abort = new Promise((_, no) => signal.addEventListener('abort', () => no({code: 'cancelled'}), {once: true})); abort.catch(() => {});
  const picture = async f => {
    let b; try { b = await createImageBitmap(f); } catch { throw {th: `เปิดภาพ ${f.name} ไม่ได้`}; }
    const k = Math.min(3, 2400 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return c;
  };
  const make = async (lang, params) => {
    try { const w = await Tesseract.createWorker(lang, 1, {workerPath: OCRJS + 'worker.min.js'}); if (signal.aborted) { w.terminate(); stop(); } workers.push(w); await w.setParameters(params); return w; } catch (e) { throw e?.code ? e : {th: 'โหลดตัวอ่านอักษรไทยไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'}; }
  };
  const reader = () => make(['tha', 'eng'], {tessedit_pageseg_mode: '6', preserve_interword_spaces: '1'});
  const getReader = slot => slot.w ||= (first ? first.then(reader) : first = (async () => { say('กำลังโหลดตัวอ่านอักษรไทย ครั้งแรกอาจใช้เวลาสักครู่'); if (!window.Tesseract) await addScript(OCRJS + 'tesseract.min.js'); return reader(); })());
  const toWords = (data, f = 1, dx = 0) => data.words.filter(w => !/^[|'`"“”‘’_~\\[\]{}!;:.,]+$/.test(w.text)).map(w => { const b = w.baseline, h = Math.max(8, w.bbox.y1 - w.bbox.y0) / f; return {s: w.text, x0: w.bbox.x0 / f + dx, x1: w.bbox.x1 / f + dx, ocr: true, y: (b && Number.isFinite(b.y0) ? (b.y0 + b.y1) / 2 : w.bbox.y1) / f, h, c: w.confidence}; });
  // อ่านเฉพาะคอลัมน์ตัวเลขซ้ำด้วยตัวอ่านเลข เพื่อจับเลขที่อ่านเพี้ยน
  const second = (c, words) => dq = dq.catch(() => {}).then(async () => {
    stop(); const n = words.filter(w => big(w.s)); if (n.length < 3) return null; digits ||= make('eng', {tessedit_pageseg_mode: '6', tessedit_char_whitelist: ' 0123456789,.()-', preserve_interword_spaces: '1'}); const w = await digits;
    const h = n.map(w => w.h).sort((a, b) => a - b)[n.length >> 1], x = Math.max(0, Math.min(...n.map(w => w.x0)) - h * 1.5), f = 1.5, k = document.createElement('canvas'); k.width = (c.width - x) * f; k.height = c.height * f; const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, x, 0, c.width - x, c.height, 0, 0, k.width, k.height);
    const {data} = await w.recognize(k); k.width = 0; return toWords(data, f, x);
  });
  const ocr = async (img, slot) => {
    const worker = await Promise.race([getReader(slot), abort]); t0 ||= Date.now();
    const read = async deg => {
      const up = deg ? turn(img, deg) : img, k = skew(up), c = k.sharp && unrule(turn(up, k.deg)); if (!c) return {words: [], rank: 0};
      const {data} = await Promise.race([worker.recognize(c), abort]), words = toWords(data);
      const n = words.reduce((s, w) => s + w.s.length, 0), sure = words.filter(w => w.c > 60 && w.s.length > 1).reduce((s, w) => s + w.s.length, 0); const hits = known(words); return {c, words, deg, good: hits >= 4 || (n && sure / n > .6 && sure > 40), rank: hits * 1000 + sure};
    };
    // ลองทิศของหน้าก่อนหน้าก่อน ถ้าอ่านไม่รู้เรื่องจึงลองหมุนทิศอื่น
    const a0 = skew(img).sharp, a90 = skew(turn(img, 90)).sharp, side = a90 > a0 * 1.3, order = [...new Set([...(side === (lastTurn % 180 !== 0) ? [lastTurn] : []), ...(side ? [90, 270, 0, 180] : [0, 180, 90, 270])])];
    let best = null; for (const deg of a0 || a90 ? order : []) { const r = await read(deg); if (!best || r.rank > best.rank) best = r; if (r.good) break; }
    if (best?.good) lastTurn = best.deg; if (!best?.words.length) return {words: []};
    const L = toLines(best.words), need = ['bs', 'is', 'cf'].includes(pageType(L)) || L.some((l, i) => DEPN.test(sk(l.text) + sk(L[i + 1]?.text || '')));
    return {words: best.words, alt: need ? await Promise.race([second(best.c, best.words), abort]) : null};
  };
  const progress = () => { const left = total - done, eta = done > 3 && t0 ? Math.ceil((Date.now() - t0) / done * left / 6e4) : 0; say(`อ่านแล้ว ${done} จาก ${total} หน้า${eta ? ` เหลือประมาณ ${eta} นาที` : ''}`); };
  const finish = extra => { const a = out.filter(Boolean); return {...extract(a), read: a.length, ...extra}; };
  try {
    const jobs = [];
    for (const f of files) {
      stop(); if (f.type.startsWith('image/')) { jobs.push({f}); continue; }
      if (!window.pdfjsLib) await addScript(PDFJS + 'pdf.min.js'); if (!window.pdfjsWorker) await addScript(PDFJS + 'pdf.worker.min.js');
      let doc; try { doc = await pdfjsLib.getDocument({data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false}).promise; } catch (e) { throw {th: e?.name === 'PasswordException' ? `${f.name} ใส่รหัสผ่านไว้ กรุณาปลดรหัสก่อน` : `เปิด ${f.name} ไม่ได้`}; }
      docs.push(doc); const list = pageList(pages, doc.numPages); if (!list.length) throw {th: `ไม่มีหน้าที่เลือกใน ${f.name} (มี ${doc.numPages} หน้า)`};
      list.forEach(n => jobs.push({f, doc, n}));
    }
    total = jobs.length; let next = 0, failed = null;
    const page = async ({f, doc, n}, slot) => {
      const allow = () => { if (ocrCount >= MAX_OCR) { limit = true; return false; } return ++ocrCount; };
      if (!doc) return allow() && {tag: f.name, ocr: true, ...await ocr(await picture(f), slot)};
      const tag = `${files.length > 1 ? f.name + ' ' : ''}หน้า ${n}`, pg = await doc.getPage(n), vp = pg.getViewport({scale: 1}), tc = await pg.getTextContent();
      const words = tc.items.filter(i => i.str?.trim()).map(i => { const t = pdfjsLib.Util.transform(vp.transform, i.transform), h = Math.hypot(t[2], t[3]) || 10; return {s: i.str, x0: t[4], x1: t[4] + i.width, y: t[5], h, c: 100}; });
      const thai = (words.map(w => w.s).join('').match(/[ก-ฮ]/g) || []).length;
      if (!forceOcr && thai >= 40 && !(await isScan(pg, vp))) return {tag, words};
      if (!allow()) return null;
      const v = pg.getViewport({scale: 2400 / Math.max(vp.width, vp.height)}), c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
      // intent print: วาดต่อได้แม้ผู้ใช้สลับไปแท็บอื่น
      await pg.render({canvasContext: c.getContext('2d'), viewport: v, intent: 'print'}).promise; const r = {tag, ocr: true, ...await ocr(c, slot)}; c.width = 0; pg.cleanup(); return r;
    };
    const run = async slot => { while (next < jobs.length && !failed && !limit) { const i = next++; stop(); try { out[i] = await page(jobs[i], slot); } catch (e) { failed ||= e; throw e; } done++; progress(); } };
    const many = matchMedia('(pointer: coarse)').matches ? 1 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) >> 1, Math.ceil(jobs.length / 2)));
    const all = await Promise.allSettled(Array.from({length: many}, () => run({}))); const bad = failed || all.find(a => a.status === 'rejected')?.reason; if (bad) throw bad;
    return finish(limit ? {partial: 'limit'} : {});
  } catch (e) {
    // หยุดเอง: ใช้ผลจากหน้าที่อ่านเสร็จแล้ว
    if (e?.code === 'cancelled' && out.some(Boolean)) return finish({partial: 'cancelled'});
    throw e;
  } finally { workers.forEach(w => w.terminate()); docs.forEach(d => d.destroy()); }
}
if (typeof module !== 'undefined') module.exports = {extract, money, sk, matchLabel};
