// NIETIEP · panel staf
(function () {
  var CFG = window.APP_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (s) { return String(s == null ? '' : s).replace('.', ','); };
  var tgl = function (d) { if (!d) return '-'; var x = new Date(String(d).length === 10 ? d + 'T00:00:00' : d); return x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
  var STATUS = ['Penawaran disetujui', 'Dibayar ke pabrik', 'Produksi / dikirim pabrik', 'Di gudang China, lolos QC', 'Ongkir & pajak lunas', 'Di laut', 'Proses bea cukai', 'Dalam pengiriman', 'Diterima'];
  var LEAD_ST = ['Baru', 'Dihubungi', 'Penawaran dikirim', 'Jadi order', 'Batal'];
  var KELAS = { A: 'Ditangani Ajank / kepala sales, tawarkan tarif kontrak', B: 'Sales, penawaran standar 1x24 jam', C: 'Kirim daftar harga, masukkan broadcast' };

  if (!CFG.SUPABASE_URL || !CFG.SUPABASE_KEY || !window.supabase) {
    $('loginMsg').innerHTML = '<p class="msg err">Kunci Supabase belum diisi di js/config.js.</p>'; return;
  }
  var sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nietiep-staf' } });
  var me = null, tab = 'lead', cache = {};

  var tm = 0;
  function pesan(t, err) { clearTimeout(tm); $('aMsg').innerHTML = t ? '<p class="msg ' + (err ? 'err' : '') + '">' + esc(t) + '</p>' : ''; if (t && !err) tm = setTimeout(function () { $('aMsg').innerHTML = ''; }, 6000); }
  async function q(table, order, asc) { var r = await sb.from(table).select('*').order(order, { ascending: !!asc }).limit(1000); if (r.error) throw r.error; return r.data; }
  async function rpc(fn, args) { var r = await sb.rpc(fn, args || {}); if (r.error) throw r.error; return r.data; }
  function wa(n, t) { return 'https://wa.me/' + String(n || '').replace(/\D/g, '').replace(/^0/, '62') + '?text=' + encodeURIComponent(t); }

  // ---------- login ----------
  $('fLogin').addEventListener('submit', async function (e) {
    e.preventDefault(); $('loginMsg').innerHTML = '<p>Memeriksa…</p>';
    var r = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('pw').value });
    if (r.error) { $('loginMsg').innerHTML = '<p class="msg err">Email atau password salah.</p>'; return; }
    mulai();
  });
  $('btnOut').addEventListener('click', async function () { await sb.auth.signOut(); location.reload(); });

  async function mulai() {
    var s = (await sb.auth.getSession()).data.session; if (!s) return;
    try { me = await rpc('saya'); } catch (e) { $('loginMsg').innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; return; }
    $('who').textContent = me.email + (me.role ? ' · ' + me.role : ''); $('btnOut').hidden = false;
    if (!me.role) {
      (document.querySelector('#vLogin .login-box') || $('vLogin')).innerHTML = me.staf_kosong
        ? '<h1>Admin pertama</h1><div class="card"><p>Belum ada admin. Jadikan akun ini admin pertama NIETIEP?</p><button id="btnAdmin">Jadikan saya admin</button><div id="loginMsg"></div></div>'
        : '<h1>Akses ditolak</h1><div class="card"><p>Akun ' + esc(me.email) + ' belum terdaftar sebagai staf. Minta admin menambahkan email ini di menu Staf.</p></div>';
      var b = $('btnAdmin'); if (b) b.addEventListener('click', async function () { try { await rpc('jadikan_saya_admin'); location.reload(); } catch (e) { $('loginMsg').innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; } });
      return;
    }
    $('vLogin').hidden = true; $('vApp').hidden = false;
    document.querySelectorAll('[data-admin]').forEach(function (b) { b.hidden = me.role !== 'ADMIN'; });
    gambar();
  }

  $('aNav').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.a;
    Array.prototype.forEach.call($('aNav').children, function (x) { x.classList.toggle('on', x === b); }); pesan(''); gambar(); });

  async function gambar() {
    $('aOut').innerHTML = '<p>Memuat…</p>';
    try { $('aOut').innerHTML = await VIEW[tab](); if (tab === 'hitung') window.HITUNG.mount($('aOut')); if (tab === 'pnw') window.PNW.mount($('aOut')); } catch (e) { $('aOut').innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; }
  }

  // ---------- tampilan ----------
  var VIEW = {
    lead: async function () {
      var L = cache.lead = await q('Calon_Klien', 'Waktu');
      return '<h2>Calon klien</h2><p class="note">Dari form minta penawaran di situs. Kelas dihitung otomatis.</p>' + (L.length ? '<table class="stack"><thead><tr><th>Masuk</th><th>Calon klien</th><th>Kebutuhan</th><th>Kelas</th><th>Tindak lanjut</th></tr></thead><tbody>' +
        L.map(function (l) { return '<tr><td>' + esc(l.ID) + '<br><small class="s">' + tgl(l.Waktu) + '</small></td><td><b>' + esc(l.Nama) + '</b><br>' + esc(l.Usaha) + ' ' + esc(l.Kota) +
          '<br><a href="' + esc(wa(l.WA, 'Halo Kak ' + l.Nama + ', terima kasih sudah menghubungi NIETIEP.')) + '" target="_blank" rel="noopener">WA ' + esc(l.WA) + '</a></td><td>' + esc(l.Barang) +
          '<br><small class="s">' + num(l.CBM_Bulan) + ' CBM/bln · ¥' + (+l.Nilai_Yuan).toLocaleString('id-ID') + ' · ' + esc(l.Supplier) + ' · ' + esc(l.Legalitas) + (l.OEM ? ' · OEM' : '') + '</small></td>' +
          '<td><span class="pill ' + (l.Kelas === 'A' ? 'red' : '') + '">Kelas ' + esc(l.Kelas) + '</span><br><small class="s">' + esc(KELAS[l.Kelas] || '') + '</small></td>' +
          '<td><select data-lead="' + esc(l.ID) + '" aria-label="Status ' + esc(l.ID) + '">' + LEAD_ST.map(function (s) { return '<option' + (s === l.Status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
          '<input data-leadnote="' + esc(l.ID) + '" placeholder="Catatan" value="' + esc(l.Catatan) + '" style="margin-top:6px">' +
          '<button class="alt" data-buatorder="' + esc(l.ID) + '" style="margin-top:6px;min-height:36px;padding:6px 12px">Buat order</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="empty">Belum ada calon klien.</p>');
    },
    ord: async function () {
      var O = cache.ord = await q('Order_Impor', 'Dibuat'); var K = cache.kont = await q('Kontainer', 'Tutup_Muat');
      return '<h2>Order & status</h2><div class="card" id="fOrdWrap">' + formOrder({}, K) + '</div><h3 style="margin-top:24px">Daftar order</h3>' + (O.length ?
        '<table class="stack"><thead><tr><th>Kode</th><th>Klien & barang</th><th>Status</th><th></th></tr></thead><tbody>' + O.map(function (o) {
          return '<tr><td><b>' + esc(o.Kode) + '</b><br><small class="s">' + esc(o.Jalur) + ' · ' + num(o.CBM) + ' CBM' + (o.Kontainer ? ' · ' + esc(o.Kontainer) : '') + '</small></td><td>' + esc(o.Klien) + '<br><small class="s">' + esc(o.Barang) + '</small></td>' +
            '<td><select data-st="' + esc(o.Kode) + '" aria-label="Status ' + esc(o.Kode) + '">' + STATUS.map(function (s, i) { return '<option value="' + i + '"' + (i === o.Status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td>' +
            '<td><button class="alt" data-edit="' + esc(o.Kode) + '" style="min-height:36px;padding:6px 12px">Ubah</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="empty">Belum ada order.</p>');
    },
    kont: async function () {
      var K = cache.kont = await q('Kontainer', 'Tutup_Muat'), O = await q('Order_Impor', 'Dibuat');
      return '<h2>Kontainer</h2><div class="card" id="fKontWrap">' + formKont({}) + '</div>' + K.map(function (k) {
        var isi = O.filter(function (o) { return o.Kontainer === k.ID; }), tot = isi.reduce(function (a, o) { return a + +o.CBM; }, 0);
        return '<div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><span class="tag">' + esc(k.ID) + ' · ' + esc(k.Nama) + ' · ' + esc(k.Status) + (k.Tampil ? '' : ' · disembunyikan') +
          '</span><button class="alt" data-kedit="' + esc(k.ID) + '" style="min-height:36px;padding:6px 12px">Ubah</button></div><h3>Tutup muat ' + tgl(k.Tutup_Muat) + ', tiba ±' + tgl(k.Estimasi_Tiba) + '</h3>' +
          '<div class="bar" style="margin:8px 0"><i style="width:' + Math.min(100, tot / (+k.Kapasitas_CBM || 60) * 100) + '%"></i></div><p>' + num(+tot.toFixed(2)) + ' dari ' + num(k.Kapasitas_CBM) + ' CBM terisi</p>' +
          (isi.length ? '<p class="note">' + isi.map(function (o) { return esc(o.Kode) + ' ' + esc(o.Klien) + ' (' + num(o.CBM) + ')'; }).join(' · ') + '</p>' : '') + '</div>'; }).join('');
    },
    set: async function () {
      var P = await q('Pengaturan', 'Kunci', true);
      return '<h2>Tarif & kurs</h2><p class="note">Angka ini langsung dipakai kalkulator dan daftar harga di situs. Baris bertanda internal tidak tampil ke publik.</p><form id="fSet" class="card"><div class="f2">' +
        P.map(function (p) { return '<div><label for="set_' + esc(p.Kunci) + '">' + esc(p.Keterangan || p.Kunci) + (p.Publik ? '' : ' (internal)') + '</label><input id="set_' + esc(p.Kunci) + '" data-k="' + esc(p.Kunci) + '" value="' + esc(p.Nilai) + '"></div>'; }).join('') +
        '</div><button style="margin-top:14px">Simpan tarif</button></form>';
    },
    hitung: async function () { return window.HITUNG.html(); },
    pnw: async function () { return window.PNW.html({ sb: sb, q: q, rpc: rpc, wa: wa, pesan: pesan }); },
    staf: async function () {
      var T = await q('Staf', 'Dibuat', true);
      return '<h2>Staf</h2><p class="note">Langkah: (1) buat akun di Supabase → Authentication → Users → Add user, (2) daftarkan emailnya di sini.</p><form id="fStaf" class="card f2">' +
        '<div><label for="sfE">Email</label><input id="sfE" type="email" required></div><div><label for="sfN">Nama</label><input id="sfN"></div>' +
        '<div><label for="sfR">Peran</label><select id="sfR"><option value="STAF">Staf (order & status)</option><option value="ADMIN">Admin (+ tarif & staf)</option></select></div>' +
        '<div><label for="sfA">Aktif</label><select id="sfA"><option value="true">Aktif</option><option value="false">Nonaktif</option></select></div><div style="align-self:end"><button>Simpan staf</button></div></form>' +
        '<table class="stack" style="margin-top:16px"><thead><tr><th>Email</th><th>Nama</th><th>Peran</th><th>Aktif</th></tr></thead><tbody>' +
        T.map(function (s) { return '<tr><td>' + esc(s.Email) + '</td><td>' + esc(s.Nama) + '</td><td>' + esc(s.Role) + '</td><td>' + (s.Aktif ? 'Ya' : 'Tidak') + '</td></tr>'; }).join('') + '</tbody></table>';
    }
  };

  function formOrder(o, K) {
    var opt = '<option value="">Belum ditentukan</option>' + (K || cache.kont || []).map(function (k) { return '<option value="' + esc(k.ID) + '"' + (k.ID === o.Kontainer ? ' selected' : '') + '>' + esc(k.ID) + ' · tutup ' + tgl(k.Tutup_Muat) + '</option>'; }).join('');
    return '<form id="fOrd"><h3>' + (o.Kode ? 'Ubah order ' + esc(o.Kode) : 'Order baru') + '</h3><input type="hidden" id="oKode" value="' + esc(o.Kode || '') + '"><input type="hidden" id="oLead" value="' + esc(o.ID_Lead || '') + '"><div class="f2">' +
      '<div><label for="oKlien">Nama klien / usaha</label><input id="oKlien" required value="' + esc(o.Klien || '') + '"></div>' +
      '<div><label for="oWa">WA klien (untuk lacak)</label><input id="oWa" required value="' + esc(o.WA || '') + '"></div>' +
      '<div><label for="oBrg">Barang</label><input id="oBrg" required value="' + esc(o.Barang || '') + '"></div>' +
      '<div><label for="oCbm">CBM</label><input id="oCbm" type="number" step="0.01" min="0" value="' + esc(o.CBM == null ? '' : o.CBM) + '"></div>' +
      '<div><label for="oJalur">Jalur</label><select id="oJalur"><option' + (o.Jalur === 'Resmi' ? '' : ' selected') + '>All-in</option><option' + (o.Jalur === 'Resmi' ? ' selected' : '') + '>Resmi</option></select></div>' +
      '<div><label for="oKont">Kontainer</label><select id="oKont">' + opt + '</select></div>' +
      '<div><label for="oQc">Link foto/video QC (Drive)</label><input id="oQc" type="url" placeholder="https://" value="' + esc(o.Link_QC || '') + '"></div>' +
      '<div><label for="oCat">Catatan internal</label><input id="oCat" value="' + esc(o.Catatan || '') + '"></div></div>' +
      '<div class="row" style="margin-top:12px"><button>Simpan order</button>' + (o.Kode ? '<button type="button" class="alt" id="oBatal">Batal ubah</button>' : '') + '</div></form>';
  }
  function formKont(k) {
    return '<form id="fKont"><h3>' + (k.ID ? 'Ubah ' + esc(k.ID) : 'Kontainer baru') + '</h3><input type="hidden" id="kId" value="' + esc(k.ID || '') + '"><div class="f2">' +
      '<div><label for="kNama">Nama</label><input id="kNama" value="' + esc(k.Nama || '40ft') + '"></div>' +
      '<div><label for="kTutup">Tutup muat</label><input id="kTutup" type="date" value="' + esc(k.Tutup_Muat || '') + '"></div>' +
      '<div><label for="kTiba">Estimasi tiba</label><input id="kTiba" type="date" value="' + esc(k.Estimasi_Tiba || '') + '"></div>' +
      '<div><label for="kCap">Kapasitas (CBM)</label><input id="kCap" type="number" value="' + esc(k.Kapasitas_CBM || 60) + '"></div>' +
      '<div><label for="kSt">Status</label><select id="kSt">' + ['Terbuka', 'Berangkat', 'Tiba', 'Selesai'].map(function (s) { return '<option' + (s === k.Status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="kTampil">Tampil di situs</label><select id="kTampil"><option value="true">Ya</option><option value="false"' + (k.Tampil === false ? ' selected' : '') + '>Tidak</option></select></div></div>' +
      '<button style="margin-top:12px">Simpan kontainer</button></form>';
  }

  // ---------- aksi ----------
  $('aOut').addEventListener('change', async function (e) {
    var t = e.target;
    try {
      if (t.dataset.lead || t.dataset.leadnote) { var id = t.dataset.lead || t.dataset.leadnote;
        await rpc('admin_ubah_lead', { p_id: id, p_status: document.querySelector('[data-lead="' + id + '"]').value, p_catatan: document.querySelector('[data-leadnote="' + id + '"]').value }); pesan('Calon klien ' + id + ' disimpan.'); }
      if (t.dataset.st) { var kode = t.dataset.st, s = +t.value, o = (cache.ord || []).filter(function (x) { return x.Kode === kode; })[0] || {};
        await rpc('admin_ubah_status', { p_kode: kode, p_status: s, p_catatan: '' });
        var teks = 'Update order ' + kode + ' – ' + o.Klien + '\nStatus: ' + STATUS[s] + '\nVolume: ' + num(o.CBM) + ' CBM\nCek detail di situs NIETIEP, bagian Lacak barang (kode ' + kode + ').';
        clearTimeout(tm); $('aMsg').innerHTML = '<div class="out"><b>Status ' + esc(kode) + ' disimpan.</b> Kirim kabar ke klien:<pre>' + esc(teks) + '</pre><a class="btn" href="' + esc(wa(o.WA, teks)) + '" target="_blank" rel="noopener">Kirim lewat WhatsApp</a></div>'; }
    } catch (err) { pesan(err.message, true); }
  });

  $('aOut').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.edit) { var o = cache.ord.filter(function (x) { return x.Kode === b.dataset.edit; })[0]; $('fOrdWrap').innerHTML = formOrder(o); $('fOrdWrap').scrollIntoView({ behavior: 'smooth' }); }
    if (b.id === 'oBatal') $('fOrdWrap').innerHTML = formOrder({});
    if (b.dataset.kedit) { var k = cache.kont.filter(function (x) { return x.ID === b.dataset.kedit; })[0]; $('fKontWrap').innerHTML = formKont(k); $('fKontWrap').scrollIntoView({ behavior: 'smooth' }); }
    if (b.dataset.buatorder) { var l = cache.lead.filter(function (x) { return x.ID === b.dataset.buatorder; })[0]; tab = 'ord';
      Array.prototype.forEach.call($('aNav').children, function (x) { x.classList.toggle('on', x.dataset.a === 'ord'); });
      gambar().then(function () { $('fOrdWrap').innerHTML = formOrder({ Klien: (l.Usaha || l.Nama), WA: l.WA, Barang: l.Barang, ID_Lead: l.ID }); }); }
  });

  $('aOut').addEventListener('submit', async function (e) {
    e.preventDefault(); var f = e.target;
    try {
      if (f.id === 'fOrd') { var kode = await rpc('admin_simpan_order', { p: { kode: $('oKode').value, klien: $('oKlien').value, wa: $('oWa').value, barang: $('oBrg').value, cbm: $('oCbm').value,
          jalur: $('oJalur').value, kontainer: $('oKont').value, link_qc: $('oQc').value, catatan: $('oCat').value, id_lead: $('oLead').value } });
        await gambar(); pesan('Order ' + kode + ' disimpan. Berikan kode ini ke klien untuk melacak barang.'); }
      if (f.id === 'fKont') { var id = await rpc('admin_simpan_kontainer', { p: { id: $('kId').value, nama: $('kNama').value, tutup: $('kTutup').value, tiba: $('kTiba').value,
          kapasitas: $('kCap').value, status: $('kSt').value, tampil: $('kTampil').value === 'true' } }); await gambar(); pesan('Kontainer ' + id + ' disimpan.'); }
      if (f.id === 'fSet') { var p = {}; f.querySelectorAll('[data-k]').forEach(function (i) { p[i.dataset.k] = i.value.trim(); });
        await rpc('admin_simpan_pengaturan', { p: p }); pesan('Tarif disimpan. Situs memakai angka baru saat dibuka ulang.'); }
      if (f.id === 'fStaf') { await rpc('admin_simpan_staf', { p_email: $('sfE').value, p_nama: $('sfN').value, p_role: $('sfR').value, p_aktif: $('sfA').value === 'true' });
        await gambar(); pesan('Staf disimpan.'); }
    } catch (err) { pesan(err.message, true); }
  });

  mulai();
})();
