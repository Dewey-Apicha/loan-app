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
    [null, 'รวมสินทรัพย์ไม่หมุนเวียน', 'รวมหนี้สินไม่หมุนเวียน', 'รวมหนี้สินและส่วนของผู้ถือหุ้น', 'รวมหนี้สินและส่วนของผู้เป็นหุ้นส่วน', 'สินทรัพย์หมุนเวียนอื่น', 'หนี้สินหมุนเวียนอื่น', 'เจ้าหนี้การค้าและเจ้าหนี้อื่น', 'เจ้าหนี้การค้าและเจ้าหนี้หมุนเวียนอื่น', 'เจ้าหนี้การค้า', 'จัดสรรแล้ว', 'กำไรสะสมจัดสรรแล้ว']],
  is: [['rev', 'รวมรายได้', 'รวมรายได้ทั้งสิ้น'], ['cogs', 'ต้นทุนขาย', 'ต้นทุนขายและบริการ', 'ต้นทุนขายและต้นทุนการให้บริการ', 'ต้นทุนการให้บริการ', 'ต้นทุนบริการ', 'ต้นทุนงานก่อสร้าง', 'ต้นทุนการรับจ้าง', 'ต้นทุนขายสินค้า'],
    ['int', 'ต้นทุนทางการเงิน', 'ค่าใช้จ่ายทางการเงิน', 'ดอกเบี้ยจ่าย'], ['tax', 'ภาษีเงินได้', 'ค่าใช้จ่ายภาษีเงินได้', 'ภาษีเงินได้นิติบุคคล', 'รายได้ภาษีเงินได้', 'ค่าใช้จ่ายรายได้ภาษีเงินได้'],
    ['np', 'กำไรขาดทุนสุทธิ', 'กำไรสุทธิ', 'ขาดทุนสุทธิ', 'กำไรขาดทุนสุทธิสำหรับปี', 'กำไรสุทธิสำหรับปี', 'ขาดทุนสุทธิสำหรับปี', 'กำไรขาดทุนสำหรับปี', 'กำไรสำหรับปี', 'ขาดทุนสำหรับปี'], ['dep', 'ค่าเสื่อมราคาและค่าตัดจำหน่าย', 'ค่าเสื่อมราคา'],
    [null, 'กำไรขั้นต้น', 'กำไรขาดทุนขั้นต้น', 'กำไรก่อนภาษีเงินได้', 'กำไรขาดทุนก่อนภาษีเงินได้', 'ขาดทุนก่อนภาษีเงินได้', 'กำไรก่อนต้นทุนทางการเงินและภาษีเงินได้', 'กำไรขาดทุนก่อนต้นทุนทางการเงินและค่าใช้จ่ายภาษีเงินได้', 'กำไรขาดทุนต่อหุ้น', 'กำไรเบ็ดเสร็จรวมสำหรับปี', 'รวมค่าใช้จ่าย', 'รายได้อื่น', 'รวมต้นทุน']],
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
  let best = {k: null, sim: 0}; for (const [k, n] of FLAT[type] || []) { const v = editSim(s, n); if (v > best.sim) best = {k, sim: v}; }
  return best.k && best.sim >= .84 ? best : null;
}
// คืนจำนวนเงิน หรือ undefined ถ้าไม่ใช่ตัวเลข
function money(t) {
  t = thDigits(t).replace(/\s/g, ''); if (/^[-–—]$/.test(t)) return 0;
  const neg = /^\(.*\)?$|^[-–]/.test(t), x = t.replace(/^[(\-–]+|\)+$/g, '');
  if (/^\d{1,3}([.,]\d{3})+([.,]\d{2})?$/.test(x)) { const d = /[.,]\d{2}$/.test(x) ? x.slice(-2) : ''; const w = (d ? x.slice(0, -3) : x).replace(/[.,]/g, ''); return (neg ? -1 : 1) * Number(w + (d ? '.' + d : '')); }
  return /^\d+(\.\d{1,2})?$/.test(x) ? (neg ? -1 : 1) * Number(x) : undefined;
}
// words: {s,x0,x1,y,h,c} -> บรรทัด โดยรวมชิ้นอักษรที่อยู่ชิดกัน
function toLines(words) {
  const L = []; for (const w of [...words].filter(w => w.s.trim()).sort((a, b) => a.y - b.y)) { const l = L.find(l => Math.abs(l.y - w.y) < Math.max(l.h, w.h) * .5); l ? l.w.push(w) : L.push({y: w.y, h: w.h, w: [w]}); }
  return L.sort((a, b) => a.y - b.y).map(l => { const t = []; for (const w of l.w.sort((a, b) => a.x0 - b.x0)) { const p = t.at(-1); if (p && w.x0 - p.x1 < w.h * .22) { p.s += w.s; p.x1 = Math.max(p.x1, w.x1); p.c = Math.min(p.c, w.c); } else t.push({...w}); } return {y: l.y, t, text: t.map(x => x.s).join(' ')}; });
}
const cleanName = s => s.replace(/\s+/g, ' ').replace(/ํ\s*า/g, 'ำ').replace(/([ก-๙]) (?=[ก-๙])/g, '$1').replace(/^(บริษัท|ห้างหุ้นส่วนจำกัด|ห้างหุ้นส่วนสามัญ)/, '$1 ').replace(/\s*(จำกัด(\s*\(มหาชน\))?)$/, ' $1').replace(/ +/g, ' ').trim().slice(0, 120);
const TITLES = [['aud', 'รายงานของผู้สอบบัญชี'], ['aud', 'รายงานผู้สอบบัญชี'], ['note', 'หมายเหตุประกอบงบการเงิน'], ['eqc', 'งบแสดงการเปลี่ยนแปลง'], ['cf', 'งบกระแสเงินสด'], ['bs', 'งบแสดงฐานะการเงิน'], ['bs', 'งบดุล'], ['is', 'งบกำไรขาดทุน']].map(([k, s]) => [k, sk(s)]);
function pageType(lines) {
  for (const l of lines.slice(0, 14)) {
    const s = sk(l.text); if (/เปนสวนหนง|สวนหนงของงบ/.test(s)) continue;
    let best = null, top = 0; for (const [k, n] of TITLES) { const v = n.length < 5 ? (s === n || s.startsWith(n + 'ณ') ? 1 : 0) : Math.max(editSim(s.slice(0, n.length), n), editSim(s.slice(0, n.length + 1), n)); if (v > top) { top = v; best = k; } }
    if (top >= .78) return best;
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
function extract(pages) { // pages: [{tag, words, ocr}]
  const out = {name: null, cpa: null, opinion: null, rows: [], types: new Set()}; let cols = null, aud = '', audLines = [], last = null;
  for (const p of pages) {
    const lines = toLines(p.words); let type = pageType(lines); if (!type && last === 'aud' && !lines.some(l => /^งบ/.test(sk(l.text)))) type = 'aud'; if (!type) { last = null; continue; }
    if (type !== last && type !== 'aud') cols = null; last = type; out.types.add(type);
    if (type === 'aud') { aud += lines.map(l => sk(l.text)).join('\n') + '\n'; audLines.push(...lines.map(l => l.text)); continue; }
    if (!out.name) { const l = lines.slice(0, 6).find(l => /(บริษัท|ห้างหุ้นส่วน)/.test(l.text) || /^(บรษท|หางหนสวน)/.test(sk(l.text))); if (l) out.name = cleanName(l.text); }
    if (type === 'eqc') continue;
    const head = sk(lines.slice(0, 14).map(l => l.text).join(' ')), unit = /หนวยลานบาท|ลานบาท/.test(head) ? 1e6 : /พนบาท/.test(head) ? 1e3 : 1;
    const width = Math.max(...p.words.map(w => w.x1)), hasHead = lines.some(l => { if (dateLine(l)) return false; const y = l.t.map(t => [yearOf(t.s), (t.x0 + t.x1) / 2]).filter(a => a[0]); return y.length >= 2 && Math.abs(y.at(-1)[1] - y.at(-2)[1]) > width * .08 && y[0][1] > width * .35; });
    if (!hasHead && !cols) cols = guessCols(lines);
    let pend = '';
    for (const l of lines) {
      const ys = dateLine(l) ? [] : l.t.flatMap(t => { const y = yearOf(t.s); return y ? [{y, x: t.x1, mid: (t.x0 + t.x1) / 2}] : []; });
      if (ys.length >= 2 && new Set(ys.map(y => y.y)).size === 2 && Math.abs(ys.at(-1).mid - ys.at(-2).mid) > width * .08 && ys[0].mid > width * .35) { cols = ys.slice(-2); cols.gap = Math.abs(cols[1].mid - cols[0].mid); cols.all = ys; pend = ''; continue; } // มีงบรวมด้วย -> ใช้คู่ขวาซึ่งเป็นงบเฉพาะกิจการ
      if (!cols) continue;
      const firstX = Math.min(...cols.all.map(c => c.mid)) - cols.gap * .5;
      const nums = l.t.filter(t => (t.x0 + t.x1) / 2 > firstX && money(t.s) !== undefined), label = l.t.filter(t => (t.x0 + t.x1) / 2 <= firstX && money(t.s) === undefined).map(t => t.s).join('');
      if (!nums.length) { pend = label; continue; }
      let m = matchLabel(type, label); if (!m && pend) m = matchLabel(type, pend + label); const full = sk(pend + label), own = sk(label); pend = ''; if (!m) continue;
      for (const c of cols) {
        const t = nums.map(t => [Math.min(Math.abs(t.x1 - c.x), Math.abs((t.x0 + t.x1) / 2 - c.mid)), t]).filter(a => a[0] < cols.gap * .5).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!t) continue;
        let v = money(t.s) * unit; const lossOnly = /ขาดทน|ใชไป/.test(own) && !/กาไร|ไดมา/.test(own);
        if (lossOnly && v > 0) v = -v; if (['cogs', 'int', 'dep'].includes(m.k)) v = Math.abs(v); if (m.k === 'tax') v = /^รายไดภาษ/.test(own) ? -Math.abs(v) : Math.abs(v);
        out.rows.push({k: m.k, y: c.y, v, src: p.tag, type, label: own || full, low: (p.ocr && t.c < 80) || m.sim < .92 || type === 'note' || !!cols.unsure});
      }
    }
  }
  // รวมรายการย่อยที่มีได้หลายบรรทัด และเลือก dep จากงบก่อนหมายเหตุ
  const rows = []; for (const k of new Set(out.rows.map(r => r.k))) for (const y of new Set(out.rows.map(r => r.y))) {
    let a = out.rows.filter(r => r.k === k && r.y === y); if (!a.length) continue;
    if (k === 'dep') { const b = ['cf', 'is', 'note'].map(t => a.filter(r => r.type === t)).find(x => x.length); a = b.slice(0, 1); }
    if (['cpltd', 'dir', 'cogs'].includes(k)) { const u = a.filter((r, i) => a.findIndex(q => q.label === r.label) === i); rows.push({...u[0], v: u.reduce((s, r) => s + r.v, 0), low: u.some(r => r.low), n: u.length}); }
    else rows.push(...a.filter((r, i) => a.findIndex(q => q.v === r.v) === i));
  }
  // ยอดรวมไม่ตรงกันแปลว่าอาจอ่านผิดบรรทัดหรือผิดหลัก จึงให้ผู้ใช้ตรวจทั้งชุดของปีนั้น
  for (const y of new Set(rows.map(r => r.y))) {
    const v = k => rows.find(r => r.k === k && r.y === y)?.v, off = (a, b) => Math.abs(a - b) > Math.max(2, Math.abs(a) * .001), flag = ty => rows.forEach(r => { if (r.y === y && r.type === ty) r.low = true; });
    if ([v('ta'), v('tl'), v('eq')].every(Number.isFinite) && off(v('ta'), v('tl') + v('eq'))) { flag('bs'); out.mismatch = true; }
    if (v('ca') > v('ta') * 1.001 || v('cl') > v('tl') * 1.001) { flag('bs'); out.mismatch = true; }
    if (v('cogs') > v('rev') * 3 || Math.abs(v('np')) > Math.abs(v('rev')) * 3) { flag('is'); out.mismatch = true; }
  }
  out.rows = rows;
  if (aud) {
    const has = r => r.test(aud);
    out.opinion = has(/เกณฑในการไมแสดงความเหน/) ? 'disc' : has(/เกณฑในการแสดงความเหนวางบการเงนไมถกตอง/) ? 'adv' : has(/เกณฑในการแสดงความเหนอยางมเงอนไข/) ? 'qual' : has(/^ความไมแนนอนทมสาระสาคญ.{0,40}(ดาเนนงานตอเนอง)?$/m) ? 'emph' : has(/ถกตองตามทควร/) ? 'clean' : null;
    const i = audLines.findIndex(t => /ทะเบียน|เลขท/.test(t) && /ผสอบบญชรบอนญาต|ทะเบยน/.test(sk(t)) && /\d{3,5}/.test(thDigits(t)));
    if (i >= 0) { const no = thDigits(audLines[i]).match(/\d{3,5}/)[0], nm = audLines.slice(Math.max(0, i - 3), i + 1).map(t => t.replace(/[()]/g, '').trim()).find(t => /^(นาย|นาง|น\.ส)/.test(t)); out.cpa = `${nm ? nm.split(/ผู้สอบ/)[0].trim() + ' ' : ''}ทะเบียน ${no}`; }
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
  const out = []; let worker = null, ocrCount = 0, ocrMs = 0, left = 0; const stop = () => { if (signal.aborted) throw {code: 'cancelled'}; };
  const abort = new Promise((_, no) => signal.addEventListener('abort', () => no({code: 'cancelled'}), {once: true})); abort.catch(() => {});
  const picture = async f => {
    let b; try { b = await createImageBitmap(f); } catch { throw {th: `เปิดภาพ ${f.name} ไม่ได้`}; }
    const k = Math.min(3, 2400 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return c;
  };
  let lastTurn = 0;
  const ocr = async (img, tag) => {
    if (ocrCount >= MAX_OCR) throw {code: 'limit'}; ocrCount++;
    if (!worker) { say('กำลังโหลดตัวอ่านอักษรไทย ครั้งแรกอาจใช้เวลาสักครู่'); if (!window.Tesseract) await addScript(OCRJS + 'tesseract.min.js');
      try { worker = await Promise.race([Tesseract.createWorker(['tha', 'eng'], 1, {workerPath: OCRJS + 'worker.min.js'}), abort]); await worker.setParameters({tessedit_pageseg_mode: '6', preserve_interword_spaces: '1'}); } catch (e) { throw e?.code ? e : {th: 'โหลดตัวอ่านอักษรไทยไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'}; } }
    const eta = ocrCount > 3 && left > 1 ? Math.ceil(ocrMs / (ocrCount - 1) * left / 6e4) : 0, t0 = Date.now();
    say(`กำลังอ่านภาพ ${tag}${left > 1 ? ` เหลือ ${left} หน้า` : ''}${eta ? ` ประมาณ ${eta} นาที` : ''}`);
    const read = async deg => {
      const up = deg ? turn(img, deg) : img, k = skew(up), c = Math.abs(k.deg) >= .2 ? turn(up, k.deg) : up; if (!k.sharp) return {words: [], rank: 0};
      const {data} = await Promise.race([worker.recognize(c), abort]);
      const words = data.words.map(w => ({s: w.text, x0: w.bbox.x0, x1: w.bbox.x1, y: (w.bbox.y0 + w.bbox.y1) / 2, h: Math.max(8, w.bbox.y1 - w.bbox.y0), c: w.confidence}));
      const n = words.reduce((s, w) => s + w.s.length, 0), sure = words.filter(w => w.c > 60 && w.s.length > 1).reduce((s, w) => s + w.s.length, 0); const hits = known(words); return {words, deg, good: hits >= 4 || (n && sure / n > .6 && sure > 40), rank: hits * 1000 + sure};
    };
    // ลองทิศของหน้าก่อนหน้าก่อน ถ้าอ่านไม่รู้เรื่องจึงลองหมุนทิศอื่น
    const a0 = skew(img).sharp, a90 = skew(turn(img, 90)).sharp, side = a90 > a0 * 1.3, order = [...new Set([...(side === (lastTurn % 180 !== 0) ? [lastTurn] : []), ...(side ? [90, 270, 0, 180] : [0, 180, 90, 270])])];
    let best = null; for (const deg of a0 || a90 ? order : []) { const r = await read(deg); if (!best || r.rank > best.rank) best = r; if (r.good) break; }
    ocrMs += Date.now() - t0; if (best?.good) lastTurn = best.deg;
    return best?.words || [];
  };
  try {
    for (const f of files) {
      stop(); if (f.type.startsWith('image/')) { out.push({tag: f.name, ocr: true, words: await ocr(await picture(f), f.name)}); continue; }
      if (!window.pdfjsLib) await addScript(PDFJS + 'pdf.min.js'); if (!window.pdfjsWorker) await addScript(PDFJS + 'pdf.worker.min.js');
      let doc; try { doc = await pdfjsLib.getDocument({data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false}).promise; } catch (e) { throw {th: e?.name === 'PasswordException' ? `${f.name} ใส่รหัสผ่านไว้ กรุณาปลดรหัสก่อน` : `เปิด ${f.name} ไม่ได้`}; }
      const list = pageList(pages, doc.numPages); if (!list.length) throw {th: `ไม่มีหน้าที่เลือกใน ${f.name} (มี ${doc.numPages} หน้า)`};
      left = list.length + 1;
      for (const n of list) {
        left--;
        stop(); const tag = `${files.length > 1 ? f.name + ' ' : ''}หน้า ${n}`; say(`กำลังอ่าน${tag} จาก ${doc.numPages} หน้า`);
        const pg = await doc.getPage(n), vp = pg.getViewport({scale: 1}), tc = await pg.getTextContent();
        const words = tc.items.filter(i => i.str?.trim()).map(i => { const t = pdfjsLib.Util.transform(vp.transform, i.transform), h = Math.hypot(t[2], t[3]) || 10; return {s: i.str, x0: t[4], x1: t[4] + i.width, y: t[5], h, c: 100}; });
        const thai = (words.map(w => w.s).join('').match(/[ก-ฮ]/g) || []).length;
        if (!forceOcr && thai >= 40 && !(await isScan(pg, vp))) { out.push({tag, words}); continue; }
        const v = pg.getViewport({scale: 2400 / Math.max(vp.width, vp.height)}), c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
        await pg.render({canvasContext: c.getContext('2d'), viewport: v}).promise; out.push({tag, ocr: true, words: await ocr(c, tag)}); c.width = 0;
      }
      doc.destroy();
    }
    return {...extract(out), read: out.length};
  } catch (e) {
    // หยุดเองหรือถึงเพดาน: ใช้ผลจากหน้าที่อ่านเสร็จแล้ว
    if (['cancelled', 'limit'].includes(e?.code) && out.length) return {...extract(out), read: out.length, partial: e.code};
    throw e;
  } finally { worker?.terminate(); }
}
if (typeof module !== 'undefined') module.exports = {extract, money, sk, matchLabel};
