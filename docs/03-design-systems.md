---
name: "G-Maal Editorial Amanah"
description: "An asymmetric, calm, editorial financial design system for G-Maal anchored in Ghifari Green (#126B37) and Amanah Crimson (#D53031)."
---

## Overview

G-Maal — Ghifari Financial App adalah sistem pencatatan dan pelaporan keuangan masjid/lembaga yang mengutamakan **amanah, ketenangan, dan kejelasan**. Redesign ini meninggalkan tata letak template SaaS yang seragam dan bergeser ke pendekatan **Editorial Ledger & Asymmetric Minimalism**:

- **Kepribadian Merek:** Hangat, berwibawa, dan transparan. Mode Admin terasa seperti meja kerja bendahara yang tenang dan presisi; halaman *Kesimpulan Publik* terasa seperti laporan resmi lembaga yang ramah dibaca oleh jamaah awam.
- **Ritme Asimetris:** Tidak semua seksi diratakan tengah (*centered*). Blok angka dan tabel transaksi padat diselingi ruang kosong (*whitespace*) lebar agar mata tidak lelah, menggantikan *card grid* simetris yang berulang.
- **Prinsip Pengaman:** Warna tidak pernah menjadi satu-satunya penanda status (selalu didampingi label teks seperti `KLIR / COCOK` atau `PERLU CEK`), dan seluruh nominal Rupiah wajib menggunakan `tabular-nums`.

## Colors

Palet warna diturunkan langsung dari SVG logo dan ikon resmi G-Maal: **Ghifari Green (`#126B37`)** sebagai warna utama yang menenangkan dan **Amanah Crimson (`#D53031`)** sebagai aksen kehati-hatian dan identitas merek, dipadukan dengan permukaan kertas gading-sage (`#F7FBF3`) yang lembut di mata.

- **Brand Tokens (Verbatim):** `ghifari-green` (`#126B37`) dan `amanah-crimson` (`#D53031`) dipertahankan persis dari logo untuk elemen merek, garis aksen, dan penanda visual utama.
- **Permukaan Bertingkat:** `surface` (`#F7FBF3`) sebagai kanvas dasar, `surface-container-lowest` (`#FFFFFF`) untuk area fokus baca/input, dan `surface-container-low` (`#F1F5ED`) untuk panel sekunder.
- **Semantik Keuangan:** `primary` (`#005126`) / `ghifari-green` (`#126B37`) untuk pemasukan dan status `KLIR / COCOK`; `error` (`#BA1A1A`) untuk pengeluaran atau status `PERLU CEK`; `warning` (`#9A4614`) untuk *Talangan Renovasi*; `info` (`#3755C3`) untuk *Dana Amanah (Off Balance Sheet)*.

```yaml
colors:
  ghifari-green: "#126B37"
  on-ghifari-green: "#FFFFFF"
  amanah-crimson: "#D53031"
  on-amanah-crimson: "#FFFFFF"
  primary: "#005126"
  on-primary: "#FFFFFF"
  primary-container: "#126B37"
  on-primary-container: "#FFFFFF"
  primary-soft: "#E9F4E7"
  on-primary-soft: "#003919"
  secondary: "#B6161F"
  on-secondary: "#FFFFFF"
  secondary-container: "#DA3434"
  on-secondary-container: "#FFFFFF"
  secondary-soft: "#FFEDEB"
  on-secondary-soft: "#680009"
  surface: "#F7FBF3"
  surface-dim: "#D7DBD4"
  surface-bright: "#FAFDF6"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5ED"
  surface-container: "#EBEFE7"
  surface-container-high: "#E5E9E2"
  surface-container-highest: "#E0E4DC"
  on-surface: "#181D18"
  surface-variant: "#DBE5D9"
  on-surface-variant: "#3F4940"
  outline: "#6F7A6F"
  outline-variant: "#BFC9BD"
  inverse-surface: "#2D322D"
  inverse-on-surface: "#EEF2EA"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  warning: "#9A4614"
  on-warning: "#FFFFFF"
  warning-container: "#FFDBCB"
  on-warning-container: "#341000"
  info: "#3755C3"
  on-info: "#FFFFFF"
  info-container: "#DDE1FF"
  on-info-container: "#001453"
  # Palet halaman publik Kesimpulan (g_maal_publik.html)
  publik-dark: "#0B241C"
  publik-ink: "#111C17"
  publik-muted: "#55645D"
  publik-line: "#DCE2DD"
  publik-line-soft: "#E5EAE6"
  publik-bg: "#F8F9F7"
  publik-mint: "#6FD09C"
  publik-mist: "#A8C2B6"
  publik-mist-bright: "#E2EFE8"
  publik-coral: "#D96057"
  publik-coral-bg: "#FBF1F0"
  publik-coral-label: "#B4453C"
  publik-coral-amount: "#C4493F"
  publik-sage: "#5D7067"
```

## Typography

Sistem tipografi modern memadukan **Wix Madefor Display** untuk judul editorial dan angka saldo monumental yang tenang namun kontemporer, **Instrument Sans** untuk label antarmuka dan formulir yang bersih serta mudah dipindai, serta **Spline Sans Mono** untuk nominal Rupiah dan kode kategori dengan kesejajaran digit (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 48px
    fontWeight: 600
    lineHeight: 54px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  display-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.25px
  display-md-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.15px
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-lg:
    fontFamily: "Spline Sans Mono"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Menggunakan **Asymmetric 12-Column Grid** (`max-width: 1200px` untuk Admin dan `max-width: 1080px` untuk Publik) dengan pembagian proporsi tidak simetris (misal `5:7`, `4:8`, atau `7:5` yang diselingi ruang kosong editorial). Skala spasi berbasis kelipatan `4px` / `8px` menjaga ritme vertikal yang longgar dan nyaman.

- **Desktop ($\ge 960\text{px}$):** Kolom kiri dan kanan memiliki kepadatan berbeda; hindari grid 3-kolom simetris yang seragam.
- **Mobile ($< 768\text{px}$):** Seluruh kolom menumpuk vertikal dengan padding halaman `16px` dan tanpa *horizontal scroll*.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  breather: 72px
  page-margin: 32px
```

## Elevation & Depth

Menggunakan **Tonal Layering & Hairline Rules** tanpa bayangan berat (*drop-shadow*) atau efek *glassmorphism/blur*. Hirarki visual dibentuk oleh perbedaan kontras permukaan (`surface` $\rightarrow$ `surface-container-low` $\rightarrow$ `surface-container-lowest`) dan garis tipis `1px` berwarna `outline-variant`.

## Shapes

Bahasa bentuk terinspirasi dari lekukan bulan sabit dan nyala api pada ikon G-Maal: sudut membulat yang tenang dan fungsional, tidak terlalu kaku namun tetap tajam untuk tabel data keuangan.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Gerakan bersifat cepat, senyap, dan fungsional. Tidak ada animasi dekoratif atau berulang. Seluruh transisi menghormati `prefers-reduced-motion` dan hanya menganimasikan `opacity`, `transform`, dan warna.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Nada Bicara:** Bahasa Indonesia yang hangat, jujur, amanah, dan lugas. Hindari istilah teknis akuntansi yang rumit pada halaman *Kesimpulan Publik*; gunakan istilah yang akrab bagi jamaah (*Dana Amanah*, *Kebutuhan Renovasi*, *Saldo Operasional*).
- **Label Aksi:** Gunakan kata kerja yang jelas hasilnya (`Catat Pemasukan`, `Tambahkan ke Infaq Umum`, `Buat Link Publik`, `Tutup Buku Bulan Ini`, `Cetak / Simpan PDF`).
- **Format Angka Wajib:** Standar Indonesia dengan pemisah ribuan titik dan desimal koma hanya jika ada nilai sen (`Rp51.750.925,87`), nilai negatif menggunakan tanda minus di depan (`-Rp7.136.749`). Semua angka nominal menggunakan `tabular-nums` dan rata kanan pada tabel.
- **Do's and Don'ts:**
  - **Do:** Selang-selingkan blok tabel/input padat dengan ruang kosong lebar; tampilkan aset merek resmi dari `public/` (`/g-maal-icon.webp` dengan fallback `/g-maal-icon.png`, dan `/g-maal-logo.svg` untuk logo).
  - **Don't:** Jangan gunakan gradien mencolok, warna neon, *card grid* 3 kolom simetris yang identik, atau mengekspos data internal Admin (*nama penerima kafalah*, *kas kecil fisik*, *saldo rekening BSI*) pada halaman *Kesimpulan Publik*.

## Components

Component implementations live as React components di `src/components/` (UI generik) dan `src/pages/` (halaman). Semua mengikuti token dan gaya yang didefinisikan di dokumen ini.

### Admin Navigation

**Sidebar Navigation** (`AdminLayout.jsx`)
- Collapsible sidebar (256px expanded, 80px collapsed)
- Smooth width transition (300ms)
- Material Symbols icons for each nav item
- Sticky positioning with full viewport height
- Logout button at bottom (SPA navigation kembali ke `/`)
- Tooltip native `title` saat collapsed

### Custom Components (Radix UI)

**CustomSelect** (`CustomSelect.jsx`)
- Menggunakan `@radix-ui/react-select` untuk dropdown kategori
- Grouped options dengan Select.Group dan Select.Label
- Keyboard navigation built-in (Arrow keys, Enter, Escape)
- Portal-based rendering untuk menghindari clipping
- Accessibility built-in (ARIA attributes)
- Consistent styling dengan design system

**CustomMonthPicker** (`CustomMonthPicker.jsx`)
- Menggunakan `@radix-ui/react-popover` untuk pemilihan periode
- Year navigation dengan tombol previous/next
- 3x4 grid layout untuk bulan (label 3 huruf)
- Portal-based rendering dengan collision detection
- Smooth animations
- Auto-positioning untuk menghindari overflow
- Validasi format periode `YYYY-MM` (bulan 01–12) — nilai korup fallback ke "Pilih periode"
- Aksi footer "Hapus" (reset periode) dan "Bulan ini" (periode bulan berjalan)

### Error Handling & Feedback

**ErrorBoundary** (`ErrorBoundary.jsx`)
- Menggunakan `react-error-boundary` untuk menangani runtime errors
- Fallback UI dengan tombol "Coba Lagi"
- Error logging untuk debugging
- Global error handlers untuk uncaught errors

**Toast Notifications** (`Toast.jsx`)
- Menggunakan `react-hot-toast` untuk feedback instant
- Predefined toast messages untuk konsistensi:
  - Transaksi berhasil ditambahkan/dihapus
  - Paste massal berhasil
  - Link publik disalin
  - Login/logout berhasil
  - Data tersimpan
- Custom styling sesuai design system (background putih, border terang, shadow halus)
- Icon lingkaran Material Symbols (check hijau untuk success, close merah untuk error)
- Auto-dismiss setelah 3 detik

**ConfirmDialog** (`ConfirmDialog.jsx`)
- Modal konfirmasi kustom untuk aksi penting (hapus transaksi, tutup buku)
- Variant `danger` (tombol merah) untuk aksi destruktif
- Variant `info` (tombol hijau) untuk aksi positif
- Support Escape key untuk menutup modal
- Portal-based rendering untuk menghindari clipping
- Overlay gelap dengan animasi fade-in

### Form Validation

**Zod Validation** (`lib/validation.js`)
- `transaksiSchema` untuk validasi transaksi
- `passcodeSchema` untuk validasi passcode admin
- `searchSchema` untuk validasi search/filter
- Type-safe validation dengan error messages yang jelas
- Helper function `parseNominalWithZod`

### Public Page Components

**Kesimpulan** (`Kesimpulan.jsx`)
- Dark hero section berlatar solid `publik-dark` (#0B241C) — tanpa gradien — berisi badge verifikasi, saldo operasional monumental, dan cashflow ratio bar (SVG stacked bar Pemasukan vs Pengeluaran)
- Coral renovation strip (`publik-coral-bg` + border kiri `publik-coral`) untuk Kebutuhan Renovasi/Talangan
- Dua tabel editorial berdampingan (Sumber Pemasukan & Alokasi Pengeluaran) dengan mikro-bar proporsi `animate-bar` dan persentase per pos
- Footer Dana Amanah (Zakat Maal, I'tikaf, Kajian Spesial + total) dan strip verifikasi bendahara
- Link "Masuk Admin" ke `/login` (hanya mode publik, tidak tampil di preview admin)
- Print-optimized styling (`print:hidden` pada elemen aksi)
- Responsive design untuk mobile/desktop
- Icon "verified" dari Material Symbols (optimized loading)
- Halaman publik memakai palet `publik-*` yang terpisah dari palet admin
