/**
 * laporan-bersama.js : kode laporan layanan terapi yang DIPAKAI SAMA oleh TERAVIA dan SIMKEDA.
 * Berkas ini disalin apa adanya ke kedua aplikasi; jangan diubah di satu tempat saja.
 * Masukan d = hasil hitungLaporanTerapi() (bentuk data sama di kedua aplikasi).
 */
(function (g) {
  'use strict';
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var UNSUR = ['Persyaratan', 'Prosedur', 'Waktu pelayanan', 'Biaya atau tarif', 'Produk layanan', 'Kompetensi pelaksana', 'Perilaku pelaksana', 'Penanganan pengaduan', 'Sarana dan prasarana'];
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function labelBulan(b) { return BLN[Number(String(b).slice(5)) - 1] + ' ' + String(b).slice(0, 4); }
  function lc(n) { return /^(PM|IKM)/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); }
  function tglId(t) { t = String(t); return Number(t.slice(8, 10)) + ' ' + BLN[Number(t.slice(5, 7)) - 1] + ' ' + t.slice(0, 4); }
  /** v1.24: label periode (bulan, pekan, atau hari). */
  function labelPer(d) {
    var p = d.periode; if (!p || p.jenis === 'bulan') return labelBulan(d.bulan);
    if (p.jenis === 'hari') return tglId(p.dari);
    return 'pekan ' + (p.dari.slice(0, 7) === p.sampai.slice(0, 7) ? Number(p.dari.slice(8, 10)) + ' sampai ' + tglId(p.sampai) : tglId(p.dari) + ' sampai ' + tglId(p.sampai));
  }
  function satuan(d) { return d.periode && d.periode.jenis !== 'bulan' ? 'Hari' : 'Pekan'; }
  function kataBulan(d) { return d.periode && d.periode.jenis !== 'bulan' ? '' : 'bulan '; }
  function koma(n) { return String(n).replace('.', ','); }
  function tglPanjang(d) { return d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear(); }
  var ANGKA = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];
  function kali(n) { return (ANGKA[n] || n) + ' kali'; }
  function daftarHari(h) { h = h || []; return h.length < 2 ? (h[0] || '') : h.slice(0, -1).join(', ') + ', dan ' + h[h.length - 1]; }
  /** Aturan layanan untuk kalimat laporan. Bila aplikasi tidak mengirim aturan (mis. SIMKEDA versi lama), dipakai aturan bawaan. */
  function aturan(o) {
    var a = (o && o.aturan) || {};
    return { hariPm: a.hariPm && a.hariPm.length ? a.hariPm : ['Senin', 'Selasa', 'Kamis', 'Jumat'], hariUmum: a.hariUmum && a.hariUmum.length ? a.hariUmum : ['Rabu'],
      pmA: a.pmA || 4, pmR: a.pmR || 4, pmE: a.pmE || 1, maksUmum: a.maksUmum || 4, desilMin: a.desilMin || 1, desilMax: a.desilMax || 5 };
  }

  /** Teks analisis otomatis dari angka laporan (daftar paragraf). */
  /** v1.25: kalimat layanan terbanyak; tetap benar bila laporan hanya memuat satu layanan. urut = perLayanan terurut, k = kolom hitungan. */
  function terbanyakKal(urut, k, disusul) {
    var ada = urut.filter(function (u) { return u[k] > 0; });
    if (ada.length >= 1 && ada.length < urut.length) urut = ada;   // v1.28: layanan tanpa kunjungan tidak disebut
    if (urut.length < 2) return 'Laporan ini khusus ' + urut[0].layanan.toLowerCase() + ' dengan ' + urut[0][k] + ' kunjungan.';
    var s = 'Layanan terbanyak adalah ' + urut[0].layanan.toLowerCase() + ' dengan ' + urut[0][k] + ' kunjungan';
    if (disusul) {
      var sisa = urut.slice(1, 3).map(function (u) { return u.layanan.toLowerCase() + ' (' + u[k] + ')'; });
      s += ', disusul ' + sisa.join(' dan ');
    }
    return s + '.';
  }
  function analisisTeks(d) {
    if (d.hanyaPM) return analisisPM(d);
    if (d.hanyaUmum) return analisisUmum(d);
    return analisisRinci(d, 'gab');
  }
  function analisisGabungDasar(d) {
    var L = [], tot = d.totalKunjungan, hari = d.harian.length, h = d.hasil, kh = d.kehadiran, k = d.kemajuan;
    if (!tot) return ['Pada ' + labelPer(d) + ' belum ada kunjungan hadir yang tercatat.'];
    L.push('Pada ' + labelPer(d) + ' tercatat ' + tot + ' kunjungan hadir, terdiri dari ' + d.pm.kunjungan + ' kunjungan penerima manfaat (' + d.pm.orang + ' orang) dan ' + d.umum.kunjungan + ' kunjungan pasien umum (' + d.umum.orang + ' orang). Kedua kategori dihitung terpisah.');
    var urut = d.perLayanan.slice().sort(function (a, b) { return b.total - a.total; });
    L.push(terbanyakKal(urut, 'total', true) + ' Rerata ' + koma(Math.round(tot / Math.max(1, hari) * 10) / 10) + ' kunjungan per hari layanan (' + hari + ' hari layanan).');
    L.push('Kehadiran sesuai jadwal mencapai ' + koma(kh.pm) + '% untuk penerima manfaat dan ' + koma(kh.umum) + '% untuk pasien umum, dengan ' + kh.tidakHadir + ' kunjungan tidak hadir. Kuota hari layanan pasien umum terpakai ' + kh.kuotaPakai + ' dari ' + kh.kuotaTotal + ', dan ' + k.waitingList + ' orang masih menunggu di waiting list.');
    if (h.vasAwal != null && !d.tanpaHasil) L.push('Pada ' + h.n + ' pasien fisioterapi yang sudah memiliki asesmen dan catatan terapi, nyeri gerak rata-rata ' + (h.vasAkhir < h.vasAwal ? 'turun' : h.vasAkhir > h.vasAwal ? 'naik' : 'tetap') + ' dari ' + koma(h.vasAwal) + ' menjadi ' + koma(h.vasAkhir) + (h.barthelAwal != null ? ', sedangkan skor kemandirian (Barthel) berubah dari ' + koma(h.barthelAwal) + ' menjadi ' + koma(h.barthelAkhir) : '') + '.');
    var belum = d.capaian.filter(function (c) { return c.nilai != null && c.persen < 100; }).map(function (c) { return lc(c.nama) + ' (' + koma(c.nilai) + ' dari target ' + c.target + ')'; });
    var sudah = d.capaian.filter(function (c) { return c.nilai != null && c.persen >= 100; }).map(function (c) { return lc(c.nama); });
    if (sudah.length) L.push('Target yang sudah tercapai: ' + sudah.join(', ') + '.');
    if (belum.length) L.push('Target yang belum tercapai: ' + belum.join(', ') + '.');
    L.push(d.ikm ? 'Nilai IKM ' + koma(d.ikm.nilai) + ' (mutu ' + d.ikm.mutu + ') dari ' + d.ikm.responden + ' responden.' : 'Data IKM periode ini belum dimasukkan.');
    return L;
  }

  /** v1.37: analisis mendalam berupa paragraf (beberapa kalimat): interpretasi, bukan sekadar mengulang angka tabel. */
  function analisisRinci(d, jenis) {
    var pm = d.pm || {}, u = d.umum || {}, kh = d.kehadiran || {}, k = d.kemajuan || {}, h = d.hasil || {};
    var jum = function (a, b) { return (a || 0) + (b || 0); };
    var S = jenis === 'pm' ? pm : jenis === 'umum' ? u : { kunjungan: jum(pm.kunjungan, u.kunjungan), orang: jum(pm.orang, u.orang), asesmen: jum(pm.asesmen, u.asesmen), terapi: jum(pm.terapi, u.terapi), reasesmen: jum(pm.reasesmen, u.reasesmen), evaluasi: jum(pm.evaluasi, u.evaluasi) };
    var tot = S.kunjungan || 0;
    if (!tot) return ['Pada ' + labelPer(d) + ' belum tercatat kunjungan terapi, sehingga analisis belum dapat disusun. Pencatatan kehadiran perlu dipastikan berjalan pada periode berikutnya.'];
    var sebut = jenis === 'umum' ? 'pasien umum' : jenis === 'pm' ? 'penerima manfaat' : 'pasien dan penerima manfaat';
    var pc = function (a, b) { return b ? Math.round(a * 1000 / b) / 10 : 0; }, pk = function (a, b) { return koma(pc(a, b)) + '%'; };
    var P = [];
    // 1. Gambaran pelayanan
    var awal = pc(S.asesmen, tot), rata = S.orang ? Math.round(tot / S.orang * 10) / 10 : 0;
    var p1 = 'Pada ' + labelPer(d) + ' UPT melayani ' + S.orang + ' ' + sebut + ' dengan ' + tot + ' kunjungan terapi, yang terdiri atas ' + S.asesmen + ' asesmen, ' + S.terapi + ' terapi, ' + S.reasesmen + ' reasesmen, dan ' + S.evaluasi + ' evaluasi. ';
    p1 += awal >= 60 ? 'Porsi asesmen mencapai ' + koma(awal) + '% dari seluruh kunjungan, sehingga pelayanan pada periode ini masih didominasi tahap penilaian awal dan dampak terapi terhadap kemampuan fungsional belum dapat dinilai secara utuh. ' : S.terapi >= S.asesmen ? 'Terapi menjadi komponen terbesar, yang menandakan pelayanan sudah berjalan pada tahap intervensi dan perkembangan klien mulai dapat dipantau. ' : 'Komposisi asesmen dan terapi relatif berimbang, menandakan penerimaan klien baru berjalan bersamaan dengan intervensi bagi klien yang sudah berprogram. ';
    p1 += 'Rata-rata setiap ' + (jenis === 'umum' ? 'pasien' : 'penerima manfaat') + ' hadir ' + koma(rata) + ' kali; ' + (rata < 1.5 ? 'angka ini menunjukkan sebagian besar baru satu kali tercatat hadir sehingga kesinambungan terapi perlu dijaga agar tidak terputus pada periode berikutnya.' : 'angka ini menunjukkan kunjungan ulang sudah terjadi sehingga terapi berlangsung berkesinambungan.');
    P.push(p1);
    // 2. Beban dan sebaran
    var nilai = function (m) { return jenis === 'pm' ? m.pm : jenis === 'umum' ? m.umum : jum(m.pm, m.umum); };
    var mg = (d.minggu || []).filter(function (m) { return nilai(m) > 0; }), p2 = '';
    if (mg.length > 1) {
      var urut = mg.slice().sort(function (a, b) { return nilai(b) - nilai(a); }), tinggi = urut[0], rendah = urut[urut.length - 1];
      p2 += 'Kunjungan tertinggi terjadi pada ' + lc(tinggi.label) + ' (' + nilai(tinggi) + ' kunjungan) dan terendah pada ' + lc(rendah.label) + ' (' + nilai(rendah) + ' kunjungan). ';
      p2 += nilai(tinggi) >= nilai(rendah) * 2 ? 'Selisih yang lebar ini menandakan beban kerja terapis tidak merata antarwaktu; hari atau pekan padat berpotensi menurunkan waktu efektif per klien, sedangkan hari lengang menandakan kapasitas yang belum termanfaatkan. ' : 'Sebaran yang relatif merata menandakan kapasitas terapis dimanfaatkan stabil sepanjang periode. ';
    }
    var pl = (d.perLayanan || []).filter(function (r) { return r.total > 0; });
    if (pl.length > 1) { var tp = pl.slice().sort(function (a, b) { return b.total - a.total; })[0]; p2 += 'Layanan ' + lc(tp.layanan) + ' menyerap ' + pk(tp.total, pl.reduce(function (a, r) { return a + r.total; }, 0)) + ' kunjungan sehingga kebutuhan tenaga dan waktu terapis perlu disesuaikan dengan proporsi tersebut. '; }
    else if (pl.length === 1) p2 += 'Seluruh kunjungan pada periode ini berada pada layanan ' + lc(pl[0].layanan) + '. ';
    var pa = (d.perAsrama || []).filter(function (r) { return r.kunjungan > 0; });
    if (jenis !== 'umum' && pa.length > 1) { var ta = pa.slice().sort(function (a, b) { return b.kunjungan - a.kunjungan; })[0]; p2 += 'Dari sisi asrama, ' + ta.asrama + ' menyumbang kunjungan terbanyak (' + ta.kunjungan + ' kunjungan, ' + pk(ta.kunjungan, pa.reduce(function (a, r) { return a + r.kunjungan; }, 0)) + '), sehingga koordinasi jadwal dengan pendamping asrama tersebut menjadi kunci kelancaran layanan.'; }
    if (p2) P.push(p2.trim());
    // 3. Kehadiran
    var kv = jenis === 'pm' ? kh.pm : jenis === 'umum' ? kh.umum : null;
    var p3 = '';
    if (kv != null) p3 += 'Tingkat kehadiran terhadap jadwal ' + koma(kv) + '% tergolong ' + (kv >= 95 ? 'sangat baik' : kv >= 90 ? 'baik' : 'perlu ditingkatkan') + (kh.tidakHadir ? ', dengan ' + kh.tidakHadir + ' kunjungan tidak hadir. Ketidakhadiran berulang berisiko memutus rantai terapi dan memperlambat capaian tujuan, sehingga alasan tidak hadir perlu ditelusuri bersama pendamping atau keluarga. ' : '; seluruh kunjungan terjadwal terlaksana sehingga tidak ditemukan hambatan kehadiran yang berarti. ');
    else if (kh.pm != null && kh.umum != null) p3 += 'Kehadiran penerima manfaat mencapai ' + koma(kh.pm) + '% dan pasien umum ' + koma(kh.umum) + '%; ' + (kh.pm >= kh.umum ? 'penerima manfaat yang tinggal di asrama cenderung lebih patuh karena terdampingi, sedangkan pasien umum bergantung pada kemandirian dan transportasi sendiri. ' : 'pasien umum justru lebih patuh dibanding penerima manfaat, sehingga pendampingan di asrama perlu dievaluasi. ');
    if (kh.reasJadwal) p3 += 'Reasesmen terlaksana ' + kh.reasTepat + ' dari ' + kh.reasJadwal + ' yang dijadwalkan (' + pk(kh.reasTepat, kh.reasJadwal) + '); ' + (kh.reasTepat < kh.reasJadwal ? 'keterlambatan reasesmen dapat menunda penyesuaian program terapi dan perlu dikejar.' : 'ketepatan ini menjaga program terapi tetap sesuai kondisi klien.') + ' ';
    if (jenis !== 'pm' && kh.kuotaTotal) p3 += 'Kuota pasien umum terpakai ' + kh.kuotaPakai + ' dari ' + kh.kuotaTotal + (kh.kuotaPakai >= kh.kuotaTotal ? ', artinya kapasitas sudah penuh sehingga antrean perlu diatur melalui waiting list.' : ', sehingga masih tersedia ruang untuk pasien baru.') + ' ';
    if (kh.tungguHari != null && jenis !== 'pm') p3 += 'Rata-rata waktu tunggu pasien umum sampai terapi pertama sekitar ' + koma(kh.tungguHari) + ' hari.';
    if (p3.trim()) P.push(p3.trim());
    // 4. Kemajuan program
    var p4 = '';
    if (jenis !== 'umum' && k.programPM) {
      p4 += 'Dari ' + k.programPM + ' program penerima manfaat, ' + k.pmAsesmen + ' (' + pk(k.pmAsesmen, k.programPM) + ') telah menuntaskan asesmen, ' + k.pmReasesmen + ' telah menjalani reasesmen, dan ' + k.pmEvaluasi + ' telah dievaluasi. ';
      if (k.pmAsesmen >= k.programPM && !k.pmReasesmen) p4 += 'Seluruh program berada di ujung tahap asesmen dan belum memasuki fase reasesmen, kondisi yang wajar pada awal siklus program namun menuntut jadwal terapi segera disusun agar tidak ada penerima manfaat yang menunggu tanpa layanan. ';
      if (k.terapiJadwal) p4 += 'Terapi terlaksana ' + k.terapiHadir + ' dari ' + k.terapiJadwal + ' yang dijadwalkan (' + pk(k.terapiHadir, k.terapiJadwal) + '), ' + (k.terapiHadir >= k.terapiJadwal ? 'artinya jadwal terapi berjalan sesuai rencana.' : 'sehingga sisa sesi perlu dijadwalkan ulang.') + ' ';
      if (k.pmSelesaiTerapi) p4 += k.pmSelesaiTerapi + ' program telah menyelesaikan terapi dan perlu ditindaklanjuti dengan surat keterangan serta program latihan mandiri. ';
      if (k.insidentalKunjungan) p4 += 'Terdapat ' + k.insidentalKunjungan + ' kunjungan terapi insidental dari ' + k.insidentalPM + ' penerima manfaat; kunjungan di luar jadwal ini menandakan kebutuhan terapi yang muncul sewaktu-waktu, dan bila berulang pada orang yang sama, perlu dipertimbangkan masuk program reguler. ';
    }
    if (jenis !== 'pm' && k.umumTotal) p4 += 'Pada pasien umum, ' + (k.umumMaks || 0) + ' dari ' + k.umumTotal + ' pasien telah mencapai batas kunjungan, ' + (k.waitingList ? k.waitingList + ' pasien masih menunggu pada waiting list, sehingga penambahan kursi atau pengaturan ulang jadwal perlu dipertimbangkan.' : 'dan tidak ada pasien yang menunggu pada waiting list.');
    if (p4.trim()) P.push(p4.trim());
    // 5. Karakteristik penerima
    var p5 = '';
    var sp = d.skalaPrioritas && d.skalaPrioritas.baris ? d.skalaPrioritas.baris.filter(function (r) { return r.jumlah > 0; }) : [];
    if (jenis !== 'umum' && sp.length) {
      var berat = sp.filter(function (r) { return lc(r.nama) === 'berat'; })[0];
      p5 += 'Menurut skala prioritas terapi, penerima manfaat terdiri atas ' + sp.map(function (r) { return lc(r.nama) + ' ' + r.jumlah + ' orang (' + koma(r.persen) + '%)'; }).join(', ') + '. ' + (berat && berat.persen >= 30 ? 'Proporsi prioritas berat yang besar menuntut frekuensi terapi lebih sering dan pemantauan ketat, sehingga kapasitas terapis perlu diprioritaskan bagi kelompok ini. ' : 'Kelompok berprioritas ringan dan sedang dapat dijadwalkan lebih fleksibel sehingga kapasitas terapis dapat diarahkan bagi kelompok berat. ');
    }
    if (jenis !== 'umum' && d.disabilitas && d.disabilitas.length) p5 += 'Jenis disabilitas terbanyak adalah ' + d.disabilitas.slice(0, 3).map(function (r) { return lc(r.nama) + ' (' + r.jumlah + ' orang)'; }).join(', ') + ', yang menjadi dasar penyiapan alat bantu, materi latihan, dan keahlian terapis yang dibutuhkan.';
    if (jenis !== 'pm' && d.desil && d.desil.length) { var td = d.desil.slice().sort(function (a, b) { return b.jumlah - a.jumlah; })[0]; p5 += ' Pasien umum paling banyak berasal dari desil ' + td.desil + ' (' + td.jumlah + ' orang), sehingga sasaran layanan sesuai dengan kelompok yang berhak menurut ketentuan.'; }
    if (p5.trim()) P.push(p5.trim());
    // 6. Hasil terapi
    if (!d.tanpaHasil) {
      var p6 = '';
      if (h.n && h.vasAwal != null && h.vasAkhir != null) {
        var dv = Math.round((h.vasAwal - h.vasAkhir) * 10) / 10;
        p6 += 'Pada ' + h.n + ' klien fisioterapi yang memiliki data awal dan terakhir, nyeri gerak (VAS) rata-rata ' + (dv > 0 ? 'turun ' + koma(dv) + ' poin' : dv < 0 ? 'naik ' + koma(-dv) + ' poin' : 'tidak berubah') + ' dari ' + koma(h.vasAwal) + ' menjadi ' + koma(h.vasAkhir) + '. ' + (dv > 0 ? 'Penurunan ini searah dengan tujuan terapi, namun masih perlu dipastikan konsisten pada penilaian berikutnya. ' : 'Perubahan ini perlu dikaji, termasuk kemungkinan penyesuaian program intervensi. ');
        if (h.barthelAwal != null && h.barthelAkhir != null) p6 += 'Kemandirian menurut Indeks Barthel rata-rata ' + (h.barthelAkhir > h.barthelAwal ? 'meningkat' : h.barthelAkhir < h.barthelAwal ? 'menurun' : 'tetap') + ' dari ' + koma(h.barthelAwal) + ' menjadi ' + koma(h.barthelAkhir) + '. ';
        p6 += 'Perbandingan ini baru bermakna bila klien telah dinilai lebih dari satu kali, sehingga konsistensi reasesmen menentukan kualitas penilaian efektivitas terapi.';
      } else p6 += 'Belum terdapat pasangan data awal dan terakhir (VAS dan Indeks Barthel) yang dapat dibandingkan pada periode ini karena sebagian besar klien baru menjalani asesmen. Efektivitas terapi baru dapat dinilai setelah reasesmen dan evaluasi dilaksanakan, sehingga pengisian data ukur pada setiap penilaian harus dijaga.';
      P.push(p6);
    }
    // 7. Rekomendasi
    var tl = [];
    if (kv != null && kv < 90) tl.push('menindaklanjuti ketidakhadiran bersama pendamping atau keluarga');
    if (kh.reasJadwal && kh.reasTepat < kh.reasJadwal) tl.push('mengejar reasesmen yang tertunda');
    if (jenis !== 'umum' && k.terapiJadwal && k.terapiHadir < k.terapiJadwal) tl.push('menjadwalkan ulang sesi terapi yang belum terlaksana');
    if (jenis !== 'umum' && k.programPM && k.pmAsesmen >= k.programPM && !k.pmReasesmen) tl.push('menyusun jadwal terapi bagi seluruh penerima manfaat yang telah selesai asesmen');
    if (jenis !== 'umum' && k.insidentalKunjungan) tl.push('mengevaluasi kebutuhan program reguler bagi penerima manfaat dengan terapi insidental berulang');
    if (jenis !== 'pm' && k.waitingList) tl.push('mengatur kursi bagi ' + k.waitingList + ' pasien pada waiting list');
    if (mg.length > 1 && nilai(mg.slice().sort(function (a, b) { return nilai(b) - nilai(a); })[0]) >= nilai(mg.slice().sort(function (a, b) { return nilai(a) - nilai(b); })[0]) * 2) tl.push('menyeimbangkan beban jadwal antarhari');
    P.push('Berdasarkan uraian tersebut, ' + (tl.length ? 'tindak lanjut yang diusulkan adalah ' + tl.join('; ') + '. Pelayanan tetap dilanjutkan sesuai program dengan pemantauan kemajuan setiap bulan.' : 'tidak ditemukan hambatan yang menonjol sehingga pelayanan dilanjutkan sesuai program dengan pemantauan kemajuan setiap bulan, termasuk pencatatan data ukur secara lengkap untuk menilai efektivitas terapi.'));
    return P;
  }

  /** Analisis laporan khusus penerima manfaat (SIMKEDA): tanpa pasien umum. */
  /** Analisis laporan khusus pasien umum (v1.12). */
  function analisisUmum(d) { return analisisRinci(d, 'umum'); }
  function analisisUmumDasar(d) {
    var L = [], u = d.umum, h = d.hasil, kh = d.kehadiran, k = d.kemajuan;
    if (!u.kunjungan) return ['Pada ' + labelPer(d) + ' belum ada kunjungan pasien umum yang tercatat.'];
    L.push('Pada ' + labelPer(d) + ' tercatat ' + u.kunjungan + ' kunjungan pasien umum dari ' + u.orang + ' orang, terdiri dari ' + u.asesmen + ' asesmen, ' + u.terapi + ' terapi, ' + u.reasesmen + ' reasesmen, dan ' + u.evaluasi + ' evaluasi.');
    var urut = d.perLayanan.slice().sort(function (a, b) { return b.umum - a.umum; });
    if (urut[0].umum) L.push(terbanyakKal(urut, 'umum', false));
    L.push('Kehadiran sesuai jadwal mencapai ' + koma(kh.umum) + '% dengan ' + kh.tidakHadir + ' kunjungan tidak hadir. Kuota hari layanan umum terpakai ' + kh.kuotaPakai + ' dari ' + kh.kuotaTotal + ' kursi.');
    if (k.umumTotal) L.push(k.umumMaks + ' dari ' + k.umumTotal + ' pasien-layanan telah menyelesaikan kunjungan maksimal. Waiting list berisi ' + k.waitingList + ' orang.');
    if (h.vasAwal != null && !d.tanpaHasil) L.push('Pada ' + h.n + ' pasien fisioterapi umum, nyeri gerak rata-rata ' + (h.vasAkhir < h.vasAwal ? 'turun' : h.vasAkhir > h.vasAwal ? 'naik' : 'tetap') + ' dari ' + koma(h.vasAwal) + ' menjadi ' + koma(h.vasAkhir) + '.');
    var belum = d.capaian.filter(function (c) { return c.nilai != null && c.persen < 100; }).map(function (c) { return lc(c.nama) + ' (' + koma(c.persen) + '% dari target)'; });
    if (belum.length) L.push('Indikator yang belum mencapai target: ' + belum.join(', ') + '.');
    return L;
  }

  function analisisPM(d) { return analisisRinci(d, 'pm'); }
  function analisisPMDasar(d) {
    var L = [], pm = d.pm, h = d.hasil, kh = d.kehadiran, k = d.kemajuan, cak = d.asrama ? ' di asrama ' + d.asrama : '';
    if (!pm.kunjungan) return ['Pada ' + labelPer(d) + ' belum ada kunjungan terapi penerima manfaat' + cak + ' yang tercatat.'];
    L.push('Pada ' + labelPer(d) + ' tercatat ' + pm.kunjungan + ' kunjungan terapi penerima manfaat' + cak + ' dari ' + pm.orang + ' orang, terdiri dari ' + pm.asesmen + ' asesmen, ' + pm.terapi + ' terapi, ' + pm.reasesmen + ' reasesmen, dan ' + pm.evaluasi + ' evaluasi.');
    var urut = d.perLayanan.slice().sort(function (a, b) { return b.pm - a.pm; });
    L.push(terbanyakKal(urut, 'pm', true));
    if (!d.asrama && d.perAsrama && d.perAsrama.length) {
      var ua = d.perAsrama.slice().sort(function (a, b) { return b.kunjungan - a.kunjungan; });
      L.push('Menurut asrama, kunjungan terbanyak berasal dari ' + ua[0].asrama + ' (' + ua[0].kunjungan + ' kunjungan, ' + ua[0].orang + ' orang)' + (ua.length > 1 ? ', sedangkan paling sedikit dari ' + ua[ua.length - 1].asrama + ' (' + ua[ua.length - 1].kunjungan + ' kunjungan)' : '') + '.');
      var rendah = d.perAsrama.filter(function (a) { return a.kunjungan + a.tidakHadir > 0 && a.kehadiran < 90; }).map(function (a) { return a.asrama + ' (' + koma(a.kehadiran) + '%)'; });
      if (rendah.length) L.push('Kehadiran di bawah 90% terjadi pada ' + rendah.join(', ') + '.');
    }
    L.push('Kehadiran sesuai jadwal mencapai ' + koma(kh.pm) + '%, dengan ' + kh.tidakHadir + ' kunjungan tidak hadir. Reasesmen terlaksana ' + kh.reasTepat + ' dari ' + kh.reasJadwal + ' yang dijadwalkan.');
    L.push('Dari ' + k.programPM + ' program terapi penerima manfaat, ' + k.pmAsesmen + ' telah menyelesaikan asesmen, ' + k.pmReasesmen + ' menyelesaikan reasesmen, dan ' + k.pmEvaluasi + ' telah dievaluasi.');
    if (h.vasAwal != null && !d.tanpaHasil) L.push('Pada ' + h.n + ' penerima manfaat fisioterapi yang sudah memiliki asesmen dan catatan terapi, nyeri gerak rata-rata ' + (h.vasAkhir < h.vasAwal ? 'turun' : h.vasAkhir > h.vasAwal ? 'naik' : 'tetap') + ' dari ' + koma(h.vasAwal) + ' menjadi ' + koma(h.vasAkhir) + (h.barthelAwal != null ? ', sedangkan skor kemandirian (Barthel) berubah dari ' + koma(h.barthelAwal) + ' menjadi ' + koma(h.barthelAkhir) : '') + '.');
    if (h.goalPM.selesai) L.push('Layanan yang diakhiri periode ini: ' + h.goalPM.tercapai + ' dari ' + h.goalPM.selesai + ' penerima manfaat mencapai tujuan terapi.');
    return L;
  }

  var FONT = "font-family:'Times New Roman',Times,serif;color:#000;";
  var TD = 'border:1px solid #000;padding:3px 6px;', TH = TD + 'font-weight:700;text-align:center;background:#f2f2f2;';
  function tabel(kepala, baris, lebar, rata) {
    return '<table style="' + FONT + 'border-collapse:collapse;width:100%;font-size:11pt;margin:4px 0 10px;page-break-inside:avoid;"><thead><tr>' +
      kepala.map(function (h, i) { return '<th style="' + TH + (lebar && lebar[i] ? 'width:' + lebar[i] + ';' : '') + '">' + e(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      baris.map(function (r) { var tebal = r._tebal; return '<tr>' + r.cells.map(function (c, i) { return '<td style="' + TD + (rata && rata[i] ? 'text-align:' + rata[i] + ';' : '') + (tebal ? 'font-weight:700;' : '') + '">' + e(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function b(cells, tebal) { return { cells: cells, _tebal: !!tebal }; }
  function jdl(t) { return '<div style="' + FONT + 'font-weight:700;font-size:12pt;margin:14px 0 4px;page-break-after:avoid;">' + e(t) + '</div>'; }
  function para(t) { return '<p style="' + FONT + 'font-size:12pt;text-align:justify;line-height:1.5;margin:0 0 6px;text-indent:28px;">' + e(t) + '</p>'; }
  /** v1.39: baris Kemajuan program SATU sumber untuk layar, PDF, Word dan Excel. jenis = 'pm' | 'umum'. Penyebut reasesmen/evaluasi PM = program yang memang memerlukannya (programR / programE). */
  function kemajuanBaris(d, jenis) {
    var k = d.kemajuan || {}, dr = k.programR != null ? k.programR : k.programPM, de = k.programE != null ? k.programE : k.programPM;
    if (jenis === 'umum') return [['Menyelesaikan asesmen', k.umumAsesmen, k.umumTotal], ['Menyelesaikan reasesmen', k.umumReasesmen, k.umumTotal], ['Telah dievaluasi', k.umumEvaluasi, k.umumTotal], ['Menyelesaikan terapi', k.umumSelesaiTerapi, k.umumTotal], ['Terapi terlaksana dari yang dijadwalkan', k.umumTerapiHadir, k.umumTerapiJadwal], ['Menyelesaikan kunjungan maksimal', k.umumMaks, k.umumTotal]];
    return [['Menyelesaikan asesmen', k.pmAsesmen, k.programPM], ['Menyelesaikan reasesmen', k.pmReasesmen, dr], ['Telah dievaluasi', k.pmEvaluasi, de], ['Menyelesaikan terapi', k.pmSelesaiTerapi, k.programPM], ['Terapi terlaksana dari yang dijadwalkan', k.terapiHadir, k.terapiJadwal]].concat(k.insidentalKunjungan ? [['Terapi insidental (kunjungan dan PM)', k.insidentalKunjungan, k.insidentalPM]] : []);
  }
  function ket(t) { return '<div style="' + FONT + 'font-size:10pt;font-style:italic;margin:-6px 0 10px;">' + e(t) + '</div>'; }

  /** v1.25: nama layanan untuk judul ("LAYANAN TERAPI" bila semua layanan) dan untuk kalimat. */
  /** v1.27: kolom layanan pada tabel per asrama: hanya layanan terpilih (semua bila gabungan). */
  var KOL_LAY = [['Fisioterapi', 'Fisioterapi', 'fisio'], ['Terapi okupasi', 'Okupasi', 'okupasi'], ['Terapi wicara', 'Wicara', 'wicara']];
  function kolLay(d) { return KOL_LAY.filter(function (k) { return !d.layanan || d.layanan === k[0]; }); }
  function namaLap(d) { return d.layanan ? String(d.layanan).toUpperCase() : 'LAYANAN TERAPI'; }
  function namaLayananKal(d) { return d.layanan ? '(' + lc(d.layanan) + ')' : '(fisioterapi, terapi okupasi, dan terapi wicara)'; }

  /**
   * Dokumen laporan dinas (resmi). o = {kop: html kop surat, instansi, kota, tanggal: 'yyyy-mm-dd' atau Date,
   *   mengetahui:{jabatan,nama,nip}, pembuat:{jabatan,nama,nip}, kepala:{jabatan,nama,nip} (opsional)}
   */
  function dinasHtmlDasar(d, o) {
    o = o || {};
    if (d.hanyaPM) return dinasPMHtml(d, o);
    if (d.hanyaUmum) return dinasUmumHtml(d, o);
    var HL = 'ABCDEFGHIJKL', hn = 0, H = function (t) { return jdl(HL.charAt(hn++) + '. ' + t); };
    var pm = d.pm, um = d.umum, k = d.kemajuan, h = d.hasil, kh = d.kehadiran, bln = labelPer(d), tgl = o.tanggal instanceof Date ? o.tanggal : (o.tanggal ? new Date(o.tanggal + 'T12:00:00') : new Date());
    var inst = o.instansi || 'UPT Rehabilitasi Sosial Disabilitas Ganda, Sensorik Rungu Wicara dan Fisik';
    var x = '<div style="' + FONT + 'font-size:12pt;">' + (o.kop || '');
    var GF = grafikDaftar(d), ng = 0, gb = function (id) { var g = GF.filter(function (q) { return q.id === id; })[0]; return g ? gambarBlok(g, ++ng) : ''; };
    x += '<div style="' + FONT + 'text-align:center;font-weight:700;font-size:13pt;margin:14px 0 2px;">LAPORAN PELAKSANAAN ' + namaLap(d) + '</div><div style="' + FONT + 'text-align:center;font-weight:700;font-size:12pt;margin-bottom:12px;">' + (d.periode && d.periode.jenis === 'hari' ? 'TANGGAL ' : d.periode && d.periode.jenis === 'minggu' ? '' : 'BULAN ') + e(bln.toUpperCase()) + '</div>';

    x += H('PENDAHULUAN');
    x += para('Laporan ini disusun sebagai pertanggungjawaban pelaksanaan layanan terapi ' + namaLayananKal(d) + ' bagi penerima manfaat dan pasien umum di ' + inst + ' selama ' + kataBulan(d) + bln + '.');
    var at = aturan(o);
    x += para('Penerima manfaat dilayani pada hari ' + daftarHari(at.hariPm) + ' dengan program ' + kali(at.pmA) + ' asesmen, ' + kali(at.pmR) + ' reasesmen, dan ' + kali(at.pmE) + ' evaluasi. Pasien umum dilayani pada hari ' + daftarHari(at.hariUmum) + ' dengan sistem inden, persyaratan desil ' + at.desilMin + ' sampai ' + at.desilMax + ', dan paling banyak ' + kali(at.maksUmum) + ' kunjungan. Kunjungan penerima manfaat dan pasien umum dihitung terpisah.');
    x += para('Sumber data adalah catatan layanan pada aplikasi TERAVIA (pendaftaran, jadwal, kehadiran, asesmen, dan catatan terapi) serta data penerima manfaat pada SIMKEDA.');

    x += H('PELAKSANAAN LAYANAN');
    x += tabel(['Kategori', 'Kunjungan', 'Orang', 'Asesmen', 'Terapi', 'Reasesmen', 'Evaluasi'], [
      b(['Penerima manfaat', pm.kunjungan, pm.orang, pm.asesmen, pm.terapi, pm.reasesmen, pm.evaluasi]),
      b(['Pasien umum', um.kunjungan, um.orang, um.asesmen, um.terapi, um.reasesmen, um.evaluasi]),
      b(['Jumlah', d.totalKunjungan, pm.orang + um.orang, pm.asesmen + um.asesmen, pm.terapi + um.terapi, pm.reasesmen + um.reasesmen, pm.evaluasi + um.evaluasi], true)
    ], ['27%'], ['', 'center', 'center', 'center', 'center', 'center', 'center']);
    x += ket('Tabel 1. Rekapitulasi kunjungan hadir per kategori.');
    x += tabel(['Disiplin', 'Penerima manfaat', 'Pasien umum', 'Total', 'Pasien', 'Tidak hadir', 'Kehadiran (%)'], d.perLayanan.map(function (r) { return b([r.layanan, r.pm, r.umum, r.total, r.pasien, r.tidakHadir, koma(r.kehadiran)]); }).concat([b(['Jumlah', pm.kunjungan, um.kunjungan, d.totalKunjungan, '', kh.tidakHadir, ''], true)]), ['24%'], ['', 'center', 'center', 'center', 'center', 'center', 'center']);
    x += ket('Tabel 2. Kunjungan hadir per disiplin.'); x += gb('disiplin');
    x += tabel([satuan(d), 'Penerima manfaat', 'Pasien umum', 'Jumlah'], d.minggu.map(function (w) { return b([w.label, w.pm, w.umum, w.pm + w.umum]); }), ['34%'], ['', 'center', 'center', 'center']);
    x += ket('Tabel 3. Kunjungan hadir per ' + satuan(d).toLowerCase() + '.'); x += gb('pekan');

    x += H('KEMAJUAN PROGRAM');
    x += tabel(['Indikator', 'PM capaian', 'PM dari', 'Umum capaian', 'Umum dari'], [
      b(['Menyelesaikan asesmen', k.pmAsesmen, k.programPM, k.umumAsesmen, k.umumTotal]),
      b(['Menyelesaikan reasesmen', k.pmReasesmen, k.programR != null ? k.programR : k.programPM, k.umumReasesmen, k.umumTotal]),
      b(['Telah dievaluasi', k.pmEvaluasi, k.programE != null ? k.programE : k.programPM, k.umumEvaluasi, k.umumTotal]),
      b(['Menyelesaikan terapi', k.pmSelesaiTerapi, k.programPM, k.umumSelesaiTerapi, k.umumTotal]),
      b(['Terapi terlaksana dari yang dijadwalkan', k.terapiHadir, k.terapiJadwal, k.umumTerapiHadir, k.umumTerapiJadwal]),
      b(['Menyelesaikan kunjungan maksimal', '-', '-', k.umumMaks, k.umumTotal]), b(['Waiting list (orang)', '-', '-', k.waitingList, '-'])
    ], ['36%'], ['', 'center', 'center', 'center', 'center']);
    x += ket('Tabel 4. Kemajuan program layanan.');

    if (!d.tanpaHasil) {
      x += H('HASIL TERAPI');
      x += tabel(['Indikator', 'Awal', 'Terakhir'], [
        b(['Nyeri gerak (VAS), rerata, ' + h.n + ' pasien fisioterapi', h.vasAwal == null ? '-' : koma(h.vasAwal), h.vasAkhir == null ? '-' : koma(h.vasAkhir)]),
        b(['Kemandirian (Indeks Barthel), rerata', h.barthelAwal == null ? '-' : koma(h.barthelAwal), h.barthelAkhir == null ? '-' : koma(h.barthelAkhir)])
      ], ['62%'], ['', 'center', 'center']);
      x += para('Layanan yang diakhiri pada periode ini: penerima manfaat mencapai tujuan terapi ' + h.goalPM.tercapai + ' dari ' + h.goalPM.selesai + ' orang; pasien umum selesai sesuai rencana ' + h.goalUmum.tercapai + ' dari ' + h.goalUmum.selesai + ' orang.'); x += gb('hasil');
    }

    x += H('KEHADIRAN DAN ANTREAN');
    x += tabel(['Indikator', 'Nilai'], [
      b(['Kehadiran penerima manfaat', koma(kh.pm) + '%']), b(['Kehadiran pasien umum', koma(kh.umum) + '%']), b(['Kunjungan tidak hadir', kh.tidakHadir]),
      b(['Rata-rata tunggu inden pasien umum', kh.tungguHari == null ? '-' : koma(kh.tungguHari) + ' hari']), b(['Reasesmen terlaksana dari yang dijadwalkan', kh.reasTepat + ' dari ' + kh.reasJadwal]), b(['Kuota hari layanan umum terpakai', kh.kuotaPakai + ' dari ' + kh.kuotaTotal])
    ], ['62%'], ['', 'center']);


    if (d.capaian && d.capaian.length) {
      x += H('CAPAIAN TARGET');
      x += tabel(['Indikator', 'Target', 'Realisasi', 'Persen', 'Keterangan'], d.capaian.map(function (c) { return b([c.nama, c.target + ' ' + c.satuan, c.nilai == null ? '-' : koma(c.nilai) + ' ' + c.satuan, c.nilai == null ? '-' : koma(c.persen) + '%', c.nilai == null ? 'Belum ada data' : c.persen >= 100 ? 'Tercapai' : 'Belum tercapai']); }), ['34%', '15%', '17%', '12%', '22%'], ['', 'center', 'center', 'center', 'center']);
    }

    if ((d.insidental || []).length) { x += H('TERAPI INSIDENTAL PENERIMA MANFAAT'); x += insidentalTabelHtml(d); }
    x += H('ANALISIS');
    analisisTeks(d).forEach(function (t) { x += para(t); });

    var belum = (d.capaian || []).filter(function (c) { return c.nilai != null && c.persen < 100; });
    x += H('KESIMPULAN DAN TINDAK LANJUT');
    x += para('Layanan terapi pada ' + kataBulan(d) + bln + ' telah dilaksanakan sebanyak ' + d.totalKunjungan + ' kunjungan hadir. ' + (belum.length ? 'Terdapat ' + belum.length + ' indikator yang belum mencapai target, yaitu ' + belum.map(function (c) { return lc(c.nama); }).join(', ') + '.' : (d.capaian && d.capaian.length ? 'Seluruh indikator yang tersedia datanya telah mencapai target.' : '')));
    var tl = [];
    if (belum.length) tl.push('Meningkatkan pencapaian indikator yang belum memenuhi target pada bulan berikutnya.');
    if (k.waitingList > 0) tl.push('Menindaklanjuti ' + k.waitingList + ' orang pada waiting list sesuai kursi yang tersedia.');
    if (kh.tidakHadir > 0) tl.push('Memperkuat pengingat jadwal untuk menekan kunjungan tidak hadir.');
    if (!tl.length) tl.push('Mempertahankan mutu dan kelancaran pelayanan.');
    x += '<ol style="' + FONT + 'font-size:12pt;line-height:1.5;margin:0 0 6px;padding-left:44px;text-align:justify;">' + tl.map(function (t) { return '<li>' + e(t) + '</li>'; }).join('') + '</ol>';

    // penutup dan tanda tangan selalu satu halaman (tanda tangan tidak terpisah sendirian)
    x += '<div style="page-break-inside:avoid;break-inside:avoid;">' + H('PENUTUP') + para('Demikian laporan ini disusun untuk dipergunakan sebagaimana mestinya.') + ttdDinasIsi(o, tgl) + '</div></div>';
    return x;
  }

  /**
   * v1.25: lampiran dokumentasi pelaksanaan terapi. d.dokumentasi = status tiap hari layanan (dari server);
   * o.dokumentasi = foto siap cetak [{tanggal, layanan, keterangan, src (data URL JPEG), w, h}]. Tanpa keduanya tidak ada lampiran.
   */
  function dokumentasiHtml(d, o) {
    var dk = d.dokumentasi, foto = (o && o.dokumentasi) || [];
    if (!dk || (!dk.hari.length && !foto.length)) return '';
    var x = '<div style="' + FONT + 'font-size:12pt;page-break-before:always;break-before:page;">';
    x += jdl(((d.hanyaPM || d.hanyaUmum) && d.rincianPM && d.rincianPM.length ? 'LAMPIRAN II' : 'LAMPIRAN') + '. DOKUMENTASI PELAKSANAAN TERAPI');
    x += para('Foto berikut merupakan bukti bahwa ' + (d.layanan ? lc(d.layanan) : 'layanan terapi') + ' telah dilaksanakan pada tanggal yang tercantum, periode ' + labelPer(d) + '. Setiap hari layanan didokumentasikan sekurang-kurangnya satu foto.');
    if (dk.hari.length) {
      x += tabel(['Tanggal', 'Layanan', 'Kunjungan hadir', 'Foto', 'Keterangan'], dk.hari.map(function (h) {
        return b([tglId(h.tanggal), h.layanan, h.hadir, h.foto, h.foto ? 'Terdokumentasi' : (h.hadir ? 'Belum ada dokumentasi' : '-')]);
      }), ['22%', '22%', '16%', '10%', '30%'], ['', '', 'center', 'center', '']);
    }
    var grup = [], peta = {};
    foto.forEach(function (f) { var k = f.tanggal + '|' + f.layanan; if (!peta[k]) { peta[k] = { tanggal: f.tanggal, layanan: f.layanan, daftar: [] }; grup.push(peta[k]); } peta[k].daftar.push(f); });
    grup.forEach(function (g) {
      x += '<div style="' + FONT + 'font-weight:700;font-size:12pt;margin:12px 0 4px;page-break-after:avoid;">' + e(tglId(g.tanggal)) + ' · ' + e(g.layanan) + '</div>';
      for (var i = 0; i < g.daftar.length; i += 2) {
        x += '<table style="' + FONT + 'width:100%;border-collapse:collapse;margin:0 0 6px;page-break-inside:avoid;"><tr>';
        [g.daftar[i], g.daftar[i + 1]].forEach(function (f) {
          x += '<td style="width:50%;text-align:center;vertical-align:top;border:none;padding:2px;">' + (f ? '<img src="' + f.src + '" style="width:250px;" alt="Dokumentasi terapi"><div style="' + FONT + 'font-size:10pt;">' + e(f.keterangan || '') + '</div>' : '') + '</td>';
        });
        x += '</tr></table>';
      }
    });
    return x + '</div>';
  }
  /** Laporan dinas lengkap: isi laporan + (bila ada) lampiran dokumentasi. */
  function dinasHtml(d, o) {
    var isi = dinasHtmlDasar(d, o), lampR = rincianLampiranHtml(d, o), lamp = dokumentasiHtml(d, o);
    return isi + lampR + lamp;
  }

  function ttdDinas(o, tgl) {
    return '<div style="page-break-inside:avoid;break-inside:avoid;">' + ttdDinasIsi(o, tgl) + '</div>';   // semua tanda tangan tetap satu halaman
  }
  function ttdDinasIsi(o, tgl) {
    var m = o.mengetahui || {}, p = o.pembuat || {}, k = o.kepala || {};
    var blok = function (atas, jab, nama, nip, lebar, gbr) { return '<td style="width:' + lebar + ';text-align:center;vertical-align:top;border:none;">' + atas + '<div>' + e(jab || '') + '</div><div style="height:78px;text-align:center;">' + (/^data:image\/png;base64,/.test(gbr || '') ? '<img class="ttd-img" src="' + gbr + '" style="height:70px;">' : '') + '</div><div style="font-weight:700;text-decoration:underline;">' + e(nama || '..............................') + '</div>' + (nip ? '<div>NIP. ' + e(nip) + '</div>' : '') + '</td>'; };
    var tr = (o.terapis || []).filter(function (z) { return z && (z.nama || z.jabatan); });
    var tglBlok = '<div>' + e(o.kota || 'Pasuruan') + ', ' + tglPanjang(tgl) + '</div>';
    var h, nT = tr.length;
    if (nT >= 1 && nT <= 3) {   // v1.38: terapis sejajar dengan Kepala Seksi dan pembuat dalam satu baris
      var wd = Math.floor(100 / (nT + 2)) + '%', fz = nT === 1 ? '12pt' : '11pt';
      h = '<table style="' + FONT + 'width:100%;border-collapse:collapse;font-size:' + fz + ';margin-top:18px;page-break-inside:avoid;"><tr>' +
        blok('<div>Mengetahui,</div>', m.jabatan || 'Kepala Seksi Pelayanan Sosial', m.nama, m.nip, wd, m.ttd) +
        tr.map(function (z, i2) { return blok(i2 === 0 ? '<div>Terapis pelaksana,</div>' : '<div>&nbsp;</div>', z.jabatan, z.nama, z.nip, wd, z.ttd); }).join('') +
        blok(tglBlok, p.jabatan || 'Pelaksana Layanan Terapi', p.nama, p.nip, wd, p.ttd) + '</tr></table>';
    } else {
      h = '<table style="' + FONT + 'width:100%;border-collapse:collapse;font-size:12pt;margin-top:18px;page-break-inside:avoid;"><tr>' +
        blok('<div>Mengetahui,</div>', m.jabatan || 'Kepala Seksi Pelayanan Sosial', m.nama, m.nip, '50%', m.ttd) +
        blok(tglBlok, p.jabatan || 'Pelaksana Layanan Terapi', p.nama, p.nip, '50%', p.ttd) + '</tr></table>';
      if (nT) { var lb = Math.floor(100 / nT) + '%'; h += '<table style="' + FONT + 'width:100%;border-collapse:collapse;font-size:12pt;margin-top:10px;page-break-inside:avoid;"><tr>' + tr.map(function (z2, i2) { return blok(i2 === 0 ? '<div>Terapis pelaksana,</div>' : '<div>&nbsp;</div>', z2.jabatan, z2.nama, z2.nip, lb, z2.ttd); }).join('') + '</tr></table>'; }
    }
    // Kepala UPT (bila diisi di Admin → Aturan): tanda tangan di tengah, di bawah penandatangan lain
    if (k.nama || k.jabatan) h += '<table style="' + FONT + 'width:100%;border-collapse:collapse;font-size:12pt;margin-top:10px;page-break-inside:avoid;"><tr><td style="width:25%;border:none;"></td>' + blok('<div>Menyetujui,</div>', k.jabatan || 'Kepala UPT', k.nama, k.nip, '50%', k.ttd) + '<td style="width:25%;border:none;"></td></tr></table>';
    return h;
  }

  /** v1.29: tabel "Rincian per penerima manfaat" (landscape): Ass / Terapi 1 / 2 / 3 masing-masing VAS, MMT, ROM, lalu Hasil akhir. */
  function hasilAkhirLayanan(l) { return l.selesai ? l.selesai : 'Masih berjalan'; }
  function rincianTabelHtml(d) {
    var gab = !d.layanan;   // kolom Layanan hanya untuk laporan gabungan
    var TH2 = TH.replace(/font-size:[^;]+;/, '') + 'font-size:8pt;', TD2 = TD.replace(/font-size:[^;]+;/, '') + 'font-size:8pt;vertical-align:top;';
    var th = function (v, cs, rs) { return '<th style="' + TH2 + 'text-align:center;vertical-align:middle;" ' + (cs ? 'colspan="' + cs + '" ' : '') + (rs ? 'rowspan="' + rs + '"' : '') + '>' + e(v) + '</th>'; };
    // v1.35: sel Nama, Diagnosa, Layanan, Hasil akhir digabung dua baris (rowspan; Word memakai vMerge), tanpa kolom kosong
    var h = '<table style="' + FONT + 'border-collapse:collapse;width:100%;margin:4px 0 10px;"><thead style="display:table-header-group;"><tr>' + th('Nama', 0, 2) + th('Diagnosa', 0, 2) + (gab ? th('Layanan', 0, 2) : '') + th('Asesmen', 3) + th('Terapi 1', 3) + th('Terapi 2', 3) + th('Terapi 3', 3) + th('Hasil akhir', 0, 2) + '</tr><tr>' + [0, 1, 2, 3].map(function () { return th('VAS') + th('MMT') + th('ROM'); }).join('') + '</tr></thead><tbody>';
    (d.rincianPM || []).forEach(function (p) {
      (p.layanan || []).forEach(function (l, j) {
        var pj = (l.perjalanan || []).filter(function (x) { return !x.acuan; });
        var cari = function (lbl) { return pj.filter(function (x) { return lbl === 'Ass' ? x.tahap === 'Asesmen' : x.label === lbl; })[0] || {}; };
        var seg = [cari('Ass'), cari('Terapi 1'), cari('Terapi 2'), cari('Terapi 3')];
        var akhir = l.selesai || ''; if (!akhir) { for (var q = pj.length - 1; q >= 0; q--) if (pj[q].hasil) { akhir = pj[q].hasil; break; } }
        var c = function (v) { return '<td style="' + TD2 + '">' + e(v || '') + '</td>'; };
        h += '<tr style="page-break-inside:avoid;break-inside:avoid;">' + (j ? c('') : '<td style="' + TD2 + 'font-weight:700;">' + e(p.nama) + (d.hanyaUmum ? '<br><span style="font-weight:400;">' + e(p.nomorInduk || '') + '</span>' : (p.asrama ? '<br><span style="font-weight:400;">' + e(p.asrama) + '</span>' : '')) + '</td>') + (j ? c('') : c(p.diagnosa || '-')) + (gab ? c(l.layanan) : '') +
          seg.map(function (x) { return c(x.vas) + c(x.mmt) + c(x.rom); }).join('') + c(akhir || 'Masih berjalan') + '</tr>';
      });
    });
    return h + '</tbody></table>';
  }

  /** v1.35: bagian "Terapi insidental" (PM yang datang di luar program/jadwal reguler). Kosong bila tidak ada. */
  function insidentalTabelHtml(d) {
    var r = (d.insidental || []);
    if (!r.length) return '';
    var gab = !d.layanan, kep = ['Nama', 'Diagnosa'].concat(gab ? ['Layanan'] : []).concat(['Jumlah', 'Tanggal hadir']);
    var lb = gab ? ['22%', '24%', '14%', '10%', '30%'] : ['26%', '30%', '10%', '34%'];
    var th = TH.replace(/font-size:[^;]+;/, '') + 'font-size:9pt;', td = TD.replace(/font-size:[^;]+;/, '') + 'font-size:9pt;vertical-align:top;';
    var tot = r.reduce(function (a, q) { return a + q.jumlah; }, 0);
    var rows = r.map(function (q) { var c = function (v, rata) { return '<td style="' + td + (rata ? 'text-align:center;' : '') + '">' + e(v) + '</td>'; }; return '<tr style="page-break-inside:avoid;">' + c(q.nama + (q.asrama ? ' (' + q.asrama + ')' : '')) + c(q.diagnosa || '-') + (gab ? c(q.layanan) : '') + c(q.jumlah, 1) + c(q.tanggal.join(', ')) + '</tr>'; }).join('');
    return '<table style="' + FONT + 'border-collapse:collapse;width:100%;margin:4px 0 6px;"><thead style="display:table-header-group;"><tr>' + kep.map(function (h, i) { return '<th style="' + th + 'width:' + lb[i] + ';">' + e(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table>' + ket('Terapi insidental: ' + tot + ' kunjungan oleh ' + r.length + ' penerima manfaat/layanan.');
  }

  /** v1.29b: laporan semua layanan (gabungan) memakai tabel rincian lengkap: Layanan, jumlah per tahap, tanggal hadir, kemajuan, hasil akhir. */
  function rincianGabunganHtml(d) {
    var kep = ['Nama', 'Diagnosa', 'Layanan', 'Ases.', 'Terapi', 'Reas.', 'Eval.', 'Tdk hadir', 'Tgl hadir', 'Kemajuan', 'Hasil akhir'];
    var lb = ['11%', '12%', '8%', '5%', '5%', '5%', '5%', '6%', '9%', '17%', '17%'];
    var th = TH.replace(/font-size:[^;]+;/, '') + 'font-size:8.5pt;', td = TD.replace(/font-size:[^;]+;/, '') + 'font-size:8.5pt;vertical-align:top;';
    var r = '';
    (d.rincianPM || []).forEach(function (p) {
      (p.layanan || []).forEach(function (l, j) {
        var kmj = ['Asesmen ' + l.asesmenKe + '/' + l.asesmenDari]; if (l.vas) kmj.push('VAS ' + l.vas); if (l.barthel) kmj.push('Barthel ' + l.barthel);
        var c = function (v, rata) { return '<td style="' + td + (rata ? 'text-align:center;' : '') + '">' + e(v) + '</td>'; };
        r += '<tr style="page-break-inside:avoid;break-inside:avoid;">' + (j ? c('') : '<td style="' + td + 'font-weight:700;">' + e(p.nama) + (p.asrama ? '<br><span style="font-weight:400;">' + e(p.asrama) + '</span>' : '') + '</td>') + (j ? c('') : c(p.diagnosa || '-')) + c(l.layanan) + c(l.asesmen, 1) + c(l.terapi, 1) + c(l.reasesmen, 1) + c(l.evaluasi, 1) + c(l.tidakHadir, 1) + c((l.tanggal || []).join(', ') || '-') + c(kmj.join('; ')) + c(hasilAkhirLayanan(l)) + '</tr>';
      });
    });
    return '<table style="' + FONT + 'border-collapse:collapse;width:100%;margin:4px 0 10px;"><thead style="display:table-header-group;"><tr>' + kep.map(function (h, i) { return '<th style="' + th + 'width:' + lb[i] + ';">' + e(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + r + '</tbody></table>';
  }

  /** Laporan dinas khusus pasien umum (v1.12): tanpa penerima manfaat. */
  function dinasUmumHtml(d, o) {
    var u = d.umum, k = d.kemajuan, h = d.hasil, kh = d.kehadiran, bln = labelPer(d), tgl = o.tanggal instanceof Date ? o.tanggal : (o.tanggal ? new Date(o.tanggal + 'T12:00:00') : new Date());
    var inst = o.instansi || 'UPT Rehabilitasi Sosial Disabilitas Ganda, Sensorik Rungu Wicara dan Fisik';
    var at = aturan(o), C = ['center', 'center', 'center', 'center', 'center', 'center', 'center'];
    var x = '<div style="' + FONT + 'font-size:12pt;">' + (o.kop || '');
    var GF = grafikDaftar(d), ng = 0, gb = function (id) { var g = GF.filter(function (q) { return q.id === id; })[0]; return g ? gambarBlok(g, ++ng) : ''; };
    x += '<div style="' + FONT + 'text-align:center;font-weight:700;font-size:13pt;margin:14px 0 2px;">LAPORAN ' + namaLap(d) + ' PASIEN UMUM</div><div style="' + FONT + 'text-align:center;font-weight:700;font-size:12pt;margin-bottom:12px;">' + (d.periode && d.periode.jenis === 'hari' ? 'TANGGAL ' : d.periode && d.periode.jenis === 'minggu' ? '' : 'BULAN ') + e(bln.toUpperCase()) + '</div>';
    x += jdl('A. PENDAHULUAN');
    x += para('Laporan ini menyajikan pelaksanaan layanan terapi ' + namaLayananKal(d) + ' bagi pasien umum di ' + inst + ' selama ' + kataBulan(d) + bln + '. Penerima manfaat tidak termasuk dalam laporan ini.');
    x += para('Pasien umum dilayani pada hari ' + daftarHari(at.hariUmum) + ', dengan syarat desil ' + at.desilMin + ' sampai ' + at.desilMax + ' dan paling banyak ' + kali(at.maksUmum) + ' kunjungan per layanan. Data berasal dari aplikasi TERAVIA.');
    x += jdl('B. PELAKSANAAN LAYANAN');
    x += tabel(['Kunjungan', 'Orang', 'Asesmen', 'Terapi', 'Reasesmen', 'Evaluasi', 'Tidak hadir'], [b([u.kunjungan, u.orang, u.asesmen, u.terapi, u.reasesmen, u.evaluasi, kh.tidakHadir])], null, C);
    x += ket('Tabel 1. Rekapitulasi kunjungan hadir pasien umum.');
    x += tabel(['Disiplin', 'Kunjungan', 'Tidak hadir', 'Kehadiran (%)'], d.perLayanan.map(function (r) { return b([r.layanan, r.umum, r.tidakHadir, koma(r.kehadiran)]); }).concat([b(['Jumlah', u.kunjungan, kh.tidakHadir, koma(kh.umum)], true)]), ['40%'], ['', 'center', 'center', 'center']);
    x += ket('Tabel 2. Kunjungan hadir per disiplin.'); x += gb('disiplin');
    x += tabel([satuan(d), 'Kunjungan'], d.minggu.map(function (w) { return b([w.label, w.umum]); }), ['50%'], ['', 'center']);
    x += ket('Tabel 3. Kunjungan hadir per ' + satuan(d).toLowerCase() + '.'); x += gb('pekan');
    x += jdl('C. KUOTA DAN WAITING LIST');
    x += tabel(['Indikator', 'Nilai'], [b(['Kuota hari layanan umum terpakai', kh.kuotaPakai + ' dari ' + kh.kuotaTotal]), b(['Pasien-layanan yang menyelesaikan kunjungan maksimal', k.umumMaks + ' dari ' + k.umumTotal]), b(['Waiting list', k.waitingList + ' orang']), b(['Rata-rata tunggu inden', kh.tungguHari == null ? '-' : koma(kh.tungguHari) + ' hari'])], ['62%'], ['', 'center']);
    x += jdl('D. KEMAJUAN PROGRAM');
    x += tabel(['Indikator', 'Capaian', 'Dari'], kemajuanBaris(d, 'umum').map(function (r) { return b(r); }), ['62%'], ['', 'center', 'center']);
    x += ket('Tabel 4. Kemajuan program layanan pasien umum (dihitung per pasangan pasien dan layanan).');
    if (!d.tanpaHasil) {
      x += jdl('E. HASIL TERAPI');
      x += tabel(['Indikator', 'Awal', 'Terakhir'], [
        b(['Nyeri gerak (VAS), rerata, ' + h.n + ' pasien fisioterapi', h.vasAwal == null ? '-' : koma(h.vasAwal), h.vasAkhir == null ? '-' : koma(h.vasAkhir)]),
        b(['Kemandirian (Indeks Barthel), rerata', h.barthelAwal == null ? '-' : koma(h.barthelAwal), h.barthelAkhir == null ? '-' : koma(h.barthelAkhir)])
      ], ['62%'], ['', 'center', 'center']);
      x += para('Layanan yang diakhiri pada periode ini: ' + h.goalUmum.tercapai + ' dari ' + h.goalUmum.selesai + ' pasien umum mencapai tujuan terapi.'); x += gb('hasil');
    }
    var HURUF = d.tanpaHasil ? ['E', 'F', 'G', 'H', 'I', 'J', 'K'] : ['F', 'G', 'H', 'I', 'J', 'K', 'L'], hi = 0;
    if (d.desil && d.desil.length) {
      x += jdl(HURUF[hi++] + '. SEBARAN DESIL DTSEN');
      x += tabel(['Desil', 'Orang'], d.desil.map(function (r) { return b(['Desil ' + r.desil, r.jumlah]); }), ['60%'], ['', 'center']); x += gb('desil');
    }
    if (d.capaian && d.capaian.length) {
      x += jdl(HURUF[hi++] + '. CAPAIAN TARGET');
      x += tabel(['Indikator', 'Target', 'Realisasi', 'Persen', 'Keterangan'], d.capaian.map(function (c) { return b([c.nama, c.target + ' ' + c.satuan, c.nilai == null ? '-' : koma(c.nilai) + ' ' + c.satuan, c.nilai == null ? '-' : koma(c.persen) + '%', c.nilai == null ? 'Belum ada data' : c.persen >= 100 ? 'Tercapai' : 'Belum tercapai']); }), ['34%', '15%', '17%', '12%', '22%'], ['', 'center', 'center', 'center', 'center']);
    }
    if (d.rincianPM && d.rincianPM.length) {   // v1.38: rincian per pasien (landscape), sama dengan laporan penerima manfaat
      x += '<div class="lap-lanskap" data-lanskap="1">' + jdl(HURUF[hi++] + '. RINCIAN PER PASIEN');
      x += para('Rincian untuk ' + d.rincianPM.length + ' pasien umum. Terapi 1 sampai Terapi 3 = terapi pertama sampai ketiga; VAS = nyeri gerak, MMT = kekuatan otot, ROM = lingkup gerak sendi.');
      x += rincianTabelHtml(d) + '</div>';
    }
    x += jdl(HURUF[hi++] + '. ANALISIS');
    analisisUmum(d).forEach(function (t) { x += para(t); });
    x += '<div style="page-break-inside:avoid;break-inside:avoid;">' + jdl(HURUF[hi++] + '. PENUTUP') + para('Demikian laporan ini disusun untuk dipergunakan sebagaimana mestinya.') + ttdDinasIsi(o, tgl) + '</div>';
    return x + '</div>';
  }

  /** Laporan dinas khusus penerima manfaat (dipakai SIMKEDA): tanpa pasien umum, dengan rincian per asrama. */
  function dinasPMHtml(d, o) {
    var pm = d.pm, k = d.kemajuan, h = d.hasil, kh = d.kehadiran, bln = labelPer(d), tgl = o.tanggal instanceof Date ? o.tanggal : (o.tanggal ? new Date(o.tanggal + 'T12:00:00') : new Date());
    var inst = o.instansi || 'UPT Rehabilitasi Sosial Disabilitas Ganda, Sensorik Rungu Wicara dan Fisik', cak = d.asrama ? 'ASRAMA ' + d.asrama.toUpperCase() : '';
    var x = '<div style="' + FONT + 'font-size:12pt;">' + (o.kop || '');
    var GF = grafikDaftar(d), ng = 0, gb = function (id) { var g = GF.filter(function (q) { return q.id === id; })[0]; return g ? gambarBlok(g, ++ng) : ''; };
    x += '<div style="' + FONT + 'text-align:center;font-weight:700;font-size:13pt;margin:14px 0 2px;">LAPORAN ' + namaLap(d) + ' PENERIMA MANFAAT</div>' + (cak ? '<div style="' + FONT + 'text-align:center;font-weight:700;font-size:12pt;">' + e(cak) + '</div>' : '') + '<div style="' + FONT + 'text-align:center;font-weight:700;font-size:12pt;margin-bottom:12px;">' + (d.periode && d.periode.jenis === 'hari' ? 'TANGGAL ' : d.periode && d.periode.jenis === 'minggu' ? '' : 'BULAN ') + e(bln.toUpperCase()) + '</div>';
    x += jdl('A. PENDAHULUAN');
    x += para('Laporan ini menyajikan pelaksanaan layanan terapi ' + namaLayananKal(d) + ' bagi penerima manfaat' + (d.asrama ? ' asrama ' + d.asrama : '') + ' di ' + inst + ' selama ' + kataBulan(d) + bln + '. Pasien umum tidak termasuk dalam laporan ini.');
    var at = aturan(o);
    x += para('Penerima manfaat mengikuti program ' + kali(at.pmA) + ' asesmen, ' + kali(at.pmR) + ' reasesmen, dan ' + kali(at.pmE) + ' evaluasi. Data berasal dari aplikasi TERAVIA, sedangkan data asrama berasal dari SIMKEDA.');
    x += jdl('B. PELAKSANAAN LAYANAN');
    x += tabel(['Kunjungan', 'Orang', 'Asesmen', 'Terapi', 'Reasesmen', 'Evaluasi', 'Tidak hadir'], [b([pm.kunjungan, pm.orang, pm.asesmen, pm.terapi, pm.reasesmen, pm.evaluasi, kh.tidakHadir])], null, ['center', 'center', 'center', 'center', 'center', 'center', 'center']);
    x += ket('Tabel 1. Rekapitulasi kunjungan hadir penerima manfaat.');
    x += tabel(['Disiplin', 'Kunjungan', 'Tidak hadir', 'Kehadiran (%)'], d.perLayanan.map(function (r) { return b([r.layanan, r.pm, r.tidakHadir, koma(r.kehadiran)]); }).concat([b(['Jumlah', pm.kunjungan, kh.tidakHadir, koma(kh.pm)], true)]), ['40%'], ['', 'center', 'center', 'center']);
    x += ket('Tabel 2. Kunjungan hadir per disiplin.'); x += gb('disiplin');
    var no = 3;
    if (!d.asrama && d.perAsrama && d.perAsrama.length) {
      var j = { orang: 0, kunjungan: 0, fisio: 0, okupasi: 0, wicara: 0, tidakHadir: 0 };
      d.perAsrama.forEach(function (a) { Object.keys(j).forEach(function (kk) { j[kk] += a[kk]; }); });
      var KL = kolLay(d);
      x += tabel(['Asrama', 'Orang', 'Kunjungan'].concat(KL.map(function (k) { return k[1]; }), ['Tidak hadir', 'Kehadiran (%)']), d.perAsrama.map(function (a) { return b([a.asrama, a.orang, a.kunjungan].concat(KL.map(function (k) { return a[k[2]]; }), [a.tidakHadir, koma(a.kehadiran)])); }).concat([b(['Jumlah', j.orang, j.kunjungan].concat(KL.map(function (k) { return j[k[2]]; }), [j.tidakHadir, '']), true)]), ['22%'], ['', 'center', 'center', 'center', 'center', 'center', 'center', 'center']);
      x += ket('Tabel ' + (no++) + '. Kunjungan hadir per asrama.'); x += gb('asrama');
    }
    x += tabel([satuan(d), 'Kunjungan'], d.minggu.map(function (w) { return b([w.label, w.pm]); }), ['50%'], ['', 'center']);
    x += ket('Tabel ' + (no++) + '. Kunjungan hadir per ' + satuan(d).toLowerCase() + '.'); x += gb('pekan');
    x += jdl('C. KEMAJUAN PROGRAM');
    var kmPM = kemajuanBaris(d, 'pm').map(function (r) { return b(r); }); kmPM.splice(3, 0, b(['Reasesmen terlaksana dari yang dijadwalkan', kh.reasTepat, kh.reasJadwal]));
    x += tabel(['Indikator', 'Capaian', 'Dari'], kmPM, ['62%'], ['', 'center', 'center']);
    if (!d.tanpaHasil) {
      x += jdl('D. HASIL TERAPI');
      x += tabel(['Indikator', 'Awal', 'Terakhir'], [
        b(['Nyeri gerak (VAS), rerata, ' + h.n + ' PM fisioterapi', h.vasAwal == null ? '-' : koma(h.vasAwal), h.vasAkhir == null ? '-' : koma(h.vasAkhir)]),
        b(['Kemandirian (Indeks Barthel), rerata', h.barthelAwal == null ? '-' : koma(h.barthelAwal), h.barthelAkhir == null ? '-' : koma(h.barthelAkhir)])
      ], ['62%'], ['', 'center', 'center']);
      x += para('Layanan yang diakhiri pada periode ini: ' + h.goalPM.tercapai + ' dari ' + h.goalPM.selesai + ' penerima manfaat mencapai tujuan terapi.'); x += gb('hasil');
    }
    var HURUF = d.tanpaHasil ? ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'] : ['E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'], hi = 0;
    if (d.skalaPrioritas) {
      var sp = d.skalaPrioritas;
      x += jdl(HURUF[hi++] + '. SKALA PRIORITAS PENERIMA MANFAAT');
      x += tabel(['Skala prioritas', 'Orang', 'Persen'], sp.baris.map(function (r) { return b([r.nama, r.jumlah, koma(r.persen) + '%']); }), ['60%'], ['', 'center', 'center']);
      x += gb('prioritas');
      x += para('Daftar penerima manfaat yang selesai atau tidak memerlukan terapi lanjutan setelah diasesmen:');
      x += sp.selesaiDaftar.length ? tabel(['No', 'Nama', 'Asrama', 'Layanan', 'Keterangan'], sp.selesaiDaftar.map(function (r, i) { return b([i + 1, r.nama, r.asrama || '-', r.layanan, r.keterangan]); }), ['6%', '26%', '14%', '18%', '36%'], ['center', '', '', '', '']) : para('Tidak ada.');
    } else if (d.disabilitas && d.disabilitas.length) {
      x += jdl(HURUF[hi++] + '. SEBARAN JENIS DISABILITAS');
      x += tabel(['Jenis disabilitas', 'Orang', 'Persen'], d.disabilitas.map(function (r) { return b([r.nama, r.jumlah, koma(r.persen) + '%']); }), ['60%'], ['', 'center', 'center']);
    }
    // v1.11: daftar PM beserta diagnosa dan terapinya (hanya bila datanya dikirim, mis. dari SIMKEDA)
    if (d.daftarPM && d.daftarPM.length) {
      x += jdl(HURUF[hi++] + '. DAFTAR PENERIMA MANFAAT' + (cak ? ' ' + cak : ''));
      x += tabel(['No', 'Asrama', 'Nama', 'Diagnosa', 'Terapi'], d.daftarPM.map(function (r, i) { return b([i + 1, r.asrama, r.nama, r.diagnosa || '-', r.terapi]); }), ['6%', '14%', '24%', '34%', '22%'], ['center', '', '', '', '']);
      x += ket('Tabel ' + (no++) + '. Penerima manfaat yang mendapat layanan terapi pada periode ini, beserta diagnosa dan terapinya.');
    }

    // v1.27: rincian dan perjalanan terapi tiap PM dipindah ke LAMPIRAN I (dengan tanda tangan terpisah). Hasil terapi tiap PM
    // (tabel formal) hanya tampil bila d.tanpaHasil tidak diset, yaitu di SIMKEDA; TERAVIA tidak memuat hasil terapi.
    if (!d.tanpaHasil && d.rincianPM && d.rincianPM.length) {
      // v1.40: hasil terapi memakai tabel rincian (VAS, MMT, ROM pada asesmen dan Terapi 1-3, hasil akhir); tabel Barthel dihapus
      x += '<div class="lap-lanskap" data-lanskap="1">' + jdl(HURUF[hi++] + '. HASIL TERAPI TIAP PENERIMA MANFAAT' + (cak ? ' ' + cak : ''));
      x += para('Hasil terapi ' + d.rincianPM.length + ' penerima manfaat pada ' + kataBulan(d) + bln + ' disajikan dari penilaian asesmen dan terapi pertama sampai ketiga. VAS = nyeri gerak, MMT = kekuatan otot, ROM = lingkup gerak sendi; kolom hasil akhir memuat hasil layanan.');
      x += rincianTabelHtml(d);
      x += ket('Tabel ' + (no++) + '. Hasil terapi tiap penerima manfaat.') + '</div>';
    }
    if ((d.insidental || []).length) { x += jdl(HURUF[hi++] + '. TERAPI INSIDENTAL' + (cak ? ' ' + cak : '')); x += para('Terapi insidental adalah terapi yang diberikan berdasarkan kejadian kesakitan pada hari tersebut yang memerlukan layanan terapi.'); x += insidentalTabelHtml(d); }
    if (d.rincianPM && d.rincianPM.length && (d.tanpaHasil || !d.layanan)) {   // v1.40: bila hasil terapi sudah memuat tabel rincian (satu layanan), bagian ini tidak diulang
      // v1.29: bagian ini dicetak landscape (data-lanskap dipakai Word, kelas lap-lanskap dipakai PDF)
      x += '<div class="lap-lanskap" data-lanskap="1">' + jdl(HURUF[hi++] + '. RINCIAN PER PENERIMA MANFAAT' + (cak ? ' ' + cak : ''));
      x += para('Rincian untuk ' + d.rincianPM.length + ' penerima manfaat.' + (d.layanan ? ' Terapi 1 sampai Terapi 3 = terapi pertama sampai ketiga; VAS = nyeri gerak, MMT = kekuatan otot, ROM = lingkup gerak sendi.' : ' Satu baris per layanan; tanggal hadir menurut periode laporan ini.'));
      x += d.layanan ? rincianTabelHtml(d) : rincianGabunganHtml(d);
      x += ket('Tabel ' + (no++) + '. Rincian per penerima manfaat beserta hasil akhir layanan.') + '</div>';
    }
    x += jdl(HURUF[hi++] + '. ANALISIS');
    analisisPM(d).forEach(function (t) { x += para(t); });
    x += '<div style="page-break-inside:avoid;break-inside:avoid;">' + jdl(HURUF[hi++] + '. PENUTUP') + para('Demikian laporan ini disusun untuk dipergunakan sebagaimana mestinya.') + ttdDinasIsi(o, tgl) + '</div>';
    return x + '</div>';
  }

  /** v1.14: hasil terapi tiap PM dalam bentuk terstruktur: [{nama, asrama, diagnosa, layanan:[{nama, baris:[[label, isi], ...]}]}] */
  function hasilPM(d) {
    var bln = labelPer(d);
    var angka = function (t) { var m = String(t || '').split('→'); return m.length === 2 && !isNaN(parseFloat(m[0])) && !isNaN(parseFloat(m[1])) ? [parseFloat(m[0]), parseFloat(m[1])] : null; };
    var arah = function (t, naikBaik) {
      var a = angka(t); if (!a) return '';
      return a[1] === a[0] ? 'tetap ' + koma(a[0]) : koma(a[0]) + ' → ' + koma(a[1]) + ((a[1] > a[0]) === naikBaik ? ' (membaik)' : ' (perlu dipantau)');
    };
    return (d.rincianPM || []).map(function (p) {
      return { nama: p.nama, asrama: p.asrama || '', diagnosa: p.diagnosa || '', layanan: p.layanan.map(function (l) {
        var B = [], bag = [];
        [['asesmen', l.asesmen], ['terapi', l.terapi], ['reasesmen', l.reasesmen], ['evaluasi', l.evaluasi]].forEach(function (x) { if (x[1]) bag.push(x[1] + ' ' + x[0]); });
        B.push(['Kehadiran', l.hadir ? 'Hadir ' + l.hadir + ' kali (' + bag.join(', ') + ')' + (l.tanggal.length ? ', tanggal ' + l.tanggal.join(', ') : '') + (l.tidakHadir ? '; tidak hadir ' + l.tidakHadir + ' kali' : '') : (l.tidakHadir ? 'Tidak hadir ' + l.tidakHadir + ' kali' : 'Belum ada kunjungan hadir')]);
        B.push(['Asesmen', l.asesmenKe + ' dari ' + l.asesmenDari + ' kali']);
        var v = arah(l.vas, false), br = arah(l.barthel, true);
        if (v) B.push(['Nyeri gerak (VAS)', v]);
        if (br) B.push(['Kemandirian (Barthel)', br]);
        var r = l.rencana;
        if (r) {
          var ss = r.sesi || null, kond = [r.impairment, r.fungsional, r.disabilitas].filter(Boolean);
          var tp = (ss && ss.tujuan) || r.tujuanPendek, pg = (ss && ss.program) || r.program, ed = (ss && ss.edukasi) || r.edukasi;
          if (kond.length) B.push(['Masalah pada asesmen', kond.join('; ')]);
          if (tp) B.push(['Tujuan jangka pendek', tp]);
          if (r.tujuanPanjang) B.push(['Tujuan jangka panjang', r.tujuanPanjang]);
          if (pg) B.push(['Program', pg + (ss && ss.exercise ? ' (exercise: ' + ss.exercise + ')' : '')]);
          if (ed) B.push(['Edukasi', ed]);
          if (ss) {
            var tg = ss.tanggal ? ' (' + String(ss.tanggal).slice(8, 10) + '/' + String(ss.tanggal).slice(5, 7) + ')' : '';
            if (ss.kemajuan) B.push(['Kemajuan sesi terakhir' + tg, ss.kemajuan]);
            if (ss.respons) B.push(['Respons pasien', ss.respons]);
            if (ss.bantuan) B.push(['Tingkat bantuan', ss.bantuan]);
            if (ss.akurasi) B.push(['Ketepatan respons', ss.akurasi]);
            if (ss.programAsrama) B.push(['Program latihan di asrama', ss.programAsrama]);
            if (ss.rencanaBerikut) B.push(['Rencana sesi berikutnya', ss.rencanaBerikut]);
          }
          if (r.rujuk) B.push(['Rujukan', r.rujuk]);
        }
        if (l.selesai) B.push(['Hasil akhir layanan', l.selesai]);
        return { nama: l.layanan, baris: B };
      }) };
    });
  }
  /** Uraian kalimat "Hasil terapi tiap PM": [{judul, paragraf:[{layanan, teks}]}] (dipakai dokumen dan Excel). */
  function uraianRapi(d) {
    var akhir = function (t) { t = String(t == null ? '' : t).trim(); return /[.!?]$/.test(t) ? t : t + '.'; };
    return hasilPM(d).map(function (p, i) {
      return { judul: (i + 1) + '. ' + p.nama + (p.asrama ? ', asrama ' + p.asrama : '') + (p.diagnosa ? ', diagnosa ' + p.diagnosa : '') + '.',
        paragraf: p.layanan.map(function (l) { return { layanan: l.nama, teks: l.baris.map(function (r) { return r[0] + ': ' + akhir(r[1]); }).join(' ') }; }) };
    });
  }
  function hasilPMHtml(d) {
    var gaya = FONT + 'font-size:12pt;line-height:1.5;text-align:justify;';
    return uraianRapi(d).map(function (p) {
      return '<div style="' + gaya + 'font-weight:700;margin:8px 0 2px;page-break-after:avoid;">' + e(p.judul) + '</div>' +
        p.paragraf.map(function (g) { return '<div style="' + gaya + 'margin:0 0 4px;padding-left:20px;"><b>' + e(g.layanan) + '.</b> ' + e(g.teks) + '</div>'; }).join('');
    }).join('');
  }


  /** v1.27: hasil terapi formal tiap PM (tabel). Hanya dipakai bila d.tanpaHasil tidak diset (SIMKEDA). */
  function hasilFormalHtml(d) {
    var arah = function (t, naikBaik) {
      var q = String(t || '').split('\u2192'); if (q.length !== 2 || isNaN(parseFloat(q[0])) || isNaN(parseFloat(q[1]))) return '-';
      var a = parseFloat(q[0]), z = parseFloat(q[1]);
      return koma(a) + ' \u2192 ' + koma(z) + (a === z ? ' (tetap)' : ((z > a) === naikBaik ? ' (membaik)' : ' (perlu dipantau)'));
    };
    var baris = [];
    d.rincianPM.forEach(function (p, i) {
      p.layanan.forEach(function (l, j) {
        var r = l.rencana || {}, ss = r.sesi || {};
        var kemajuan = l.selesai ? 'Layanan diakhiri: ' + l.selesai : (ss.kemajuan || '-');
        baris.push(b([j ? '' : i + 1, j ? '' : p.nama + (p.asrama && !d.asrama ? ' (' + p.asrama + ')' : ''), l.layanan, arah(l.vas, false), arah(l.barthel, true), kemajuan]));
      });
    });
    return tabel(['No', 'Nama', 'Layanan', 'Nyeri gerak (VAS)', 'Kemandirian (Barthel)', 'Kemajuan dan hasil'], baris, ['5%', '21%', '13%', '15%', '17%', '29%'], ['center', '', '', 'center', 'center', '']);
  }

  /** v1.27: LAMPIRAN I = rincian layanan + perjalanan terapi tiap PM dalam satu bagian, dengan tanda tangan sendiri. */
  var LABEL_HASIL_ = ['Nyeri gerak (VAS)', 'Kemandirian (Barthel)', 'Hasil akhir layanan'];
  function rincianLampiranHtml(d, o) {
    if (!(d.hanyaPM || d.hanyaUmum) || !d.rincianPM || !d.rincianPM.length) return '';
    var umumR = !d.hanyaPM;
    var tgl = o.tanggal instanceof Date ? o.tanggal : (o.tanggal ? new Date(o.tanggal + 'T12:00:00') : new Date());
    var cak = d.asrama ? ' ASRAMA ' + d.asrama.toUpperCase() : '', uraian = hasilPM(d);
    var gaya = FONT + 'font-size:12pt;';
    var dp = !!o.dalamPaket;   // v1.36: dipakai di dalam laporan bulanan: tanpa halaman baru, tanpa label Lampiran, tanpa tanda tangan
    var x = '<div style="' + gaya + (dp ? '' : 'page-break-before:always;break-before:page;') + '">';
    x += jdl((dp ? '' : 'LAMPIRAN I. ') + 'RINCIAN LAYANAN DAN PERJALANAN TERAPI ' + (umumR ? 'PASIEN UMUM' : 'PENERIMA MANFAAT' + cak));
    x += para('Lampiran ini memuat rincian pelaksanaan ' + (d.layanan ? lc(d.layanan) : 'layanan terapi') + ' tiap ' + (umumR ? 'pasien umum' : 'penerima manfaat') + ' selama ' + kataBulan(d) + labelPer(d) + ', yaitu kehadiran, masalah pada asesmen, tujuan dan program terapi, serta perjalanan terapi mulai asesmen, terapi, reasesmen, sampai evaluasi.');
    d.rincianPM.forEach(function (p, i) {
      x += '<div style="' + gaya + 'font-weight:700;margin:14px 0 2px;page-break-after:avoid;">' + e((i + 1) + '. ' + p.nama) + '</div>';
      x += '<div style="' + gaya + 'font-size:11pt;margin:0 0 4px;page-break-after:avoid;">' + e((umumR ? 'No. RM ' + p.nomorInduk : (p.asrama ? 'Asrama ' + p.asrama : 'Asrama tidak tercatat')) + (p.diagnosa ? ' | Diagnosa: ' + p.diagnosa : '')) + '</div>';
      p.layanan.forEach(function (l, li) {
        var baris = (uraian[i].layanan[li] || { baris: [] }).baris.filter(function (r) { return LABEL_HASIL_.indexOf(r[0]) < 0; });
        x += '<div style="' + gaya + 'font-size:11pt;font-weight:700;margin:6px 0 2px;page-break-after:avoid;">' + e(l.layanan) + '</div>';
        if (baris.length) x += tabel(['Uraian', 'Keterangan'], baris.map(function (r) { return b([r[0], r[1]]); }), ['28%', '72%'], ['', '']);
        if (l.perjalanan && l.perjalanan.length) {
          x += '<div style="' + gaya + 'font-size:10pt;font-style:italic;margin:0 0 2px;page-break-after:avoid;">Perjalanan terapi (baris berlabel acuan sebelumnya adalah penilaian sebelum periode ini)</div>';
          x += tabel(['Tahap', 'Tanggal', 'VAS', 'MMT', 'ROM', 'Hasil akhir'], l.perjalanan.map(function (r) { return b([r.label, r.tanggal.slice(8, 10) + '-' + r.tanggal.slice(5, 7) + '-' + r.tanggal.slice(0, 4), r.vas || '-', r.mmt || '-', r.rom || '-', r.hasil || (r.tahap === 'Asesmen' ? '' : '-')]); }), ['15%', '15%', '7%', '18%', '17%', '28%'], ['', 'center', 'center', '', '', '']);
        }
      });
    });
    if (!dp) x += '<div style="page-break-inside:avoid;break-inside:avoid;">' + para('Demikian lampiran rincian ini disusun sebagai bagian yang tidak terpisahkan dari laporan.') + ttdDinasIsi(o, tgl) + '</div>';
    return x + '</div>';
  }

  /** v1.13: uraian per penerima manfaat dalam kalimat (satu paragraf per PM). */
  function uraianPM(d) {
    var bln = labelPer(d);
    var angka = function (t) { var m = String(t || '').split('→'); return m.length === 2 && !isNaN(parseFloat(m[0])) && !isNaN(parseFloat(m[1])) ? [parseFloat(m[0]), parseFloat(m[1])] : null; };
    var arah = function (t, naikBaik, kata) {
      var a = angka(t); if (!a) return '';
      var tren = a[1] === a[0] ? 'tetap di ' + koma(a[0]) : (a[1] > a[0] ? 'naik' : 'turun') + ' dari ' + koma(a[0]) + ' menjadi ' + koma(a[1]) + ((a[1] > a[0]) === naikBaik ? ' (membaik)' : ' (perlu dipantau)');
      return kata + ' ' + tren;
    };
    return (d.rincianPM || []).map(function (p, i) {
      var t = (i + 1) + '. ' + p.nama + (p.asrama ? ', asrama ' + p.asrama : '') + (p.diagnosa ? ', dengan diagnosa ' + p.diagnosa : '') + '.';
      var ls = p.layanan.map(function (l) {
        var bag = []; [['asesmen', l.asesmen], ['terapi', l.terapi], ['reasesmen', l.reasesmen], ['evaluasi', l.evaluasi]].forEach(function (x) { if (x[1]) bag.push(x[1] + ' ' + x[0]); });
        var s = l.layanan + ': pada ' + kataBulan(d) + bln + (l.hadir ? ' hadir ' + l.hadir + ' kali (' + bag.join(', ') + ') pada tanggal ' + l.tanggal.join(', ') : '');
        if (l.tidakHadir) s += (l.hadir ? ' dan ' : ' ') + 'tidak hadir ' + l.tidakHadir + ' kali';
        s += '; asesmen terlaksana ' + l.asesmenKe + ' dari ' + l.asesmenDari + ' kali';
        var k = [arah(l.vas, false, 'nyeri gerak (VAS)'), arah(l.barthel, true, 'skor kemandirian (Barthel)')].filter(Boolean);
        if (k.length) s += '; ' + k.join(' dan ');
        if (l.selesai) s += '; layanan diakhiri dengan hasil ' + l.selesai.toLowerCase();
        var r = l.rencana;
        if (r) {
          var ss = r.sesi || null, rc = [], kond = [r.impairment, r.fungsional, r.disabilitas].filter(Boolean);
          if (kond.length) rc.push('masalah yang ditemukan pada asesmen: ' + kond.join('; '));
          var tp = (ss && ss.tujuan) || r.tujuanPendek, pg = (ss && ss.program) || r.program, ed = (ss && ss.edukasi) || r.edukasi;
          if (tp) rc.push('tujuan jangka pendek: ' + tp);
          if (r.tujuanPanjang) rc.push('tujuan jangka panjang: ' + r.tujuanPanjang);
          if (pg) rc.push('program: ' + pg + (ss && ss.exercise ? ', exercise ' + ss.exercise : '') + (ed ? ', dengan edukasi ' + ed : ''));
          else if (ed) rc.push('edukasi: ' + ed);
          if (ss) {
            if (ss.kemajuan) rc.push('kemajuan: ' + ss.kemajuan);
            if (ss.respons) rc.push('respons pasien: ' + ss.respons);
            if (ss.bantuan) rc.push('tingkat bantuan: ' + ss.bantuan);
            if (ss.akurasi) rc.push('ketepatan respons ' + ss.akurasi);
            if (ss.programAsrama) rc.push('program latihan di asrama: ' + ss.programAsrama);
            if (ss.rencanaBerikut) rc.push('rencana sesi berikutnya: ' + ss.rencanaBerikut);
          }
          if (r.rujuk) rc.push('rujukan: ' + r.rujuk);
          if (rc.length) s += '. ' + (ss ? 'Berdasarkan asesmen dan sesi terakhir (' + String(ss.jenisSesi || 'terapi').toLowerCase() + ' tanggal ' + String(ss.tanggal).slice(8, 10) + '/' + String(ss.tanggal).slice(5, 7) + ')' : 'Menurut asesmen') + ', ' + rc.join('; ');
        }
        return s;
      });
      return [t].concat(ls.map(function (x) { return x + '.'; }));
    }).reduce(function (a, b) { return a.concat(b); }, []);
  }

  /** Unduh sebagai berkas Word (.docx) ASLI (v1.13; sebelumnya HTML bernama .doc sehingga dianggap rusak). */
  function unduhWord(html, namaBerkas) {
    return Berkas.docxDariHtml(html).then(function (u) { Berkas.unduh(u, namaBerkas + '.docx', Berkas.MIME_DOCX); });
  }

  // ---------- Grafik (v1.13): SVG sederhana, dipakai di layar, PDF/cetak dan Word ----------
  var W_PM = '#1a3fae', W_UM = '#d98a00';
  function gfAngka(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }
  /** opt = {judul, kat:[], seri:[{nama,nilai:[],warna}], maks} -> potongan SVG di dalam <g> (x0,y0,w,h) */
  function gfIsi(opt, x0, y0, w, h) {
    var kat = opt.kat, ns = opt.seri.length, kiri = 34, atas = 30, bawah = 38, pw = w - kiri - 10, ph = h - atas - bawah, maks = opt.maks || 0;
    opt.seri.forEach(function (s) { s.nilai.forEach(function (v) { if (v > maks) maks = v; }); });
    var langkah = maks <= 5 ? 1 : maks <= 10 ? 2 : maks <= 25 ? 5 : maks <= 50 ? 10 : maks <= 100 ? 20 : Math.pow(10, Math.floor(Math.log(maks) / Math.LN10)); maks = Math.ceil(maks / langkah) * langkah || langkah;
    var o = '<g transform="translate(' + x0 + ',' + y0 + ')"><text class="gf-t" x="' + (w / 2) + '" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#222" font-family="Arial,sans-serif">' + e(opt.judul) + '</text>';
    for (var t = 0; t <= maks; t += langkah) { var yy = atas + ph - ph * t / maks; o += '<line class="gf-g" x1="' + kiri + '" x2="' + (kiri + pw) + '" y1="' + yy + '" y2="' + yy + '" stroke="#d5d9e2" stroke-width="1"/><text class="gf-t" x="' + (kiri - 5) + '" y="' + (yy + 3.5) + '" text-anchor="end" font-size="10" fill="#444" font-family="Arial,sans-serif">' + t + '</text>'; }
    var gw = pw / kat.length, bw = Math.min(46, gw * 0.7 / ns);
    kat.forEach(function (k, i) {
      var cx = kiri + gw * i + gw / 2, mulai = cx - bw * ns / 2;
      opt.seri.forEach(function (s, si) {
        var v = s.nilai[i] || 0, bh = ph * v / maks, bx = mulai + bw * si, by = atas + ph - bh;
        o += '<rect class="gf-s' + si + '" x="' + bx + '" y="' + by + '" width="' + (bw - 2) + '" height="' + Math.max(bh, 0) + '" fill="' + s.warna + '"/>' + (v ? '<text class="gf-t" x="' + (bx + (bw - 2) / 2) + '" y="' + (by - 3) + '" text-anchor="middle" font-size="10" fill="#222" font-family="Arial,sans-serif">' + gfAngka(v) + '</text>' : '');
      });
      var lbl = String(k); if (lbl.length > 14) lbl = lbl.slice(0, 13) + '…';
      o += '<text class="gf-t" x="' + cx + '" y="' + (atas + ph + 14) + '" text-anchor="middle" font-size="10" fill="#333" font-family="Arial,sans-serif">' + e(lbl) + '</text>';
    });
    o += '<line class="gf-g2" x1="' + kiri + '" x2="' + (kiri + pw) + '" y1="' + (atas + ph) + '" y2="' + (atas + ph) + '" stroke="#555" stroke-width="1"/>';
    if (ns > 1) { var lx = kiri; opt.seri.forEach(function (s, si) { o += '<rect class="gf-s' + si + '" x="' + lx + '" y="' + (h - 12) + '" width="10" height="10" fill="' + s.warna + '"/><text class="gf-t" x="' + (lx + 14) + '" y="' + (h - 3) + '" font-size="10" fill="#333" font-family="Arial,sans-serif">' + e(s.nama) + '</text>'; lx += 24 + s.nama.length * 6; }); }
    return o + '</g>';
  }
  /** v1.29: diagram lingkaran skala prioritas (Berat, Sedang, Ringan) dengan legenda. */
  function pieSvg(sp) {
    var WR = { Berat: '#c0392b', Sedang: '#e08a1e', Ringan: '#12908c', Selesai: '#5b6b7f', 'Tidak tercatat': '#9aa5b1' }, tot = sp.reduce(function (a, q) { return a + q.jumlah; }, 0), cx = 130, cy = 120, r = 90, sudut = -Math.PI / 2, o = '';
    var titik = function (a) { return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); };
    sp = sp.filter(function (q) { return q.jumlah > 0; });
    tot = sp.reduce(function (a, q) { return a + q.jumlah; }, 0);
    sp.forEach(function (q) {
      var ar = q.jumlah / tot * 2 * Math.PI;
      if (q.jumlah === tot) o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (WR[q.skala] || '#5b6b7f') + '"/>';
      else { var a2 = sudut + ar; o += '<path d="M' + cx + ' ' + cy + ' L' + titik(sudut) + ' A' + r + ' ' + r + ' 0 ' + (ar > Math.PI ? 1 : 0) + ' 1 ' + titik(a2) + ' Z" fill="' + (WR[q.skala] || '#5b6b7f') + '" stroke="#fff" stroke-width="2"/>'; }
      var am = sudut + ar / 2; o += '<text x="' + (cx + r * 0.62 * Math.cos(am)).toFixed(1) + '" y="' + (cy + r * 0.62 * Math.sin(am) + 4).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" font-family="Arial,sans-serif">' + Math.round(q.jumlah * 100 / tot) + '%</text>';
      sudut += ar;
    });
    sp.forEach(function (q, i) { o += '<rect x="290" y="' + (80 + i * 30) + '" width="16" height="16" fill="' + (WR[q.skala] || '#5b6b7f') + '"/><text x="314" y="' + (93 + i * 30) + '" font-size="13" fill="#222" font-family="Arial,sans-serif">' + e(/^Selesai/.test(q.skala) ? 'Selesai' : q.skala) + ': ' + q.jumlah + ' PM</text>'; });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 240" width="520" height="240" role="img"><rect width="520" height="240" fill="#ffffff"/>' + o + '</svg>';
  }
  function gfSvg(panel, lebar, tinggi) {
    var per = lebar / panel.length;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + lebar + ' ' + tinggi + '" width="' + lebar + '" height="' + tinggi + '" role="img"><rect class="gf-bg" width="' + lebar + '" height="' + tinggi + '" fill="#ffffff"/>' + panel.map(function (p, i) { return gfIsi(p, per * i, 0, per, tinggi); }).join('') + '</svg>';
  }
  /** Daftar grafik yang relevan untuk satu laporan: [{id, judul, panel:[opt], lebar, tinggi}]. Hanya yang ada datanya. */
  function grafikDaftar(d) {
    var r = [], pmSaja = d.hanyaPM, umSaja = d.hanyaUmum, dua = !pmSaja && !umSaja;
    var disiplin = (d.perLayanan || []).map(function (x) { return x.layanan; });
    if (disiplin.length > 1) {
      var seri = []; if (!umSaja) seri.push({ nama: 'Penerima manfaat', nilai: d.perLayanan.map(function (x) { return x.pm; }), warna: W_PM }); if (!pmSaja) seri.push({ nama: 'Pasien umum', nilai: d.perLayanan.map(function (x) { return x.umum; }), warna: W_UM });
      r.push({ id: 'disiplin', judul: 'Kunjungan hadir per disiplin', panel: [{ judul: 'Kunjungan hadir per disiplin', kat: disiplin, seri: seri }], lebar: 560, tinggi: 250 });
    }
    if ((d.minggu || []).length > 1) {
      var sm = []; if (!umSaja) sm.push({ nama: 'Penerima manfaat', nilai: d.minggu.map(function (x) { return x.pm; }), warna: W_PM }); if (!pmSaja) sm.push({ nama: 'Pasien umum', nilai: d.minggu.map(function (x) { return x.umum; }), warna: W_UM });
      r.push({ id: 'pekan', judul: 'Kunjungan hadir per ' + satuan(d).toLowerCase(), panel: [{ judul: 'Kunjungan hadir per ' + satuan(d).toLowerCase(), kat: d.minggu.map(function (x) { return x.label; }), seri: sm }], lebar: 560, tinggi: 250 });
    }
    if (!umSaja && !d.asrama && (d.perAsrama || []).length > 1) r.push({ id: 'asrama', judul: 'Kunjungan hadir per asrama', panel: [{ judul: 'Kunjungan hadir per asrama', kat: d.perAsrama.map(function (x) { return x.asrama; }), seri: [{ nama: 'Kunjungan', nilai: d.perAsrama.map(function (x) { return x.kunjungan; }), warna: W_PM }] }], lebar: 560, tinggi: 250 });
    if (!pmSaja && (d.desil || []).length) r.push({ id: 'desil', judul: 'Sebaran pasien umum menurut desil DTSEN', panel: [{ judul: 'Sebaran desil DTSEN (orang)', kat: d.desil.map(function (x) { return 'Desil ' + x.desil; }), seri: [{ nama: 'Orang', nilai: d.desil.map(function (x) { return x.jumlah; }), warna: W_UM }] }], lebar: 560, tinggi: 250 });
    var h = d.hasil || {}, pn = [];
    if (h.vasAwal != null && h.vasAkhir != null) pn.push({ judul: 'Nyeri gerak (VAS, 0-10)', kat: ['Awal', 'Terakhir'], seri: [{ nama: 'Rerata', nilai: [h.vasAwal, h.vasAkhir], warna: W_PM }], maks: 10 });
    if (h.barthelAwal != null && h.barthelAkhir != null) pn.push({ judul: 'Kemandirian (Barthel, 0-100)', kat: ['Awal', 'Terakhir'], seri: [{ nama: 'Rerata', nilai: [h.barthelAwal, h.barthelAkhir], warna: W_PM }], maks: 100 });
    if (pn.length && !d.tanpaHasil) r.push({ id: 'hasil', judul: 'Perubahan hasil terapi (rerata awal dan terakhir)', panel: pn, lebar: 560, tinggi: 240 });
    var spk = d.skalaPrioritas ? d.skalaPrioritas.baris.map(function (q) { return { skala: q.nama, jumlah: q.jumlah }; }) : ((d.kemajuan && d.kemajuan.skalaPrioritas) || []);
    if (pmSaja && spk.some(function (q) { return q.jumlah > 0; })) r.push({ id: 'prioritas', judul: 'Skala prioritas penerima manfaat', svg: pieSvg(spk) });
    r.forEach(function (g) { if (!g.svg) g.svg = gfSvg(g.panel, g.lebar, g.tinggi); });
    return r;
  }
  function gambarBlok(g, no) { return '<div style="text-align:center;margin:8px 0 2px;page-break-inside:avoid;break-inside:avoid;">' + g.svg + '</div><div style="' + FONT + 'text-align:center;font-size:10pt;font-style:italic;margin:0 0 10px;">Gambar ' + no + '. ' + e(g.judul) + '.</div>'; }

  g.LaporanTerapi = { uraianPM: uraianPM, hasilPM: hasilPM, hasilFormalHtml: hasilFormalHtml, rincianLampiranHtml: rincianLampiranHtml, kolLay: kolLay, rincianTabelHtml: rincianTabelHtml, kemajuanBaris: kemajuanBaris, uraianRapi: uraianRapi, UNSUR: UNSUR, labelBulan: labelBulan, labelPer: labelPer, satuan: satuan, analisisTeks: analisisTeks, dinasHtml: dinasHtml, dokumentasiHtml: dokumentasiHtml, unduhWord: unduhWord, grafikDaftar: grafikDaftar, gambarBlok: gambarBlok, gfSvg: gfSvg };
})(window);