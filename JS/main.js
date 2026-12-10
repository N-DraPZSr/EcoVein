/* EcoVein - interaksi situs publik: menu, tombol login, form donasi & relawan, transparansi */
document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('header nav'), list = nav && nav.querySelector('ul'), btn = nav && nav.querySelector('button');
  const u = EV.user();
  if (list) {
    const li = document.createElement('li'); li.className = 'nav-item d-flex gap-2 align-items-center';
    li.innerHTML = u
      ? `<a class="btn btn-sm btn-outline-success" href="${u.role === 'admin' ? '../Admin/index.html' : 'dashboard.html'}">${EV.esc(u.nama.split(' ')[0])}</a><a class="btn btn-sm btn-success" href="#" id="logout">Keluar</a>`
      : `<a class="btn btn-sm btn-outline-success" href="login.html">Login</a><a class="btn btn-sm btn-success" href="register.html">Daftar</a>`;
    list.append(li);
    const lo = li.querySelector('#logout'); if (lo) lo.addEventListener('click', e => { e.preventDefault(); EV.logout(); });
  }
  const gate = (sec, html) => {
    const p = sec.querySelector('p'); if (!p) return;
    if (!u) { p.innerHTML = 'Silakan <a href="login.html">login</a> atau <a href="register.html">daftar</a> terlebih dahulu untuk mengisi formulir ini.'; return; }
    p.outerHTML = html;
  };
  const msg = '<p class="msg alert alert-success" hidden role="status"></p>';
  const donasi = document.getElementById('donasi');
  if (donasi) {
    gate(donasi, `<form id="form-donasi" class="d-grid gap-3"><label class="form-label">Program<select class="form-select mt-1" name="program"><option>Rehabilitasi Hutan</option><option>Pengelolaan Sampah</option><option>Pendidikan Lingkungan</option></select></label>
      <label class="form-label">Nominal (Rp)<input class="form-control mt-1" type="number" name="jumlah" min="10000" step="1000" required placeholder="50000"></label>
      <label class="form-label">Pesan (opsional)<textarea class="form-control mt-1" name="pesan" rows="3"></textarea></label>
      <button class="btn btn-success" type="submit">Kirim Donasi</button>${msg}</form>`);
    const f = document.getElementById('form-donasi');
    if (f) f.addEventListener('submit', e => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f)), db = EV.db();
      db.donasi.push({ id: EV.nextId(db.donasi), userId: u.id, nama: u.nama, email: u.email, program: d.program, jumlah: +d.jumlah, pesan: d.pesan, tanggal: new Date().toISOString().slice(0, 10) });
      EV.save(db); f.reset(); const m = f.querySelector('.msg'); m.hidden = false; m.textContent = 'Terima kasih! Donasi Anda tercatat.';
    });
  }
  const daftar = document.getElementById('pendaftaran');
  if (daftar) {
    gate(daftar, `<form id="form-relawan" class="d-grid gap-3"><label class="form-label">Program<select class="form-select mt-1" name="program"><option>Koalisi Pemuda Hijau Indonesia</option><option>Unicef for every child</option><option>GreenPeace Indonesia</option></select></label>
      <label class="form-label">Kota domisili<input class="form-control mt-1" name="kota" required></label>
      <label class="form-label">Alasan bergabung<textarea class="form-control mt-1" name="alasan" rows="3" required></textarea></label>
      <button class="btn btn-success" type="submit">Daftar Relawan</button>${msg}</form>`);
    const f = document.getElementById('form-relawan');
    if (f) f.addEventListener('submit', e => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f)), db = EV.db();
      db.relawan.push({ id: EV.nextId(db.relawan), userId: u.id, nama: u.nama, email: u.email, ...d, status: 'Menunggu', tanggal: new Date().toISOString().slice(0, 10) });
      EV.save(db); f.reset(); const m = f.querySelector('.msg'); m.hidden = false; m.textContent = 'Pendaftaran terkirim. Admin akan mengonfirmasi.';
    });
  }
  // Transparansi: data dari database yang sama dengan panel admin
  const sum = document.getElementById('ringkasan-donasi'), tb = document.querySelector('#detail-penggunaan-dana tbody');
  if (sum && tb) {
    const db = EV.db(), vals = sum.querySelectorAll('dd');
    vals[0].textContent = EV.rupiah(db.donasi.reduce((s, x) => s + x.jumlah, 0) + 260000000);
    vals[1].textContent = new Set(db.donasi.map(x => x.email)).size + 260;
    tb.innerHTML = db.laporan.slice().sort((a, b) => b.tanggal.localeCompare(a.tanggal)).map(r =>
      `<tr><td><time datetime="${r.tanggal}">${new Date(r.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</time></td><td>${EV.esc(r.program)}</td><td>${EV.rupiah(r.jumlah)}</td><td>${EV.esc(r.status)}</td></tr>`).join('');
  }
});
