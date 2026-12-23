// หน้าเข้าสู่ระบบ: เก็บเฉพาะค่าแฮช ไม่มีรหัสผ่านในไฟล์นี้
// ข้อจำกัด: เว็บนี้เป็นไฟล์สาธารณะ หน้านี้กันผู้ใช้ทั่วไปได้ แต่ไม่ใช่ระบบความปลอดภัยฝั่งเซิร์ฟเวอร์
const AUTH = {salt: 'c9ca9e61cf9bca7ba4b5fb9f711cc5a3', hash: 'd9fea9a359d1c16bd6f5192649f65f82eeaebb798a5bd462f12ca083d8a9d0bd', rounds: 600000, key: 'fund-login'};
const loginOk = async (user, pass) => {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(user.trim().toLowerCase() + ':' + pass), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(AUTH.salt.match(/../g), x => parseInt(x, 16));
  const b = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: AUTH.rounds}, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') === AUTH.hash;
};
// เรียก fn(fresh) เมื่อเข้าสู่ระบบแล้ว (fresh = เพิ่งใส่รหัส ไม่ใช่รีเฟรชหน้า) ข้อมูลผู้กู้ที่ค้างในเครื่องจะไม่ถูกแสดงก่อนหน้านั้น
function whenLoggedIn(fn) {
  const $ = i => document.getElementById(i), saved = () => { try { return sessionStorage.getItem(AUTH.key) === AUTH.hash.slice(0, 16); } catch { return false; } };
  const open = fresh => { document.documentElement.classList.remove('locked'); fn(fresh); };
  $('logout').onclick = () => { try { sessionStorage.removeItem(AUTH.key); } catch {} location.href = location.pathname; };
  $('showpw').onchange = e => $('pw').type = e.target.checked ? 'text' : 'password';
  if (saved()) return open(false);
  $('user').focus();
  $('login').onsubmit = async e => {
    e.preventDefault(); const msg = $('lmsg'), btn = $('enter'); btn.disabled = true; msg.className = ''; msg.textContent = 'กำลังตรวจสอบ';
    try {
      if (await loginOk($('user').value, $('pw').value)) { try { sessionStorage.setItem(AUTH.key, AUTH.hash.slice(0, 16)); } catch {} $('login').reset(); $('pw').type = 'password'; msg.textContent = ''; open(true); scrollTo(0, 0); }
      else { msg.className = 'bad'; msg.textContent = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'; $('pw').select(); }
    } catch { msg.className = 'bad'; msg.textContent = 'เบราว์เซอร์นี้ตรวจรหัสผ่านไม่ได้ กรุณาใช้เบราว์เซอร์รุ่นใหม่'; }
    btn.disabled = false;
  };
}
