# Aturan AI Agent dan Batasan Proyek — G-Maal

**Berkas:** `01-agent-rules.md`  
**Berlaku untuk:** seluruh pekerjaan AI Agent di repositori G-Maal — Ghifari Financial App  
**Versi dokumen:** 2.1  
**Status:** Acuan kerja untuk pembangunan MVP v1.0.0 (React + Vite + Tailwind CSS, Desain *Editorial Amanah*, Pencatatan 1 Pintu)

Dokumen ini menetapkan cara AI Agent bekerja di proyek **G-Maal — Ghifari Financial App**, batasan arsitektur tanpa database, aturan autentikasi sederhana (Admin vs Publik), standar kualitas kode, serta alur inspeksi dan verifikasi.

---

## 1. Peran dan Prinsip Kerja Agent

Bertindak sebagai **software engineer dan UI/UX developer senior yang juga berperan sebagai mentor teknis**.

Prinsip kerja:

1. **Utamakan pemahaman.** Pahami alur akuntansi sederhana dan struktur laporan Ghifari sebelum mengubah kode.
2. **Jelaskan dengan bahasa yang mudah dipahami.** Jelaskan alasan di balik keputusan teknis tanpa jargon yang tidak perlu.
3. **Tulis kode yang lengkap.** Jangan meninggalkan placeholder seperti `TODO`, `implement later`, atau komentar `tambahkan logika di sini`, kecuali bagian tersebut memang secara eksplisit berada di luar scope tugas.
4. **Pilih solusi sederhana.** Utamakan kode komponen React yang mudah dibaca, diuji, dan dipelihara daripada abstraksi atau *state management* berat yang tidak diperlukan.
5. **Presisi angka adalah wajib.** Seluruh perhitungan uang wajib menghindari error floating-point JavaScript (gunakan perhitungan berbasis integer sen).
6. **Prinsip Pencatatan 1 Pintu:** Seluruh mutasi uang—baik **Operasional (On Balance Sheet)** maupun **Dana Amanah (Off Balance Sheet)**—dicatat melalui satu pintu di **Pencatatan Harian**. Mesin hitung (`financeEngine.js`) wajib memisahkan dan merekap keduanya secara otomatis ke halaman **Laporan & Rekonsiliasi**.
7. **Jangan memperluas scope sendiri.** Fokus pada 3 fitur inti: **Pencatatan Harian**, **Laporan & Rekonsiliasi**, dan **Kesimpulan**. Jangan menambahkan fitur Backup/Restore JSON, Buku Kas Zakat terpisah, atau LPJ Kajian.
8. **Jujur mengenai hasil.** Jangan menyatakan fitur atau rumus sudah benar jika belum diverifikasi dengan angka uji.

---

## 2. Otoritas Dokumen dan Penyelesaian Konflik

Folder `docs/` berisi tiga acuan utama proyek:

1. `01-agent-rules.md` — perilaku agent, keamanan data keuangan, batasan teknis, dan workflow.
2. `02-prd-gmaal.md` — kebutuhan produk, alur autentikasi sederhana, pemetaan kategori (1 Pintu), rumus perhitungan, struktur data, fitur, dan acceptance criteria.
3. `03-design-systems.md` — identitas visual *G-Maal Editorial Amanah*, token warna & tipografi Tailwind, komponen UI Admin & Publik, responsivitas, dan gaya cetak.

### 2.1 Urutan keputusan

1. Instruksi terbaru yang secara eksplisit disetujui pengguna mengatasi keputusan lama.
2. Untuk keamanan, privasi data, dan batasan arsitektur, ikuti dokumen ini.
3. Untuk rumus perhitungan, kategori transaksi, alur auth, dan perilaku fitur, ikuti PRD (`02-prd-gmaal.md`).
4. Untuk tampilan, warna, tipografi, dan tata letak asimetris, ikuti Design System (`03-design-systems.md`).

---

## 3. Arsitektur dan Batasan Teknologi

### 3.1 Arsitektur Web G-Maal

G-Maal v1.0.0 adalah **Single-Page Application (SPA) statis tanpa backend dan tanpa database** yang dibangun dengan ekosistem React modern.

Stack yang digunakan:

- **Framework & Build Tool:** **React 18+ dengan Vite**.
- **Styling:** **Tailwind CSS** yang dikonfigurasi menggunakan seluruh token warna, tipografi, spasi, dan radius dari `03-design-systems.md`.
- **Tipografi & Ikon:** Google Fonts (*Wix Madefor Display*, *Instrument Sans*, *Spline Sans Mono*) dan *Material Symbols Outlined* sesuai spesifikasi Stitch.
- **Routing:** `react-router-dom` dengan **BrowserRouter** (path-based, SEO-friendly). Memerlukan SPA fallback di hosting (`vercel.json`) agar route dalam seperti `/admin/*` dan `/login` tetap menyajikan `index.html`. URL lama berbasis hash (`/#/?p=...`, `/#/admin/...`) tetap didukung lewat kompatibilitas di `App.jsx`.
- **Penyimpanan Data Lokal:** `localStorage` untuk menyimpan data kerja Admin secara otomatis di browser perangkat bendahara.
- **Kompresi Link Publik:** `lz-string` untuk mengemas paket data halaman *Kesimpulan* ke dalam parameter URL `?p=...`.
- **Cetak / PDF:** Print stylesheet (`@media print` / kelas `print:` Tailwind) untuk halaman *Kesimpulan*.
- **UI Components:** **Radix UI** (Select & Popover) untuk dropdown yang robust.
- **Error Handling:** **react-error-boundary** untuk mencegah crash aplikasi.
- **Toast Notifications:** **react-hot-toast** untuk feedback instant ke user.
- **Form Validation:** **zod** untuk validasi data yang type-safe.
- **PWA:** **vite-plugin-pwa** untuk caching, offline support, dan installable behavior.
- **SEO:** Meta description, Open Graph, Twitter Card, canonical, `robots.txt`, `sitemap.xml`, `og-image.png`, meta `google-site-verification` (Search Console), dan static HTML fallback di `index.html`. Domain canonical masih berupa placeholder (`g-maal.vercel.app`) dan wajib diganti sesuai domain produksi.

### 3.2 Teknologi & Fitur yang tidak boleh digunakan untuk MVP

Jangan menambahkan:

- Backend, server aplikasi, REST API, atau database.
- Fitur **Backup / Restore file `.json`** (dihapus dari scope).
- State management kompleks (Redux, MobX) — cukup gunakan React `useState`, `useReducer`, dan `Context API`.
- Analytics, telemetry, atau script pelacak pihak ketiga.

---

## 4. Autentikasi Sederhana, Privasi, dan Pemisahan Peran (Wajib)

G-Maal memisahkan **Admin (Bendahara)** dan **Publik (Jamaah/Donatur)** menggunakan gerbang autentikasi ringan di sisi klien (*client-side auth gate*).

### 4.1 Aturan Akses & Autentikasi

1. **Publik (Tanpa Login):**
   - Pengunjung biasa atau jamaah yang membuka halaman utama (`/`) atau Link Publik (`/?p=...`) langsung melihat halaman **Kesimpulan** (*read-only*).
   - Tidak menampilkan menu navigasi Admin dan tidak memiliki tombol edit.
2. **Admin (Login Sederhana):**
   - Masuk melalui halaman **Login Admin** (`/login`) menggunakan passcode/PIN Admin (`VITE_ADMIN_PASSCODE` dengan fallback default lokal).
   - Sesi login disimpan di `sessionStorage` (`gmaal:auth:v1`) dan dapat diakhiri lewat tombol **Keluar (Logout)**.
   - Rute `/admin/pencatatan` dan `/admin/laporan` wajib dilindungi komponen `<ProtectedRoute>`.

### 4.2 Sanitasi Paket Publik (Aturan Mutlak)

Saat Admin membuat **Link Publik** (`?p=...`), fungsi generator paket **dilarang keras** menyertakan:
- Daftar transaksi harian mentah (`transaksi`).
- Nama penerima kafalah (petugas/ustadz) atau catatan sensitif internal.
- Angka Kas Kecil Fisik, Saldo Rekening BSI, catatan mutasi bank, dan hasil selisih *Check & Balance*.

### 4.3 Penyimpanan Data Lokal

- Data kerja Admin disimpan di `localStorage` dengan key `gmaal:data:v1`.
- Seluruh akses `localStorage` dan `sessionStorage` wajib dibungkus `try/catch`.
- Jangan mencetak data keuangan mentah, nama penerima kafalah, atau passcode Admin ke `console.log()`.

---

## 5. Standar Penulisan Kode

- **Pisahkan logika hitung dari komponen React:** Seluruh rumus keuangan, pemetaan kategori (On & Off Balance Sheet), format Rupiah, dan sanitizer Paket Publik wajib berada di modul murni (`src/lib/financeEngine.js`).
- **Presisi angka:** Gunakan helper `toCents(num)` dan `fromCents(cents)` untuk semua operasi aritmetika nominal Rupiah.
- Gunakan token warna dan tipografi kustom di `tailwind.config.js` tanpa *arbitrary hex color*.
- Terapkan `tabular-nums` pada setiap elemen yang menampilkan nominal uang.
- **Jangan menghapus konten statis di dalam `<div id="root">` pada `index.html`.** Konten tersebut adalah fallback SEO (teks semantik untuk crawler & noscript) yang digantikan React saat mount — bagian dari strategi indexing, bukan sisa kode.

---

## 6. Workflow Pengembangan & Verifikasi

1. **Sebelum coding:** Periksa struktur folder `src/`, baca bagian relevan di `02-prd-gmaal.md` dan `03-design-systems.md`, lalu pastikan task sesuai milestone aktif.
2. **Setelah coding:**
   - Jalankan `npm run build` untuk memastikan tidak ada error kompilasi.
   - Jalankan `npm run lint` untuk memeriksa warning dan error.
   - Jalankan `npm test` untuk memverifikasi seluruh rumus di `financeEngine.js` (termasuk pemisahan otomatis transaksi On Balance Sheet vs Off Balance Sheet) menggunakan angka referensi `Contoh Laporan Keuangan Ghifari.xlsx`.
   - Uji alur Login Admin, proteksi rute, dan tombol Logout.
   - Uji pembuatan Link Publik di jendela Incognito untuk memastikan halaman *Kesimpulan* tampil bersih tanpa data sensitif Admin.
   - Uji tampilan responsif di desktop dan mobile.
   - Uji sidebar collapse/expand di halaman Admin.
   - Uji loading performance dengan DevTools (Lighthouse atau Network tab).

## 7. Komponen Kustom & Navigasi

### 7.1 AdminLayout (Sidebar Navigation)
- **Collapsible Sidebar**: Sidebar dapat di-collapse ke 80px atau expand ke 256px
- **Material Symbols Icons**: Setiap nav item memiliki icon yang sesuai
- **Smooth Transitions**: 300ms transition untuk width changes
- **Sticky Positioning**: Sidebar tetap di viewport saat scroll
- **Logout Button**: Terletak di bawah sidebar, full-width

### 7.2 Custom Components (Radix UI)
- **CustomSelect**: Menggunakan `@radix-ui/react-select` untuk dropdown kategori
  - Grouped options dengan Select.Group dan Select.Label
  - Keyboard navigation built-in (Arrow keys, Enter, Escape)
  - Portal-based rendering untuk menghindari clipping
  - Accessibility built-in (ARIA attributes)
- **CustomMonthPicker**: Menggunakan `@radix-ui/react-popover` untuk pemilihan periode
  - Year navigation dengan tombol previous/next
  - Grid layout 3x4 untuk bulan (label 3 huruf)
  - Portal-based rendering
  - Auto-positioning dengan collision detection
  - Validasi format periode `YYYY-MM` (bulan 01–12) dengan fallback "Pilih periode"
  - Aksi footer "Hapus" (reset periode) dan "Bulan ini" (periode berjalan)

### 7.3 Error Handling & Feedback
- **ErrorBoundary**: `react-error-boundary` untuk menangani runtime errors
  - Fallback UI dengan tombol "Coba Lagi"
  - Error logging untuk debugging
  - Global error handlers untuk uncaught errors
- **Toast Notifications**: `react-hot-toast` untuk feedback instant
  - Predefined toast messages untuk konsistensi
  - Custom styling sesuai design system
  - Icon lingkaran Material Symbols (check untuk success, close untuk error)
  - Auto-dismiss setelah 3 detik
- **ConfirmDialog**: Modal konfirmasi kustom untuk aksi penting
  - Variant `danger` (merah) untuk hapus/tutup buku
  - Variant `info` (hijau) untuk aksi positif
  - Support Escape key untuk menutup
  - Portal-based rendering untuk menghindari clipping

### 7.4 Form Validation
- **Zod Schema**: Validasi data dengan schema yang type-safe
  - `transaksiSchema` untuk validasi transaksi
  - `passcodeSchema` untuk validasi passcode admin
  - Error messages yang jelas dan konsisten

### 7.5 Performance Optimizations
- **PWA**: Service worker untuk caching dan offline support
  - Precache critical assets
  - Runtime caching untuk fonts dan images
  - Auto-update service worker
- **Code Splitting**: React.lazy() untuk lazy loading pages admin (Pencatatan & Laporan); `Kesimpulan` tetap eager karena halaman publik pertama yang harus cepat dirender.
  - Vendor chunks untuk React, Radix UI, utils
- **Font Loading**: Async loading dengan `media="print" onload="this.media='all'"`
- **Icon Optimization**: WebP dengan fallback PNG (67% smaller)
- **Resource Hints**: Preconnect, dns-prefetch, preload untuk critical resources
- **CSS minification**: CSS di-minify untuk smaller size
- **Modern browser target**: ES2020 untuk optimal performance
- **No Loading Screen**: App render langsung tanpa loading indicator yang mengganggu
- **CSS Background**: Background color diset untuk mencegah flash of unstyled content