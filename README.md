<p align="center">
  <img src="public/g-maal-logo.svg" width="360" alt="G-Maal">
</p>

**Aplikasi pencatatan dan pelaporan keuangan masjid/lembaga yang mengutamakan amanah, ketenangan, dan kejelasan.**

G-Maal adalah Single-Page Application statis yang berjalan penuh di sisi klien (React + Vite + Tailwind CSS), dengan opsi backend Supabase untuk publikasi laporan. Aplikasi ini mengimplementasikan prinsip **Pencatatan 1 Pintu** untuk pencatatan keuangan yang transparan dan akurat.

## Fitur Utama

- **Pencatatan Harian** — satu pintu untuk semua transaksi (Operasional & Dana Amanah)
- **Laporan & Rekonsiliasi** — perhitungan otomatis neraca, dana amanah, dan Check & Balance
- **Kesimpulan Publik** — halaman read-only untuk jamaah/donatur; homepage menampilkan laporan terbit terbaru (Supabase) atau Link Publik terkompresi (`?p=...`) sebagai fallback
- **Publikasi Laporan (Supabase, opsional)** — tombol "Publikasikan" mengirim paket publik tersanitasi ke RPC `publish_laporan`; nonaktif otomatis bila env Supabase kosong
- **Arsip Periode (Supabase, opsional)** — Tutup Buku mengarsip snapshot ke `riwayat_laporan` via RPC `arsipkan_periode`; tiap periode punya link publik stabil `/p/<periode>` (mis. `/p/2026-06`)
- **Hardening Supabase (Fase 3)** — validasi payload di server, rate limit per-IP, dedup publish per periode, audit log (`publish_log`/`arsip_log`); passcode admin wajib tanpa fallback
- **Input Cepat & Paste Massal** — pencatatan cepat Infaq Umum dan input ratusan nominal sekaligus
- **Tutup Buku** — arsipkan periode dan mulai periode baru
- **Ekspor Laporan** — unduh Excel (.xlsx, data admin lengkap) dan PDF (versi publik) dari halaman Laporan
- **Auth Gate Sederhana** — passcode admin wajib (tanpa fallback), sesi `sessionStorage`, route terproteksi
- **PWA & SEO-ready** — installable, offline support, meta tags lengkap, dan static HTML fallback untuk crawler

## Quick Start

### Prasyarat

- Node.js 18+
- npm

### Instalasi

```bash
git clone https://github.com/nyomann-arch/G-Maal.git
cd G-Maal
npm install
npm run dev
```

Buka http://localhost:5173

### Build Production

```bash
npm run build
npm run preview
```

## Environment Variables

Buat file `.env` di root project:

```env
VITE_ADMIN_PASSCODE=your-secure-passcode-here

# Opsional — Supabase Fase 1–2 (publikasi laporan + arsip periode).
# Kosongkan untuk menonaktifkan; semua fitur fallback ke mode lokal.
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

`VITE_ADMIN_PASSCODE` **wajib** diisi — tidak ada fallback (Fase 3 hardening); bila kosong, login mustahil dan RPC Supabase menolak passcode. Setup Supabase lengkap (3 file migrasi SQL + hash passcode) ada di `docs/04-roadmap-supabase.md`.

## Struktur Proyek

```
g-maal/
├── src/
│   ├── components/          # Komponen UI reusable
│   ├── pages/               # LoginAdmin, Pencatatan, Laporan, Kesimpulan
│   ├── context/             # AuthContext & DataContext
│   ├── lib/                 # financeEngine, storage, periode, publicLink, validation,
│   │                        # exportExcel, exportPdf, supabase, passcode
│   └── main.jsx
├── public/                  # Static assets (icons, og-image, robots.txt, sitemap.xml)
├── supabase/                # Migrasi SQL Supabase (Fase 1: laporan_terbit + RPC
│                            # publish_laporan; Fase 2: riwayat_laporan + RPC
│                            # arsipkan_periode; Fase 3: hardening — validasi
│                            # server, rate limit, audit log)
├── docs/                    # Source of Truth internal (lokal — di-gitignore)
├── index.html
├── vite.config.js
├── tailwind.config.js
├── vercel.json              # SPA fallback rewrite
├── verify-engine.mjs        # Test finance engine (npm test)
└── package.json
```

## Stack

- **Core:** React 19, Vite 8, Tailwind CSS 3.4, React Router 7 (BrowserRouter)
- **UI:** Radix UI (Select & Popover), Material Symbols Outlined
- **State & Validasi:** React Context API, Zod
- **UX:** react-hot-toast, react-error-boundary
- **Lainnya:** vite-plugin-pwa, lz-string (kompresi link publik), exceljs & jspdf (ekspor, lazy-load)
- **Opsional:** Supabase (PostgREST via fetch — tanpa SDK) untuk publikasi laporan ke homepage dan arsip periode `/p/<periode>`

## Scripts

| Command | Deskripsi |
|---------|-----------|
| `npm run dev` | Development server |
| `npm run build` | Build production |
| `npm run preview` | Preview hasil build |
| `npm run lint` | Lint dengan oxlint |
| `npm test` | Verifikasi rumus finance engine |

## Testing

```bash
npm test        # Uji rumus keuangan vs referensi Excel
npm run lint    # Cek code quality
npm run build   # Pastikan kompilasi bersih
```

## Deployment (Vercel)

Aplikasi menggunakan **BrowserRouter** (path-based seperti `/admin/laporan`, `/p/2026-06`). SPA fallback sudah dikonfigurasi di `vercel.json` (rewrite `/(.*) → /index.html`).

```bash
vercel
```

> **Penting:** Ganti placeholder domain `https://g-maal.vercel.app` di `index.html` (canonical & Open Graph), `public/robots.txt`, dan `public/sitemap.xml` dengan domain produksi Anda sebelum deploy.

## Dokumentasi

Folder `docs/` berisi Source of Truth internal proyek dan **sengaja di-gitignore** — file-file berikut hanya ada di workspace lokal, tidak ikut ter-commit ke repository:

- `01-agent-rules.md` — aturan kerja agent, batasan arsitektur, dan standar kode
- `02-prd-gmaal.md` — kebutuhan produk, kategori transaksi, dan rumus perhitungan
- `03-design-systems.md` — identitas visual dan token desain
- `04-roadmap-supabase.md` — roadmap migrasi Supabase; Fase 1 (publikasi laporan), Fase 2 (arsip periode + route `/p/<periode>`), dan Fase 3 (hardening) sudah dieksekusi — Fase 3 menunggu migrasi `20261224000000_fase3_hardening.sql` dijalankan manual di SQL Editor; Fase 4 (data admin di cloud + Supabase Auth) belum

## License

MIT License — lihat [LICENSE.md](LICENSE.md).
