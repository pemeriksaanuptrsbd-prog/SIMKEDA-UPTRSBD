// ══════════════════════════════════════════════════════════════
//  19 — Laporan Layanan Terapi (data dari TERAVIA)
//  Menambah satu bagian "Layanan Terapi" di Lap. Kasi dan di Rekap.
//  Hanya membaca; data diambil server lewat aksi teraviaLaporan.
// ══════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var bulanPilih = {};   // per halaman: 'kasi' / 'rekap'
  var tersimpan = {};    // hasil terakhir per bulan

  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function labelBulan(b) { return BLN[Number(b.slice(5)) - 1] + ' ' + b.slice(0, 4); }
  function bulanIni() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function geser(b, n) { var y = Number(b.slice(0, 4)), m = Number(b.slice(5)) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + ('0' + (m + 1)).slice(-2); }
  // v53c: tampilan layar dirancang untuk web (kartu, bar, tabel yang bisa dicari), bukan dokumen laporan. Dokumen formal tetap lewat tombol Cetak ringkasan / Laporan dinas.
  var TV_CSS = '<style>' +
    '.tvw{--tvl:var(--border,#dde3ec);color:var(--text,#1a2332);font-size:13.5px}' +
    '.tvw .grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-bottom:12px}' +
    '.tvw .kpi{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:12px}' +
    '.tvw .k{background:var(--white,#fff);border:1px solid var(--tvl);border-radius:12px;padding:12px 14px;border-left:4px solid var(--primary,#1a6b4a)}' +
    '.tvw .k b{display:block;font-size:26px;line-height:1.1}.tvw .k small{color:var(--text-muted,#6b7a8d)}' +
    '.tvw .c{background:var(--white,#fff);border:1px solid var(--tvl);border-radius:12px;padding:14px 16px;min-width:0}' +
    '.tvw .c h4{margin:0 0 10px;font-size:14px;display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap}' +
    '.tvw .c h4 span{font-weight:500;font-size:11.5px;color:var(--text-muted,#6b7a8d)}' +
    '.tvw table{width:100%;border-collapse:collapse}.tvw th{text-align:left;color:var(--text-muted,#6b7a8d);font-weight:600;font-size:12px;padding:6px 6px;border-bottom:1px solid var(--tvl);position:sticky;top:0;background:var(--white,#fff)}' +
    '.tvw td{padding:7px 6px;border-bottom:1px solid var(--tvl);vertical-align:top}.tvw td.n,.tvw th.n{text-align:center}' +
    '.tvw .trk{height:8px;background:var(--tvl);border-radius:6px;overflow:hidden}.tvw .trk i{display:block;height:100%;border-radius:6px;background:var(--primary-light,#2d9968)}' +
    '.tvw .br{margin-bottom:9px}.tvw .br div.t{display:flex;justify-content:space-between;gap:8px;margin-bottom:3px}' +
    '.tvw .bd{display:inline-block;padding:2px 9px;border-radius:20px;font-size:11.5px;font-weight:600;white-space:nowrap}' +
    '.tvw .ok{background:var(--primary-pale,#e8f5ef);color:var(--primary,#1a6b4a)}.tvw .jl{background:var(--accent-light,#fff3cd);color:#9a6a00}' +
    '.tvw input.cari{width:100%;max-width:340px;padding:7px 10px;border:1px solid var(--tvl);border-radius:8px;background:var(--bg,#f4f7fb);color:inherit}' +
    '.tvw .tg{border:none;background:none;cursor:pointer;color:var(--primary,#1a6b4a);font-size:14px;padding:0 4px}' +
    '.tvw .sc{max-height:520px;overflow:auto}.tvw .mini td,.tvw .mini th{font-size:12px;padding:4px 6px}' +
    '.tvw details summary{cursor:pointer;font-weight:700}' +
    '</style>';
  function bar(a, b, warna) { var p = b ? Math.min(100, a / b * 100) : 0; return '<div class="trk"><i style="width:' + p + '%' + (warna ? ';background:' + warna : '') + '"></i></div>'; }
  function brs(l, a, b, satuan) { return '<div class="br"><div class="t"><span>' + e(l) + '</span><span><b>' + (a == null ? '-' : a) + '</b>' + (b != null ? ' dari ' + b : '') + (satuan || '') + '</span></div>' + bar(a || 0, b || 0) + '</div>'; }
  function kpi(angka, label) { return '<div class="k"><b>' + angka + '</b><small>' + e(label) + '</small></div>'; }
  function kartu(judul, isi, tag) { return '<div class="c"><h4>' + judul + (tag ? '<span>' + tag + '</span>' : '') + '</h4>' + isi + '</div>'; }
  function hasilAkhir(l) { var pj = (l.perjalanan || []).filter(function (x) { return !x.acuan; }), a = l.selesai || ''; if (!a) { for (var q = pj.length - 1; q >= 0; q--) if (pj[q].hasil) { a = pj[q].hasil; break; } } return a; }
  // fungsi global kecil untuk tabel hasil (cari dan buka perjalanan terapi)
  window.tvCari = function (inp) {
    var q = String(inp.value || '').toLowerCase(), w = inp.closest('.tvw'), n = 0, t = 0;
    w.querySelectorAll('tr[data-m]').forEach(function (r) { t++; var ok = r.textContent.toLowerCase().indexOf(q) >= 0; r.style.display = ok ? '' : 'none'; if (ok) n++; var d = r.nextElementSibling; if (d && d.hasAttribute('data-d') && !ok) d.style.display = 'none'; });
    var c = w.querySelector('.tv-hit'); if (c) c.textContent = n + ' dari ' + t + ' baris';
  };
  window.tvBuka = function (btn) { var r = btn.closest('tr').nextElementSibling; if (!r) return; var buka = r.style.display === 'none'; r.style.display = buka ? '' : 'none'; btn.textContent = buka ? '▾' : '▸'; };

  function isiLaporan(d) {
    var k = d.kemajuan || {}, h = d.hasil || {}, kh = d.kehadiran || {}, pm = d.pm || {};
    var o = TV_CSS + '<div class="tvw">';
    o += '<div style="margin-bottom:12px;font-size:12.5px;color:var(--text-muted,#6b7a8d)">Khusus penerima manfaat' + (d.asrama ? ' · asrama <b>' + e(d.asrama) + '</b>' : ' · semua asrama') + ' · pasien umum tidak termasuk. Dokumen resmi: tombol <b>Cetak ringkasan</b> atau <b>Laporan dinas</b>.</div>';
    o += '<div class="kpi">' + kpi(pm.kunjungan, 'Kunjungan hadir') + kpi(pm.orang, 'Penerima manfaat') + kpi((kh.pm == null ? '-' : kh.pm) + '%', 'Kehadiran') + kpi(kh.tidakHadir == null ? '-' : kh.tidakHadir, 'Tidak hadir') + kpi((kh.reasTepat == null ? '-' : kh.reasTepat) + '/' + (kh.reasJadwal == null ? '-' : kh.reasJadwal), 'Reasesmen sesuai jadwal') + '</div>';
    // pelaksanaan + per disiplin
    o += '<div class="grid">' + kartu('Pelaksanaan layanan',
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center"><div><b style="font-size:20px">' + pm.asesmen + '</b><br><small>Asesmen</small></div><div><b style="font-size:20px">' + pm.terapi + '</b><br><small>Terapi</small></div><div><b style="font-size:20px">' + pm.reasesmen + '</b><br><small>Reasesmen</small></div><div><b style="font-size:20px">' + pm.evaluasi + '</b><br><small>Evaluasi</small></div></div>') +
      kartu('Kunjungan per disiplin',
        (d.perLayanan || []).map(function (r) { return '<div class="br"><div class="t"><span>' + e(r.layanan) + '</span><span><b>' + r.pm + '</b> kunjungan · ' + r.kehadiran + '% hadir</span></div>' + bar(r.kehadiran, 100) + '</div>'; }).join('') || '<small>Belum ada kunjungan.</small>') + '</div>';
    // kemajuan, hasil, prioritas, disabilitas
    var km = (window.LaporanTerapi && LaporanTerapi.kemajuanBaris) ? LaporanTerapi.kemajuanBaris(d, 'pm') : [['Menyelesaikan asesmen', k.pmAsesmen, k.programPM]];
    km = km.filter(function (x) { return !/^Terapi insidental/.test(x[0]); });   // insidental punya kartu sendiri
    var sp = d.skalaPrioritas && d.skalaPrioritas.baris ? d.skalaPrioritas.baris : [];
    var disb = d.disabilitas || [];
    o += '<div class="grid">' + kartu('Kemajuan program', km.map(function (x) { return brs(x[0], x[1], x[2]); }).join('')) +
      kartu('Hasil terapi', '<div class="br"><div class="t"><span>Nyeri gerak (VAS), makin rendah makin baik</span><b>' + (h.vasAwal == null ? '-' : h.vasAwal + ' → ' + h.vasAkhir) + '</b></div></div><div class="br"><div class="t"><span>Kemandirian (Barthel)</span><b>' + (h.barthelAwal == null ? '-' : h.barthelAwal + ' → ' + h.barthelAkhir) + '</b></div></div><div class="br"><div class="t"><span>PM mencapai tujuan terapi</span><b>' + (h.goalPM ? h.goalPM.tercapai + ' dari ' + h.goalPM.selesai : '-') + '</b></div></div>', h.n ? 'fisioterapi, ' + h.n + ' PM' : '') +
      (sp.length ? kartu('Skala prioritas', sp.map(function (x) { return '<div class="br"><div class="t"><span>' + e(x.nama) + '</span><span><b>' + x.jumlah + '</b> PM · ' + x.persen + '%</span></div>' + bar(x.persen, 100) + '</div>'; }).join('')) : '') +
      kartu('Jenis disabilitas', disb.length ? disb.map(function (x) { return '<div class="br"><div class="t"><span>' + e(x.nama) + '</span><span>' + x.persen + '%</span></div>' + bar(x.persen, 100) + '</div>'; }).join('') : '<small>Belum ada data.</small>') + '</div>';
    // per asrama
    if (!d.asrama && d.perAsrama && d.perAsrama.length) {
      o += '<div style="margin-bottom:12px">' + kartu('Per asrama', '<div class="sc"><table><thead><tr><th>Asrama</th><th class="n">Orang</th><th class="n">Kunjungan</th><th class="n">Fisio</th><th class="n">Okupasi</th><th class="n">Wicara</th><th class="n">Tidak hadir</th><th>Kehadiran</th></tr></thead><tbody>' +
        d.perAsrama.map(function (a) { return '<tr><td><b>' + e(a.asrama) + '</b></td><td class="n">' + a.orang + '</td><td class="n"><b>' + a.kunjungan + '</b></td><td class="n">' + a.fisio + '</td><td class="n">' + a.okupasi + '</td><td class="n">' + a.wicara + '</td><td class="n">' + a.tidakHadir + '</td><td style="min-width:110px">' + a.kehadiran + '%' + bar(a.kehadiran, 100) + '</td></tr>'; }).join('') + '</tbody></table></div>') + '</div>';
    }
    // hasil terapi tiap PM: tabel yang bisa dicari, perjalanan terapi dibuka per baris
    if (d.rincianPM && d.rincianPM.length) {
      var rb = '';
      d.rincianPM.forEach(function (p) {
        p.layanan.forEach(function (l, j) {
          var akhir = hasilAkhir(l), pj = l.perjalanan || [];
          var det = pj.length ? '<table class="mini"><thead><tr><th>Tahap</th><th>Tanggal</th><th>VAS</th><th>MMT</th><th>ROM</th><th>Hasil</th></tr></thead><tbody>' + pj.map(function (x) { return '<tr><td>' + e(x.label) + (x.acuan ? ' <small>(acuan)</small>' : '') + '</td><td>' + e((x.tanggal || '').slice(8, 10) + '-' + (x.tanggal || '').slice(5, 7) + '-' + (x.tanggal || '').slice(0, 4)) + '</td><td>' + e(x.vas || '-') + '</td><td>' + e(x.mmt || '-') + '</td><td>' + e(x.rom || '-') + '</td><td>' + e(x.hasil || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<small>Belum ada perjalanan terapi.</small>';
          rb += '<tr data-m="1"><td><button class="tg" type="button" onclick="tvBuka(this)" title="Perjalanan terapi">▸</button><b>' + e(p.nama) + '</b>' + (p.asrama ? '<br><small style="margin-left:22px">' + e(p.asrama) + '</small>' : '') + '</td><td>' + e(p.diagnosa || '-') + '</td><td>' + e(l.layanan) + '</td><td class="n">' + l.asesmen + '</td><td class="n">' + l.terapi + '</td><td class="n">' + l.reasesmen + '</td><td class="n">' + l.evaluasi + '</td><td class="n">' + l.tidakHadir + '</td><td>' + (l.vas ? e(l.vas) : '-') + '</td><td><span class="bd ' + (l.selesai ? 'ok' : 'jl') + '">' + e(akhir || 'Masih berjalan') + '</span></td></tr>' +
            '<tr data-d="1" style="display:none"><td colspan="10" style="background:var(--bg,#f4f7fb)">' + det + '</td></tr>';
        });
      });
      o += '<div style="margin-bottom:12px">' + kartu('Hasil terapi tiap penerima manfaat',
        '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;flex-wrap:wrap"><input class="cari" type="search" placeholder="Cari nama, diagnosa, layanan, hasil…" oninput="tvCari(this)"><small class="tv-hit" style="color:var(--text-muted,#6b7a8d)"></small></div>' +
        '<div class="sc"><table><thead><tr><th>Nama</th><th>Diagnosa</th><th>Layanan</th><th class="n" title="Asesmen">As</th><th class="n" title="Terapi">Tr</th><th class="n" title="Reasesmen">Re</th><th class="n" title="Evaluasi">Ev</th><th class="n" title="Tidak hadir">Tdk</th><th>VAS</th><th>Hasil akhir</th></tr></thead><tbody>' + rb + '</tbody></table></div><small style="color:var(--text-muted,#6b7a8d)">Klik ▸ untuk melihat perjalanan terapi (VAS, MMT, ROM). Angka As/Tr/Re/Ev = kunjungan hadir bulan ini.</small>', d.rincianPM.length + ' PM') + '</div>';
    }
    // terapi insidental
    if (d.insidental && d.insidental.length) {
      o += '<div style="margin-bottom:12px">' + kartu('Terapi insidental', '<div class="sc"><table><thead><tr><th>Nama</th><th>Diagnosa</th><th>Layanan</th><th class="n">Jumlah</th><th>Tanggal hadir</th></tr></thead><tbody>' + d.insidental.map(function (q) { return '<tr><td><b>' + e(q.nama) + '</b>' + (q.asrama ? '<br><small>' + e(q.asrama) + '</small>' : '') + '</td><td>' + e(q.diagnosa || '-') + '</td><td>' + e(q.layanan) + '</td><td class="n">' + q.jumlah + '</td><td>' + e((q.tanggal || []).join(', ')) + '</td></tr>'; }).join('') + '</tbody></table></div>', 'di luar program reguler') + '</div>';
    }
    if (window.LaporanTerapi && LaporanTerapi.grafikDaftar) { var GF = LaporanTerapi.grafikDaftar(d); if (GF.length) o += '<div style="margin-bottom:12px">' + kartu('Grafik', '<div class="tv-grafik">' + GF.map(function (q) { return '<figure>' + q.svg + '<figcaption>' + e(q.judul) + '</figcaption></figure>'; }).join('') + '</div>') + '</div>'; }
    if (window.LaporanTerapi) o += '<div class="c" style="margin-bottom:12px"><details><summary>Analisis (teks yang dipakai di laporan dinas)</summary><div style="margin-top:8px">' + LaporanTerapi.analisisTeks(d).map(function (t) { return '<p style="margin:0 0 8px;line-height:1.55">' + e(t) + '</p>'; }).join('') + '</div></details></div>';
    if (d.capaian && d.capaian.length) o += kartu('Target dan capaian', '<div class="grid">' + d.capaian.map(function (c) { return brs(c.nama + ' (target ' + c.target + ' ' + c.satuan + ')', c.nilai == null ? 0 : c.nilai, c.target); }).join('') + '</div>');
    return o + '</div>';
  }

  /** Daftar asrama untuk pilihan: urutan baku SIMKEDA lalu asrama lain yang ada di data PM. */
  var ASRAMA_BAKU = ['ASTRI 1', 'ASTRI 2', 'ASTRA 1', 'ASTRA 2', 'ASTRA 3', 'ASTRA 4'];
  function daftarAsrama() {
    var lain = [];
    try { (state.penerima || []).forEach(function (p) { var k = String(p.kamarBlok || '').trim(); if (k && ASRAMA_BAKU.indexOf(k) < 0 && lain.indexOf(k) < 0) lain.push(k); }); } catch (er) {}
    return ASRAMA_BAKU.concat(lain.sort());
  }
  var asramaPilih = {};   // per halaman

  function muat(hal) {
    var wadah = document.getElementById(hal + '-sec-terapi');
    if (!wadah) return;
    var b = bulanPilih[hal] || (bulanPilih[hal] = bulanIni());
    var isi = wadah.querySelector('.tv-isi');
    wadah.querySelector('.tv-bulan').textContent = labelBulan(b);
    if (typeof state === 'undefined' || !state.scriptUrl) { isi.innerHTML = '<div style="padding:14px">⚠️ URL Apps Script belum diatur.</div>'; return; }
    isi.innerHTML = '<div style="padding:14px">⏳ Mengambil data dari TERAVIA…</div>';
    fetch(state.scriptUrl + '?action=teraviaLaporan&bulan=' + encodeURIComponent(b) + '&asrama=' + encodeURIComponent(asramaPilih[hal] || ''))
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var j = JSON.parse(t);
        if (!j.ok) throw new Error(j.error || 'ditolak');
        tersimpan[b + '|' + (asramaPilih[hal] || '')] = j.data;
        // v53c: layar memakai tampilan web (kartu/tabel); dokumen resmi lewat tombol Cetak ringkasan dan Laporan dinas
        isi.innerHTML = isiLaporan(j.data);
      })
      .catch(function (er) { isi.innerHTML = '<div style="padding:14px;color:#a02020">❌ ' + e(er.message) + '</div>'; });
  }

  // Cetak ringkasan: dokumen formal berkop surat (v49; dirapikan v53): satu halaman A4, tabel berlebar tetap, tanpa analisis panjang
  function cetak(hal) {
    var b = bulanPilih[hal] || bulanIni(), d = tersimpan[b + '|' + (asramaPilih[hal] || '')];
    if (!d) { alert('Tunggu data bulan ini selesai dimuat, lalu coba lagi.'); return; }
    var kop = typeof renderKopSuratHTML === 'function' ? renderKopSuratHTML() : '', inf = d.info || {}, t = inf.ttd || {};
    var F = "font-family:'Times New Roman',Times,serif;color:#000;", TD = 'border:1px solid #000;padding:4px 8px;vertical-align:middle;', TH = TD + 'font-weight:700;text-align:center;background:#e8e8e8;';
    var pm = d.pm || {}, kh = d.kehadiran || {}, k = d.kemajuan || {}, h = d.hasil || {};
    var v = function (x) { return x == null || x === '' ? '-' : String(x).replace('.', ','); };
    var asr = asramaPilih[hal] || '', bln = labelBulan(b);
    // tabel: kolom pertama rata kiri, kolom lain rata tengah; lebar kolom pasti (%); baris tebal untuk Jumlah
    var tb = function (kep, rows, lebar, tebalAkhir, tengah) {
      return '<table style="' + F + 'border-collapse:collapse;width:100%;table-layout:fixed;font-size:11pt;margin:4px 0 12px;page-break-inside:avoid"><colgroup>' + lebar.map(function (w) { return '<col style="width:' + w + '">'; }).join('') + '</colgroup><thead><tr>' +
        kep.map(function (x) { return '<th style="' + TH + '">' + e(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r, ri) { var tebal = tebalAkhir && ri === rows.length - 1 ? 'font-weight:700;background:#f4f4f4;' : ''; return '<tr>' + r.map(function (c, i) { return '<td style="' + TD + tebal + (i || tengah ? 'text-align:center;' : 'text-align:left;') + '">' + e(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    };
    var jd = function (x) { return '<div style="' + F + 'font-weight:700;font-size:12pt;margin:12px 0 2px;page-break-after:avoid">' + e(x) + '</div>'; };
    var para = function (x) { return '<p style="' + F + 'font-size:12pt;text-align:justify;line-height:1.45;margin:0 0 6px;text-indent:28px">' + e(x) + '</p>'; };
    var pers = function (a, c) { return c ? v(Math.round(a * 1000 / c) / 10) + '%' : '-'; };
    var o = '<div style="' + F + 'font-size:12pt">' + kop +
      '<div style="text-align:center;font-weight:700;font-size:13pt;margin:12px 0 0">RINGKASAN LAYANAN TERAPI PENERIMA MANFAAT</div>' +
      '<div style="text-align:center;font-weight:700;font-size:12pt;margin:0 0 12px">BULAN ' + e(bln.toUpperCase()) + (asr ? ' &middot; ' + e(String(asr).toUpperCase()) : '') + '</div>';
    o += para('Ringkasan ini memuat gambaran pelaksanaan layanan terapi (fisioterapi, terapi okupasi, dan terapi wicara) bagi penerima manfaat' + (asr ? ' ' + asr : '') + ' selama bulan ' + bln + '. Sumber data adalah aplikasi TERAVIA; pasien umum tidak termasuk.');
    o += jd('A. Pelaksanaan Layanan');
    o += tb(['Kunjungan hadir', 'Orang', 'Asesmen', 'Terapi', 'Reasesmen', 'Evaluasi', 'Tidak hadir'], [[pm.kunjungan, pm.orang, pm.asesmen, pm.terapi, pm.reasesmen, pm.evaluasi, kh.tidakHadir].map(v)], ['17%', '12%', '14%', '12%', '15%', '14%', '16%'], false, true);
    var dis = (d.perLayanan || []).map(function (r) { return [r.layanan, v(r.pm != null ? r.pm : r.total), v(r.tidakHadir), v(r.kehadiran) + '%']; });
    dis.push(['Jumlah', v(pm.kunjungan), v(kh.tidakHadir), v(kh.pm) + '%']);
    o += tb(['Disiplin', 'Kunjungan hadir', 'Tidak hadir', 'Kehadiran'], dis, ['40%', '22%', '19%', '19%'], true);
    var dr = k.programR != null ? k.programR : k.programPM, de = k.programE != null ? k.programE : k.programPM;
    var ind = [['Menyelesaikan asesmen', k.pmAsesmen, k.programPM], ['Menyelesaikan reasesmen', k.pmReasesmen, dr], ['Telah dievaluasi', k.pmEvaluasi, de]];
    if (k.pmSelesaiTerapi != null) ind.push(['Menyelesaikan terapi', k.pmSelesaiTerapi, k.programPM], ['Terapi terlaksana dari yang dijadwalkan', k.terapiHadir, k.terapiJadwal]);
    o += jd('B. Kemajuan Program');
    o += tb(['Indikator', 'Capaian', 'Dari', 'Persen'], ind.map(function (r) { return [r[0], v(r[1]), v(r[2]), pers(r[1], r[2])]; }), ['46%', '18%', '18%', '18%']);
    if (k.insidentalKunjungan) o += para('Terapi insidental pada bulan ini tercatat ' + k.insidentalKunjungan + ' kunjungan oleh ' + k.insidentalPM + ' penerima manfaat; kunjungan ini dihitung terpisah dari program reguler.');
    // v1.40: bagian C memakai tabel rincian (VAS, MMT, ROM pada asesmen dan Terapi 1-3, hasil akhir) pada halaman lanskap
    var adaRincian = window.LaporanTerapi && typeof LaporanTerapi.rincianTabelHtml === 'function' && d.rincianPM && d.rincianPM.length;
    o += adaRincian ? '<div class="lap-lanskap">' : '';
    o += jd('C. Hasil Terapi');
    if (adaRincian) {
      o += para('Hasil terapi ' + d.rincianPM.length + ' penerima manfaat pada bulan ' + bln + ' disajikan dari penilaian asesmen dan terapi pertama sampai ketiga. VAS = nyeri gerak, MMT = kekuatan otot, ROM = lingkup gerak sendi; kolom hasil akhir memuat hasil layanan.');
      o += LaporanTerapi.rincianTabelHtml(d);
      if (h.goalPM && h.goalPM.selesai) o += para('Layanan yang diakhiri pada bulan ini: ' + h.goalPM.tercapai + ' dari ' + h.goalPM.selesai + ' penerima manfaat mencapai tujuan terapi.');
    } else o += para('Data hasil terapi belum tersedia untuk periode ini.');
    // catatan singkat dari angka (pengganti analisis panjang)
    var cat = ['Kehadiran penerima manfaat sesuai jadwal sebesar ' + v(kh.pm) + '% dengan ' + v(kh.tidakHadir) + ' kunjungan tidak hadir.'];
    if (k.programPM) cat.push('Dari ' + k.programPM + ' program terapi, ' + k.pmAsesmen + ' telah menyelesaikan asesmen' + (k.pmSelesaiTerapi ? ' dan ' + k.pmSelesaiTerapi + ' telah menyelesaikan terapi' : '') + '.');
    if (kh.reasJadwal) cat.push('Reasesmen terlaksana ' + kh.reasTepat + ' dari ' + kh.reasJadwal + ' yang dijadwalkan.');
    o += jd('D. Catatan');
    o += '<ol style="' + F + 'font-size:12pt;line-height:1.45;margin:0 0 6px;padding-left:44px;text-align:justify">' + cat.map(function (c) { return '<li>' + e(c) + '</li>'; }).join('') + '</ol>';
    var tgl = new Date(), TGL = tgl.getDate() + ' ' + BLN[tgl.getMonth()] + ' ' + tgl.getFullYear();
    var blok = function (atas, jab, nama, nip) { return '<td style="width:50%;text-align:center;vertical-align:top;border:none;padding:0">' + atas + '<div>' + e(jab || '') + '</div><div style="height:70px"></div><div style="font-weight:700;text-decoration:underline">' + e(nama || '..............................') + '</div>' + (nip ? '<div>NIP. ' + e(nip) + '</div>' : '') + '</td>'; };
    o += '<table style="' + F + 'width:100%;border-collapse:collapse;margin-top:18px;font-size:12pt;page-break-inside:avoid;break-inside:avoid"><tr>' +
      blok('<div>Mengetahui,</div>', t.mengetahuiJabatan || 'Kepala Seksi Pelayanan Sosial', t.mengetahuiNama, t.mengetahuiNip) +
      blok('<div>' + e(inf.kota || 'Pasuruan') + ', ' + TGL + '</div>', t.pembuatJabatan || 'Pengelola Layanan Kesehatan', t.pembuatNama, t.pembuatNip) + '</tr></table>' + (adaRincian ? '</div>' : '') + '</div>';
    cetakHtml('Ringkasan Layanan Terapi PM ' + bln, o);
  }

  // Laporan dinas resmi: kode SAMA dengan TERAVIA (19b-laporan-terapi-bersama.js), kop surat SIMKEDA.
  function dinas(hal, lanjut) {
    var b = bulanPilih[hal] || bulanIni(), d = tersimpan[b + '|' + (asramaPilih[hal] || '')];
    if (!d) { alert('Tunggu data bulan ini selesai dimuat, lalu coba lagi.'); return; }
    if (!window.LaporanTerapi) { alert('Modul laporan belum termuat. Muat ulang halaman.'); return; }
    var kop = typeof renderKopSuratHTML === 'function' ? renderKopSuratHTML() : '';
    var inf = d.info || {};
    var t = inf.ttd || {}, JAB = { 'Fisioterapi': 'Fisioterapis', 'Terapi okupasi': 'Terapis Okupasi', 'Terapi wicara': 'Terapis Wicara' };
    var lay = d.layanan ? [d.layanan] : (d.perLayanan || []).map(function (r) { return r.layanan; });
    var terapis = lay.map(function (l) { var z = (inf.terapis || []).filter(function (x) { return x.bidang === l; })[0] || {}; return { jabatan: JAB[l] || l, nama: z.nama || '', nip: z.nip || '', ttd: z.ttd || '' }; });
    lanjut(LaporanTerapi.dinasHtml(d, { kop: kop, instansi: namaUptEfektif(), kota: inf.kota || 'Pasuruan', terapis: terapis,
      mengetahui: { jabatan: t.mengetahuiJabatan || 'Kepala Seksi Pelayanan Sosial', nama: t.mengetahuiNama || 'Sunardi, S.Pd.', nip: t.mengetahuiNip || '19780418 2011011006', ttd: t.mengetahuiTtd },
      pembuat: { jabatan: t.pembuatJabatan || 'Pengelola Layanan Kesehatan', nama: t.pembuatNama || 'DIFA FITRIASTUTI PUTRI, A.Md.Kes', nip: t.pembuatNip || '200105102025042007', ttd: t.pembuatTtd },
      kepala: { jabatan: t.kepalaJabatan, nama: t.kepalaNama, nip: t.kepalaNip, ttd: t.kepalaTtd } }), b);
  }
  function cetakHtml(judul, html) {
    var w = window.open('', '_blank');
    if (!w) { alert('Izinkan pop-up untuk mencetak.'); return; }
    w.document.write('<html><head><meta charset="utf-8"><title>' + e(judul) + '</title><style>@page{size:A4;margin:18mm 20mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page lanskap{size:A4 landscape;margin:14mm}.lap-lanskap{page:lanskap}body{margin:0}</style></head><body>' + html + '</body></html>');
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 500);
  }

  function pasang(hal, sebelum, itemNav) {
    if (document.getElementById(hal + '-sec-terapi')) return;
    var halaman = document.getElementById('page-' + hal);
    if (!halaman) return;
    var w = document.createElement('div');
    w.id = hal + '-sec-terapi';
    w.style.cssText = 'scroll-margin-top:185px;display:none';
    w.innerHTML = '<div class="card" style="border-left:4px solid #1a3fae"><div class="card-header"><h2 style="margin:0">🩺 Layanan Terapi Penerima Manfaat (TERAVIA)</h2></div>' +
      '<div class="no-print" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0 12px"><button class="btn btn-outline btn-sm tv-mundur" type="button">‹</button><b class="tv-bulan" style="min-width:130px;text-align:center"></b><button class="btn btn-outline btn-sm tv-maju" type="button">›</button><select class="tv-asrama" style="padding:6px 10px;border-radius:8px;border:1px solid #c9d3e8"><option value="">Semua asrama</option></select><button class="btn btn-sm tv-cetak" type="button" style="margin-left:auto">🖨️ Cetak ringkasan</button><button class="btn btn-sm tv-pdf" type="button">📄 Laporan dinas (PDF)</button><button class="btn btn-sm tv-doc" type="button">📝 Laporan dinas (Word)</button></div>' +
      '<div class="tv-isi"></div></div>';
    var ref = document.getElementById(sebelum);
    if (ref && ref.parentNode) ref.parentNode.insertBefore(w, ref); else halaman.appendChild(w);
    w.querySelector('.tv-mundur').onclick = function () { bulanPilih[hal] = geser(bulanPilih[hal] || bulanIni(), -1); muat(hal); };
    w.querySelector('.tv-maju').onclick = function () { bulanPilih[hal] = geser(bulanPilih[hal] || bulanIni(), 1); muat(hal); };
    var sel = w.querySelector('.tv-asrama');
    sel.addEventListener('focus', function () { var v = sel.value; sel.innerHTML = '<option value="">Semua asrama</option>' + daftarAsrama().map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + e(x) + '</option>'; }).join(''); sel.value = v; });
    sel.innerHTML = '<option value="">Semua asrama</option>' + daftarAsrama().map(function (x) { return '<option>' + e(x) + '</option>'; }).join('');
    sel.onchange = function () { asramaPilih[hal] = sel.value; muat(hal); };
    w.querySelector('.tv-cetak').onclick = function () { cetak(hal); };
    w.querySelector('.tv-pdf').onclick = function () { dinas(hal, function (h, b) { cetakHtml('Laporan Layanan Terapi PM ' + labelBulan(b), h); }); };
    w.querySelector('.tv-doc').onclick = function () { dinas(hal, function (h, b) { LaporanTerapi.unduhWord(h, 'Laporan_Layanan_Terapi_PM_' + b + (asramaPilih[hal] ? '_' + asramaPilih[hal].replace(/\s+/g, '_') : '')); }); };
    var panel = document.querySelector('#' + hal + 'QuickNav .quicknav-panel');
    if (panel) {
      var it = document.createElement('div');
      it.className = 'kasi-qn-item';
      it.textContent = '🩺 Layanan Terapi PM';
      it.onclick = function () { window.showQuickSection(hal, hal + '-sec-terapi', '🩺 Layanan Terapi', it); muat(hal); };
      panel.appendChild(it);
    }
  }

  function mulai() {
    pasang('kasi', 'kasi-sec-ringkasan');
    pasang('rekap', 'rekap-sec-pemeriksaan');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
