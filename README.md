<p align="center">
  <img src="public/logo-g-maal-utama.svg" width="360" alt="G-Maal">
</p>

**Aplikasi pencatatan dan pelaporan keuangan Masjid Abu Dzar Al-Ghifari — mengutamakan amanah, ketenangan, dan kejelasan.**

G-Maal adalah Single-Page Application statis yang berjalan penuh di sisi klien (React + Vite + Tailwind CSS), dengan backend Supabase opsional untuk publikasi laporan, arsip periode, login admin (Supabase Auth), dan sinkronisasi data kerja admin antar perangkat. Aplikasi ini mengimplementasikan prinsip **Pencatatan 1 Pintu** untuk pencatatan keuangan yang transparan dan akurat.

## Fitur Utama

- **Pencatatan Harian** — satu pintu untuk semua transaksi (Operasional & Dana Amanah), pemilih tanggal untuk input biasa dan *Paste Massal*, tanggal transaksi dapat diubah saat edit, auto-format titik ribuan, dan internal scroll tabel (~7 baris)
- **Laporan & Rekonsiliasi** — ringkasan **Saldo Harian** dengan pemilih tanggal, perhitungan otomatis neraca, dana amanah, dan Check & Balance
- **Kesimpulan Publik** — halaman read-only untuk jamaah/donatur; hero lebar dengan saldo operasional monumental di kiri dan Arus Kas serta kartu QRIS ringkas di kanan pada desktop (tersusun responsif di ponsel); QRIS WebP lossless untuk tampilan dan PNG asli untuk dibuka/diunduh; homepage menampilkan laporan terbit terbaru (Supabase) atau Link Publik terkompresi (`?p=...`) sebagai fallback
- **Publikasi Laporan (Supabase, opsional)** — tombol "Publikasikan" mengirim paket publik tersanitasi ke RPC `publish_laporan`; nonaktif otomatis bila env Supabase kosong
- **Arsip Periode (Supabase, opsional)** — Tutup Buku mengarsip snapshot ke `riwayat_laporan` via RPC `arsipkan_periode`; tiap periode punya link publik stabil `/p/<periode>` (mis. `/p/2026-06`)
- **Hardening Supabase (Fase 3)** — validasi payload di server, rate limit per-actor, dedup publish per periode, audit log (`publish_log`/`arsip_log`/`admin_sync_log`)
- **Data Admin di Cloud + Supabase Auth (Fase 4–5)** — login admin via Supabase Auth (email/password), seluruh data kerja tersinkron remote-first per periode (`admin_data_periode` & pointer `admin_data`) dengan optimistic concurrency + cache offline `localStorage` (`gmaal:periodes:v1`); indikator status sinkronisasi di sidebar (desktop) / navbar hamburger (mobile)
- **Paste Massal & Atur Saldo Awal** — input ratusan nominal sekaligus dalam satu kali tempel; Saldo Awal ditampilkan terpisah dan tidak dihitung sebagai Pemasukan
- **Tutup Buku** — arsipkan periode dan mulai periode baru
- **Ekspor Laporan** — unduh Excel (.xlsx, data admin lengkap termasuk tanggal transaksi) dan PDF (versi publik) dari halaman Laporan
- **Auth Gate** — Supabase Auth (email/password) bila env Supabase terisi; fallback passcode `VITE_ADMIN_PASSCODE` (tanpa fallback, fail-closed) untuk mode lokal; sesi JWT `localStorage` / sesi passcode `sessionStorage`, route terproteksi
- **PWA & SEO-ready** — installable dengan prompt "Versi baru tersedia" (tanpa auto-reload paksa), offline support; chunk halaman Admin, PNG unduhan QRIS, dan ekspor Excel/PDF baru di-cache setelah pertama kali dipakai, bukan saat instalasi. Metadata crawler dilayani melalui static HTML dan Vercel Edge Middleware.
- **Pemuatan sesuai rute** — Login Admin, shell Admin, Pencatatan, dan Laporan dimuat saat rute terkait dibuka; pengunjung publik tidak perlu mengunduh halaman Admin.

## Quick Start

### Prasyarat

- Node.js 20.19+ atau 22.12+ (sesuai kebutuhan Vite 8)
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
# Hanya dipakai MODE FALLBACK (tanpa Supabase). Bila VITE_SUPABASE_* terisi,
# login memakai Supabase Auth dan passcode tidak dipakai sama sekali.
VITE_ADMIN_PASSCODE=your-secure-passcode-here

# Opsional — Supabase Fase 1–5 (publikasi laporan, arsip periode,
# login admin via Supabase Auth, sinkronisasi data admin ke cloud).
# Kosongkan untuk menonaktifkan; semua fitur fallback ke mode lokal.
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

`VITE_ADMIN_PASSCODE` **wajib diisi hanya untuk mode fallback** — tidak ada passcode default; bila kosong DAN Supabase tidak terkonfigurasi, login mustahil. Setup Supabase (6 migrasi SQL berurutan + pembuatan user Auth) ada di `docs/04-roadmap-supabase.md`.

## Struktur Proyek

```
g-maal/
├── src/
│   ├── components/          # Komponen UI reusable (AdminLayout, Toast,
│   │                        # TransaksiForm, PanelCheckBalance, dll.)
│   ├── pages/               # LoginAdmin, Pencatatan, Laporan, Kesimpulan
│   ├── context/             # Provider, contexts.js, useAuth.js, useData.js
│   ├── lib/                 # financeEngine, storage, periode, publicLink,
│   │                        # validation, exportExcel, exportPdf, toast,
│   │                        # supabase, supabaseAuth, passcode
│   └── main.jsx
├── public/                  # Logo resmi Ghifari/G-Maal, QRIS, favicon & PWA icons,
│   │                        # og-image, robots.txt, sitemap.xml
├── supabase/                # Migrasi SQL Supabase (Fase 1: laporan_terbit + RPC
│                            # publish_laporan; Fase 2: riwayat_laporan + RPC
│                            # arsipkan_periode; Fase 3: hardening — validasi
│                            # server, rate limit, audit log; Fase 4: admin_data
│                            # + Supabase Auth untuk RPC; Fase 5:
│                            # admin_data_periode per periode lintas perangkat;
│                            # patch validator paket publik saldo awal)
├── docs/                    # Source of Truth internal (lokal — di-gitignore)
├── index.html
├── middleware.js             # Vercel Edge Middleware — sitemap dinamis &
│                             # inject meta OG per /p/<periode> & /?p=...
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
- **Lainnya:** vite-plugin-pwa (prompt update), lz-string (kompresi link publik), exceljs & jspdf (ekspor, lazy-load), Vercel Edge Middleware + `@vercel/functions` (SEO dinamis)
- **Opsional:** Supabase (PostgREST + GoTrue via fetch — tanpa SDK) untuk publikasi laporan ke homepage, arsip periode `/p/<periode>`, login admin (Supabase Auth), dan sinkronisasi data kerja admin ke cloud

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

`middleware.js` (Vercel Edge Middleware) berjalan sebelum rewrite dan menangani `/sitemap.xml`, `/p/<periode>`, serta `/?p=...`. Middleware membaca env `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` yang sama dengan build — pastikan keduanya ter-set di project Vercel, bukan hanya `.env` lokal. Semua request fallback aman ke file statis bila Supabase tidak terkonfigurasi atau gagal.

Setelah deploy, verifikasi middleware aktif:

```bash
curl -s https://<domain>/sitemap.xml   # harus memuat URL /p/<periode>
curl -s https://<domain>/p/<periode> | grep '<title>'   # meta per-periode
```

```bash
vercel
```

> **Penting:** Ganti placeholder domain `https://g-maal.vercel.app` di `index.html` (canonical & Open Graph), `public/robots.txt`, `public/sitemap.xml`, dan `SITE_URL` di `middleware.js` dengan domain produksi Anda sebelum deploy.

## Dokumentasi

Dokumentasi internal proyek ada di folder `docs/` — **sengaja di-gitignore**, hanya tersedia di workspace lokal.

## License

MIT License — lihat [LICENSE.md](LICENSE.md).
