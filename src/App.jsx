import { BrowserRouter, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { useData } from './context/useData';
import { buatPaketPublik } from './lib/financeEngine';
import ProtectedRoute from './components/ProtectedRoute';
import Kesimpulan from './pages/Kesimpulan';
import { decodePaketParam, paketDariDataLokal } from './lib/publicLink';
import { ambilLaporanTerbit, ambilPaketPeriode } from './lib/supabase';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';

// Lazy load halaman dan shell admin agar halaman publik tidak mengunduhnya.
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const LoginAdmin = lazy(() => import('./pages/LoginAdmin'));
const Pencatatan = lazy(() => import('./pages/Pencatatan'));
const Laporan = lazy(() => import('./pages/Laporan'));

// Suspense fallback — skeleton shimmer alih-alih teks "Loading..." polos.
function HalamanLoading() {
  return (
    <div className="mx-auto flex max-w-admin flex-col gap-8 px-4 py-8" aria-busy="true" aria-label="Memuat halaman">
      <div className="flex flex-col gap-3">
        <div className="skeleton h-10 w-2/3" />
        <div className="skeleton h-4 w-1/2" />
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <div className="skeleton h-64 rounded-md" />
          <div className="skeleton h-48 rounded-md" />
        </div>
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="skeleton h-40 rounded-md" />
          <div className="skeleton h-56 rounded-md" />
        </div>
      </div>
    </div>
  );
}

function StatusMessage({ judul, deskripsi, loading = false }) {
  return (
    <div className="animate-fade-up mx-auto flex min-h-[60svh] max-w-publik flex-col items-center justify-center px-4 text-center">
      <img
        src="/logo-g-maal-utama.svg"
        alt="Logo Al-Ghifari"
        className={`h-16 w-auto ${loading ? 'animate-pulse opacity-70' : 'opacity-50'}`}
        loading="lazy"
      />
      <h1 className="mt-4 font-display text-headline-lg">{judul}</h1>
      <p className="mt-2 max-w-md text-body-md text-on-surface-variant">{deskripsi}</p>
    </div>
  );
}

// Beranda publik: / atau /?p=... (Link Publik terkompresi)
// Kompatibilitas: link lama berbentuk /#/?p=... tetap dibaca dari hash.
function Beranda() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  let p = searchParams.get('p');

  // Migrasi bookmark lama berbasis hash: '#/admin/laporan' → '/admin/laporan'.
  // '#/?p=...' sudah ditangani lewat pembacaan `p` di bawah, jadi dilewati.
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith('#/')) return;
    const target = hash.slice(1);
    if (target === '/' || target.includes('?p=')) return;
    navigate(target, { replace: true });
  }, [navigate]);
  if (!p) {
    const cocok = window.location.hash.match(/[?&]p=([^&#]+)/);
    if (cocok) {
      try {
        p = decodeURIComponent(cocok[1]);
      } catch {
        p = null;
      }
    }
  }

  if (p) {
    const hasil = decodePaketParam(p);
    if (hasil.status === 'ok') return <Kesimpulan paket={hasil.paket} />;
    return (
      <StatusMessage
        judul="Tautan tidak valid"
        deskripsi="Link laporan ini rusak atau sudah tidak berlaku. Minta tautan terbaru kepada bendahara."
      />
    );
  }

  return <BerandaTerbit />;
}

// Beranda tanpa ?p=: utamakan laporan terbit terbaru dari Supabase (Fase 1),
// fallback ke data lokal perangkat. Selalu render Kesimpulan — paket kosong
// tampil dulu lalu diganti begitu respons remote tiba.
function BerandaTerbit() {
  const [paket, setPaket] = useState(() => {
    const hasil = paketDariDataLokal();
    return hasil.status === 'ok' ? hasil.paket : createEmptyPaket();
  });
  const [dariRemote, setDariRemote] = useState(false);

  useEffect(() => {
    let batal = false;
    ambilLaporanTerbit().then((remote) => {
      if (!batal && remote) {
        setPaket(remote);
        setDariRemote(true);
      }
    });
    return () => {
      batal = true;
    };
  }, []);

  // Fade-in halus saat data remote Supabase menggantikan data lokal,
  // agar perpindahan sumber data terasa intentional, bukan "blink".
  return (
    <div key={dariRemote ? 'remote' : 'lokal'} className={dariRemote ? 'animate-fade-in' : undefined}>
      <Kesimpulan paket={paket} />
    </div>
  );
}

// Buat paket kosong dengan nilai nol untuk tampilan default
function createEmptyPaket() {
  return {
    kpi: {
      saldoOperasional: 0,
      saldoAwalOperasional: 0,
      totalPemasukan: 0,
      totalPengeluaran: 0,
    },
    rincian: {
      pemasukan: [],
      pengeluaran: [],
    },
    danaAmanah: {
      zakatMaal: 0,
      itikaf: 0,
      kajianSpesial: 0,
      total: 0,
    },
    kebutuhanTalanganRenovasi: 0,
    labelPeriode: 'Periode berjalan',
  };
}

// Arsip periode (Fase 2): /p/<periode> mis. /p/2026-06 — mengambil snapshot
// publik tersanitasi dari riwayat_laporan (fallback laporan_terbit).
function PaketPeriode() {
  const { periode } = useParams();
  // hasil menyimpan periode sumbernya agar navigasi /p/A → /p/B tidak
  // menampilkan paket periode lama selama fetch baru berjalan.
  const [hasil, setHasil] = useState(null);

  useEffect(() => {
    let batal = false;
    ambilPaketPeriode(periode).then((paket) => {
      if (!batal) setHasil({ periode, paket });
    });
    return () => {
      batal = true;
    };
  }, [periode]);

  if (!hasil || hasil.periode !== periode) {
    return (
      <StatusMessage
        judul="Memuat laporan…"
        deskripsi="Sedang mengambil arsip periode dari server."
        loading
      />
    );
  }
  if (!hasil.paket) {
    return (
      <StatusMessage
        judul="Arsip tidak ditemukan"
        deskripsi="Laporan untuk periode ini belum diarsipkan atau tautannya salah. Minta tautan terbaru kepada bendahara."
      />
    );
  }
  return (
    <div className="animate-fade-in">
      <Kesimpulan paket={hasil.paket} />
    </div>
  );
}

// Preview admin dari data live (tersanitasi lewat buatPaketPublik)
function KesimpulanPreview() {
  const { data } = useData();
  const paket = useMemo(
    () => (
      data.transaksi.length > 0 || Number(data.saldoAwal?.operasional ?? 0) !== 0
        ? buatPaketPublik(data)
        : createEmptyPaket()
    ),
    [data],
  );
  return <Kesimpulan paket={paket} previewAdmin />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastContainer />
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <Routes>
            <Route path="/" element={<Beranda />} />
            <Route path="/p/:periode" element={<PaketPeriode />} />
            <Route
              path="/login"
              element={
                <Suspense
                  fallback={
                    <StatusMessage
                      judul="Memuat halaman masuk…"
                      deskripsi="Sedang menyiapkan akses admin."
                      loading
                    />
                  }
                >
                  <LoginAdmin />
                </Suspense>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <Suspense fallback={<HalamanLoading />}>
                    <AdminLayout />
                  </Suspense>
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/pencatatan" replace />} />
              <Route path="pencatatan" element={
                <Suspense fallback={<HalamanLoading />}>
                  <Pencatatan />
                </Suspense>
              } />
              <Route path="laporan" element={
                <Suspense fallback={<HalamanLoading />}>
                  <Laporan />
                </Suspense>
              } />
              <Route path="kesimpulan" element={<KesimpulanPreview />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
