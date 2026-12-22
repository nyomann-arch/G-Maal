import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { lazy, Suspense, useEffect, useMemo } from 'react';
import { AuthProvider } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { buatPaketPublik } from './lib/financeEngine';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import LoginAdmin from './pages/LoginAdmin';
import Kesimpulan from './pages/Kesimpulan';
import { decodePaketParam, paketDariDataLokal } from './lib/publicLink';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';

// Lazy load admin pages untuk code splitting
const Pencatatan = lazy(() => import('./pages/Pencatatan'));
const Laporan = lazy(() => import('./pages/Laporan'));

function StatusMessage({ judul, deskripsi }) {
  return (
    <div className="animate-fade-up mx-auto flex min-h-[60svh] max-w-publik flex-col items-center justify-center px-4 text-center">
      <picture>
        <source srcSet="/g-maal-icon.webp" type="image/webp" />
        <img src="/g-maal-icon.png" alt="G-Maal Icon" className="h-16 w-16 rounded-xl opacity-50" loading="lazy" />
      </picture>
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

  const hasil = paketDariDataLokal();
  // Selalu tampilkan Kesimpulan dengan data yang ada (kosong atau tidak)
  return <Kesimpulan paket={hasil.status === 'ok' ? hasil.paket : createEmptyPaket()} />;
}

// Buat paket kosong dengan nilai nol untuk tampilan default
function createEmptyPaket() {
  return {
    kpi: {
      saldoOperasional: 0,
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

// Preview admin dari data live (tersanitasi lewat buatPaketPublik)
function KesimpulanPreview() {
  const { data } = useData();
  const location = useLocation();
  const paket = useMemo(
    () => (data.transaksi.length > 0 ? buatPaketPublik(data) : createEmptyPaket()),
    [data],
  );

  // Aksi "Ekspor PDF" dari Laporan: buka pratinjau lalu picu dialog cetak otomatis.
  useEffect(() => {
    if (!location.state?.cetak) return;
    const t = setTimeout(() => window.print(), 500);
    return () => clearTimeout(t);
  }, [location.state]);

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
            <Route path="/login" element={<LoginAdmin />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/pencatatan" replace />} />
              <Route path="pencatatan" element={
                <Suspense fallback={<div className="animate-pulse text-center py-12 text-on-surface-variant">Loading...</div>}>
                  <Pencatatan />
                </Suspense>
              } />
              <Route path="laporan" element={
                <Suspense fallback={<div className="animate-pulse text-center py-12 text-on-surface-variant">Loading...</div>}>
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
