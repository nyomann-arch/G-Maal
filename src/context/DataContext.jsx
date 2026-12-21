import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialData, terapkanTutupBuku } from '../lib/financeEngine';
import { labelDariPeriode } from '../lib/periode';
import { muatData, simpanData } from '../lib/storage';

// DataContext — satu-satunya sumber data kerja admin (Pencatatan 1 Pintu).
// Auto-save ke localStorage 'gmaal:data:v1' setiap perubahan.

const DataContext = createContext(null);

// Normalisasi data tersimpan: data lama/rusak di localStorage digabung dengan
// struktur awal agar field wajib (transaksi, saldoAwal, rekonsiliasi) selalu ada.
function normalisasiData(tersimpan) {
  const awal = createInitialData();
  if (!tersimpan || typeof tersimpan !== 'object') return awal;
  return {
    ...awal,
    ...tersimpan,
    saldoAwal: { ...awal.saldoAwal, ...(tersimpan.saldoAwal ?? {}) },
    transaksi: Array.isArray(tersimpan.transaksi) ? tersimpan.transaksi : [],
    rekonsiliasi: { ...awal.rekonsiliasi, ...(tersimpan.rekonsiliasi ?? {}) },
  };
}

export function DataProvider({ children }) {
  const [data, setData] = useState(() => normalisasiData(muatData()));

  useEffect(() => {
    simpanData(data);
  }, [data]);

  const addTransaksi = useCallback((tx) => {
    setData((prev) => ({ ...prev, transaksi: [...prev.transaksi, tx] }));
  }, []);

  const addTransaksiMassal = useCallback((items) => {
    setData((prev) => ({ ...prev, transaksi: [...prev.transaksi, ...items] }));
  }, []);

  const hapusTransaksi = useCallback((id) => {
    setData((prev) => ({
      ...prev,
      transaksi: prev.transaksi.filter((t) => t.id !== id),
    }));
  }, []);

  const setPeriode = useCallback((periode) => {
    setData((prev) => ({
      ...prev,
      periode,
      labelPeriode: labelDariPeriode(periode),
    }));
  }, []);

  const updateRekonsiliasi = useCallback((patch) => {
    setData((prev) => ({
      ...prev,
      rekonsiliasi: { ...(prev.rekonsiliasi ?? {}), ...patch },
    }));
  }, []);

  // Tutup Buku: seluruh saldo akhir (On & Off Balance Sheet) menjadi saldoAwal
  // bulan berikutnya, daftar transaksi dikosongkan (docs/02-prd-gmaal.md §6 #6).
  const tutupBuku = useCallback(() => {
    setData((prev) => terapkanTutupBuku(prev));
  }, []);

  const value = useMemo(
    () => ({
      data,
      addTransaksi,
      addTransaksiMassal,
      hapusTransaksi,
      setPeriode,
      updateRekonsiliasi,
      tutupBuku,
    }),
    [data, addTransaksi, addTransaksiMassal, hapusTransaksi, setPeriode, updateRekonsiliasi, tutupBuku],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData harus dipakai di dalam DataProvider');
  return ctx;
}

