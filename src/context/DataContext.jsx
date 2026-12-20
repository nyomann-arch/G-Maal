import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialData } from '../lib/financeEngine';
import { muatData, simpanData } from '../lib/storage';

// DataContext — satu-satunya sumber data kerja admin (Pencatatan 1 Pintu).
// Auto-save ke localStorage 'gmaal:data:v1' setiap perubahan.

const DataContext = createContext(null);

const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function labelDariPeriode(periode) {
  const m = periode?.match(/^(\d{4})-(\d{2})$/);
  if (!m) return '';
  const bulan = BULAN_ID[Number(m[2]) - 1];
  return bulan ? `${bulan} ${m[1]}` : '';
}

export function DataProvider({ children }) {
  const [data, setData] = useState(() => muatData() ?? createInitialData());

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

  const value = useMemo(
    () => ({ data, addTransaksi, addTransaksiMassal, hapusTransaksi, setPeriode }),
    [data, addTransaksi, addTransaksiMassal, hapusTransaksi, setPeriode],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData harus dipakai di dalam DataProvider');
  return ctx;
}

