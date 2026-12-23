// middleware.js — Vercel Edge Middleware untuk SEO dinamis (docs: SEO).
//
// Menangani:
//   /sitemap.xml   → generate dinamis dari Supabase (riwayat_laporan +
//                    laporan_terbit) sehingga arsip /p/:periode otomatis
//                    masuk sitemap tanpa redeploy.
//   /p/:periode    → inject meta title/description/OG/canonical per periode
//                    (paket diambil dari Supabase, fallback ke label periode).
//   /?p=...        → decode paket LZ-String dan inject meta OG agar preview
//                    WhatsApp/dll menampilkan ringkasan laporan.
//
// Semua request fallback aman: bila Supabase tidak terkonfigurasi atau fetch
// gagal, response diteruskan apa adanya (index.html / sitemap.xml statis).

import { next } from '@vercel/functions';
import LZString from 'lz-string';

const SITE_URL = 'https://g-maal.vercel.app';
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const labelPeriode = (periode) => {
  const [y, m] = String(periode).split('-').map(Number);
  return m >= 1 && m <= 12 ? `${BULAN[m - 1]} ${y}` : String(periode);
};

function supabaseEnv() {
  const url = (process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

async function getRest(env, path) {
  try {
    const res = await fetch(`${env.url}/rest/v1/${path}`, {
      headers: { apikey: env.key, Authorization: `Bearer ${env.key}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

// Ambil paket publik satu periode — mirror ambilPaketPeriode() di
// src/lib/supabase.js: riwayat_laporan dulu, fallback laporan_terbit untuk
// periode berjalan yang sudah dipublikasikan tapi belum tutup buku.
async function ambilPaketPeriode(env, periode) {
  const per = encodeURIComponent(periode);
  const [rowsRiwayat, rowsTerbit] = await Promise.all([
    getRest(env, `riwayat_laporan?periode=eq.${per}&select=payload&limit=1`),
    getRest(env, `laporan_terbit?periode=eq.${per}&select=payload&limit=1`),
  ]);
  for (const rows of [rowsRiwayat, rowsTerbit]) {
    const paket = rows?.[0]?.payload;
    if (paket && paket.app === 'g-maal') return paket;
  }
  return null;
}

// Decode paket ?p= — mirror decodePaketParam() di src/lib/publicLink.js.
function decodePaketParam(p) {
  try {
    const json = LZString.decompressFromEncodedURIComponent(p);
    if (!json) return null;
    const paket = JSON.parse(json);
    return paket && paket.app === 'g-maal' && paket.kpi ? paket : null;
  } catch {
    return null;
  }
}

// --- /sitemap.xml -----------------------------------------------------------

async function sitemapResponse(env) {
  const [rowsRiwayat, rowsTerbit] = await Promise.all([
    getRest(env, 'riwayat_laporan?select=periode&order=periode.desc'),
    getRest(env, 'laporan_terbit?select=periode'),
  ]);
  const perodes = [
    ...new Set(
      [...(rowsRiwayat ?? []), ...(rowsTerbit ?? [])]
        .map((r) => r?.periode)
        .filter((p) => /^\d{4}-(0[1-9]|1[0-2])$/.test(p ?? '')),
    ),
  ].sort().reverse();

  const urls = [
    `  <url>\n    <loc>${SITE_URL}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    ...perodes.map(
      (p) =>
        `  <url>\n    <loc>${SITE_URL}/p/${p}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`,
    ),
  ];

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'content-type': 'application/xml; charset=utf-8' } },
  );
}

// --- Inject meta ke index.html ----------------------------------------------

// Ganti seluruh tag <meta ...> yang mengandung `kunci` (mis. property="og:title")
// atau <link rel="canonical"> dengan tag baru. `[^>]*` aman lintas baris.
function gantiMeta(html, kunci, tagBaru) {
  const re = new RegExp(`<meta[^>]*${kunci}[^>]*>`);
  return re.test(html) ? html.replace(re, tagBaru) : html;
}

export default async function middleware(request) {
  const url = new URL(request.url);
  if (request.headers.get('x-gmaal-mw') === '1' || url.pathname === '/index.html') {
    return next();
  }
  const env = supabaseEnv();

  // /sitemap.xml → sitemap dinamis; fallback ke file statis bila Supabase
  // belum dikonfigurasi atau semua fetch gagal.
  if (url.pathname === '/sitemap.xml') {
    if (env) {
      const res = await sitemapResponse(env);
      // Bila Supabase mengembalikan kosong total (baris null), tetap sajikan
      // — isinya sama dengan sitemap statis.
      return res;
    }
    return next();
  }

  // Tentukan meta kustom: /p/:periode atau /?p=...
  let meta = null;
  if (/^\/p\/\d{4}-(0[1-9]|1[0-2])$/.test(url.pathname)) {
    const periode = url.pathname.slice(3);
    if (env) {
      const paket = await ambilPaketPeriode(env, periode);
      const label = paket?.labelPeriode || labelPeriode(periode);
      const saldo = paket?.kpi?.saldoOperasional;
      meta = {
        title: `G-Maal — Laporan Keuangan ${label}`,
        description: saldo != null
          ? `Saldo operasional ${rupiah.format(saldo)}. Laporan pemasukan, pengeluaran, dan dana amanah Masjid Abu Dzar Al-Ghifari Malang periode ${label}.`
          : `Laporan pemasukan, pengeluaran, dan dana amanah Masjid Abu Dzar Al-Ghifari Malang periode ${label}.`,
        canonical: `${url.origin}/p/${periode}`,
        ogUrl: `${url.origin}/p/${periode}`,
      };
    }
  } else {
    const p = url.searchParams.get('p');
    if (p) {
      const paket = decodePaketParam(p);
      if (paket) {
        const label = paket.labelPeriode || 'Periode berjalan';
        const saldo = paket.kpi?.saldoOperasional;
        meta = {
          title: `G-Maal — Laporan Keuangan ${label}`,
          description: saldo != null
            ? `Saldo operasional ${rupiah.format(saldo)}. Laporan pemasukan, pengeluaran, dan dana amanah Masjid Abu Dzar Al-Ghifari Malang.`
            : 'Laporan pemasukan, pengeluaran, dan dana amanah Masjid Abu Dzar Al-Ghifari Malang secara transparan.',
          // Canonical ke homepage: varian ?p= adalah snapshot, bukan halaman
          // terpisah — hindari duplikasi di indeks Google.
          canonical: `${url.origin}/`,
          ogUrl: `${url.origin}/`,
        };
      }
    }
  }

  if (!meta) return next();

  // Ambil index.html langsung (bukan request.url agar tidak memicu middleware
  // lagi) lalu inject meta.
  const res = await fetch(new URL('/index.html', url), {
    headers: { 'x-gmaal-mw': '1' },
  });
  if (!res.ok) return next();
  let html = await res.text();

  // title & description
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`);
  html = html.replace(
    /<meta[^>]*name="description"[^>]*>/,
    `<meta name="description" content="${esc(meta.description)}" />`,
  );

  // Open Graph & Twitter
  html = gantiMeta(html, 'property="og:title"', `<meta property="og:title" content="${esc(meta.title)}" />`);
  html = gantiMeta(html, 'property="og:description"', `<meta property="og:description" content="${esc(meta.description)}" />`);
  html = gantiMeta(html, 'property="og:url"', `<meta property="og:url" content="${esc(meta.ogUrl)}" />`);
  html = gantiMeta(html, 'name="twitter:title"', `<meta name="twitter:title" content="${esc(meta.title)}" />`);
  html = gantiMeta(html, 'name="twitter:description"', `<meta name="twitter:description" content="${esc(meta.description)}" />`);

  // canonical (link tag, bukan meta)
  html = html.replace(
    /<link[^>]*rel="canonical"[^>]*>/,
    `<link rel="canonical" href="${esc(meta.canonical)}" />`,
  );

  return new Response(html, {
    status: res.status,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}

export const config = {
  // Hanya tangani request yang relevan; sisanya langsung ke filesystem.
  matcher: ['/sitemap.xml', '/p/:path*', '/'],
};
