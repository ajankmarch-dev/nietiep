// NIETIEP · situs publik
(function () {
  var CFG = window.APP_CONFIG || {};
  var sb = (CFG.SUPABASE_URL && CFG.SUPABASE_KEY && window.supabase)
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, { auth: { persistSession: false } })
    : null;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rp = function (n) { return 'Rp' + Math.round(n).toLocaleString('id-ID'); };
  var num = function (s) { return String(s).replace('.', ','); };
  var tgl = function (d) { if (!d) return '-'; var x = new Date(String(d).length === 10 ? d + 'T00:00:00' : d); return x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };

  // Nilai bawaan, ditimpa oleh tabel Pengaturan di Supabase
  var S = { nama_usaha: 'NIETIEP', wa_bisnis: '', kurs: 2850, fee_kecil: 6, fee_sedang: 5, fee_besar: 4, fee_kontrak: 3, batas_kecil: 10000, batas_besar: 100000,
    fee_min_yuan: 300, pajak_china: 13, allin_per_cbm: 5200000, allin_min_cbm: 0.3, allin_batas_nilai: 15000000, allin_tambahan: 15,
    resmi_per_cbm: 2400000, resmi_min_cbm: 1, fcl40: 108000000, ppn: 11, pph: 2.5, qc_per_sku: 500000, sourcing: 1500000 };
  var STATUS = ['Penawaran disetujui', 'Dibayar ke pabrik', 'Produksi / dikirim pabrik', 'Di gudang China, lolos QC', 'Ongkir & pajak lunas', 'Di laut', 'Proses bea cukai', 'Dalam pengiriman', 'Diterima'];
  var STATUS_INFO = ['Penawaran tertulis disetujui, invoice barang + fee dikirim.', 'Tim China memesan dan membayar ke pabrik dalam RMB.', 'Pabrik memproduksi atau mengirim barang ke gudang kami.',
    'Barang dihitung, difoto, divideo, dan diukur CBM-nya.', 'Invoice ongkir & pajak dari CBM aktual sudah lunas.', 'Kontainer berangkat dengan dokumen ekspor lengkap.',
    'Kami urus sampai barang keluar pelabuhan.', 'Barang diantar ke alamat Anda.', 'Klaim paling lambat 3 hari dengan video unboxing.'];

  function waLink(text) { var n = String(S.wa_bisnis || '').replace(/\D/g, ''); return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text); }

  // ---------- konten tetap ----------
  var paket = [
    ['Beli & Bayar', 'Sudah punya link 1688/Alibaba atau kontak pabrik', 'Kami order dan bayar dalam RMB lewat perusahaan resmi kami di China, cek barang masuk gudang, foto dan video, gabung semua supplier jadi satu kiriman.'],
    ['Sourcing Pabrik', 'Belum punya supplier, ingin harga pabrik', '3 penawaran pabrik dari jaringan 100+ pabrik, negosiasi harga dan MOQ, kirim sampel ke Indonesia.'],
    ['Kirim All-in', 'Seller dan UMKM yang ingin satu harga beres', 'Ongkir laut, bea cukai, PPN dan PPh impor, sampai door-to-door, satu harga per CBM.'],
    ['Kirim Resmi atas Nama Sendiri', 'Perusahaan dengan NIB/API yang ingin PPN impor dikreditkan', 'Kami urus muat, kontainer, dan bea cukai atas nama perusahaan Anda; pajak dibayar sesuai PIB.'],
    ['QC & Inspeksi', 'Barang bernilai tinggi atau pabrik baru', 'Cek detail per SKU (ukuran, fungsi, kemasan) dan inspeksi sebelum muat dengan laporan foto.'],
    ['OEM / Private Label', 'Ingin punya merek sendiri', 'Logo, kemasan, manual berbahasa Indonesia, dan pendampingan SNI.']];
  var IKON = ['<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
    '<path d="M2 20V9l6 4V9l6 4V5h8v15z"/><path d="M6 17h2M11 17h2M16 17h2"/>',
    '<path d="M3 15h18l-2.5 5h-13zM6 15v-5h5v5M13 15V7h5v8"/>',
    '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 14l2 2 4-4"/>',
    '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8.5 11l1.8 1.8L14 9"/>',
    '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'];
  // Foto sementara dari Unsplash (gratis untuk bisnis). Ganti dengan foto gudang/tim sendiri: taruh di folder img/ lalu ubah alamatnya di sini.
  var FOTO = ['1664382953403-fc1ac77073a0', '1504941319307-771ebfa02a51', '1605745341112-85968b19335b', '1780940359464-3469e931dfe5', '1700727448575-6f1680cd7d75', '1587293852726-70cdb56c2866'];
  var foto = function (id, w) { return 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=' + (w || 800) + '&q=70'; };
  $('paket').innerHTML = paket.map(function (p, i) { return '<article class="svc"><div class="ph"><img src="' + foto(FOTO[i], 700) + '" alt="" loading="lazy"><span class="si"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + IKON[i] + '</svg></span></div>' +
    '<div class="sb"><span class="tag">Layanan ' + (i + 1) + '</span><h3>' + p[0] + '</h3><p class="for">' + p[1] + '</p><p>' + p[2] + '</p><button class="more" data-go="order">Minta penawaran <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div></article>'; }).join('');
  $('steps').innerHTML = STATUS.map(function (s, i) { return '<div><h3>' + s + '</h3><p>' + STATUS_INFO[i] + '</p></div>'; }).join('');
  var faq = [['Berapa minimum order?', function () { return 'All-in mulai ' + num(S.allin_min_cbm) + ' CBM. Jalur Resmi mulai ' + num(S.resmi_min_cbm) + ' CBM. Fee beli minimal ¥' + S.fee_min_yuan + '.'; }],
    ['Bagaimana biaya dihitung?', function () { return 'Harga barang + fee beli (' + S.fee_kecil + '% sampai ' + S.fee_kontrak + '%) + pajak China ' + S.pajak_china + '% dari harga barang dan fee + ongkir per CBM. Pakai kalkulator di atas untuk estimasi.'; }],
    ['Kenapa ada pajak China?', function () { return 'Kami membeli dengan faktur resmi, jadi nilai pabean sah dan barang aman di bea cukai.'; }],
    ['Berapa lama sampai?', function () { return 'Setelah barang masuk gudang China, barang ikut kontainer terdekat. Lihat jadwal kontainer untuk tanggal tutup muat dan estimasi tiba.'; }],
    ['Bagaimana kalau barang rusak atau kurang?', function () { return 'Laporkan paling lambat 3 hari setelah diterima, disertai video unboxing.'; }],
    ['Barang apa yang tidak bisa?', function () { return 'Barang palsu atau tiruan merek, dan barang larangan/pembatasan tanpa izin. Kami hanya melayani impor resmi.'; }]];

  function drawStatic() {
    $('kursTop').textContent = '¥1 = ' + rp(S.kurs);
    $('factAllin').textContent = 'Rp' + num(+(S.allin_per_cbm / 1e6).toFixed(2)) + ' jt/CBM';
    if ($('heroAllin')) $('heroAllin').textContent = 'Rp' + num(+(S.allin_per_cbm / 1e6).toFixed(2)) + ' jt';
    $('faqList').innerHTML = faq.map(function (f) { return '<details><summary>' + f[0] + '</summary><p style="margin:8px 0 0">' + esc(f[1]()) + '</p></details>'; }).join('');
    var t = [['Fee Beli & Bayar', S.fee_kecil + '% di bawah ¥' + (+S.batas_kecil).toLocaleString('id-ID') + ' (min ¥' + S.fee_min_yuan + '); ' + S.fee_sedang + '% sampai ¥' + (+S.batas_besar).toLocaleString('id-ID') + '; ' + S.fee_besar + '% di atasnya; ' + S.fee_kontrak + '% klien kontrak'],
      ['Pajak China', S.pajak_china + '% dari (harga barang + fee), sesuai faktur'], ['Kurs', 'Kurs jual BCA hari pembayaran + Rp30 per ¥, dikunci saat Anda membayar'],
      ['Kirim All-in Jabodetabek', rp(S.allin_per_cbm) + '/CBM, min ' + num(S.allin_min_cbm) + ' CBM, pajak impor termasuk s.d. nilai ' + rp(S.allin_batas_nilai) + '/CBM'],
      ['Tambahan nilai (All-in)', S.allin_tambahan + '% dari nilai di atas ' + rp(S.allin_batas_nilai) + '/CBM'],
      ['Kirim Resmi LCL', rp(S.resmi_per_cbm) + '/CBM, min ' + num(S.resmi_min_cbm) + ' CBM, pajak sesuai PIB'], ['Kirim Resmi 40ft', 'Mulai ' + rp(S.fcl40) + ' per kontainer'],
      ['Sourcing Pabrik', rp(S.sourcing) + ' per produk, dipotong dari fee bila jadi order'], ['QC dasar / QC detail', 'Gratis / ' + rp(S.qc_per_sku) + ' per SKU'], ['Simpan di gudang China', 'Gratis 30 hari'], ['Di luar Jabodetabek', 'Ongkir lanjutan sesuai ekspedisi']];
    $('tarif').innerHTML = t.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('');
    $('waText').textContent = S.wa_bisnis ? 'WhatsApp: +' + String(S.wa_bisnis).replace(/\D/g, '') : 'WhatsApp';
    $('waFloat').href = waLink('Halo ' + S.nama_usaha + ', saya ingin konsultasi impor.');
    ['waHead', 'waAbout', 'waMenu'].forEach(function (k) { if ($(k)) $(k).href = $('waFloat').href; });
  }

  // ---------- kalkulator ----------
  var jalur = 'allin', lastTxt = '';
  function hitung() {
    var Y = +$('cY').value || 0, C = +$('cC').value || 0, K = +S.kurs, B = (+$('cB').value || 0) / 100, Q = +$('cQ').value || 0, kon = $('cKt').value === '1';
    var pct = kon ? +S.fee_kontrak : Y < +S.batas_kecil ? +S.fee_kecil : Y <= +S.batas_besar ? +S.fee_sedang : +S.fee_besar;
    var feeY = Y * pct / 100; if (!kon && Y > 0 && Y < +S.batas_kecil) feeY = Math.max(feeY, +S.fee_min_yuan);
    var taxY = (Y + feeY) * S.pajak_china / 100, brg = Y * K, fee = feeY * K, tax = taxY * K, nilai = brg + fee + tax;
    var rows = [['Harga barang ¥' + Y.toLocaleString('id-ID'), brg], ['Fee beli ' + pct + '%', fee], ['Pajak China ' + S.pajak_china + '%', tax]];
    if (jalur === 'allin') {
      var c = Math.max(C, +S.allin_min_cbm), per = C ? nilai / C : 0, lebih = Math.max(0, per - S.allin_batas_nilai) * C * S.allin_tambahan / 100, bm = brg * B;
      rows.push(['Kirim All-in ' + num(c) + ' CBM', S.allin_per_cbm * c]);
      if (lebih) rows.push(['Tambahan nilai (nilai ' + rp(per) + '/CBM)', lebih]);
      if (bm) rows.push(['Bea masuk ' + num(B * 100) + '%', bm]);
      rows.push(['PPN & PPh impor', 'termasuk']);
    } else {
      var c2 = Math.max(C, +S.resmi_min_cbm), ong = S.resmi_per_cbm * c2, cif = nilai + ong, bm2 = cif * B, pj = (cif + bm2) * (+S.ppn + +S.pph) / 100;
      rows.push(['Kirim Resmi ' + num(c2) + ' CBM', ong]);
      if (bm2) rows.push(['Bea masuk ' + num(B * 100) + '%', bm2]);
      rows.push(['PPN ' + S.ppn + '% & PPh ' + num(S.pph) + '% (estimasi PIB)', pj]);
    }
    if (Q) rows.push(['QC detail ' + Q + ' SKU', Q * S.qc_per_sku]);
    var tot = rows.reduce(function (a, r) { return a + (typeof r[1] === 'number' ? r[1] : 0); }, 0);
    var v = function (x) { return typeof x === 'number' ? rp(x) : x; };
    $('rinci').innerHTML = rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="n">' + esc(v(r[1])) + '</td></tr>'; }).join('') +
      '<tr class="total"><td>Total estimasi</td><td class="n" style="color:var(--mag)">' + rp(tot) + '</td></tr>';
    $('perCbm').textContent = C ? 'Setara ' + rp(tot / C) + ' per CBM.' + (jalur === 'resmi' ? ' Klien PKP dapat mengkreditkan PPN impor.' : '') : '';
    lastTxt = 'Halo ' + S.nama_usaha + ', saya minta penawaran.\nJalur: ' + (jalur === 'allin' ? 'All-in' : 'Resmi') + ', volume ' + num(C) + ' CBM\n' +
      rows.map(function (r) { return '• ' + r[0] + ': ' + v(r[1]); }).join('\n') + '\nTotal estimasi: ' + rp(tot);
    $('waCalc').href = waLink(lastTxt);
  }
  ['cY', 'cC', 'cB', 'cQ', 'cKt'].forEach(function (i) { $(i).addEventListener('input', hitung); });
  $('jalur').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; jalur = b.dataset.j;
    Array.prototype.forEach.call($('jalur').children, function (x) { x.classList.toggle('on', x === b); }); hitung(); });
  $('cpCalc').addEventListener('click', function (e) { var btn = e.target;
    navigator.clipboard.writeText(lastTxt).then(function () { btn.textContent = 'Tersalin'; setTimeout(function () { btn.textContent = 'Salin rincian'; }, 1500); })
      .catch(function () { btn.textContent = 'Gagal menyalin'; }); });

  // ---------- jadwal kontainer ----------
  function drawKontainer(list) {
    if (!list.length) { $('kontainer').innerHTML = '<div class="card"><h3>Jadwal berikutnya segera diumumkan</h3><p>Tanya admin lewat WhatsApp untuk tanggal tutup muat terdekat.</p></div>'; return; }
    $('kontainer').innerHTML = list.map(function (k) { var cap = +k.kapasitas || 60, isi = +k.terisi || 0, sisa = Math.max(0, cap - isi);
      return '<div class="card"><span class="tag">' + esc(k.id) + ' · ' + esc(k.nama) + '</span><h3>Tutup muat ' + tgl(k.tutup) + '</h3><p>Estimasi tiba Jakarta ' + tgl(k.tiba) +
        '</p><div class="bar" style="margin:12px 0 6px"><i style="width:' + Math.min(100, isi / cap * 100) + '%"></i></div><p>Sisa ruang <b style="color:var(--mag)">' + num(+sisa.toFixed(1)) + ' CBM</b></p></div>'; }).join('');
  }

  // ---------- lacak ----------
  $('fTrack').addEventListener('submit', async function (e) {
    e.preventDefault(); var out = $('trackOut');
    if (!sb) { out.innerHTML = '<p>Mode demo: pelacakan aktif setelah situs tersambung ke database.</p>'; return; }
    out.innerHTML = '<p>Mencari…</p>';
    var r = await sb.rpc('lacak_order', { p_kode: $('tKode').value, p_wa4: $('tWa').value.trim() });
    if (r.error) { out.innerHTML = '<p class="msg err">Gagal terhubung. Coba lagi sebentar.</p>'; return; }
    var o = r.data;
    if (!o) { out.innerHTML = '<h3>Order tidak ditemukan</h3><p>Periksa kode order di invoice dan 4 angka terakhir nomor WhatsApp Anda, atau tanya admin.</p>'; return; }
    var waktu = {}; (o.riwayat || []).forEach(function (h) { waktu[h.status] = h; });
    out.innerHTML = '<span class="tag">' + esc(o.kode) + ' · ' + esc(o.jalur) + ' · ' + num(o.cbm) + ' CBM</span><h3>' + esc(o.barang) + '</h3>' +
      '<p>Status sekarang: <span class="pill ' + (o.status >= 8 ? 'ok' : '') + '">' + esc(o.label) + '</span></p>' +
      (o.kontainer ? '<p class="note" style="margin-bottom:14px">Kontainer ' + esc(o.kontainer) + ', tutup muat ' + tgl(o.tutup) + ', estimasi tiba ' + tgl(o.tiba) + '</p>' : '') +
      '<ul class="tl">' + STATUS.map(function (s, i) { var h = waktu[i];
        return '<li class="' + (i < o.status ? 'done' : i === o.status ? 'now' : '') + '"><div><b>' + s + '</b><br><small>' +
          (h ? tgl(h.waktu) + (h.catatan ? ' · ' + esc(h.catatan) : '') : i < o.status ? 'Selesai' : 'Menunggu') + '</small></div></li>'; }).join('') + '</ul>' +
      (/^https:\/\//.test(o.link_qc || '') ? '<a class="btn alt" href="' + esc(o.link_qc) + '" target="_blank" rel="noopener">Lihat foto & video QC</a>' : '');
  });

  // ---------- minta penawaran ----------
  $('fLead').addEventListener('submit', async function (e) {
    e.preventDefault(); var btn = $('lBtn');
    var d = { nama: $('lNama').value, usaha: $('lUsaha').value, wa: $('lWa').value, kota: $('lKota').value, barang: $('lBrg').value, supplier: $('lSup').value,
      cbm: $('lCbm').value, nilai: $('lNil').value, legalitas: $('lLeg').value, oem: $('lOem').value === 'true' };
    var msg = 'Halo ' + S.nama_usaha + ', saya ' + d.nama + (d.usaha ? ' (' + d.usaha + ')' : '') + (d.kota ? ' dari ' + d.kota : '') + '.\nBarang: ' + d.barang +
      '\nSupplier: ' + d.supplier + '\nVolume: ' + d.cbm + ' CBM/bulan, nilai ±¥' + (+d.nilai || 0).toLocaleString('id-ID') + '\nPerusahaan: ' + d.legalitas + '\nOEM: ' + (d.oem ? 'Ya' : 'Tidak');
    var info = '';
    if (sb) {
      btn.disabled = true; btn.textContent = 'Mengirim…';
      var r = await sb.rpc('kirim_lead', { p: d });
      btn.disabled = false; btn.textContent = 'Kirim permintaan';
      if (r.error) { $('leadOut').innerHTML = '<p class="msg err">' + esc(r.error.message || 'Gagal mengirim.') + '</p>'; return; }
      info = '<p>Nomor permintaan Anda: <b>' + esc(r.data.id) + '</b>. Tim kami akan menghubungi Anda lewat WhatsApp.</p>';
      e.target.reset();
    } else info = '<p>Mode demo: data belum tersimpan.</p>';
    $('leadOut').innerHTML = '<div class="out"><h3>Permintaan terkirim</h3>' + info + '<p>Jalur yang cocok: <b>' + (d.legalitas === 'NIB+PKP' ? 'Kirim Resmi atas nama perusahaan Anda' : 'Kirim All-in') +
      '</b>.</p><a class="btn" href="' + esc(waLink(msg)) + '" target="_blank" rel="noopener">Percepat lewat WhatsApp</a></div>';
  });

  // ---------- navigasi ----------
  var mnav = $('mnav'), burger = $('burger');
  function tutupMenu() { if (!mnav) return; mnav.hidden = true; burger.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); }
  if (burger) burger.addEventListener('click', function () { var buka = mnav.hidden; mnav.hidden = !buka; burger.setAttribute('aria-expanded', String(buka)); document.body.classList.toggle('menu-open', buka); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutupMenu(); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) { tutupMenu(); $(b.dataset.go).scrollIntoView({ behavior: 'smooth' }); } });
  // Tombol WhatsApp melayang muncul setelah lewat hero, supaya tidak menutupi tombol di hero
  var waF = $('waFloat'), hero = document.querySelector('.hero');
  function cekWa() { if (waF && hero) waF.classList.toggle('show', window.scrollY > hero.offsetTop + hero.offsetHeight - 120); }
  window.addEventListener('scroll', cekWa, { passive: true }); cekWa();

  // ---------- mulai ----------
  drawStatic(); hitung();
  if (!sb) {
    $('demoBar').hidden = false;
    drawKontainer([{ id: 'KTR-CONTOH', nama: '40ft', tutup: '2027-01-08', tiba: '2027-01-27', kapasitas: 60, terisi: 41 }]);
    return;
  }
  sb.rpc('public_config').then(function (r) {
    if (r.data) Object.keys(r.data).forEach(function (k) { var v = r.data[k]; S[k] = v !== '' && !isNaN(v) && k !== 'wa_bisnis' ? +v : v; });
    drawStatic(); hitung();
  });
  sb.rpc('jadwal_kontainer').then(function (r) { drawKontainer(r.data || []); });
})();
