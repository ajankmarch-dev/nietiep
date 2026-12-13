// NIETIEP · Hitung kontainer (HPP per barang + fee jasa titip impor)
// Rumus pajak resmi: BM = CIF x tarif Form E; PPN & PPh = (CIF + BM) x tarif.
(function (window) {
  var KEY = 'nietiep-hitung-v1';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rp = function (n) { return isFinite(n) ? 'Rp' + Math.round(n).toLocaleString('id-ID') : '-'; };
  var usd = function (n, d) { return isFinite(n) ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 4 : d }) : '-'; };
  var KOLOM = ['Kode', 'Deskripsi', 'Klien', 'Qty', 'Harga USD/unit', 'CBM baris', 'HS', 'Form E %', 'PPh %', 'Ongkir China RMB'];
  var BAWAAN = { kurs: 18300, freight: 4063.41, darat: 23000000, cbm: '', fee: 7, ppn: 11, rmb: 6.69, data: '' };

  // Angka dari Excel: terima 1.234,56 / 1,234.56 / 0,05 / 5%
  function angka(s) {
    s = String(s == null ? '' : s).trim().replace(/\s|Rp|\$|¥|%/gi, ''); if (!s) return NaN;
    if (s.indexOf(',') > -1 && s.indexOf('.') > -1) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (s.indexOf(',') > -1) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    return parseFloat(s);
  }
  // tarif: 0,05 atau 5 atau 5% → 0,05
  function tarif(s) { var n = angka(s); if (!isFinite(n)) return 0; return /%\s*$/.test(String(s)) || n >= 1 ? n / 100 : n; }

  function baca() { try { return Object.assign({}, BAWAAN, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, BAWAAN); } }
  function simpan(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* abaikan */ } }

  function urai(teks) {
    var baris = String(teks || '').split(/\r?\n/).map(function (l) { return l.split('\t'); }).filter(function (c) { return c.join('').trim(); });
    var out = [], lewat = 0;
    baris.forEach(function (c) {
      var r = { kode: (c[0] || '').trim(), desk: (c[1] || '').trim(), klien: (c[2] || '').trim() || '-', qty: angka(c[3]), harga: angka(c[4]), cbm: angka(c[5]),
        hs: (c[6] || '').trim(), fe: tarif(c[7]), pph: tarif(c[8]), rmb: angka(c[9]) || 0 };
      if (isFinite(r.qty) && r.qty > 0 && isFinite(r.harga) && isFinite(r.cbm)) out.push(r); else lewat++;
    });
    return { rows: out, lewat: lewat };
  }

  function hitung(s, rows) {
    var totCbm = rows.reduce(function (a, r) { return a + r.cbm; }, 0), dasar = +s.cbm > 0 ? +s.cbm : totCbm;
    var K = +s.kurs, ppn = +s.ppn / 100, fee = +s.fee / 100;
    var hasil = rows.map(function (r) {
      var bagi = dasar ? r.cbm / dasar : 0, fr = +s.freight * bagi / r.qty, cif = r.harga + fr, bm = cif * r.fe,
        vPpn = (cif + bm) * ppn, vPph = (cif + bm) * r.pph, darat = +s.darat * bagi / r.qty, cn = (+s.rmb ? r.rmb / r.qty / +s.rmb : 0) * K;
      var hpp = (cif + bm + vPpn + vPph) * K + darat + cn, f = hpp * fee;
      return Object.assign({}, r, { bagi: bagi, fr: fr, cif: cif, bm: bm, ppn: vPpn, pph_: vPph, darat: darat, cn: cn, hpp: hpp, hppNoPpn: hpp - vPpn * K, fee: f, klienUnit: hpp + f });
    });
    return { rows: hasil, totCbm: totCbm, dasar: dasar };
  }

  function html() {
    var s = baca();
    var f = function (id, label, step) { return '<div><label for="h_' + id + '">' + label + '</label><input id="h_' + id + '" data-h="' + id + '" type="number" step="' + (step || 'any') + '" value="' + esc(s[id]) + '"></div>'; };
    return '<h2>Hitung kontainer</h2><p class="note">Hitung HPP per barang untuk satu kontainer, lalu fee jasa titip impor. Pajak memakai rumus resmi: bea masuk = CIF × tarif Form E; PPN dan PPh = (CIF + bea masuk) × tarif. Isian tersimpan di browser ini.</p>' +
      '<div class="card"><div class="f2">' + f('kurs', 'Kurs Rp per USD') + f('freight', 'Freight laut (USD)') + f('darat', 'Biaya darat Indonesia (Rp)') +
      f('cbm', 'Total CBM kontainer (kosongkan = jumlah baris)') + f('fee', 'Fee jasa NIETIEP (%)') + f('ppn', 'PPN impor (%)') + f('rmb', 'Kurs RMB per USD (ongkir China)') + '</div></div>' +
      '<div class="card" style="margin-top:14px"><label for="h_data">Daftar barang: salin dari Excel lalu tempel di sini (tanpa judul kolom)</label>' +
      '<p class="note">Urutan kolom: ' + KOLOM.map(esc).join(' · ') + '. CBM = total volume baris itu. Tarif boleh ditulis 0,05 atau 5.</p>' +
      '<textarea id="h_data" data-h="data" rows="7" style="font-family:monospace;font-size:13px" placeholder="42MM-10\tVEHICLE PRESSURE GAUGE\tKNS\t360\t0,899\t0,0349\t902620\t1\t2,5\t0">' + esc(s.data) + '</textarea>' +
      '<div class="row" style="margin-top:10px"><button type="button" id="h_salin">Salin hasil ke Excel</button><button type="button" class="alt" id="h_kosong">Kosongkan daftar</button></div></div>' +
      '<div id="h_out" style="margin-top:18px"></div>';
  }

  function mount(root) {
    var s = baca(), last = null;
    function render() {
      var u = urai(s.data), h = hitung(s, u.rows), out = root.querySelector('#h_out'); last = h;
      if (!u.rows.length) { out.innerHTML = '<p class="msg">Belum ada barang. Tempel daftar barang dari Excel di kotak di atas.' + (u.lewat ? ' ' + u.lewat + ' baris tidak terbaca: periksa urutan kolom.' : '') + '</p>'; return; }
      var T = function (k) { return h.rows.reduce(function (a, r) { return a + r[k] * r.qty; }, 0); }, K = +s.kurs;
      var nilai = h.rows.reduce(function (a, r) { return a + r.harga * r.qty; }, 0), pajak = (T('bm') + T('ppn') + T('pph_')) * K, hpp = T('hpp'), fee = T('fee');
      var klien = {}; h.rows.forEach(function (r) { var k = klien[r.klien] || (klien[r.klien] = { cbm: 0, nilai: 0, hpp: 0, fee: 0, n: 0 }); k.cbm += r.cbm; k.nilai += r.harga * r.qty; k.hpp += r.hpp * r.qty; k.fee += r.fee * r.qty; k.n++; });
      var cek = Math.abs(h.dasar - h.totCbm) > 0.01 ? '<p class="msg err">Jumlah CBM baris ' + h.totCbm.toFixed(2) + ' berbeda dengan total kontainer ' + (+h.dasar).toFixed(2) + '. Freight dan biaya darat hanya terbagi ' + (h.totCbm / h.dasar * 100).toFixed(1) + '%.</p>' : '';
      out.innerHTML = cek + (u.lewat ? '<p class="msg err">' + u.lewat + ' baris dilewati karena Qty, Harga, atau CBM tidak terbaca.</p>' : '') +
        '<div class="grid"><div class="card"><p>Barang</p><div class="stat">' + h.rows.length + '</div><p>' + h.totCbm.toFixed(2).replace('.', ',') + ' CBM</p></div>' +
        '<div class="card"><p>Nilai barang</p><div class="stat">' + usd(nilai, 0) + '</div><p>' + rp(nilai * K) + '</p></div>' +
        '<div class="card"><p>Bea masuk + PPN + PPh</p><div class="stat">' + rp(pajak) + '</div></div>' +
        '<div class="card"><p>Total HPP (termasuk PPN)</p><div class="stat">' + rp(hpp) + '</div></div>' +
        '<div class="card"><p>Fee NIETIEP ' + s.fee + '%</p><div class="stat" style="color:var(--mag)">' + rp(fee) + '</div><p>Total tagihan klien ' + rp(hpp + fee) + '</p></div></div>' +
        '<h3 style="margin-top:22px">Rekap per klien</h3><table class="stack"><thead><tr><th>Klien</th><th class="n">Baris</th><th class="n">CBM</th><th class="n">Nilai USD</th><th class="n">HPP</th><th class="n">Fee</th><th class="n">Tagihan</th></tr></thead><tbody>' +
        Object.keys(klien).sort().map(function (k) { var x = klien[k]; return '<tr><td>' + esc(k) + '</td><td class="n">' + x.n + '</td><td class="n">' + x.cbm.toFixed(2).replace('.', ',') + '</td><td class="n">' + usd(x.nilai, 0) + '</td><td class="n">' + rp(x.hpp) + '</td><td class="n">' + rp(x.fee) + '</td><td class="n"><b>' + rp(x.hpp + x.fee) + '</b></td></tr>'; }).join('') + '</tbody></table>' +
        '<h3 style="margin-top:22px">Per barang (per unit)</h3><div class="scroll"><table style="min-width:980px"><thead><tr><th>Kode</th><th>Barang</th><th>Klien</th><th class="n">Qty</th><th class="n">Harga</th><th class="n">Freight</th><th class="n">BM</th><th class="n">PPN</th><th class="n">PPh</th><th class="n">HPP/unit</th><th class="n">Fee/unit</th><th class="n">Harga ke klien/unit</th></tr></thead><tbody>' +
        h.rows.map(function (r) { return '<tr><td>' + esc(r.kode) + '</td><td>' + esc(r.desk) + '<br><small class="s">HS ' + esc(r.hs) + ' · FE ' + +(r.fe * 100).toFixed(2) + '% · PPh ' + +(r.pph * 100).toFixed(2) + '%</small></td><td>' + esc(r.klien) + '</td><td class="n">' + r.qty.toLocaleString('id-ID') +
          '</td><td class="n">' + usd(r.harga) + '</td><td class="n">' + usd(r.fr) + '</td><td class="n">' + usd(r.bm) + '</td><td class="n">' + usd(r.ppn) + '</td><td class="n">' + usd(r.pph_) + '</td><td class="n">' + rp(r.hpp) + '</td><td class="n">' + rp(r.fee) + '</td><td class="n"><b>' + rp(r.klienUnit) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<p class="note">HPP termasuk PPN impor. Klien PKP bisa mengkreditkan PPN, jadi HPP tanpa PPN tersedia di hasil salinan Excel.</p>';
    }
    root.querySelectorAll('[data-h]').forEach(function (el) { el.addEventListener('input', function () { s[el.dataset.h] = el.value; simpan(s); render(); }); });
    root.querySelector('#h_kosong').addEventListener('click', function () { s.data = ''; root.querySelector('#h_data').value = ''; simpan(s); render(); });
    root.querySelector('#h_salin').addEventListener('click', function (e) {
      if (!last || !last.rows.length) return; var b = e.target, r2 = function (n) { return String(Math.round(n)); }, d4 = function (n) { return String(+n.toFixed(4)).replace('.', ','); };
      var t = ['Kode\tDeskripsi\tKlien\tQty\tHarga USD\tFreight USD/unit\tBM USD/unit\tPPN USD/unit\tPPh USD/unit\tDarat Rp/unit\tOngkir China Rp/unit\tHPP Rp/unit\tHPP tanpa PPN Rp/unit\tFee Rp/unit\tHarga ke klien Rp/unit\tTotal ke klien Rp']
        .concat(last.rows.map(function (r) { return [r.kode, r.desk, r.klien, r.qty, d4(r.harga), d4(r.fr), d4(r.bm), d4(r.ppn), d4(r.pph_), r2(r.darat), r2(r.cn), r2(r.hpp), r2(r.hppNoPpn), r2(r.fee), r2(r.klienUnit), r2(r.klienUnit * r.qty)].join('\t'); })).join('\n');
      navigator.clipboard.writeText(t).then(function () { b.textContent = 'Tersalin, tempel di Excel'; setTimeout(function () { b.textContent = 'Salin hasil ke Excel'; }, 2000); }).catch(function () { b.textContent = 'Gagal menyalin'; });
    });
    render();
  }

  window.HITUNG = { html: html, mount: mount, _hitung: hitung, _urai: urai };
})(typeof window !== 'undefined' ? window : globalThis);
