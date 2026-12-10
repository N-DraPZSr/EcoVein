/* EcoVein - dashboard pengguna & panel admin (dirender berdasarkan body[data-page]) */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page, el = document.getElementById('view');
  if (!page || !el) return;
  const admin = page.startsWith('admin');
  const u = EV.guard(admin ? 'admin' : 'user'); if (!u) return;
  const nm = document.getElementById('nama'); if (nm) nm.textContent = u.nama;
  document.getElementById('logout').addEventListener('click', e => { e.preventDefault(); EV.logout(); });
  const stat = (l, v) => `<div class="col-6 col-lg-3"><div class="card card-body border-0 bg-success-subtle"><span>${l}</span><b class="fs-4 text-success">${v}</b></div></div>`;
  const table = (heads, rows) => `<div class="table-responsive"><table class="table table-striped align-middle bg-white"><thead class="table-success"><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${heads.length}">Belum ada data.</td></tr>`}</tbody></table></div>`;
  const badge = s => `<span class="badge text-bg-${s === 'Menunggu' ? 'warning' : s === 'Ditolak' ? 'danger' : 'success'}">${EV.esc(s)}</span>`;
  const toolbar = (extra = '') => `<div class="d-flex gap-2 flex-wrap mb-3"><input class="form-control w-auto flex-grow-1" id="q" type="search" placeholder="Cari..." aria-label="Cari">${extra}</div>`;
  const filt = (rows, q, keys) => rows.filter(r => !q || keys.some(k => String(r[k]).toLowerCase().includes(q.toLowerCase())));
  const act = (a, id, t, c = '') => `<button class="btn btn-sm ${c || 'btn-success'}" data-a="${a}" data-id="${id}">${t}</button> `;
  let db = EV.db();
  const refresh = () => { db = EV.db(); render(); };
  const mutate = fn => { fn(db); EV.save(db); refresh(); };
  const months = n => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (n - 1 - i)); return d; });

  function render() {
    if (page === 'user') {
      const mine = db.donasi.filter(d => d.userId === u.id), rel = db.relawan.filter(r => r.userId === u.id);
      el.innerHTML = `<div class="row g-3 mb-4">${stat('Total Donasi', EV.rupiah(mine.reduce((s, x) => s + x.jumlah, 0)))}${stat('Kegiatan Relawan', rel.length)}${stat('Artikel Dibaca', 0)}</div>
        <div class="card card-body mb-4"><h2>Aktivitas Terbaru</h2>${table(['Tanggal', 'Aktivitas', 'Detail'], [...mine.map(d => `<tr><td>${d.tanggal}</td><td>Donasi</td><td>${EV.esc(d.program)} - ${EV.rupiah(d.jumlah)}</td></tr>`), ...rel.map(r => `<tr><td>${r.tanggal}</td><td>Relawan</td><td>${EV.esc(r.program)} ${badge(r.status)}</td></tr>`)].join(''))}</div>`;
    } else if (page === 'user-donasi') {
      const mine = db.donasi.filter(d => d.userId === u.id).slice().sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      const total = mine.reduce((sum, d) => sum + d.jumlah, 0);
      const programs = new Set(mine.map(d => d.program)).size;
      const rows = mine.map(d => `<tr><td>${EV.esc(d.tanggal)}</td><td>${EV.esc(d.program)}</td><td>${EV.rupiah(d.jumlah)}</td><td>${EV.esc(d.pesan || 'Tidak ada catatan')}</td><td><span class="badge text-bg-success">Tersimpan lokal</span></td></tr>`).join('');
      el.innerHTML = `<div class="row g-3 mb-4">${stat('Total Donasi', EV.rupiah(total))}${stat('Transaksi', mine.length)}${stat('Program Didukung', programs)}</div>
        <div class="card card-body mb-4"><h2>Riwayat Donasi</h2><p class="text-secondary">Riwayat ini berisi donasi yang tersimpan di browser ini.</p>${table(['Tanggal', 'Program', 'Jumlah', 'Catatan', 'Status'], rows)}</div>
        ${mine.length ? '' : '<div class="alert alert-success" role="status">Belum ada donasi tersimpan. Pilih program dan kirim donasi untuk melihat riwayatnya di sini.</div>'}
        <a class="btn btn-success" href="donasi.html">Lihat Program Donasi</a>`;
    } else if (page === 'user-relawan') {
      const mine = db.relawan.filter(r => r.userId === u.id).slice().sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      const confirmed = mine.filter(r => r.status === 'Dikonfirmasi').length;
      const pending = mine.filter(r => r.status === 'Menunggu').length;
      const rows = mine.map(r => `<tr><td>${EV.esc(r.tanggal)}</td><td>${EV.esc(r.program)}</td><td>${EV.esc(r.kota || '-')}</td><td>${badge(r.status)}</td><td>${EV.esc(r.alasan || '-')}</td></tr>`).join('');
      el.innerHTML = `<div class="row g-3 mb-4">${stat('Total Pendaftaran', mine.length)}${stat('Menunggu Konfirmasi', pending)}${stat('Dikonfirmasi', confirmed)}</div>
        <div class="card card-body mb-4"><h2>Riwayat Relawan</h2><p class="text-secondary">Status akan diperbarui setelah admin meninjau pendaftaran.</p>${table(['Tanggal', 'Program', 'Kota', 'Status', 'Alasan Bergabung'], rows)}</div>
        ${mine.length ? '' : '<div class="alert alert-success" role="status">Belum ada pendaftaran relawan. Jelajahi program dan kirim formulir untuk memulai.</div>'}
        <a class="btn btn-success" href="relawan.html#pendaftaran">Lihat Program Relawan</a>`;
    } else if (page === 'admin-index') {
      const ms = months(6), tot = ms.map(d => db.donasi.filter(x => x.tanggal.slice(0, 7) === d.toISOString().slice(0, 7)).reduce((s, x) => s + x.jumlah, 0)), max = Math.max(...tot, 1);
      el.innerHTML = `<div class="row g-3 mb-4">${stat('Total Pengguna', db.users.length)}${stat('Total Donasi', EV.rupiah(db.donasi.reduce((s, x) => s + x.jumlah, 0)))}${stat('Total Relawan', db.relawan.length)}${stat('Konten Publikasi', db.konten.filter(k => k.status === 'Publikasi').length)}</div>
        <div class="card card-body mb-4"><h2>Data Donasi (6 Bulan Terakhir)</h2><div class="bars" role="img" aria-label="Grafik donasi 6 bulan terakhir">${tot.map((t, i) => `<div style="height:${Math.max(t / max * 100, 3)}%" title="${EV.rupiah(t)}"><span>${ms[i].toLocaleDateString('id-ID', { month: 'short' })}</span></div>`).join('')}</div></div>`;
    } else if (page === 'admin-donatur') {
      const q = (document.getElementById('q') || {}).value || '', p = (document.getElementById('fp') || {}).value || '';
      const rows = filt(db.donasi, q, ['nama', 'email']).filter(d => !p || d.program === p);
      el.innerHTML = toolbar(`<select class="form-select w-auto" id="fp"><option value="">Semua program</option>${['Rehabilitasi Hutan', 'Pengelolaan Sampah', 'Pendidikan Lingkungan'].map(x => `<option ${x === p ? 'selected' : ''}>${x}</option>`).join('')}</select><button class="btn btn-success" id="export">Ekspor CSV</button>`) +
        table(['Tanggal', 'Nama', 'Email', 'Program', 'Jumlah'], rows.map(d => `<tr><td>${d.tanggal}</td><td>${EV.esc(d.nama)}</td><td>${EV.esc(d.email)}</td><td>${EV.esc(d.program)}</td><td>${EV.rupiah(d.jumlah)}</td></tr>`).join(''));
      el.querySelector('#export').onclick = () => { const csv = ['tanggal,nama,email,program,jumlah', ...rows.map(d => [d.tanggal, d.nama, d.email, d.program, d.jumlah].map(v => `"${v}"`).join(','))].join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'donatur.csv'; a.click(); };
    } else if (page === 'admin-relawan') {
      const q = (document.getElementById('q') || {}).value || '', s = (document.getElementById('fs') || {}).value || '';
      const rows = filt(db.relawan, q, ['nama', 'email', 'program']).filter(r => !s || r.status === s);
      el.innerHTML = toolbar(`<select class="form-select w-auto" id="fs"><option value="">Semua status</option>${['Menunggu', 'Dikonfirmasi', 'Ditolak'].map(x => `<option ${x === s ? 'selected' : ''}>${x}</option>`).join('')}</select>`) +
        table(['Nama', 'Program', 'Kota', 'Status', 'Aksi'], rows.map(r => `<tr><td>${EV.esc(r.nama)}<br><small>${EV.esc(r.email)}</small></td><td>${EV.esc(r.program)}</td><td>${EV.esc(r.kota)}</td><td>${badge(r.status)}</td><td>${act('ok', r.id, 'Konfirmasi')}${act('no', r.id, 'Tolak', 'btn-danger')}</td></tr>`).join(''));
    } else if (page === 'admin-laporan' || page === 'admin-konten') {
      const lap = page === 'admin-laporan', data = lap ? db.laporan : db.konten;
      const fields = lap ? [['tanggal', 'Tanggal', 'date'], ['program', 'Program', 'text'], ['jumlah', 'Jumlah (Rp)', 'number'], ['status', 'Status', 'text']] : [['judul', 'Judul', 'text'], ['kategori', 'Kategori', 'text'], ['status', 'Status', 'text']];
      el.innerHTML = `<div class="card card-body mb-4"><h2>${lap ? 'Tambah Laporan' : 'Tambah Konten'}</h2><form id="f-add" class="d-grid gap-3">${fields.map(f => `<label class="form-label">${f[1]}<input class="form-control mt-1" name="${f[0]}" type="${f[2]}" required ${f[0] === 'status' ? `value="${lap ? 'Selesai' : 'Publikasi'}"` : ''}></label>`).join('')}<button class="btn btn-success" type="submit">Simpan</button></form></div>` +
        table([...fields.map(f => f[1]), 'Aksi'], data.map(r => `<tr>${fields.map(f => `<td>${f[0] === 'jumlah' ? EV.rupiah(r[f[0]]) : EV.esc(r[f[0]])}</td>`).join('')}<td>${act('edit', r.id, 'Ubah', 'btn-outline-success')}${act('del', r.id, 'Hapus', 'btn-danger')}</td></tr>`).join(''));
      el.querySelector('#f-add').onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); if (lap) d.jumlah = +d.jumlah; else d.tanggal = new Date().toISOString().slice(0, 10); mutate(db => { const a = lap ? db.laporan : db.konten; a.push({ id: EV.nextId(a), ...d }); }); };
      el.querySelectorAll('[data-a=edit]').forEach(b => b.onclick = () => { const r = data.find(x => x.id == b.dataset.id), k = fields[lap ? 1 : 0][0], v = prompt('Ubah ' + fields[lap ? 1 : 0][1], r[k]); if (v) mutate(db => { (lap ? db.laporan : db.konten).find(x => x.id == r.id)[k] = v; }); });
    }
    el.querySelectorAll('[data-a=del]').forEach(b => b.onclick = () => confirm('Hapus data ini?') && mutate(db => { const k = page === 'admin-laporan' ? 'laporan' : 'konten'; db[k] = db[k].filter(x => x.id != b.dataset.id); }));
    el.querySelectorAll('[data-a=ok],[data-a=no]').forEach(b => b.onclick = () => mutate(db => { db.relawan.find(x => x.id == b.dataset.id).status = b.dataset.a === 'ok' ? 'Dikonfirmasi' : 'Ditolak'; }));
    ['q', 'fp', 'fs'].forEach(i => { const n = document.getElementById(i); if (n) { n.oninput = n.onchange = () => { const pos = n.value; render(); const m = document.getElementById(i); m.value = pos; if (i === 'q') { m.focus(); } }; } });
  }
  render();
});
