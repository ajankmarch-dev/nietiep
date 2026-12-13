# Panduan pasang situs NIETIEP (tahap 1)

Isi paket:

- `supabase/SETUP_SUPABASE.sql`: database (tabel, keamanan, fungsi). Dijalankan sekali di Supabase.
- Folder utama repository ini: isi situs.
  - `index.html`: situs publik (kalkulator, minta penawaran, lacak barang, jadwal kontainer).
  - `admin.html`: panel staf (calon klien, order & status, kontainer, tarif, staf).
  - `js/config.js`: alamat dan kunci publik Supabase.

Total waktu pasang sekitar 20–30 menit.

---

## Langkah 1. Siapkan database di Supabase

1. Buka supabase.com, lalu masuk ke project **nietiep**.
2. Di menu kiri, klik **SQL Editor** (ikon `>_`), lalu klik **New query**.
3. Buka file `supabase/SETUP_SUPABASE.sql` dengan Notepad. Tekan Ctrl+A, lalu Ctrl+C untuk menyalin semua isinya.
4. Tempel isinya di SQL Editor, lalu klik **Run** (di kanan bawah).
5. Kalau muncul peringatan *destructive operation*, klik **Run this query**. File ini tidak menghapus data.
6. Tunggu sampai di bawah muncul tulisan **✅ SETUP SELESAI: 6 tabel, 23 pengaturan**.

File ini aman dijalankan ulang kapan saja, misalnya saat ada versi baru.

## Langkah 2. Kunci pintu pendaftaran dan buat akun Anda

Situs ini tidak mengizinkan orang luar mendaftar sendiri. Hanya akun yang Anda buat yang bisa masuk ke panel staf.

1. Di menu kiri, buka **Authentication**, lalu **Sign In / Providers**.
2. Matikan **Allow new users to sign up**, lalu klik **Save**.
3. Buka **Authentication** lalu **Users**. Klik **Add user**, lalu **Create new user**.
4. Isi email dan password Anda. Centang **Auto Confirm User**, lalu klik **Create user**.

Akun pertama yang masuk ke panel staf akan menjadi admin. Karena itu, kerjakan Langkah 5 segera setelah situs aktif.

## Langkah 3. Isi kunci publik di `js/config.js`

1. Di Supabase, klik ikon roda gigi (**Project Settings**), lalu **API Keys**.
2. Salin **Publishable key** (`sb_publishable_...`). Kalau Anda berada di tab *Legacy API Keys*, salin yang berlabel **anon public**.
3. Buka `js/config.js` dengan Notepad. Tempel kunci tadi di antara tanda kutip pada baris `SUPABASE_KEY: ''`, lalu simpan.

> Jangan pernah menaruh **Secret key**, **service_role**, atau password database di file mana pun. Kunci publik memang aman untuk dipasang di situs, karena semua data dijaga oleh aturan keamanan di database.

## Langkah 4. Unggah ke GitHub dan aktifkan GitHub Pages

1. Buka repository **nietiep** Anda di github.com. Repository ini harus **Public**.
2. Klik **Add file**, lalu **Upload files**.
3. Buka folder `frontend`, pilih **semua isinya** (`index.html`, `admin.html`, folder `css`, dan folder `js`), lalu seret ke halaman GitHub. Yang diunggah adalah isi foldernya, bukan folder `frontend` itu sendiri.
4. Klik **Commit changes**.
5. Buka **Settings**, lalu **Pages**. Di bagian *Source*, pilih **Deploy from a branch**. Pilih branch **main** dan folder **/ (root)**, lalu klik **Save**.
6. Tunggu 1–2 menit, lalu muat ulang halaman. Alamat situs akan muncul, kira-kira `https://NAMA-GITHUB-ANDA.github.io/nietiep/`.

## Langkah 5. Aktifkan panel staf

1. Buka `https://NAMA-GITHUB-ANDA.github.io/nietiep/admin.html`.
2. Masuk dengan email dan password dari Langkah 2.
3. Klik **Jadikan saya admin**.
4. Buka menu **Tarif & kurs**. Isi **Nomor WhatsApp bisnis** dengan format `628xxxxxxxxxx`, periksa tarif lainnya, lalu klik **Simpan tarif**.
5. Buka menu **Kontainer**, lalu tambahkan jadwal tutup muat terdekat.
6. Untuk menambah staf, buat akunnya dulu di Supabase (Langkah 2 nomor 3–4). Setelah itu, daftarkan emailnya di menu **Staf**.

Opsional: di Supabase, buka **Authentication**, lalu **URL Configuration**. Isi **Site URL** dengan alamat situs Anda supaya email reset password mengarah ke situs yang benar.

## Cara kerja sehari-hari

| Kejadian | Yang dilakukan staf |
| --- | --- |
| Calon klien mengisi form di situs | Muncul di menu **Calon klien** dengan kelas A/B/C. Hubungi lewat link WA, lalu ubah statusnya. |
| Klien setuju penawaran | Klik **Buat order** di baris calon klien. Isi CBM dan kontainer, lalu simpan. Berikan **kode order** (misalnya NTP-2701-001) ke klien. |
| Barang bergerak | Di menu **Order & status**, ganti status dari daftar pilihan. Setelah itu muncul tombol **Kirim lewat WhatsApp** berisi pesan update untuk klien. |
| Foto QC siap | Ubah order, lalu tempel link folder Google Drive berisi foto/video di kolom **Link foto/video QC**. |
| Klien mau cek barang | Di situs, klien membuka **Lacak barang** dan mengisi kode order + 4 angka terakhir nomor WA-nya. |

## Cek setelah pasang

| Uji | Hasil yang benar |
| --- | --- |
| Buka situs | Kurs di kanan atas sama dengan isian di Tarif & kurs, dan tidak ada tulisan "Mode demo" |
| Kalkulator ¥20.000, 2 CBM, All-in, kurs 2.850 | Total sekitar Rp83.675.075 |
| Isi form Minta penawaran | Muncul nomor LD-0001, dan data masuk ke menu Calon klien |
| Buat order, lalu lacak dengan 4 angka WA yang salah | "Order tidak ditemukan" |
| Lacak dengan 4 angka WA yang benar | Timeline status tampil |
| Masuk panel staf dengan akun yang belum didaftarkan di menu Staf | "Akses ditolak" |

## Pemeliharaan

- **Paket Free Supabase** akan dijeda kalau 7 hari tidak ada aktivitas. Kalau situs tiba-tiba tidak memuat data, buka project di Supabase lalu klik **Restore project**.
- **Backup:** paket Free tidak punya backup otomatis. Seminggu sekali, buka **Table Editor**, pilih tiap tabel, lalu klik **Export to CSV**.
- **Ganti tarif:** cukup lewat panel staf, tanpa mengubah file.
- **Kalau kunci rahasia bocor:** buka Project Settings, lalu API Keys, dan buat ulang kuncinya.

## Kalau ada masalah

| Gejala | Penyebab dan solusi |
| --- | --- |
| Muncul tulisan "Mode demo" | `SUPABASE_KEY` di `js/config.js` masih kosong (Langkah 3) |
| "Kunci Supabase belum diisi" di panel staf | Sama seperti di atas |
| Jadwal tidak muncul atau form gagal dikirim | SQL belum dijalankan (Langkah 1), atau project sedang dijeda |
| "Email atau password salah" | Periksa lagi akun di Authentication, lalu Users. Pastikan *Auto Confirm* dicentang. |
| "Admin pertama sudah ada" | Sudah ada akun lain yang lebih dulu menjadi admin. Minta admin tersebut mendaftarkan email Anda di menu Staf. |
| Tampilan lama masih muncul setelah update | Tekan Ctrl+Shift+R untuk memuat ulang tanpa cache |

## Desain v2 (Desember 2026)
- Gaya mengikuti acuan Pinterest "Logisco": foto besar, pita angka gelap, kartu layanan berfoto. Warna putih, merah #D7151E, hitam arang #15171C. Huruf Outfit + Inter.
- Foto sementara diambil langsung dari Unsplash (gratis untuk bisnis). Untuk ganti dengan foto gudang/tim sendiri: taruh foto di folder `img/`, lalu ubah alamat foto di `index.html` (hero, tentang, pita angka, banner) dan daftar `FOTO` di `js/app.js` (kartu layanan).
- Semua fungsi lama (kalkulator, lacak, formulir, panel staf) tetap sama; hanya tampilan yang berubah.
