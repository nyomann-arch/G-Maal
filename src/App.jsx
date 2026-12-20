import { HashRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { useMemo } from 'react';
import { AuthProvider } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { buatPaketPublik } from './lib/financeEngine';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import LoginAdmin from './pages/LoginAdmin';
import Kesimpulan from './pages/Kesimpulan';
import Pencatatan from './pages/Pencatatan';
import Laporan from './pages/Laporan';
import { decodePaketParam, paketDariDataLokal } from './lib/publicLink';

function StatusMessage({ judul, deskripsi }) {
  return (
    <div className="animate-fade-up mx-auto flex min-h-[60svh] max-w-publik flex-col items-center justify-center px-4 text-center">
      <img src="/g-maal-icon.png" alt="G-Maal Icon" className="h-16 w-16 rounded-xl opacity-50" />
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
  const paket = useMemo(
    () => (data.transaksi.length > 0 ? buatPaketPublik(data) : createEmptyPaket()),
    [data],
  );
  return <Kesimpulan paket={paket} previewAdmin />;
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
      <HashRouter>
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
      </HashRouter>
      </DataProvider>
    </AuthProvider>
  );
}
