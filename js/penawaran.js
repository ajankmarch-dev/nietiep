// NIETIEP · panel staf: hitung penawaran titip beli dari link 1688
// Rumus (opsi 1, keputusan 13 Des 2026): harga barang + pajak China 13% (bila dibelikan) + ongkir per CBM + ongkir dalam China,
// lalu BM = CIF x tarif Form E, PPN & PPh = (CIF + BM) x tarif, fee jasa = % dari HPP sampai gudang.
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rp = function (n) { return 'Rp' + Math.round(+n || 0).toLocaleString('id-ID'); };
  var dec = function (n, d) { return String(+(+n || 0).toFixed(d == null ? 2 : d)).replace('.', ','); };
  var tgl = function (d) { if (!d) return '-'; return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
  var ST = ['Baru', 'Dihitung', 'Dikirim', 'Disetujui', 'Jadi order', 'Batal'];
  var ctx = null, data = [], cur = null;

  // ---------- rumus ----------
  function angka(v) { var x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; }
  function hitung(rows, s) {
    var kurs = angka(s.kurs), out = rows.map(function (r) {
      var qty = angka(r.qty), isi = angka(r.isi), dim = angka(r.p) * angka(r.l) * angka(r.t);
      var ktn = isi > 0 ? Math.ceil(qty / isi) : 0, cbm = angka(r.cbmx) > 0 ? angka(r.cbmx) : (ktn && dim ? ktn * dim / 1e6 : 0);
      return { qty: qty, ktn: ktn, cbm: cbm, brg: angka(r.harga) * qty * kurs };
    });
    var totCbm = out.reduce(function (a, o) { return a + o.cbm; }, 0), totBrg = out.reduce(function (a, o) { return a + o.brg; }, 0);
    var ongTot = angka(s.ongkir) * Math.max(totCbm, angka(s.min_cbm));
    var sum = { cbm: totCbm, brg: 0, biaya: 0, fee: 0, total: 0 };
    out.forEach(function (o, i) {
      var r = rows[i], share = totCbm > 0 ? o.cbm / totCbm : (totBrg > 0 ? o.brg / totBrg : 1 / out.length);
      o.cn = s.cn ? o.brg * angka(s.pajak_china) / 100 : 0;
      o.ong = ongTot * share + angka(r.ongcn) * kurs;
      o.cif = o.brg + o.cn + o.ong;
      o.bm = o.cif * angka(r.bm) / 100;
      o.ppn = (o.cif + o.bm) * angka(s.ppn) / 100;
      o.pph = (o.cif + o.bm) * angka(s.pph) / 100;
      o.hpp = o.cif + o.bm + o.ppn + o.pph;
      o.fee = o.hpp * angka(s.fee) / 100;
      o.tot = o.hpp + o.fee;
      o.pcs = o.qty > 0 ? Math.ceil(o.tot / o.qty / 100) * 100 : 0;   // dibulatkan ke atas Rp100
      o.sub = o.pcs * o.qty;
      sum.brg += o.brg; sum.biaya += o.cn + o.ong + o.bm + o.ppn + o.pph; sum.fee += o.fee + (o.sub - o.tot); sum.total += o.sub;
    });
    return { rows: out, sum: sum };
  }

  // ---------- tampilan daftar ----------
  async function html(c) {
    ctx = c; cur = null;
    var r = await ctx.sb.from('Permintaan_Produk').select('*').order('Waktu', { ascending: false }).limit(500);
    if (r.error) throw r.error; data = r.data;
    var P = await ctx.q('Pengaturan', 'Kunci', true); ctx.S = {}; P.forEach(function (p) { ctx.S[p.Kunci] = p.Nilai; });
    return '<div id="pnw">' + daftar() + '</div>';
  }
  function daftar() {
    return '<h2>Titip beli 1688</h2><p class="note">Permintaan dari halaman Titip beli. Klik Hitung, isi harga dan ukuran karton dari supplier, lalu kirim penawaran ke klien.</p>' +
      (data.length ? '<table class="stack"><thead><tr><th>Masuk</th><th>Klien</th><th>Produk</th><th>Status</th><th></th></tr></thead><tbody>' + data.map(function (x) {
        var it = x.Item || [];
        return '<tr><td data-l="Masuk"><b>' + esc(x.Kode) + '</b><br><small class="s">' + tgl(x.Waktu) + '</small></td><td data-l="Klien">' + esc(x.Nama) + (x.Usaha ? '<br><small class="s">' + esc(x.Usaha) + '</small>' : '') +
          '<br><a href="' + esc(ctx.wa(x.WA, 'Halo Kak ' + x.Nama + ', terima kasih sudah titip beli di NIETIEP (' + x.Kode + ').')) + '" target="_blank" rel="noopener">WA ' + esc(x.WA) + '</a></td>' +
          '<td data-l="Produk">' + it.length + ' produk<br><small class="s">' + esc(it.slice(0, 3).map(function (o) { return (o.nama || 'link') + ' x' + o.qty; }).join(', ')) + (it.length > 3 ? '…' : '') + '</small></td>' +
          '<td data-l="Status"><span class="pill ' + (x.Status === 'Disetujui' ? 'red' : x.Status === 'Jadi order' ? 'ok' : '') + '">' + esc(x.Status) + '</span>' + (+x.Total ? '<br><small class="s">' + rp(x.Total) + '</small>' : '') + '</td>' +
          '<td><button class="alt" data-pn="' + esc(x.Kode) + '" style="min-height:36px;padding:6px 12px">' + (x.Status === 'Baru' ? 'Hitung' : 'Buka') + '</button></td></tr>'; }).join('') + '</tbody></table>'
        : '<p class="msg">Belum ada permintaan titip beli.</p>');
  }

  // ---------- editor hitung ----------
  function setAwal(x) {
    var h = x.Hitung || {}, S = ctx.S, s = h.set || {};
    var besok = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    return {
      kurs: s.kurs || S.kurs || 2850, fee: s.fee || S.fee_jasa || 7, ongkir: s.ongkir || S.ongkir_per_cbm || 1500000, min_cbm: s.min_cbm || S.allin_min_cbm || 0.3,
      ppn: s.ppn || S.ppn || 11, pph: s.pph || (x.Legalitas === 'NIB+API' ? 2.5 : 7.5), pajak_china: s.pajak_china || S.pajak_china || 13, cn: s.cn == null ? true : s.cn,
      berlaku: x.Berlaku || besok, catatan: x.Catatan_Klien || ''
    };
  }
  function rowsAwal(x) {
    var h = x.Hitung || {};
    if (h.rows && h.rows.length) return h.rows;
    return (x.Item || []).map(function (o) { return { link: o.link, nama: o.nama, varian: o.varian, qty: o.qty, harga: '', isi: '', p: '', l: '', t: '', cbmx: '', ongcn: '', bm: 0, catatan: '' }; });
  }
  function inp(k, v, lbl, attr) { return '<div><label>' + lbl + '</label><input data-s="' + k + '" value="' + esc(v) + '"' + (attr || ' inputmode="decimal"') + '></div>'; }
  function rin(i, k, v, lbl, attr) { return '<div><label>' + lbl + '</label><input data-r="' + i + '" data-k="' + k + '" value="' + esc(v == null ? '' : v) + '"' + (attr || ' inputmode="decimal"') + '></div>'; }
  function editor(x) {
    var s = setAwal(x), R = rowsAwal(x);
    cur = { x: x, s: s, R: R };
    return '<p><button class="alt" data-pnback="1" style="min-height:36px;padding:6px 12px">← Daftar</button></p>' +
      '<h2>' + esc(x.Kode) + ' · ' + esc(x.Nama) + '</h2><p class="note">' + esc(x.Usaha) + ' ' + esc(x.Kota) + ' · ' + esc(x.Legalitas) + ' · WA ' + esc(x.WA) + ' · status <b>' + esc(x.Status) + '</b>' +
      (x.Catatan ? '<br>Catatan klien: ' + esc(x.Catatan) : '') + '</p>' +
      '<div class="card"><h3>Dasar hitungan</h3><div class="pn-calc">' + inp('kurs', s.kurs, 'Kurs Rp/¥') + inp('fee', s.fee, 'Fee jasa %') + inp('ongkir', s.ongkir, 'Ongkir laut+darat Rp/CBM') +
      inp('min_cbm', s.min_cbm, 'Minimal CBM') + inp('ppn', s.ppn, 'PPN %') + inp('pph', s.pph, 'PPh %') + inp('pajak_china', s.pajak_china, 'Pajak China %') +
      '<div><label>Dibelikan NIETIEP?</label><select data-s="cn"><option value="1"' + (s.cn ? ' selected' : '') + '>Ya, +pajak China</option><option value="0"' + (s.cn ? '' : ' selected') + '>Tidak</option></select></div>' +
      inp('berlaku', s.berlaku, 'Berlaku sampai', ' type="date"') + '</div></div>' +
      R.map(function (r, i) { var l = /^https?:\/\//i.test(r.link || '') ? r.link : '';
        return '<div class="pn-item"><div class="row" style="justify-content:space-between"><b>Produk ' + (i + 1) + '</b>' + (l ? '<a href="' + esc(l) + '" target="_blank" rel="noopener">Buka link 1688 ↗</a>' : '<small class="s">tanpa link</small>') + '</div>' +
          '<div class="pn-calc">' + rin(i, 'nama', r.nama, 'Nama barang', '') + rin(i, 'varian', r.varian, 'Varian', '') + rin(i, 'qty', r.qty, 'Jumlah pcs') + rin(i, 'harga', r.harga, 'Harga ¥/pcs') +
          rin(i, 'isi', r.isi, 'Isi pcs/karton') + rin(i, 'p', r.p, 'Karton P cm') + rin(i, 'l', r.l, 'Karton L cm') + rin(i, 't', r.t, 'Karton T cm') + rin(i, 'cbmx', r.cbmx, 'CBM manual (opsional)') +
          rin(i, 'ongcn', r.ongcn, 'Ongkir dlm China ¥') + rin(i, 'bm', r.bm, 'BM Form E %') + rin(i, 'catatan', r.catatan, 'Catatan untuk klien (MOQ, dll.)', '') + '</div>' +
          '<div class="hasil" id="pnh' + i + '"></div></div>'; }).join('') +
      '<div class="card" style="margin-top:16px"><h3>Ringkasan</h3><div id="pnSum"></div>' +
      '<label for="pnCat" style="margin-top:12px">Catatan untuk klien</label><textarea id="pnCat" rows="2" maxlength="1000">' + esc(s.catatan) + '</textarea>' +
      '<div class="row" style="margin-top:14px"><button data-pnsave="Dihitung" class="alt">Simpan draf</button><button data-pnsave="Dikirim">Simpan & kirim ke klien</button>' +
      (x.Status === 'Disetujui' ? '<button data-pnorder="1">Buat order</button>' : '') +
      (x.Status !== 'Jadi order' && x.Status !== 'Batal' ? '<button data-pnsave="Batal" class="alt">Batalkan</button>' : '') + '</div><div id="pnOut"></div></div>';
  }
  function baca() {
    var w = document.getElementById('pnw'); if (!w || !cur) return;
    w.querySelectorAll('[data-s]').forEach(function (i) { cur.s[i.dataset.s] = i.dataset.s === 'cn' ? i.value === '1' : i.value; });
    w.querySelectorAll('[data-r]').forEach(function (i) { cur.R[+i.dataset.r][i.dataset.k] = i.value; });
    cur.s.catatan = document.getElementById('pnCat').value;
  }
  function segar() {
    baca(); var h = hitung(cur.R, cur.s);
    h.rows.forEach(function (o, i) {
      document.getElementById('pnh' + i).innerHTML = o.qty && o.brg ? (o.ktn ? o.ktn + ' karton · ' : '') + dec(o.cbm, 3) + ' CBM · barang ' + rp(o.brg) + ' · ongkir ' + rp(o.ong) + ' · pajak ' + rp(o.cn + o.bm + o.ppn + o.pph) +
        ' · fee ' + rp(o.fee) + '<br><b>Harga ke klien ' + rp(o.pcs) + '/pcs · subtotal ' + rp(o.sub) + '</b>' + (o.cbm ? '' : ' <span class="pill red">CBM belum diisi</span>')
        : '<small class="s">Isi jumlah dan harga ¥ untuk menghitung.</small>';
    });
    var s = h.sum;
    document.getElementById('pnSum').innerHTML = '<table><tbody><tr><td>Total volume</td><td class="n">' + dec(s.cbm, 3) + ' CBM' + (s.cbm < angka(cur.s.min_cbm) ? ' (ditagih minimal ' + dec(cur.s.min_cbm) + ')' : '') + '</td></tr>' +
      '<tr><td>Harga barang</td><td class="n">' + rp(s.brg) + '</td></tr><tr><td>Ongkir & pajak</td><td class="n">' + rp(s.biaya) + '</td></tr>' +
      '<tr><td>Fee jasa NIETIEP (pendapatan)</td><td class="n">' + rp(s.fee) + '</td></tr><tr class="total"><td><b>Total ke klien</b></td><td class="n"><b>' + rp(s.total) + '</b></td></tr>' +
      (s.cbm ? '<tr><td>Di luar harga barang per CBM</td><td class="n">' + rp((s.total - s.brg) / Math.max(s.cbm, angka(cur.s.min_cbm))) + '</td></tr>' : '') + '</tbody></table>';
    return h;
  }

  // ---------- simpan ----------
  async function simpan(st) {
    var h = segar(), x = cur.x;
    if (st === 'Dikirim' && h.rows.some(function (o) { return !(o.qty > 0 && o.brg > 0); })) throw new Error('Isi jumlah dan harga ¥ untuk semua produk sebelum dikirim ke klien.');
    var pen = cur.R.map(function (r, i) { var o = h.rows[i]; return { nama: r.nama, varian: r.varian, link: r.link, qty: o.qty, harga_pcs: o.pcs, subtotal: o.sub, cbm: +o.cbm.toFixed(4), catatan: r.catatan }; });
    await ctx.rpc('admin_simpan_penawaran', { p: { kode: x.Kode, status: st, hitung: { set: cur.s, rows: cur.R, sum: h.sum }, penawaran: pen,
      total: Math.round(h.sum.total), cbm: +h.sum.cbm.toFixed(4), berlaku: cur.s.berlaku, catatan_klien: cur.s.catatan } });
    x.Status = st; x.Hitung = { set: cur.s, rows: cur.R }; x.Total = Math.round(h.sum.total); x.Berlaku = cur.s.berlaku; x.Catatan_Klien = cur.s.catatan;
    if (st === 'Dikirim') {
      var link = location.href.replace(/[^/]*$/, '') + 'cari.html?kode=' + encodeURIComponent(x.Kode) + '#lihat';
      var teks = 'Halo Kak ' + x.Nama + ', penawaran titip beli ' + x.Kode + ' sudah siap.\n' +
        pen.map(function (p, i) { return (i + 1) + '. ' + (p.nama || 'Produk') + (p.varian ? ' (' + p.varian + ')' : '') + ' x' + p.qty.toLocaleString('id-ID') + ' = ' + rp(p.harga_pcs) + '/pcs'; }).join('\n') +
        '\nTotal sampai gudang Anda: ' + rp(h.sum.total) + ' (sudah termasuk ongkir, pajak, dan fee jasa).\nBerlaku sampai ' + tgl(cur.s.berlaku) + '.\n\nLihat dan setujui di: ' + link + '\n(masukkan 4 angka terakhir nomor WA Anda)';
      document.getElementById('pnOut').innerHTML = '<div class="out"><b>Penawaran disimpan.</b> Kirim ke klien:<pre>' + esc(teks) + '</pre><a class="btn wa-btn" href="' + esc(ctx.wa(x.WA, teks)) + '" target="_blank" rel="noopener">Kirim lewat WhatsApp</a></div>';
    } else ctx.pesan(st === 'Batal' ? 'Permintaan ' + x.Kode + ' dibatalkan.' : 'Draf ' + x.Kode + ' disimpan.');
  }

  function mount(el) {
    var w = el.querySelector('#pnw'); if (!w) return;
    w.addEventListener('input', function (e) { if (cur && (e.target.dataset.s || e.target.dataset.r)) segar(); });
    w.addEventListener('change', function (e) { if (cur && e.target.dataset.s) segar(); });
    w.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      try {
        if (b.dataset.pn) { var x = data.filter(function (d) { return d.Kode === b.dataset.pn; })[0]; w.innerHTML = editor(x); segar(); window.scrollTo(0, 0); }
        if (b.dataset.pnback) { cur = null; w.innerHTML = daftar(); }
        if (b.dataset.pnsave) { b.disabled = true; await simpan(b.dataset.pnsave); b.disabled = false; }
        if (b.dataset.pnorder) { b.disabled = true; var kode = await ctx.rpc('admin_penawaran_jadi_order', { p_kode: cur.x.Kode }); cur.x.Status = 'Jadi order'; cur.x.Kode_Order = kode;
          ctx.pesan('Order ' + kode + ' dibuat dari ' + cur.x.Kode + '. Lanjutkan di menu Order & status.'); b.remove(); }
      } catch (err) { b.disabled = false; ctx.pesan(err.message, true); }
    });
  }

  window.PNW = { html: html, mount: mount, _hitung: hitung };
})();
