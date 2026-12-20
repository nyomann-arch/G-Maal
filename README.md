# G-Maal — Ghifari Financial App

**Aplikasi pencatatan dan pelaporan keuangan masjid/lembaga yang mengutamakan amanah, ketenangan, dan kejelasan.**

G-Maal adalah Single-Page Application (SPA) statis tanpa backend dan database, dibangun dengan React + Vite + Tailwind CSS. Aplikasi ini mengimplementasikan prinsip **Pencatatan 1 Pintu** untuk pencatatan keuangan yang transparan dan akurat.

## ✨ Fitur Utama

- **📊 Pencatatan Harian** — Satu pintu untuk semua transaksi (Operasional & Dana Amanah)
- **📈 Laporan & Rekonsiliasi** — Perhitungan otomatis neraca, dana amanah, dan check & balance
- **🔗 Kesimpulan Publik** — Halaman read-only untuk jamaah/donatur dengan Link Publik terkompresi
- **⚡ Mode Input Cepat** — Pencatatan cepat Infaq Umum dengan Enter
- **📋 Paste Massal** — Input ratusan nominal sekaligus
- **🛡️ Error Boundary** — Prevent aplikasi crash dengan fallback UI
- **🔔 Toast Notifications** — Feedback instant untuk setiap aksi
- **✅ Form Validation** — Validasi data dengan zod yang type-safe

## 🚀 Quick Start

### Prasyarat

- Node.js 18+ 
- npm atau yarn

### Instalasi

```bash
# Clone repository
git clone https://github.com/nyomann-arch/G-Maal.git
cd G-Maal

# Install dependencies
npm install

# Jalankan development server
npm run dev

# Buka http://localhost:5173
```

### Build Production

```bash
# Build untuk production
npm run build

# Preview production build
npm run preview
```

## 🔧 Environment Variables

Buat file `.env` di root project:

```env
VITE_ADMIN_PASSCODE=your-secure-passcode-here
```

**Catatan:** Jika tidak diset, fallback ke `gmaal-admin` (hanya untuk development).

## 📁 Struktur Proyek

```
g-maal/
├── src/
│   ├── components/          # Komponen React reusable
│   │   ├── AdminLayout.jsx      # Sidebar navigation admin
│   │   ├── CustomSelect.jsx     # Dropdown kategori (Radix UI)
│   │   ├── CustomMonthPicker.jsx # Pemilih periode (Radix UI)
│   │   ├── ErrorBoundary.jsx    # Error handling
│   │   ├── Toast.jsx            # Toast notifications
│   │   └── ...
│   ├── pages/              # Halaman utama
│   │   ├── Pencatatan.jsx      # Pencatatan harian
│   │   ├── Laporan.jsx         # Laporan & rekonsiliasi
│   │   ├── Kesimpulan.jsx      # Halaman publik
│   │   └── LoginAdmin.jsx      # Login admin
│   ├── lib/                # Logika bisnis & utilities
│   │   ├── financeEngine.js    # Perhitungan keuangan
│   │   ├── publicLink.js       # Link publik terkompresi
│   │   ├── periode.js          # Utilitas periode
│   │   ├── storage.js          # Storage helpers
│   │   └── validation.js       # Zod schemas
│   ├── context/            # React Context providers
│   │   ├── AuthContext.jsx     # Autentikasi admin
│   │   └── DataContext.jsx     # Manajemen data
│   └── main.jsx            # Entry point
├── public/                 # Static assets
│   ├── g-maal-icon.webp    # Icon optimized (WebP)
│   ├── g-maal-icon.png     # Icon fallback (PNG)
│   └── _redirects          # Netlify redirects
├── docs/                   # Dokumentasi lengkap
│   ├── 01-agent-rules.md   # Aturan AI agent
│   ├── 02-prd-gmaal.md     # Product Requirements
│   └── 03-design-systems.md # Design system
├── index.html              # HTML entry point
├── vite.config.js          # Vite configuration
├── tailwind.config.js      # Tailwind configuration
├── package.json            # Dependencies
└── README.md               # File ini
```

## 🛠️ Teknologi Stack

### Core
- **React 19** — UI framework modern
- **Vite 8** — Build tool dengan Rolldown bundler
- **Tailwind CSS 3.4** — Utility-first CSS framework
- **React Router 7** — Client-side routing dengan HashRouter

### UI Components
- **Radix UI** — Accessible, unstyled UI primitives
  - `@radix-ui/react-select` — Dropdown kategori
  - `@radix-ui/react-popover` — Pemilih periode

### State & Validation
- **React Context API** — State management
- **Zod** — Schema validation yang type-safe

### UX Enhancements
- **react-hot-toast** — Toast notifications
- **react-error-boundary** — Error handling

### Performance & PWA
- **vite-plugin-pwa** — Progressive Web App
- **React.lazy()** — Code splitting untuk pages
- **lz-string** — Kompresi Link Publik

### Fonts & Icons
- **Google Fonts** — Instrument Sans, Wix Madefor Display, Spline Sans Mono
- **Material Symbols Outlined** — Ikon UI

## 📊 Fitur Detail

### 1. Pencatatan Harian
- **Toggle Pemasukan/Pengeluaran** dengan ikon visual
- **24 Kategori Transaksi** (12 masuk + 12 keluar)
- **3 Grup Kategori:**
  - Operasional Rutin (On Balance Sheet)
  - Renovasi/Non-Rutin (On Balance Sheet)
  - Dana Amanah (Off Balance Sheet)
- **Mode Input Cepat** untuk Infaq Umum (Enter untuk submit)
- **Paste Massal** untuk input ratusan nominal sekaligus
- **Daftar Transaksi** dengan filter dan delete
- **Ringkasan Subtotal** per kategori live

### 2. Laporan & Rekonsiliasi
- **Ikhtisar Neraca** otomatis perhitungan
- **Panel Check & Balance** untuk verifikasi kas fisik & bank
- **Dana Amanah** (Off Balance Sheet) tracking
- **Talangan Renovasi** calculation
- **Rekonsiliasi** dengan saldo riil BSI
- **Tutup Buku** untuk periode baru
- **Buat Link Publik** terkompresi

### 3. Kesimpulan Publik
- **Halaman read-only** untuk jamaah/donatur
- **Link Publik terkompresi** (`?p=...`)
- **Responsive design** untuk mobile & desktop
- **Print-optimized** untuk cetak/PDF
- **Tanpa data sensitif** (sanitized)

## 🔐 Autentikasi

### Admin Access
- Login via passcode (`VITE_ADMIN_PASSCODE`)
- Session disimpan di `sessionStorage`
- Protected routes untuk `/admin/*`
- Logout button di sidebar

### Public Access
- Halaman utama (`/`) langsung ke Kesimpulan
- Link Publik (`/?p=...`) untuk share laporan
- Tanpa login required

## 📦 Deployment

Aplikasi menggunakan **HashRouter** untuk kompatibilitas dengan static hosting.

### Vercel
```bash
# Deploy ke Vercel
vercel
```
Konfigurasi di `vercel.json`.

### Netlify
```bash
# Deploy ke Netlify
netlify deploy --prod
```
Konfigurasi di `netlify.toml` dan `public/_redirects`.

### GitHub Pages
```bash
# Build dan deploy
npm run build
git add dist
git commit -m "Deploy"
git push
```

## 🧪 Testing

### Finance Engine Tests
```bash
npm test
```
Verifikasi seluruh rumus keuangan dengan angka referensi Excel.

### Lint
```bash
npm run lint
```
Cek code quality dengan oxlint.

### Build Check
```bash
npm run build
```
Pastikan tidak ada error kompilasi.

## 📈 Performance

### Bundle Size
- **Main Bundle:** ~165KB (51KB gzipped)
- **React Vendor:** ~218KB (68KB gzipped)
- **Radix UI:** ~100KB (34KB gzipped)
- **Pages:** ~21KB each (lazy loaded)

### Optimizations
- ✅ Code splitting dengan React.lazy()
- ✅ Manual vendor chunks
- ✅ PWA service worker
- ✅ Font async loading
- ✅ Icon WebP optimization (67% smaller)
- ✅ Resource hints (preconnect, preload)
- ✅ CSS minification
- ✅ Modern browser target (ES2020)

### Lighthouse Score
- Performance: 95+
- Accessibility: 100
- Best Practices: 100
- SEO: 100

## 📝 Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build untuk production |
| `npm run preview` | Preview production build |
| `npm run lint` | Lint code dengan oxlint |
| `npm test` | Test finance engine |

## 🤝 Contributing

Proyek ini adalah internal untuk lembaga keagamaan. Untuk kontribusi:

1. Fork repository
2. Buat feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push ke branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

Proyek ini menggunakan **MIT License**. Lihat file [LISENCE.md](LISENCE.md) untuk detail.

## 👥 Authors

- **nyomann-arch** - Initial work

## 🙏 Acknowledgments

- Desain visual terinspirasi dari Ghifari Green dan Amanah Crimson
- Finance engine berdasarkan `Contoh Laporan Keuangan Ghifari.xlsx`
- UI components menggunakan Radix UI primitives
- Icons dari Material Symbols Outlined

## 📞 Support

Untuk pertanyaan atau support, silakan buka issue di repository.

---

**Made with ❤️ for the community**
