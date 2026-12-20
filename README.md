# G-Maal — Ghifari Financial App

Aplikasi pencatatan dan pelaporan keuangan masjid/lembaga yang mengutamakan amanah, ketenangan, dan kejelasan. Dibangun dengan React + Vite + Tailwind CSS, tanpa database, menggunakan Pencatatan 1 Pintu.

## Fitur Utama

- **Pencatatan Harian**: Satu pintu untuk semua transaksi (Operasional & Dana Amanah)
- **Laporan & Rekonsiliasi**: Perhitungan otomatis neraca, dana amanah, dan check & balance
- **Kesimpulan Publik**: Halaman read-only untuk jamaah/donatur dengan Link Publik terkompresi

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

- `src/components/` - Komponen React (AdminLayout, CustomSelect, CustomMonthPicker, dll)
- `src/pages/` - Halaman (Pencatatan, Laporan, Kesimpulan, LoginAdmin)
- `src/lib/` - Logika bisnis (financeEngine, publicLink, periode)
- `src/context/` - Context providers (AuthContext, DataContext)
- `docs/` - Dokumentasi proyek

## Teknologi

- React 19 + Vite 8
- Tailwind CSS 3.4
- React Router 7
- lz-string (untuk kompresi Link Publik)
- Google Fonts & Material Symbols

## Optimasi Performa

- Font loading async untuk mempercepat first paint
- Icon preloading
- CSS minification
- Modern browser target (ES2020)
- Production build tanpa StrictMode

## Lisensi

Proyek internal untuk lembaga keagamaan.
