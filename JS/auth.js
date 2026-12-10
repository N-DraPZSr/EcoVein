/* EcoVein - autentikasi & penyimpanan data (localStorage, simulasi tanpa backend) */
const EV = (() => {
  const KEY = 'ecovein_db', SES = 'ecovein_session', ADMIN_REGISTRATION_CODE = 'Aku Cinta Admin';
  const seed = () => ({
    users: [{ id: 1, nama: 'Admin EcoVein', email: 'admin@ecovein.id', hp: '', pass: 'admin123', role: 'admin' }],
    donasi: [], relawan: [],
    laporan: [
      ['2023-01-12', 'Rehabilitasi Hutan', 25000000], ['2023-05-11', 'Pengelolaan Sampah', 15000000],
      ['2023-05-25', 'Pendidikan Lingkungan', 10000000], ['2023-06-01', 'Rehabilitasi Hutan', 20000000],
    ].map((r, i) => ({ id: i + 1, tanggal: r[0], program: r[1], jumlah: r[2], status: 'Selesai' })),
    konten: [
      { id: 1, judul: 'Tips Zero Waste di Rumah', kategori: 'Zero Waste', status: 'Publikasi', tanggal: '2026-01-10' },
      { id: 2, judul: 'Memilah Sampah Organik dan Anorganik', kategori: 'Waste Management', status: 'Publikasi', tanggal: '2026-01-15' },
    ],
  });
  const db = () => JSON.parse(localStorage.getItem(KEY) || 'null') || (save(seed()), seed());
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const nextId = a => a.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const user = () => { const id = +localStorage.getItem(SES); return id ? db().users.find(u => u.id === id) : null; };
  const root = () => document.body.dataset.root || '';
  const rupiah = n => 'Rp ' + Number(n).toLocaleString('id-ID');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function register({ nama, email, hp, pass, pass2 }, role = 'user') {
    const d = db();
    if (pass.length < 6) return 'Kata sandi minimal 6 karakter.';
    if (pass !== pass2) return 'Konfirmasi kata sandi tidak sama.';
    if (d.users.some(u => u.email.toLowerCase() === email.toLowerCase())) return 'Email sudah terdaftar.';
    d.users.push({ id: nextId(d.users), nama, email, hp, pass, role }); save(d);
  }
  function login(email, pass, role) {
    const u = db().users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.pass === pass);
    if (!u) return 'Email atau kata sandi salah.';
    if (role === 'admin' && u.role !== 'admin') return 'Akun ini bukan admin.';
    localStorage.setItem(SES, u.id); return u;
  }
  const logout = () => {
    localStorage.removeItem(SES);
    location.href = document.body.dataset.page?.startsWith('admin')
      ? root() + 'Admin/login.html'
      : root() + 'Main/login.html';
  };
  // Lindungi halaman: redirect ke login jika belum masuk (F-11)
  function guard(role) {
    const u = user();
    if (!u || (role === 'admin' && u.role !== 'admin')) location.replace(root() + (role === 'admin' ? 'Admin/login.html' : 'Main/login.html'));
    return u;
  }
  function bindForm(id, fn) {
    const f = document.getElementById(id); if (!f) return;
    f.addEventListener('submit', e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(f));
      const out = fn(data), box = f.querySelector('.msg, [role="alert"]');
      if (typeof out === 'string') { box.textContent = out; box.className = 'msg alert alert-danger'; box.hidden = false; return; }
      location.href = out.redirect;
    });
  }
  document.addEventListener('DOMContentLoaded', () => {
    bindForm('form-login', d => { const r = login(d.email, d.pass, 'user'); return typeof r === 'string' ? r : { redirect: r.role === 'admin' ? root() + 'Admin/index.html' : 'dashboard.html' }; });
    bindForm('form-admin-login', d => { const r = login(d.email, d.pass, 'admin'); return typeof r === 'string' ? r : { redirect: 'index.html' }; });
    bindForm('form-register', d => register(d) || { redirect: 'login.html?baru=1' });
    bindForm('form-admin-register', d => {
      if (d.kode.trim() !== ADMIN_REGISTRATION_CODE) return 'Kode pendaftaran admin tidak valid.';
      return register(d, 'admin') || { redirect: 'login.html?baru=1' };
    });
    const t = document.getElementById('toggle-pass');
    if (t) t.addEventListener('click', () => { const p = document.getElementById('pass'); p.type = p.type === 'password' ? 'text' : 'password'; });
    if (/baru=1/.test(location.search)) {
      const form = document.getElementById('form-login') || document.getElementById('form-admin-login');
      const m = form && form.querySelector('.msg');
      if (m) {
        m.className = 'msg alert alert-success';
        m.textContent = 'Akun berhasil dibuat. Silakan masuk.';
        m.hidden = false;
      }
    }
  });
  return { db, save, nextId, user, login, logout, guard, rupiah, esc, root };
})();
