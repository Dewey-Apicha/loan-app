// วิเคราะห์หลักสูตรการฝึกอบรม: หลักเกณฑ์และหน้าจอ (ไม่ใช้ AI) ค่า null = ยังไม่กรอก
// ที่มา "คู่มือ" = คู่มือปฏิบัติงานการให้กู้ยืมเงินกองทุนฯ พ.ศ. 2565 ส่วน "เกณฑ์เสนอ" เป็นสมมติฐานของเครื่องมือนี้ ไม่ใช่เกณฑ์ของกองทุน
const CTYPE = {up: ['ฝึกยกระดับฝีมือแรงงาน', 6], change: ['ฝึกเปลี่ยนสาขาอาชีพ', 18], prep: ['ฝึกเตรียมเข้าทำงาน', 30]};
const CLIM = {hpd: 8, hpdMax: 10, rep: 2, repMax: 4, head: 5000, headMax: 7500, headHours: 12, max: 1e6, pass: 70, cond: 50};
const CCOST = {teach: 'ค่าตอบแทนวิทยากร', mat: 'ค่าวัสดุ', room: 'ค่าเช่าสถานที่', food: 'ค่าที่พัก อาหาร และเครื่องดื่ม', other: 'ค่าใช้จ่ายอื่น ๆ'};
const CST = {good: 'ผ่าน', mid: 'ต้องชี้แจง', bad: 'ไม่ผ่าน', na: 'ข้อมูลไม่พอ'};
const newCourse = () => ({title: '', type: 'up', occ: '', pos: '', place: '', hours: null, days: null, batches: null, per: null, start: '', teach: null, mat: null, room: null, food: null, other: null, why: ''});
const newPlan = () => ({name: '', emp: null, amount: null, approve: '', repeat: '', note: '', demo: false, courses: [newCourse()]});

function courseSum(c) {
  const cost = Object.keys(CCOST).map(k => c[k]).filter(x => nn(x)), pos = x => nn(x) && x > 0;
  const seats = pos(c.per) && pos(c.batches) ? c.per * c.batches : null, total = cost.length ? cost.reduce((a, b) => a + b, 0) : null;
  return {seats, total, head: nn(seats, total) ? total / seats : null, hpd: pos(c.hours) && pos(c.days) ? c.hours / c.days : null};
}

function analyzeCourses(p) {
  const L = CLIM, X = p.courses.map(c => ({...c, ...courseSum(c)})), emp = p.emp > 0 ? p.emp : null, amt = p.amount > 0 ? p.amount : null, M = [];
  const title = i => X[i].title.trim() || `หลักสูตรที่ ${i + 1}`, half = {good: 1, mid: .5, bad: 0};
  const add = (cat, name, w, st, show, src, hard = false) => M.push({cat, name, w, st, show, src, hard: hard && st === 'bad', pts: st === 'na' ? null : w * half[st]});
  // ตรวจทีละหลักสูตร: f คืน [ผล, ข้อความ] หรือ null เมื่อข้อมูลไม่พอ
  const each = (cat, name, w, f, src, hard) => {
    const r = X.map((c, i) => f(c, i) || ['na', 'ข้อมูลไม่พอ']), has = s => r.some(x => x[0] === s), st = has('bad') ? 'bad' : has('na') ? 'na' : has('mid') ? 'mid' : 'good';
    const list = r.map((x, i) => x[0] === 'good' ? null : `${title(i)}: ${x[1]}`).filter(Boolean);
    add(cat, name, w, st, list.length ? list : [X.length > 1 ? `ผ่านทั้ง ${X.length} หลักสูตร` : r[0][1]], src, hard);
    if (st !== 'na') M[M.length - 1].pts = Math.round(w * r.reduce((a, x) => a + (half[x[0]] || 0), 0) / r.length * 10) / 10;
  };
  const N = 'จำนวนผู้เข้าอบรม', T = 'ระยะเวลาฝึก', C = 'ค่าใช้จ่าย', F = 'ความสอดคล้อง';
  const seats = X.every(c => nn(c.seats)) ? X.reduce((a, c) => a + c.seats, 0) : null, total = X.every(c => nn(c.total)) ? X.reduce((a, c) => a + c.total, 0) : null, rep = nn(seats, emp) ? seats / emp : null;

  each(F, 'สาขาอาชีพ', 8, c => c.occ === 'yes' ? ['good', 'อยู่ในสาขาที่ประกาศ'] : c.occ === 'no' ? ['bad', 'ไม่อยู่ในสาขาที่ประกาศ'] : null, 'ระเบียบฯ การให้กู้ยืมเงิน ข้อ 14 (1)', true);
  each(F, 'ตำแหน่งงานของผู้เข้าอบรม', 10, c => ({yes: ['good', 'ตรงกับตำแหน่ง'], why: ['mid', 'ไม่ตรงตำแหน่ง แต่ระบุเหตุผลแล้ว ให้ดูว่าเหตุผลรับฟังได้'], no: ['bad', 'ไม่ตรงตำแหน่งและไม่มีเหตุผล']})[c.pos], 'คู่มือ หน้า 60');
  add(F, 'หลักสูตรซ้ำกับการกู้ครั้งก่อน', 7, {first: 'good', fresh: 'good', some: 'mid', all: 'bad'}[p.repeat] || 'na', [{first: 'กู้ครั้งแรก', fresh: 'ใช้หลักสูตรใหม่ทั้งหมด', some: 'ซ้ำบางหลักสูตร ต้องมีเหตุผลความจำเป็น', all: 'ซ้ำเดิมทุกหลักสูตร'}[p.repeat] || 'ยังไม่ระบุ'], 'คู่มือ หน้า 59');

  each(N, 'ผู้เข้าอบรมแต่ละหลักสูตรเทียบลูกจ้าง', 9, c => !nn(c.seats, emp) ? null : c.seats > emp ? ['bad', `${baht(c.seats)} คน เกินลูกจ้าง ${baht(emp)} คน`] : ['good', `${baht(c.seats)} คน จากลูกจ้าง ${baht(emp)} คน`], 'คู่มือ หน้า 59', true);
  add(N, 'ผู้เข้าอบรมรวมต่อลูกจ้าง', 10, rep === null ? 'na' : rep <= L.rep ? 'good' : rep <= L.repMax ? 'mid' : 'bad', [rep === null ? 'ข้อมูลไม่พอ' : `${dec(rep, 1)} เท่า (${baht(seats)} คน นับซ้ำทุกหลักสูตร จากลูกจ้าง ${baht(emp)} คน)`], `เกณฑ์เสนอ ≤ ${L.rep} เท่า เกิน ${L.repMax} เท่าไม่ผ่าน · คู่มือ หน้า 60–61 ให้ตั้งข้อสังเกตเมื่อสูงหลายเท่า`);
  const all = nn(emp) && X.every(c => nn(c.seats)) ? X.every(c => c.seats >= emp) : null;
  add(N, 'การฝึกทุกคนในทุกหลักสูตร', 6, all === null ? 'na' : all ? 'mid' : 'good', [all === null ? 'ข้อมูลไม่พอ' : all ? 'ฝึกทุกคนทุกหลักสูตร ต้องระบุเหตุผลความจำเป็นและตำแหน่งงาน' : 'เลือกฝึกเฉพาะบางคนหรือบางหลักสูตร'], 'คู่มือ หน้า 59');

  each(T, 'ชั่วโมงขั้นต่ำตามประเภทการฝึก', 8, c => !(c.hours > 0) ? null : c.hours < CTYPE[c.type][1] ? ['bad', `${dec1(c.hours)} ชั่วโมง ต้องไม่น้อยกว่า ${CTYPE[c.type][1]} ชั่วโมง`] : ['good', `${dec1(c.hours)} ชั่วโมง (ขั้นต่ำ ${CTYPE[c.type][1]})`], 'แบบ กย.1 ข้อ 1: ยกระดับ 6 · เปลี่ยนสาขา 18 · เตรียมเข้าทำงาน 30 ชั่วโมง', true);
  each(T, 'ชั่วโมงอบรมต่อวัน', 8, c => c.hpd === null ? null : [c.hpd <= L.hpd ? 'good' : c.hpd <= L.hpdMax ? 'mid' : 'bad', `${dec1(c.hpd)} ชั่วโมงต่อวัน`], `เกณฑ์เสนอ ≤ ${L.hpd} ชั่วโมง เกิน ${L.hpdMax} ชั่วโมงไม่ผ่าน · คู่มือ หน้า 61 ให้ตรงกับความเป็นจริง`);
  each(T, 'วันเริ่มฝึก', 4, c => !c.start || !p.approve ? null : c.start < p.approve ? ['bad', 'เริ่มฝึกก่อนวันอนุมัติ'] : ['good', 'เริ่มฝึกหลังอนุมัติ'], 'คู่มือ หน้า 59', true);

  each(C, 'ค่าใช้จ่ายต่อคนต่อหลักสูตร', 12, c => { if (c.head === null || !(c.hours > 0)) return null; const k = Math.max(1, c.hours / L.headHours);
    return [c.head <= L.head * k ? 'good' : c.head <= L.headMax * k ? 'mid' : 'bad', `${baht(c.head)} บาทต่อคน (เกณฑ์ ${baht(L.head * k)})`]; }, `เกณฑ์เสนอ ≤ ${baht(L.head)} บาท เกิน ${baht(L.headMax)} บาทไม่ผ่าน หลักสูตรเกิน ${L.headHours} ชั่วโมงเพิ่มเกณฑ์ตามสัดส่วน · คู่มือ หน้า 61`);
  const gap = nn(total, amt) ? amt - total : null;
  add(C, 'ค่าใช้จ่ายรวมเทียบวงเงินที่ขอ', 10, gap === null ? 'na' : Math.abs(gap) < 1 ? 'good' : 'bad', [gap === null ? 'ข้อมูลไม่พอ' : Math.abs(gap) < 1 ? `ตรงกันที่ ${baht(total)} บาท` : `ค่าใช้จ่ายรวม ${baht(total)} บาท ${gap > 0 ? 'น้อยกว่า' : 'มากกว่า'}วงเงินที่ขอ ${baht(Math.abs(gap))} บาท`], 'คู่มือ หน้า 57');
  add(C, 'วงเงินที่ขอเทียบเพดาน', 2, amt === null ? 'na' : amt > L.max ? 'bad' : amt === L.max ? 'mid' : 'good', [amt === null ? 'ข้อมูลไม่พอ' : amt > L.max ? 'เกินเพดาน 1,000,000 บาท' : amt === L.max ? 'ขอเต็มเพดาน ต้องแสดงว่าคำนวณจากความจำเป็นจริง' : `${baht(amt)} บาท`], 'คู่มือ หน้า 38 และ 60', true);
  each(C, 'ค่าเช่าสถานที่เมื่อฝึกที่บริษัท', 3, c => c.total === null || !c.place ? null : c.place === 'own' && c.room > 0 ? ['mid', `มีค่าเช่า ${baht(c.room)} บาท ต้องระบุเหตุผล`] : ['good', 'ไม่มีค่าเช่าที่ต้องชี้แจง'], 'คู่มือ หน้า 57');
  each(C, 'รายละเอียดค่าใช้จ่ายอื่น ๆ', 3, c => c.total === null ? null : c.other > 0 && !c.why.trim() ? ['bad', `มี ${baht(c.other)} บาท แต่ไม่ระบุรายละเอียด`] : ['good', c.other > 0 ? 'ระบุแล้ว' : 'ไม่มีค่าใช้จ่ายอื่น'], 'คู่มือ หน้า 57');

  const have = M.filter(m => m.pts !== null), wh = have.reduce((a, m) => a + m.w, 0), cov = M.reduce((a, m) => a + (m.pts === null ? 0 : m.w), 0);
  const score = cov >= L.pass ? Math.round(have.reduce((a, m) => a + m.pts, 0) / wh * 1000) / 10 : null, hard = M.filter(m => m.hard), bad = M.filter(m => m.st === 'bad'), mid = M.filter(m => m.st === 'mid');
  const cats = [N, T, C, F].map(name => { const h = have.filter(m => m.cat === name), w = h.reduce((a, m) => a + m.w, 0); return {name, pct: w ? Math.round(h.reduce((a, m) => a + m.pts, 0) / w * 100) : null}; });
  const names = a => a.map(m => m.name).join(' · ');
  const verdict = hard.length ? ['fail', 'หลักสูตรยังไม่เหมาะสม ควรแก้ไขก่อน', 'ไม่ผ่าน: ' + names(hard)]
    : score === null ? ['na', 'ข้อมูลยังไม่พอสรุป', `กรอกแล้ว ${cov}% ของน้ำหนักคะแนน`]
    : score < L.cond ? ['fail', 'หลักสูตรยังไม่เหมาะสม ควรแก้ไขก่อน', `คะแนนต่ำกว่า ${L.cond}`]
    : bad.length || score < L.pass ? ['mid', 'เหมาะสมแบบมีเงื่อนไข', bad.length ? 'ต้องแก้ไข: ' + names(bad) : `คะแนนต่ำกว่า ${L.pass}`]
    : cov < 100 ? ['mid', 'เหมาะสมแบบมีเงื่อนไข', 'ยังกรอกข้อมูลไม่ครบ: ' + names(M.filter(m => m.st === 'na'))]
    : mid.length ? ['mid', 'เหมาะสมแบบมีเงื่อนไข', 'ต้องชี้แจง: ' + names(mid)] : ['good', 'หลักสูตรเหมาะสม', 'ผ่านทุกข้อที่ตรวจ'];
  return {M, X, cats, score, cov, verdict, seats, total, rep, head: nn(seats, total) ? total / seats : null};
}
const dec1 = x => String(Math.round(x * 10) / 10);

// ---------- หน้าจอ ----------
function courseStart(fresh) {
  const KEY = 'fund-course-v1', BACK = KEY + '-last', $ = i => document.getElementById('c-' + i), esc = x => String(x ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const num = t => { const x = String(t).replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d)).replace(/[,\s฿]/g, ''), n = Number(x); return x && Number.isFinite(n) && n >= 0 ? n : null; };
  const show = n => nn(n) ? n.toLocaleString('en-US', {maximumFractionDigits: 2}) : '', thDate = d => d ? new Date(d + 'T00:00').toLocaleDateString('th-TH', {dateStyle: 'medium'}) : '–';
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };
  const tidy = s => ({...newPlan(), ...s, courses: (s?.courses?.length ? s.courses : [newCourse()]).map(c => ({...newCourse(), ...c, type: CTYPE[c.type] ? c.type : 'up'}))});
  const core = s => JSON.stringify({...tidy(s), demo: 0, saved: 0}), typed = s => !!s && core(s) !== core(newPlan()) && !s.demo;
  const c1 = (title, x) => ({...newCourse(), title, occ: 'yes', pos: 'yes', place: 'own', ...x});
  const sample = () => ({...newPlan(), name: 'บริษัท ตัวอย่างชิ้นส่วนโลหะ จำกัด', emp: 60, amount: 232000, approve: '2027-02-01', repeat: 'first', demo: true, courses: [
    c1('การเชื่อมชิ้นงานโลหะอย่างปลอดภัย', {hours: 12, days: 2, batches: 2, per: 20, start: '2027-02-15', teach: 48000, mat: 40000, room: 0, food: 24000, other: 0}),
    c1('การใช้เครื่องกลึง CNC เบื้องต้น', {type: 'change', hours: 18, days: 3, batches: 1, per: 15, start: '2027-03-08', teach: 36000, mat: 30000, room: 0, food: 14000, other: 0}),
    c1('การตรวจสอบคุณภาพชิ้นงาน', {hours: 6, days: 1, batches: 1, per: 25, start: '2027-03-22', teach: 12000, mat: 10000, room: 8000, food: 10000, other: 0})]});
  let P = newPlan(), R, prev = null;

  const field = (id, path, label, kind, v) => typeof kind === 'object'
    ? `<label>${label}<select id="c-${id}" data-c="${path}">${Object.entries(kind).map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`
    : `<label>${label}<input id="c-${id}" data-c="${path}" ${kind === 'n' ? 'class="n" inputmode="decimal" data-num' : kind === 'd' ? 'type="date"' : ''} value="${esc(kind === 'n' ? show(v) : v)}"></label>`;
  const TOP = [['name', 'ชื่อผู้กู้', 't'], ['emp', 'ลูกจ้างทั้งหมด (คน)', 'n'], ['amount', 'วงเงินที่ขอกู้ (บาท)', 'n'], ['approve', 'วันที่คาดว่าจะอนุมัติหรือทำสัญญา', 'd'], ['repeat', 'ประวัติการกู้และหลักสูตร', {'': 'ยังไม่ระบุ', first: 'กู้ครั้งแรก', fresh: 'เคยกู้ ครั้งนี้หลักสูตรใหม่ทั้งหมด', some: 'เคยกู้ ซ้ำบางหลักสูตร', all: 'เคยกู้ ซ้ำทุกหลักสูตร'}]];
  const ONE = [['title', 'ชื่อหลักสูตร', 't'], ['type', 'ประเภทการฝึก', Object.fromEntries(Object.entries(CTYPE).map(([k, v]) => [k, v[0]]))], ['occ', 'สาขาอาชีพ', {'': 'ยังไม่ตรวจ', yes: 'อยู่ในสาขาที่ประกาศส่งเสริม', no: 'ไม่อยู่ในสาขาที่ประกาศ'}], ['pos', 'ตำแหน่งงานของผู้เข้าอบรม', {'': 'ยังไม่ตรวจ', yes: 'ตรงกับหลักสูตร', why: 'ไม่ตรง แต่มีเหตุผล', no: 'ไม่ตรง และไม่มีเหตุผล'}],
    ['place', 'สถานที่ฝึก', {'': 'ยังไม่ระบุ', own: 'ที่บริษัท', out: 'ภายนอกบริษัท'}], ['hours', 'ชั่วโมงอบรมต่อรุ่น', 'n'], ['days', 'จำนวนวันต่อรุ่น', 'n'], ['batches', 'จำนวนรุ่น', 'n'], ['per', 'ผู้เข้าอบรมต่อรุ่น (คน)', 'n'], ['start', 'วันเริ่มฝึกรุ่นแรก', 'd']];
  const COST = [...Object.entries(CCOST).map(([k, l]) => [k, l, 'n']), ['why', 'รายละเอียดค่าใช้จ่ายอื่น ๆ', 't']];
  const label = (c, i) => `หลักสูตรที่ ${i + 1}${c.title.trim() ? ': ' + esc(c.title.trim()) : ''}`;

  function form() {
    $('top').innerHTML = TOP.map(([k, l, t]) => field(k, k, l, t, P[k])).join('');
    $('list').innerHTML = P.courses.map((c, i) => `<fieldset class="course"><legend id="c-l-${i}">${label(c, i)}</legend><div class="g">${ONE.map(([k, l, t]) => field(`${k}-${i}`, `${i}.${k}`, l, t, c[k])).join('')}</div>
      <h4>ค่าใช้จ่ายรวมทุกรุ่น (บาท)</h4><div class="g">${COST.map(([k, l, t]) => field(`${k}-${i}`, `${i}.${k}`, l, t, c[k])).join('')}</div>
      <p class="sum" id="c-s-${i}"></p><div class="btns"><button data-copy="${i}">ทำสำเนาหลักสูตรนี้</button>${P.courses.length > 1 ? `<button data-del="${i}">ลบหลักสูตรนี้</button>` : ''}</div></fieldset>`).join('');
    $('note').value = P.note; $('demo').hidden = !P.demo;
  }
  function render() {
    R = analyzeCourses(P); const [, vt, vw] = R.verdict;
    $('score').textContent = R.score ?? '–'; $('vt').textContent = vt; $('vw').textContent = vw; $('cov').textContent = `คำนวณจากข้อมูล ${R.cov}% ของน้ำหนักคะแนน · ผู้ตัดสินใจคือคณะอนุกรรมการ`;
    $('cats').innerHTML = R.cats.map(c => `<div class="row"><span>${c.name}</span><b>${c.pct === null ? 'ไม่มีข้อมูล' : c.pct + '%'}</b><div class="bar"><i style="width:${c.pct ?? 0}%"></i></div></div>`).join('');
    $('facts').innerHTML = [['หลักสูตร', R.X.length], ['ผู้เข้าอบรมรวม', R.seats === null ? '–' : baht(R.seats) + ' คน'], ['ค่าใช้จ่ายรวม', R.total === null ? '–' : baht(R.total) + ' บาท'], ['เฉลี่ยต่อคน', R.head === null ? '–' : baht(R.head) + ' บาท']].map(([a, b]) => `<div><span class="sm mut">${a}</span><b>${b}</b></div>`).join('');
    $('mt').innerHTML = R.M.map(m => `<tr><td>${m.name}<br><small class="mut">${esc(m.src)}</small></td><td>${m.show.map(esc).join('<br>')}</td><td class="st ${m.st}">${CST[m.st]}</td><td class="r">${m.pts === null ? '–' : m.pts}/${m.w}</td></tr>`).join('');
    R.X.forEach((c, i) => { $('l-' + i).innerHTML = label(c, i); $('s-' + i).textContent = `ผู้เข้าอบรม ${c.seats === null ? '–' : baht(c.seats)} คน · ค่าใช้จ่าย ${baht(c.total)} บาท · เฉลี่ย ${baht(c.head)} บาทต่อคน · ${c.hpd === null ? '–' : dec1(c.hpd)} ชั่วโมงต่อวัน`; });
    $('mout').textContent = memo(); const f = finance(); $('pull').hidden = !f || (P.name === f.name && P.amount === f.amount);
  }
  const memo = () => [`บันทึกวิเคราะห์หลักสูตรการฝึกอบรม${P.demo ? ' (ข้อมูลสมมติ)' : ''}`, `วันที่ ${new Date().toLocaleDateString('th-TH', {dateStyle: 'long'})}`, '',
    `ผู้กู้: ${P.name || '–'}`, `ลูกจ้างทั้งหมด: ${nn(P.emp) ? baht(P.emp) : '–'} คน · วงเงินที่ขอ: ${baht(P.amount)} บาท`, '',
    `1. ข้อสรุปเบื้องต้น: ${R.verdict[1]}`, `คะแนน ${R.score ?? '–'}/100 (ข้อมูล ${R.cov}%) · ${R.verdict[2]}`, '',
    '2. หลักสูตรที่ยื่นขอ', ...R.X.map((c, i) => `${i + 1}) ${c.title.trim() || '–'} · ${CTYPE[c.type][0]} · ${nn(c.hours) ? dec1(c.hours) : '–'} ชั่วโมง · ${c.batches ?? '–'} รุ่น รุ่นละ ${c.per ?? '–'} คน · เริ่ม ${thDate(c.start)} · ${baht(c.total)} บาท (${baht(c.head)} บาทต่อคน)`), `รวม ${R.seats === null ? '–' : baht(R.seats)} คน ค่าใช้จ่าย ${baht(R.total)} บาท`, '',
    '3. ผลการตรวจ', ...R.M.map(m => `- ${m.name} (${CST[m.st]}): ${m.show.join(' / ')}`), '',
    '4. ความเห็นเจ้าหน้าที่', P.note || '................................................', '',
    'หมายเหตุ: ข้อที่อ้างอิงคู่มือมาจากคู่มือปฏิบัติงานการให้กู้ยืมเงินกองทุนพัฒนาฝีมือแรงงาน พ.ศ. 2565 ส่วนตัวเลขเกณฑ์ชั่วโมงต่อวัน จำนวนเท่าของลูกจ้าง และค่าใช้จ่ายต่อคน เป็นเกณฑ์ที่เครื่องมือนี้เสนอ ผลนี้ใช้ประกอบการพิจารณาเท่านั้น'].join('\n');
  const finance = () => { const f = get('fund-loan-v1'); return f && !f.demo && (f.name || f.amount) ? {name: f.name || '', amount: f.amount ?? null} : null; };
  const keep = () => put(KEY, {...P, saved: Date.now()}), load = s => { P = tidy(s); form(); render(); };
  const swap = s => { prev = P; load(s); keep(); $('undo').hidden = false; };
  const back = () => { const b = get(BACK); $('back').hidden = !typed(b); if (typed(b)) { $('backt').textContent = `มีข้อมูลหลักสูตรที่กรอกค้างไว้: ${b.name || 'ยังไม่ระบุชื่อผู้กู้'} (${b.courses?.length || 0} หลักสูตร)`; $('drop').textContent = 'ลบข้อมูลนี้ถาวร'; delete $('drop').dataset.sure; } };

  const root = document.getElementById('course');
  root.addEventListener('input', e => {
    const path = e.target.dataset?.c; if (e.target.id === 'c-note') P.note = e.target.value; else if (!path) return;
    else { const a = path.split('.'), k = a.pop(), o = a.length ? P.courses[a[0]] : P; o[k] = 'num' in e.target.dataset ? num(e.target.value) : e.target.value; }
    render(); keep();
  });
  root.addEventListener('change', e => { if (!('num' in (e.target.dataset || {}))) return; const v = num(e.target.value), wrong = v === null && e.target.value.trim(); e.target.setCustomValidity(wrong ? 'กรอกเป็นตัวเลขตั้งแต่ 0 ขึ้นไป' : ''); if (wrong) e.target.reportValidity(); else e.target.value = show(v); });
  root.addEventListener('click', e => { const d = e.target.dataset || {}; if (!('copy' in d) && !('del' in d)) return;
    const old = JSON.parse(JSON.stringify(P)); if ('copy' in d) P.courses.splice(+d.copy + 1, 0, {...P.courses[d.copy]}); else { P.courses.splice(+d.del, 1); prev = old; $('undo').hidden = false; }
    form(); render(); keep(); const i = 'copy' in d ? +d.copy + 1 : Math.min(+d.del, P.courses.length - 1); $('title-' + i).focus(); });
  $('add').onclick = () => { P.courses.push(newCourse()); form(); render(); keep(); $('title-' + (P.courses.length - 1)).focus(); };
  $('new').onclick = () => swap(newPlan()); $('sample').onclick = () => swap(sample());
  $('undo').onclick = () => { if (prev) { const p = prev; prev = null; load(p); keep(); } $('undo').hidden = true; };
  $('pull').onclick = () => { const f = finance(); if (!f) return; if (P.demo) { swap({...newPlan(), ...f}); return; } Object.assign(P, {name: f.name || P.name, amount: f.amount ?? P.amount}); form(); render(); keep(); };
  $('restore').onclick = () => { const b = get(BACK), had = typed(P); if (b) { swap(b); if (!had) { prev = null; $('undo').hidden = true; } put(BACK); } back(); };
  $('drop').onclick = () => { if (!$('drop').dataset.sure) { $('drop').dataset.sure = 1; $('drop').textContent = 'กดอีกครั้งเพื่อลบ เรียกคืนไม่ได้'; return; } put(BACK); back(); };
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText(memo()); $('mmsg').textContent = 'คัดลอกแล้ว'; } catch { getSelection().selectAllChildren($('mout')); $('mmsg').textContent = 'เลือกข้อความไว้แล้ว กด Cmd+C หรือ Ctrl+C'; } };
  $('save').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + memo()], {type: 'text/plain'})); a.download = 'course-memo.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
  document.addEventListener('viewchange', () => render());

  const s = get(KEY);
  if (fresh) { if (typed(s)) put(BACK, s); put(KEY); load(newPlan()); } else load(s || newPlan());
  back();
}
