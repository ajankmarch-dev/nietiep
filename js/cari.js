// NIETIEP · titip beli dari link 1688 (halaman cari.html)
(function () {
  var CFG = window.APP_CONFIG || {};
  var sb = (CFG.SUPABASE_URL && CFG.SUPABASE_KEY && window.supabase)
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, { auth: { persistSession: false } }) : null;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rp = function (n) { return 'Rp' + Math.round(+n || 0).toLocaleString('id-ID'); };
  var tgl = function (d) { if (!d) return '-'; var x = new Date(String(d).length === 10 ? d + 'T00:00:00' : d); return x.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
  var S = { nama_usaha: 'NIETIEP', wa_bisnis: '' };
  function waLink(t) { return 'https://wa.me/' + String(S.wa_bisnis || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(t); }
  function amanUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }

  // ---------- cari di 1688 ----------
  $('fCari').addEventListener('submit', function (e) {
    e.preventDefault(); var k = $('kw').value.trim();
    window.open(k ? 'https://s.1688.com/selloffer/offer_search.htm?charset=utf8&keywords=' + encodeURIComponent(k) : 'https://www.1688.com/', '_blank', 'noopener');
  });
  $('kw').addEventListener('input', function () {
    $('trLink').href = 'https://translate.google.com/?sl=id&tl=zh-CN&op=translate&text=' + encodeURIComponent($('kw').value);
  });

  // ---------- baris produk ----------
  var n = 0;
  function baris(d) {
    d = d || {}; n++;
    var el = document.createElement('div'); el.className = 'itrow';
    el.innerHTML = '<div><label for="iL' + n + '">Link produk 1688</label><input id="iL' + n + '" data-f="link" type="url" placeholder="https://detail.1688.com/offer/…" value="' + esc(d.link || '') + '"></div>' +
      '<div><label for="iN' + n + '">Nama barang</label><input id="iN' + n + '" data-f="nama" maxlength="200" placeholder="Botol termos 500ml" value="' + esc(d.nama || '') + '"></div>' +
      '<div><label for="iV' + n + '">Varian / warna / ukuran</label><input id="iV' + n + '" data-f="varian" maxlength="200" value="' + esc(d.varian || '') + '"></div>' +
      '<div><label for="iQ' + n + '">Jumlah (pcs)</label><input id="iQ' + n + '" data-f="qty" type="number" min="1" inputmode="numeric" value="' + esc(d.qty || '') + '"></div>' +
      '<button type="button" class="x" aria-label="Hapus baris">✕</button>';
    $('items').appendChild(el); return el;
  }
  $('addIt').addEventListener('click', function () { if ($('items').children.length < 30) baris().querySelector('input').focus(); });
  $('items').addEventListener('click', function (e) {
    var b = e.target.closest('.x'); if (!b) return;
    if ($('items').children.length > 1) b.parentNode.remove(); else b.parentNode.querySelectorAll('input').forEach(function (i) { i.value = ''; });
  });
  // tempel banyak link sekaligus -> baris baru otomatis
  $('items').addEventListener('paste', function (e) {
    var t = e.target; if (t.dataset.f !== 'link') return;
    var links = ((e.clipboardData || window.clipboardData).getData('text') || '').match(/https?:\/\/\S+/g) || [];
    if (links.length < 2) return;
    e.preventDefault(); t.value = links[0];
    links.slice(1, 30).forEach(function (l) { if ($('items').children.length < 30) baris({ link: l }); });
  });
  baris();

  // ---------- kirim permintaan ----------
  $('fPn').addEventListener('submit', async function (e) {
    e.preventDefault(); var out = $('pOut'), btn = $('pBtn');
    var item = Array.prototype.map.call($('items').children, function (r) { var o = {}; r.querySelectorAll('[data-f]').forEach(function (i) { o[i.dataset.f] = i.value.trim(); }); return o; })
      .filter(function (o) { return o.link || o.nama; });
    if (!item.length) { out.innerHTML = '<p class="msg err">Isi minimal satu produk: link 1688 atau nama barang.</p>'; return; }
    if (item.some(function (o) { return !(+o.qty > 0); })) { out.innerHTML = '<p class="msg err">Isi jumlah (pcs) untuk setiap produk.</p>'; return; }
    var d = { nama: $('pNama').value, usaha: $('pUsaha').value, wa: $('pWa').value, kota: $('pKota').value, legalitas: $('pLeg').value, catatan: $('pCat').value, item: item };
    var teks = 'Halo ' + S.nama_usaha + ', saya ' + d.nama + (d.usaha ? ' (' + d.usaha + ')' : '') + '. Mohon dihitungkan titip beli:\n' +
      item.map(function (o, i) { return (i + 1) + '. ' + (o.nama || 'Produk') + (o.varian ? ' (' + o.varian + ')' : '') + ' x' + o.qty + (o.link ? '\n   ' + o.link : ''); }).join('\n');
    if (!sb) { out.innerHTML = '<div class="out"><h3>Mode demo</h3><p>Data belum tersimpan karena situs belum tersambung ke database.</p></div>'; return; }
    btn.disabled = true; btn.textContent = 'Mengirim…';
    var r = await sb.rpc('kirim_permintaan', { p: d });
    btn.disabled = false; btn.textContent = 'Kirim untuk dihitung';
    if (r.error) { out.innerHTML = '<p class="msg err">' + esc(r.error.message || 'Gagal mengirim. Coba lagi.') + '</p>'; return; }
    var kode = r.data.kode;
    out.innerHTML = '<div class="out"><h3>Permintaan ' + esc(kode) + ' terkirim</h3><p>' + r.data.jumlah + ' produk akan kami hitung. Link penawaran kami kirim lewat WhatsApp dalam 1x24 jam kerja. Simpan kode <b>' + esc(kode) +
      '</b> untuk mengecek penawaran di bawah.</p>' + (S.wa_bisnis ? '<a class="btn wa-btn" href="' + esc(waLink('Kode ' + kode + '\n' + teks)) + '" target="_blank" rel="noopener">Percepat lewat WhatsApp</a>' : '') + '</div>';
    $('vKode').value = kode; $('vWa').value = String(d.wa).replace(/\D/g, '').slice(-4);
    $('fPn').querySelectorAll('.f2 input').forEach(function (i) { i.value = ''; }); $('items').innerHTML = ''; baris();
  });

  // ---------- lihat & setujui penawaran ----------
  var aktif = null;
  async function lihat() {
    var out = $('vOut');
    if (!sb) { out.innerHTML = '<p>Mode demo: penawaran tampil setelah situs tersambung ke database.</p>'; return; }
    out.innerHTML = '<p>Mencari…</p>';
    var r = await sb.rpc('lihat_penawaran', { p_kode: $('vKode').value, p_wa4: $('vWa').value.trim() });
    if (r.error) { out.innerHTML = '<p class="msg err">Gagal terhubung. Coba lagi sebentar.</p>'; return; }
    gambar(r.data);
  }
  function gambar(x) {
    var out = $('vOut'); aktif = x;
    if (!x) { out.innerHTML = '<h3>Penawaran tidak ditemukan</h3><p>Periksa kode permintaan dan 4 angka terakhir nomor WhatsApp Anda.</p>'; return; }
    if (!x.siap) {
      out.innerHTML = '<span class="tag">' + esc(x.kode) + '</span><h3>' + (x.status === 'Batal' ? 'Permintaan dibatalkan' : 'Sedang kami hitung') + '</h3><p>' +
        (x.status === 'Batal' ? esc(x.catatan || 'Hubungi kami lewat WhatsApp untuk info lebih lanjut.') : 'Tim kami sedang mengecek harga dan ukuran karton ke supplier. Penawaran tampil di sini dan kami kabari lewat WhatsApp.') + '</p>' +
        '<ul class="note" style="padding-left:18px;margin-top:12px">' + (x.item || []).map(function (o) { return '<li>' + esc(o.nama || 'Produk') + (o.varian ? ' (' + esc(o.varian) + ')' : '') + ' x' + o.qty + '</li>'; }).join('') + '</ul>';
      return;
    }
    var lewat = x.berlaku && new Date(x.berlaku + 'T23:59:59') < new Date();
    var P = x.penawaran || [];
    out.innerHTML = '<span class="tag">' + esc(x.kode) + ' · ' + esc(x.status) + '</span><h3>Penawaran untuk ' + esc(x.nama) + '</h3>' +
      '<div class="scroll"><table class="stack"><thead><tr><th>Produk</th><th class="n">Jumlah</th><th class="n">Harga/pcs</th><th class="n">Subtotal</th></tr></thead><tbody>' +
      P.map(function (o) { var l = amanUrl(o.link);
        return '<tr><td data-l="Produk"><b>' + esc(o.nama || 'Produk') + '</b>' + (o.varian ? '<br><small class="s">' + esc(o.varian) + '</small>' : '') + (o.catatan ? '<br><small class="s">' + esc(o.catatan) + '</small>' : '') +
          (l ? '<br><a href="' + esc(l) + '" target="_blank" rel="noopener"><small>Lihat di 1688</small></a>' : '') + '</td><td class="n" data-l="Jumlah">' + (+o.qty).toLocaleString('id-ID') +
          '</td><td class="n" data-l="Harga/pcs">' + rp(o.harga_pcs) + '</td><td class="n" data-l="Subtotal">' + rp(o.subtotal) + '</td></tr>'; }).join('') +
      '</tbody><tbody><tr class="total"><td colspan="3"><b>Total sampai gudang Anda</b></td><td class="n" data-l="Total"><b>' + rp(x.total) + '</b></td></tr></tbody></table></div>' +
      '<p class="note" style="margin-top:12px">Sudah termasuk harga barang, ongkir China–Jabodetabek, pajak impor, dan fee jasa. Perkiraan volume ' + String(+(+x.cbm || 0).toFixed(2)).replace('.', ',') + ' CBM.' +
      (x.berlaku ? ' Berlaku sampai ' + tgl(x.berlaku) + ' karena mengikuti kurs.' : '') + '</p>' + (x.catatan ? '<p class="msg">' + esc(x.catatan) + '</p>' : '') +
      (x.status === 'Dikirim' && !lewat ? '<div class="row" style="margin-top:14px"><button class="btn" id="btnSetuju">Setujui penawaran</button>' +
        (S.wa_bisnis ? '<a class="btn alt" href="' + esc(waLink('Halo, saya mau tanya penawaran ' + x.kode + '.')) + '" target="_blank" rel="noopener">Tanya dulu</a>' : '') + '</div>' : '') +
      (x.status === 'Dikirim' && lewat ? '<p class="msg err">Masa berlaku penawaran sudah lewat. Minta hitung ulang lewat WhatsApp.</p>' : '') +
      (x.status === 'Disetujui' ? '<p class="msg">Penawaran sudah Anda setujui. Tim kami akan mengirim invoice pembayaran barang lewat WhatsApp.</p>' : '') +
      (x.status === 'Jadi order' ? '<p class="msg">Sudah menjadi order <b>' + esc(x.kode_order) + '</b>. Lacak barangnya di <a href="index.html#lacak">halaman Lacak barang</a>.</p>' : '') +
      '<div id="sOut"></div>';
  }
  $('fLihat').addEventListener('submit', function (e) { e.preventDefault(); lihat(); });
  $('vOut').addEventListener('click', async function (e) {
    if (!e.target.closest('#btnSetuju') || !aktif) return;
    var b = $('btnSetuju'); b.disabled = true; b.textContent = 'Menyimpan…';
    var r = await sb.rpc('setujui_penawaran', { p_kode: aktif.kode, p_wa4: $('vWa').value.trim() });
    if (r.error) { b.disabled = false; b.textContent = 'Setujui penawaran'; $('sOut').innerHTML = '<p class="msg err">' + esc(r.error.message) + '</p>'; return; }
    gambar(r.data);
    if (S.wa_bisnis) $('sOut').innerHTML = '<a class="btn wa-btn" style="margin-top:10px" href="' + esc(waLink('Halo, saya setuju penawaran ' + aktif.kode + ' (total ' + rp(aktif.total) + '). Mohon dikirim invoice-nya.')) + '" target="_blank" rel="noopener">Kabari admin lewat WhatsApp</a>';
  });

  // ---------- mulai ----------
  var q = new URLSearchParams(location.search);
  if (q.get('kode')) { $('vKode').value = q.get('kode'); setTimeout(function () { $('lihat').scrollIntoView(); $('vWa').focus(); }, 50); }
  if (!sb) { $('demoBar').hidden = false; return; }
  sb.rpc('public_config').then(function (r) {
    if (r.data) Object.keys(r.data).forEach(function (k) { S[k] = r.data[k]; });
    $('waFloat').href = waLink('Halo ' + S.nama_usaha + ', saya mau titip beli dari 1688.');
  });
})();
