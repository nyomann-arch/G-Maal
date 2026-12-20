import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import LoginAdmin from './pages/LoginAdmin';
import Kesimpulan from './pages/Kesimpulan';
import Pencatatan from './pages/Pencatatan';
import Laporan from './pages/Laporan';
import { decodePaketParam, paketDariDataLokal } from './lib/publicLink';

function StatusMessage({ judul, deskripsi }) {
  return (
    <div className="mx-auto flex min-h-[60svh] max-w-publik flex-col items-center justify-center px-4 text-center">
      <span className="material-symbols-outlined text-[40px] text-outline" aria-hidden="true">
        link_off
      </span>
      <h1 className="mt-4 font-display text-headline-lg">{judul}</h1>
      <p className="mt-2 max-w-md text-body-md text-on-surface-variant">{deskripsi}</p>
    </div>
  );
}

// Beranda publik: / atau /?p=... (Link Publik terkompresi)
function Beranda() {
  const [searchParams] = useSearchParams();
  const p = searchParams.get('p');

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
  return <Kesimpulan paket={hasil.status === 'ok' ? hasil.paket : null} />;
}

// Preview admin dari data localStorage
function KesimpulanPreview() {
  const hasil = paketDariDataLokal();
  return (
    <Kesimpulan paket={hasil.status === 'ok' ? hasil.paket : null} previewAdmin />
  );
}

export default function App() {
  return (
    <AuthProvider>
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
            <Route path="pencatatan" element={<Pencatatan />} />
            <Route path="laporan" element={<Laporan />} />
            <Route path="kesimpulan" element={<KesimpulanPreview />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
