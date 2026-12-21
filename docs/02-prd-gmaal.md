# Dokumen Kebutuhan Produk (PRD) — G-Maal

**Nama Produk:** G-Maal — Ghifari Financial App  
**Versi dokumen:** 2.1  
**Versi target:** MVP v1.0.0  
**Jenis Produk:** Web aplikasi pencatatan & publikasi laporan keuangan lembaga/masjid  
**Arsitektur:** Single-Page Application (React + Vite + Tailwind CSS), tanpa database, tanpa server

---

## 1. Ringkasan Produk

**G-Maal — Ghifari Financial App** adalah web aplikasi keuangan simpel tanpa database untuk menggantikan alur pencatatan manual di file Excel (`Contoh Laporan Keuangan Ghifari.xlsx`).

Aplikasi ini berfokus pada **3 fitur utama** dengan **2 peran pengguna** yang dipisahkan melalui **autentikasi sederhana**, serta menerapkan **Pencatatan 1 Pintu**:

1. **Pencatatan Harian (Admin):** Satu-satunya pintu masuk untuk mencatat seluruh transaksi pemasukan dan pengeluaran—baik **Operasional (On Balance Sheet)** maupun **Dana Amanah (Off Balance Sheet)**—termasuk mode *Input Cepat* dan *Paste Massal* untuk ratusan nominal kecil *Infaq Umum*.
2. **Laporan & Rekonsiliasi (Admin):** Perhitungan otomatis saldo operasional (*On Balance Sheet*), dana amanah (*Off Balance Sheet*), talangan renovasi, serta panel *Check & Balance* terhadap kas fisik dan rekening bank BSI.
3. **Kesimpulan (Publik & Preview Admin):** Halaman ringkasan editorial yang bersih, transparan, dan ramah dibaca jamaah/donatur—tanpa mengekspos data internal/sensitif Admin.

---

## 2. Pengguna Sasaran & Alur Autentikasi Sederhana

| Peran | Cara Akses | Halaman & Hak Akses |
| :--- | :--- | :--- |
| **Publik (Jamaah / Donatur)** | Membuka halaman utama (`/`) atau Link Publik (`/?p=...`) tanpa login | **Hanya** melihat halaman **Kesimpulan** (*read-only*) dan tombol **Cetak / Simpan PDF**. Tidak dapat membuka halaman Admin. |
| **Admin (Bendahara / Pengurus)** | Klik **Masuk Admin** (`/login`) lalu masukkan Passcode Admin | Akses penuh ke **Pencatatan Harian** (`/admin/pencatatan`), **Laporan & Rekonsiliasi** (`/admin/laporan`), **Kesimpulan (Preview)**, tombol **Buat Link Publik**, **Tutup Buku**, dan **Keluar (Logout)**. |

---

## 3. Ruang Lingkup MVP v1.0.0

### 3.1 Termasuk dalam scope
- Sistem **Autentikasi Sederhana** (Login Admin via passcode & proteksi rute Admin).
- 3 fitur utama: **Pencatatan Harian**, **Laporan & Rekonsiliasi**, dan **Kesimpulan**.
- **Pencatatan 1 Pintu:** Transaksi Operasional dan Dana Amanah (*Off Balance Sheet*) seluruhnya diinput lewat *Pencatatan Harian* dan direkap otomatis ke *Laporan & Rekonsiliasi*.
- Mode *Input Cepat* (ketik + `Enter`) dan *Paste Massal* khusus untuk *Infaq Umum*.
- Perhitungan otomatis seluruh rumus neraca, dana amanah, talangan renovasi, dan *Check & Balance* (termasuk pemecahan porsi On/Off Balance Sheet Fisik & BSI).
- Auto-save data kerja Admin ke `localStorage`.
- Generator **Link Publik** terkompresi (`?p=...`).
- Fitur **Tutup Buku Bulan Ini** (memindahkan seluruh saldo akhir On & Off Balance Sheet menjadi saldo awal bulan berikutnya).
- Fitur **Cetak / Simpan PDF** untuk halaman Kesimpulan.

### 3.2 Di luar scope MVP v1.0.0
- **Fitur Backup / Restore `.json`** (ditiadakan).
- Buku Kas Zakat terpisah dan modul LPJ Kajian (seluruh mutasinya cukup dicatat via grup kategori *Dana Amanah* di *Pencatatan Harian*).
- Backend, database, atau sinkronisasi real-time antar perangkat.

### 3.3 Implementasi di Luar Scope Milestone (Post-MVP)
Fitur-fitur berikut diimplementasikan setelah MVP untuk meningkatkan UX dan reliability:

- **Error Boundary**: Menggunakan `react-error-boundary` untuk mencegah crash aplikasi dan memberikan fallback UI.
- **Toast Notifications**: Menggunakan `react-hot-toast` untuk feedback instant pada setiap aksi user (transaksi, login, logout, rekonsiliasi, dll) dengan icon lingkaran Material Symbols dan styling custom sesuai design system.
- **ConfirmDialog**: Modal konfirmasi kustom untuk aksi penting (hapus transaksi, tutup buku) dengan variant danger/info, Escape key support, dan portal rendering.
- **Form Validation**: Menggunakan `zod` untuk validasi data yang type-safe dan error messages yang jelas.
- **Radix UI Components**: Menggunakan `@radix-ui/react-select` dan `@radix-ui/react-popover` untuk dropdown yang robust dan accessible.
- **AdminLayout Collapsible**: Sidebar admin yang dapat di-collapse (256px → 80px) dengan transisi halus dan tooltip `title` saat collapsed.
- **CustomMonthPicker Lanjutan**: Navigasi tahun, aksi "Hapus" (reset periode) dan "Bulan ini".
- **PWA (Progressive Web App)**: Menggunakan `vite-plugin-pwa` untuk caching, offline support, dan installable behavior.
- **BrowserRouter**: Menggunakan `BrowserRouter` dari react-router-dom (URL path-based) untuk kompatibilitas SEO, dengan SPA fallback di `vercel.json`. URL lama berbasis hash tetap didukung.
- **SEO & Shareability**: Meta description, Open Graph, Twitter Card, canonical URL, `robots.txt`, `sitemap.xml`, `og-image.png` (1200×630), meta `google-site-verification` untuk Search Console, dan static HTML fallback di `index.html` untuk crawler.
- **Code Splitting**: Menggunakan `React.lazy()` untuk halaman admin (Pencatatan & Laporan); `Kesimpulan` tetap eager-loaded.
- **Icon Optimization**: WebP format dengan fallback PNG untuk loading cepat.
- **Print Stylesheet**: `@media print` global plus kelas `print:hidden` untuk elemen aksi pada halaman Kesimpulan.
- **Test Engine**: `verify-engine.mjs` (`npm test`) memverifikasi seluruh rumus `financeEngine.js` terhadap angka referensi Excel.

---

## 4. Spesifikasi Fitur & Aturan Bisnis

### 4.1 Fitur 1: Pencatatan Harian (Admin — Pencatatan 1 Pintu)

Bendahara mencatat seluruh transaksi periode bulan aktif menggunakan layout asimetris 5:7. Dropdown kategori dikelompokkan menjadi **Operasional Rutin**, **Renovasi / Non-Rutin**, dan **Dana Amanah (Off Balance Sheet)** melalui komponen `CustomSelect` (Radix UI, grouped options).

#### Kategori Pemasukan (12 Pos)
| Grup | Kode | Nama Kategori | Kolom Tambahan |
| :--- | :--- | :--- | :--- |
| **Operasional Rutin** | `infaq_jumat` | Infaq Jumat | - |
| **Operasional Rutin** | `infaq_umum` | Infaq Umum | Mode Input Cepat / Paste Massal |
| **Operasional Rutin** | `infaq_gift` | Infaq GIFT | - |
| **Operasional Rutin** | `sewa_ruangan` | Sewa Ruangan & Lahan | - |
| **Operasional Rutin** | `infaq_tpq` | Infaq TPQ Jundulah | - |
| **Operasional Rutin** | `infaq_pesma` | Infaq PESMA + Reg Santri Baru | - |
| **Operasional Rutin** | `pemasukan_lain` | Lain-lain | Keterangan |
| **Renovasi (Non-Rutin)** | `donatur_renovasi` | Pengembalian / Donatur Renovasi (Aghniya) | Keterangan (opsional) |
| **Dana Amanah (Off Balance)** | `zakat_fisik` | Zakat Maal — Kas Fisik | Keterangan (opsional) |
| **Dana Amanah (Off Balance)** | `zakat_rekening` | Zakat Maal — Rekening BSI | Keterangan (opsional) |
| **Dana Amanah (Off Balance)** | `itikaf` | Dana I'tikaf | Keterangan (opsional) |
| **Dana Amanah (Off Balance)** | `kajian_spesial` | Kajian Spesial | Keterangan (opsional) |

#### Kategori Pengeluaran (12 Pos)
| Grup | Kode | Nama Kategori | Kolom Tambahan |
| :--- | :--- | :--- | :--- |
| **Operasional Rutin** | `kafalah_petugas` | Kafalah Petugas LDPS | Nama Petugas (khusus Admin) |
| **Operasional Rutin** | `kafalah_ustadz` | Kafalah Ustadz | Keterangan (opsional) |
| **Operasional Rutin** | `utilitas` | Air, Listrik, Telp & Internet | - |
| **Operasional Rutin** | `puasa_senin_kamis` | Puasa Senin-Kamis (GIFT) | - |
| **Operasional Rutin** | `biaya_muamalah` | Biaya Muamalah | - |
| **Operasional Rutin** | `kerumahtanggaan` | Kerumahtanggaan | Keterangan |
| **Operasional Rutin** | `biaya_lain` | Biaya Lain | Keterangan |
| **Renovasi (Non-Rutin)** | `pembangunan` | Pembangunan PESMA & Masjid (Renovasi) | Keterangan (opsional) |
| **Dana Amanah (Off Balance)** | `zakat_fisik` | Penyaluran Zakat Maal — Kas Fisik | Keterangan (opsional) |
| **Dana Amanah (Off Balance)** | `zakat_rekening` | Penyaluran Zakat Maal — Rekening BSI | Keterangan (opsional) |
| **Dana Amanah (Off Balance)** | `itikaf` | Pengeluaran I'tikaf | Keterangan (opsional) |
| **Dana Amanah (Off Balance)** | `kajian_spesial` | Pengeluaran Kajian Spesial (Mukafaah dll.) | Keterangan (opsional) |

#### Ketentuan Mode Input Cepat (*Infaq Umum*)
- Hanya tampil saat toggle berada pada tab **Pemasukan**.
- Admin dapat mengetik nominal lalu menekan `Enter` untuk langsung menambahkan entri.
- Menyediakan drawer **Paste Massal** untuk menempelkan daftar nominal banyak baris sekaligus, otomatis membersihkan simbol `Rp`, titik ribuan, dan baris kosong.

---

### 4.2 Fitur 2: Laporan & Rekonsiliasi (Admin)

Layout asimetris 7:5. Seluruh angka mutasi bulan berjalan (baik *On Balance Sheet* maupun *Off Balance Sheet*) **terhitung otomatis** dari transaksi yang dicatat di **Pencatatan Harian**.

#### Rumus Perhitungan Wajib (Presisi 2 Desimal via Integer Sen)

1. **Total Pemasukan Operasional (On Balance Sheet):**
   $$\text{Total Pemasukan} = \text{Saldo Awal Operasional} + \sum \text{Pemasukan Rutin}$$
2. **Dampak Bersih Renovasi terhadap Kas:**
   $$\text{Beban Renovasi Bersih} = \text{Pengeluaran Pembangunan} - \text{Pemasukan Donatur Renovasi}$$
3. **Total Pengeluaran Total:**
   $$\text{Total Pengeluaran} = \sum \text{Pengeluaran Rutin} + \text{Beban Renovasi Bersih}$$
4. **Saldo Operasional Akhir (On Balance Sheet):**
   $$\text{Saldo Operasional} = \text{Total Pemasukan} - \text{Total Pengeluaran}$$
5. **Dana Amanah (Off Balance Sheet — Otomatis dari Pencatatan Harian):**
   - $\text{Zakat Fisik} = \text{Saldo Awal Zakat Fisik} + \sum \text{Masuk Zakat Fisik} - \sum \text{Keluar Zakat Fisik}$
   - $\text{Zakat Rekening} = \text{Saldo Awal Zakat Rek} + \sum \text{Masuk Zakat Rek} - \sum \text{Keluar Zakat Rek}$
   - $\text{Saldo I'tikaf} = \text{Saldo Awal I'tikaf} + \sum \text{Masuk I'tikaf} - \sum \text{Keluar I'tikaf}$
   - $\text{Kajian Spesial} = \text{Saldo Awal Kajian} + \sum \text{Masuk Kajian} - \sum \text{Keluar Kajian}$
   - $\text{Total Off Balance Sheet} = \text{Zakat Fisik} + \text{Zakat Rekening} + \text{Saldo I'tikaf} + \text{Kajian Spesial}$
6. **Saldo Total Laporan:**
   $$\text{Saldo Total Laporan} = \text{Saldo Operasional} + \text{Total Off Balance Sheet}$$
7. **Sisa Talangan Renovasi (Kebutuhan Muhsinin):**
   $$\text{Sisa Talangan} = \text{Talangan Bulan Lalu} + \text{Pemasukan Donatur Renovasi} - \text{Pengeluaran Pembangunan}$$
8. **Panel Check & Balance (Rekonsiliasi Riil & Pemecahan Porsi):**
   - $\text{Off Balance Fisik} = \text{Saldo I'tikaf} + \text{Kajian Spesial} + \text{Zakat Fisik}$
   - $\text{On Balance Fisik} = \text{Kas Kecil Fisik}$
   - $\text{Off Balance BSI} = \text{Zakat Rekening}$
   - $\text{On Balance BSI} = \text{Saldo Rek BSI} - \text{Zakat Rekening}$ *(porsi saldo bank yang boleh dipakai operasional)*
   - $\text{Total Riil LDPS} = \text{Saldo Rek BSI} + \text{Off Balance Fisik} + \text{Kas Kecil Fisik}$
   - $\text{Selisih} = \text{Total Riil LDPS} - \text{Saldo Total Laporan}$

#### Indikator Status Check & Balance
- **KLIR / COCOK (Hijau / `primary-soft`):** Jika $|\text{Selisih}| \le \text{Rp100,00}$.
- **PERLU CEK (Merah / `error-container`):** Jika $|\text{Selisih}| > \text{Rp100,00}$, menampilkan nominal selisih secara jelas.

---

### 4.3 Fitur 3: Kesimpulan (Publik & Preview Admin)

Halaman ringkasan yang disederhanakan dari *Laporan & Rekonsiliasi* untuk konsumsi jamaah dan donatur.

- **Yang Ditampilkan ke Publik:** Header resmi G-Maal & periode, 3 KPI utama (*Saldo Operasional Akhir*, *Total Pemasukan*, *Total Pengeluaran*), rincian per kategori operasional, total saldo akhir *Dana Amanah* (Zakat Maal, I'tikaf, Kajian Spesial), dan info *Kebutuhan Talangan Renovasi*.
- **Yang Wajib Disembunyikan:** Nama penerima kafalah, daftar transaksi harian mentah, Kas Kecil Fisik, Saldo Rekening BSI, dan selisih *Check & Balance*.

---

## 5. Struktur Data (Skema JSON `localStorage`)

Karena menggunakan **Pencatatan 1 Pintu**, seluruh mutasi bulan berjalan cukup disimpan dalam satu array `transaksi`, sedangkan `saldoAwal` menyimpan seluruh saldo pindahan dari bulan sebelumnya:

```json
{
  "version": "2.1",
  "periode": "2026-06",
  "labelPeriode": "Juni 2026",
  "saldoAwal": {
    "operasional": 63554429.99,
    "talanganRenovasi": -7204249,
    "zakatFisik": 0,
    "zakatRekening": 57160874,
    "itikaf": 0,
    "kajianSpesial": 466700
  },
  "transaksi": [
    {
      "id": "tx_001",
      "tipe": "masuk",
      "grup": "operasional",
      "kategori": "infaq_jumat",
      "nominal": 9816000,
      "keterangan": "Rekap 4 pekan",
      "nama": ""
    },
    {
      "id": "tx_002",
      "tipe": "keluar",
      "grup": "amanah",
      "kategori": "zakat_rekening",
      "nominal": 4100000,
      "keterangan": "Penyaluran Zakat Juni",
      "nama": ""
    }
  ],
  "rekonsiliasi": {
    "kasKecilFisik": 3919400,
    "saldoRekeningBSI": 100926931.82,
    "catatanMutasi": "30-06-2026 15:57 · BSI 7780778088"
  }
}
```

---

## 6. Milestone Pengembangan MVP

- **Milestone 1 — Setup React + Vite + Tailwind & Design Tokens:** Inisialisasi proyek, konfigurasi `tailwind.config.js` sesuai *G-Maal Editorial Amanah*, dan integrasi Google Fonts + Material Symbols.
- **Milestone 2 — Mesin Perhitungan (`financeEngine.js`):** Implementasi rumus berbasis integer sen, pemetaan 24 kategori (12 masuk + 12 keluar, On & Off Balance Sheet), dan sanitizer Paket Publik. Verifikasi dengan angka acuan Excel Ghifari.
- **Milestone 3 — Autentikasi Sederhana & Routing:** Implementasi `AuthContext`, halaman `LoginAdmin`, `<ProtectedRoute>`, serta pemisahan rute Publik (`/`) dan Admin (`/admin/pencatatan`, `/admin/laporan`).
- **Milestone 4 — Fitur 1 (Pencatatan Harian — 1 Pintu):** Layout asimetris 5:7, toggle Pemasukan/Pengeluaran, dropdown kategori bergrup via `CustomSelect`, pemilih periode via `CustomMonthPicker`, Mode Input Cepat + Paste Massal *Infaq Umum*, daftar transaksi dengan badge grup, dan ringkasan subtotal live.
- **Milestone 5 — Fitur 2 (Laporan & Rekonsiliasi):** Layout asimetris 7:5, tabel *On Balance Sheet*, *Panel Check & Balance* (termasuk pemecahan porsi On/Off Balance Sheet Fisik & BSI), *Talangan Renovasi*, *Dana Amanah* otomatis, modal *Buat Link Publik*, dan tombol *Tutup Buku*.
- **Milestone 6 — Fitur 3 (Kesimpulan Publik), Cetak PDF & Publikasi:** Halaman *Kesimpulan* ramah jamaah, styling `@media print`, uji regresi, dan deploy ke Vercel.

---

## 7. Acceptance Criteria MVP

1. Seluruh rumus menghasilkan angka yang cocok presisi (hingga 2 desimal) dengan `Contoh Laporan Keuangan Ghifari.xlsx`.
2. Transaksi *Dana Amanah* (Zakat Maal Fisik/Rekening, I'tikaf, Kajian Spesial) yang diinput di **Pencatatan Harian** otomatis memperbarui kartu *Dana Amanah* dan *Panel Check & Balance* di **Laporan & Rekonsiliasi**, tanpa memengaruhi *Saldo Operasional*.
3. Pengunjung tanpa login hanya dapat mengakses halaman **Kesimpulan** dan tidak dapat membuka `/admin/pencatatan` atau `/admin/laporan`.
4. Admin dapat menginput ratusan nominal *Infaq Umum* dengan cepat melalui `Enter` berulang atau *Paste Massal*.
5. Indikator *Check & Balance* menampilkan banner Hijau (`KLIR / COCOK`) jika $|\text{Selisih}| \le \text{Rp100}$ dan Merah (`PERLU CEK`) jika $> \text{Rp100}$, serta menampilkan porsi **On Balance BSI** secara jelas.
6. Tombol **Tutup Buku** memindahkan seluruh saldo akhir (Operasional, Talangan Renovasi, Zakat Fisik/Rekening, I'tikaf, Kajian Spesial) menjadi `saldoAwal` bulan berikutnya dan mengosongkan daftar `transaksi`.
7. Membuka Link Publik (`/?p=...`) di jendela Incognito hanya menampilkan halaman *Kesimpulan* tanpa data sensitif Admin, dan rapi saat dicetak/disimpan ke PDF.

---

## 8. Optimasi Performa & Pengalaman Pengguna

### 8.1 Loading & First Paint
- **Font Loading Async**: Google Fonts dimuat secara async untuk mempercepat First Contentful Paint (FCP)
- **Icon Optimization**: G-Maal icon dioptimasi ke WebP (67% smaller) dengan fallback PNG
- **Resource Hints**: Preconnect, dns-prefetch, preload untuk critical resources
- **CSS Background**: Background color diset di CSS untuk mencegah flash of unstyled content
- **No Loading Screen**: Tidak ada loading indicator yang mengganggu; app render langsung

### 8.2 Build Optimization
- **Vite Build**: CSS minification, modern browser target (ES2020)
- **Production vs Development**: StrictMode hanya di development untuk menghindari double rendering
- **Bundle Size**: ~165KB JS (51KB gzipped), ~79KB CSS (13KB gzipped)
- **Code Splitting**: React.lazy() untuk lazy loading pages admin (Pencatatan & Laporan); `Kesimpulan` eager-loaded sebagai halaman publik utama
- **Manual Code Splitting**: Vendor chunks untuk React, Radix UI, utils
- **PWA**: Service worker untuk caching dan offline support

### 8.3 User Experience
- **Sidebar Navigation**: Collapsible sidebar dengan smooth transition (300ms)
- **Radix UI Components**: CustomSelect dan CustomMonthPicker menggunakan Radix UI untuk dropdown yang robust
- **Error Boundary**: Mencegah crash aplikasi dengan fallback UI yang user-friendly
- **Toast Notifications**: Feedback instant untuk setiap aksi user
- **Form Validation**: Validasi data dengan zod untuk error messages yang jelas
- **Micro-animations**: Smooth transitions untuk hover, active states, dan page transitions
- **Responsive Design**: Mobile-first approach dengan breakpoint yang tepat
- **Accessibility**: Radix UI components dengan ARIA attributes built-in

### 8.4 Deployment
- **Static Hosting**: BrowserRouter (path-based) di-deploy ke Vercel; memerlukan SPA fallback (`vercel.json` rewrite).
- **Configuration Files**:
  - `vercel.json` - Konfigurasi untuk Vercel (rewrite + cache header untuk `/assets/*`)
- **PWA Manifest**: `manifest.webmanifest` untuk installable behavior (`lang: id`, `scope: /`)
- **Service Worker**: `sw.js` untuk caching dan offline support
- **SEO Files**: `public/robots.txt`, `public/sitemap.xml`, `public/og-image.png`, dan meta tags Open Graph/Twitter Card + `google-site-verification` di `index.html` — canonical masih placeholder domain dan wajib disesuaikan dengan domain produksi