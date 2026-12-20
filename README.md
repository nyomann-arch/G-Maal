# G-Maal — Ghifari Financial App

Aplikasi pencatatan dan pelaporan keuangan masjid/lembaga yang mengutamakan amanah, ketenangan, dan kejelasan. Dibangun dengan React + Vite + Tailwind CSS, tanpa database, menggunakan Pencatatan 1 Pintu.

## Fitur Utama

- **Pencatatan Harian**: Satu pintu untuk semua transaksi (Operasional & Dana Amanah)
- **Laporan & Rekonsiliasi**: Perhitungan otomatis neraca, dana amanah, dan check & balance
- **Kesimpulan Publik**: Halaman read-only untuk jamaah/donatur dengan Link Publik terkompresi
- **Error Handling**: Error Boundary untuk mencegah crash aplikasi
- **Toast Notifications**: Feedback instant untuk setiap aksi user
- **Form Validation**: Validasi data dengan zod untuk UX yang lebih baik

## Instalasi & Pengembangan

```bash
# Install dependencies
npm install

# Jalankan development server
npm run dev

# Build untuk production
npm run build

# Lint code
npm run lint

# Test finance engine
npm test
```

## Environment Variables

Buat file `.env` dengan:

```
VITE_ADMIN_PASSCODE=your-passcode-here
```

## Struktur Proyek

- `src/components/` - Komponen React (AdminLayout, CustomSelect, CustomMonthPicker, ErrorBoundary, Toast, dll)
- `src/pages/` - Halaman (Pencatatan, Laporan, Kesimpulan, LoginAdmin)
- `src/lib/` - Logika bisnis (financeEngine, publicLink, periode, validation)
- `src/context/` - Context providers (AuthContext, DataContext)
- `docs/` - Dokumentasi proyek

## Teknologi

- React 19 + Vite 8
- Tailwind CSS 3.4
- React Router 7
- Radix UI (Select & Popover untuk dropdown)
- react-error-boundary (error handling)
- react-hot-toast (toast notifications)
- zod (form validation)
- lz-string (untuk kompresi Link Publik)
- Google Fonts & Material Symbols

## Optimasi Performa

- **PWA**: Service worker untuk caching dan offline support
- **Code Splitting**: React.lazy() untuk lazy loading pages
- **Manual Code Splitting**: Vendor chunks untuk React, Radix UI, utils
- **Font Loading**: Async loading dengan `media="print" onload="this.media='all'"`
- **Icon Optimization**: WebP dengan fallback PNG untuk loading cepat
- **Preloading**: Critical resources preloaded untuk first paint
- **CSS minification**: CSS di-minify untuk smaller size
- **Modern browser target**: ES2020 untuk optimal performance

## Deploy

Aplikasi ini menggunakan HashRouter untuk kompatibilitas dengan static hosting. Lihat konfigurasi deployment di:

- `vercel.json` - Konfigurasi untuk Vercel
- `netlify.toml` - Konfigurasi untuk Netlify
- `public/_redirects` - Konfigurasi untuk Netlify redirects

## Lisensi

Proyek internal untuk lembaga keagamaan.
