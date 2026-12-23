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
function pageType(lines) {
  for (const l of lines.slice(0, 12)) { const s = sk(l.text);
    if (/^รายงานของผสอบบญช|รายงานผสอบบญช/.test(s)) return 'aud'; if (/^หมายเหตประกอบงบ/.test(s) && !/เปนสวนหนง/.test(s)) return 'note';
    if (/^งบแสดงการเปลยนแปลง/.test(s)) return 'eqc'; if (/^งบกระแสเงนสด/.test(s)) return 'cf'; if (/^งบ(แสดงฐานะการเงน|ดล)/.test(s)) return 'bs'; if (/^งบกาไรขาดทน/.test(s)) return 'is'; }
  return null;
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
    let pend = '';
    for (const l of lines) {
      const ys = l.t.flatMap(t => { const m = thDigits(t.s).match(/^(?:พ\.?ศ\.?)?\s*(2[05]\d\d)$/); return m ? [{y: +m[1] < 2400 ? +m[1] + 543 : +m[1], x: t.x1, mid: (t.x0 + t.x1) / 2}] : []; });
      if (ys.length >= 2 && new Set(ys.map(y => y.y)).size === 2) { cols = ys.slice(-2); cols.gap = Math.abs(cols[1].mid - cols[0].mid); cols.all = ys; pend = ''; continue; } // มีงบรวมด้วย -> ใช้คู่ขวาซึ่งเป็นงบเฉพาะกิจการ
      if (!cols) continue;
      const firstX = Math.min(...cols.all.map(c => c.mid)) - cols.gap * .5;
      const nums = l.t.filter(t => (t.x0 + t.x1) / 2 > firstX && money(t.s) !== undefined), label = l.t.filter(t => (t.x0 + t.x1) / 2 <= firstX && money(t.s) === undefined).map(t => t.s).join('');
      if (!nums.length) { pend = label; continue; }
      let m = matchLabel(type, label); if (!m && pend) m = matchLabel(type, pend + label); const full = sk(pend + label), own = sk(label); pend = ''; if (!m) continue;
      for (const c of cols) {
        const t = nums.map(t => [Math.min(Math.abs(t.x1 - c.x), Math.abs((t.x0 + t.x1) / 2 - c.mid)), t]).filter(a => a[0] < cols.gap * .5).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!t) continue;
        let v = money(t.s) * unit; const lossOnly = /ขาดทน|ใชไป/.test(own) && !/กาไร|ไดมา/.test(own);
        if (lossOnly && v > 0) v = -v; if (['cogs', 'int', 'dep'].includes(m.k)) v = Math.abs(v); if (m.k === 'tax') v = /^รายไดภาษ/.test(own) ? -Math.abs(v) : Math.abs(v);
        out.rows.push({k: m.k, y: c.y, v, src: p.tag, type, label: own || full, low: (p.ocr && t.c < 80) || m.sim < .92 || type === 'note'});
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

const MAX_OCR = 200; // จำนวนหน้าสแกนสูงสุดต่อครั้ง
async function readFiles(files, {pages, forceOcr, signal, say}) {
  const out = []; let worker = null, ocrCount = 0, ocrMs = 0, left = 0; const stop = () => { if (signal.aborted) throw {code: 'cancelled'}; };
  const abort = new Promise((_, no) => signal.addEventListener('abort', () => no({code: 'cancelled'}), {once: true})); abort.catch(() => {});
  const ocr = async (img, tag) => {
    if (ocrCount >= MAX_OCR) throw {code: 'limit'}; ocrCount++;
    if (!worker) { say('กำลังโหลดตัวอ่านอักษรไทย ครั้งแรกอาจใช้เวลาสักครู่'); if (!window.Tesseract) await addScript(OCRJS + 'tesseract.min.js');
      try { worker = await Promise.race([Tesseract.createWorker(['tha', 'eng'], 1, {workerPath: OCRJS + 'worker.min.js'}), abort]); await worker.setParameters({tessedit_pageseg_mode: '6', preserve_interword_spaces: '1'}); } catch (e) { throw e?.code ? e : {th: 'โหลดตัวอ่านอักษรไทยไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'}; } }
    const eta = ocrCount > 3 && left > 1 ? Math.ceil(ocrMs / (ocrCount - 1) * left / 6e4) : 0, t0 = Date.now();
    say(`กำลังอ่านภาพ ${tag}${left > 1 ? ` เหลือ ${left} หน้า` : ''}${eta ? ` ประมาณ ${eta} นาที` : ''}`); const {data} = await Promise.race([worker.recognize(img), abort]); ocrMs += Date.now() - t0;
    return data.words.map(w => ({s: w.text, x0: w.bbox.x0, x1: w.bbox.x1, y: (w.bbox.y0 + w.bbox.y1) / 2, h: Math.max(8, w.bbox.y1 - w.bbox.y0), c: w.confidence}));
  };
  try {
    for (const f of files) {
      stop(); if (f.type.startsWith('image/')) { out.push({tag: f.name, ocr: true, words: await ocr(f, f.name)}); continue; }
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
        if (!forceOcr && thai >= 40) { out.push({tag, words}); continue; }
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
