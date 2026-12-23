import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialData, terapkanTutupBuku } from '../lib/financeEngine';
import { labelDariPeriode } from '../lib/periode';
import { muatData, simpanData } from '../lib/storage';
import { useAuth } from './AuthContext';
import { supabaseTerkonfigurasi, tarikDataAdmin, simpanDataAdmin } from '../lib/supabase';
import ConfirmDialog from '../components/ConfirmDialog';
import { showToast } from '../components/Toast';

// DataContext — satu-satunya sumber data kerja admin (Pencatatan 1 Pintu).
// Auto-save ke localStorage 'gmaal:data:v1' setiap perubahan.
//
// Fase 4 (docs/04-roadmap-supabase.md §Fase 4.6): bila Supabase terkonfigurasi
// DAN admin login, data menjadi remote-first — cloud adalah source of truth,
// localStorage berfungsi sebagai cache offline:
//  - Tarik data saat login (cloud kosong + lokal berarti → tawarkan seed).
//  - Setiap mutasi → localStorage instan + simpanDataAdmin debounce 1,5 dtk.
//  - Flush saat tab hidden; retry saat 'online' atau via sinkron.retry().
//  - Konflik revision → server menang (last-write-wins), versi lokal ditimpa.
// Tanpa Supabase/env kosong → perilaku identik mode lokal.

const DataContext = createContext(null);
const MODE_SYNC = supabaseTerkonfigurasi();
const DEBOUNCE_MS = 1500;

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

// Apakah data lokal "berarti" — dipakai untuk memutuskan perlu seed ke cloud.
function dataBernilai(data) {
  if (!data) return false;
  if (Array.isArray(data.transaksi) && data.transaksi.length > 0) return true;
  if (data.saldoAwal && Object.values(data.saldoAwal).some((v) => Number(v) !== 0)) return true;
  const r = data.rekonsiliasi ?? {};
  return Boolean(r.catatanMutasi) || Number(r.kasKecilFisik) !== 0 || Number(r.saldoRekeningBSI) !== 0;
}

export function DataProvider({ children }) {
  const { isAdmin, logout } = useAuth();
  const [data, setData] = useState(() => normalisasiData(muatData()));
  const [sinkron, setSinkron] = useState({ status: 'idle', lastSyncAt: null });
  const [pendingSeed, setPendingSeed] = useState(false);

  // Refs untuk sinkronisasi — dihindari stale closure pada timer/debounce.
  const dataRef = useRef(data);
  const isAdminRef = useRef(isAdmin);
  const revisionRef = useRef(0);
  const siapRef = useRef(false);      // tarik awal selesai (sukses maupun gagal)
  const dirtyRef = useRef(false);     // ada perubahan lokal belum terkirim
  const inFlightRef = useRef(false);  // satu simpan berjalan pada satu waktu
  const skipSyncRef = useRef(false);  // data baru berasal dari server → jangan sync balik
  const timerRef = useRef(null);

  // Sinkronisasi dianggap aktif selama admin login & mode Sync — TERMASUK
  // status 'syncing'. Mengecualikan 'syncing' membuat edit yang terjadi
  // persis saat request berjalan tidak pernah ditandai dirty → hilang.
  // Tidak ada risiko loop: effect penjadwal hanya bereaksi pada [data],
  // bukan transisi status.
  const sinkronAktifState = MODE_SYNC && isAdmin && sinkron.status !== 'idle';
  const syncEnabledRef = useRef(false);
  useEffect(() => {
    syncEnabledRef.current = sinkronAktifState;
  }, [sinkronAktifState]);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    isAdminRef.current = isAdmin;
  }, [isAdmin]);

  // --- Sinkronisasi Fase 4 ---------------------------------------------------

  const terapkanDataRemote = useCallback((remote, revision) => {
    revisionRef.current = revision ?? 0;
    skipSyncRef.current = true;
    dirtyRef.current = false;
    setData(normalisasiData(remote));
    setSinkron({ status: 'synced', lastSyncAt: Date.now() });
  }, []);

  // selesaikanKonflik — server revision lebih baru: tarik ulang & pakai versi
  // server (last-write-wins per dokumen; single-user, konflik langka).
  const selesaikanKonflik = useCallback(async () => {
    const hasil = await tarikDataAdmin();
    if (hasil.ok && hasil.ada) {
      terapkanDataRemote(hasil.data, hasil.revision);
      showToast.error('Data di server lebih baru — versi server dipakai.');
    } else if (hasil.ok && !hasil.ada) {
      // Server kosong tapi konflik → aneh; reset revision & coba lagi nanti.
      revisionRef.current = 0;
      dirtyRef.current = true;
      setSinkron({ status: 'error', lastSyncAt: null });
    } else {
      setSinkron({ status: 'error', lastSyncAt: null });
    }
  }, [terapkanDataRemote]);

  const doSync = useCallback(async () => {
    if (!MODE_SYNC || !isAdminRef.current) return;
    if (!siapRef.current) {
      // Tarik awal belum selesai — jadwalkan ulang agar dirty tidak macet.
      // (Hanya saat masih login; saat logout effect reset membersihkan timer.)
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => doSyncRef.current(), DEBOUNCE_MS);
      return;
    }
    if (inFlightRef.current) {
      dirtyRef.current = true;
      return;
    }
    if (!dirtyRef.current) return;

    inFlightRef.current = true;
    setSinkron((s) => ({ ...s, status: 'syncing' }));
    // Snapshot objek yang dikirim — data immutable, referensi berubah tiap
    // mutasi. Bila berubah saat request berjalan, dirty TIDAK boleh dibersihkan.
    const terkirim = dataRef.current;
    const hasil = await simpanDataAdmin(terkirim, revisionRef.current);
    inFlightRef.current = false;

    if (hasil.ok) {
      revisionRef.current = hasil.revision ?? revisionRef.current + 1;
      dirtyRef.current = dataRef.current !== terkirim;
      if (dirtyRef.current) {
        // Ada edit baru selama request — kirim lagi setelah debounce.
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => doSyncRef.current(), DEBOUNCE_MS);
      }
      setSinkron({ status: 'synced', lastSyncAt: Date.now() });
      return;
    }
    if (hasil.error === 'konflik') {
      await selesaikanKonflik();
      return;
    }
    if (hasil.error === 'auth_ditolak' || hasil.error === 'sesi_kedaluwarsa') {
      // Sesi benar-benar tidak berlaku → paksa login ulang, bukan status
      // error yang menggantung.
      setSinkron({ status: 'idle', lastSyncAt: null });
      logout();
      return;
    }
    const offline = hasil.error === 'jaringan' || hasil.error === 'timeout';
    setSinkron({ status: offline ? 'offline' : 'error', lastSyncAt: null });
    // dirtyRef tetap true → retry otomatis saat 'online' / retry() / edit baru.
  }, [selesaikanKonflik, logout]);

  const doSyncRef = useRef(doSync);
  useEffect(() => {
    doSyncRef.current = doSync;
  }, [doSync]);

  // Tarik data dari cloud saat admin login (mode Auth/Supabase saja).
  useEffect(() => {
    if (!MODE_SYNC || !isAdmin) {
      siapRef.current = false;
      revisionRef.current = 0;
      dirtyRef.current = false;
      clearTimeout(timerRef.current);
      setSinkron({ status: 'idle', lastSyncAt: null });
      setPendingSeed(false);
      return;
    }

    let batal = false;
    setSinkron({ status: 'syncing', lastSyncAt: null });
    tarikDataAdmin().then((hasil) => {
      if (batal) return;
      siapRef.current = true;

      if (hasil.ok && hasil.ada) {
        terapkanDataRemote(hasil.data, hasil.revision);
        showToast.success('Data terbaru dimuat dari server');
      } else if (hasil.ok && !hasil.ada) {
        revisionRef.current = 0;
        if (dataBernilai(dataRef.current)) {
          setPendingSeed(true);
        } else {
          setSinkron({ status: 'synced', lastSyncAt: Date.now() });
        }
      } else {
        // Gagal tarik (offline/timeout) — tetap aktifkan sync agar edit
        // berikutnya mencoba simpan; status mencerminkan koneksi.
        const offline = hasil.error === 'jaringan' || hasil.error === 'timeout';
        setSinkron({ status: offline ? 'offline' : 'error', lastSyncAt: null });
        dirtyRef.current = true;
        timerRef.current = setTimeout(() => doSyncRef.current(), DEBOUNCE_MS);
      }
    });
    return () => {
      batal = true;
    };
  }, [isAdmin, terapkanDataRemote]);

  // Seed cloud dari data lokal (admin menyetujui dialog).
  const setujuiSeed = useCallback(async () => {
    setPendingSeed(false);
    dirtyRef.current = true;
    await doSyncRef.current();
  }, []);

  const tolakSeed = useCallback(() => {
    setPendingSeed(false);
    setSinkron({ status: 'synced', lastSyncAt: Date.now() });
  }, []);

  // Setiap perubahan data → localStorage instan + jadwalkan sync debounce.
  useEffect(() => {
    simpanData(data);
  }, [data]);

  // Hanya bereaksi pada perubahan `data` — transisi status sinkronisasi
  // (syncing→synced) tidak boleh memicu save baru (akan loop).
  useEffect(() => {
    if (skipSyncRef.current) {
      // Data baru berasal dari server — jangan sync balik. Dicek SEBELUM
      // gerbang enabled agar flag tidak tertinggal saat status masih
      // 'syncing' (syncEnabledRef belum true).
      skipSyncRef.current = false;
      dirtyRef.current = false;
      return;
    }
    if (!syncEnabledRef.current) return;
    dirtyRef.current = true;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doSyncRef.current(), DEBOUNCE_MS);
    return () => clearTimeout(timerRef.current);
  }, [data]);

  // Flush saat tab disembunyikan (best-effort) & retry saat koneksi kembali.
  useEffect(() => {
    function onHidden() {
      if (document.visibilityState === 'hidden' && dirtyRef.current) {
        doSyncRef.current();
      }
    }
    function onOnline() {
      if (dirtyRef.current) doSyncRef.current();
    }
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const retrySinkron = useCallback(() => {
    dirtyRef.current = true;
    doSync();
  }, [doSync]);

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
  // Perubahan ikut tersinkron ke cloud lewat efek debounce di atas.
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
      sinkron,
      retrySinkron,
    }),
    [data, addTransaksi, addTransaksiMassal, hapusTransaksi, setPeriode, updateRekonsiliasi, tutupBuku, sinkron, retrySinkron],
  );

  return (
    <DataContext.Provider value={value}>
      {children}
      <ConfirmDialog
        open={pendingSeed}
        title="Data lokal ditemukan"
        message="Perangkat ini punya data kerja yang belum ada di cloud. Unggah ke server agar bisa dipakai di perangkat lain?"
        confirmText="Unggah ke cloud"
        cancelText="Biarkan"
        variant="info"
        onConfirm={setujuiSeed}
        onCancel={tolakSeed}
      />
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData harus dipakai di dalam DataProvider');
  return ctx;
}
