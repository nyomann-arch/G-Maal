import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInitialData,
  terapkanTutupBuku,
  cariKategori,
  tanggalValid,
} from '../lib/financeEngine';
import { labelDariPeriode } from '../lib/periode';
import { muatData, muatSnapshotPeriode, simpanData, simpanSnapshotPeriode } from '../lib/storage';
import { useAuth } from './useAuth';
import {
  supabaseTerkonfigurasi,
  tarikDataAdmin,
  tarikDataPeriode,
  simpanDataPeriode,
} from '../lib/supabase';
import ConfirmDialog from '../components/ConfirmDialog';
import { showToast } from '../lib/toast';
import { DataContext, SinkronContext } from './contexts';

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

// SinkronContext terpisah agar komponen yang hanya butuh indikator sinkron
// (mis. AdminLayout) TIDAK ikut re-render setiap mutasi `data` — sebelumnya
// useData() di layout membuat seluruh halaman admin ikut render ulang tiap
// transaksi berubah.
const MODE_SYNC = supabaseTerkonfigurasi();
const DEBOUNCE_MS = 1500;
const SINKRON_IDLE = { status: 'idle', lastSyncAt: null };

const SALDO_AWAL_KEYS = [
  'operasional', 'talanganRenovasi', 'zakatFisik', 'zakatRekening', 'itikaf', 'kajianSpesial',
];
const TIPE_VALID = new Set(['masuk', 'keluar']);
const GRUP_VALID = new Set(['operasional', 'renovasi', 'amanah']);

function numAtau(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

// Periode mengikuti aturan server (private.validasi_data_admin): '' atau
// YYYY-MM mulai 2020-01 s.d. bulan depan. Periode di luar aturan membuat
// SEMUA sinkronisasi ditolak server (periode_tidak_valid) — dinormalisasi
// ke '' agar sync bisa pulih, bukan macet selamanya.
function periodeDiizinkanServer(p) {
  if (p === '') return true;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p) || p < '2020-01') return false;
  const depan = new Date();
  depan.setMonth(depan.getMonth() + 1, 1); // tanggal 1 bulan depan
  const maks = `${depan.getFullYear()}-${String(depan.getMonth() + 1).padStart(2, '0')}`;
  return p <= maks;
}

// Normalisasi data tersimpan: data lama/rusak di localStorage dibangun ulang
// HANYA dari key yang dikenal — key asing tidak diteruskan. Ini penting
// karena payload sync divalidasi whitelist di server (validasi_data_admin):
// satu key basi atau satu transaksi malformed akan membuat SEMUA simpan
// ditolak (payload_key_terlarang / payload_tidak_valid) tanpa jalan pulih.
function normalisasiData(tersimpan) {
  const awal = createInitialData();
  const t = tersimpan && typeof tersimpan === 'object' ? tersimpan : {};

  const periodeMentah = typeof t.periode === 'string' ? t.periode : '';
  const periode = periodeDiizinkanServer(periodeMentah) ? periodeMentah : '';

  const saldoMentah = t.saldoAwal && typeof t.saldoAwal === 'object' ? t.saldoAwal : {};
  const saldoAwal = {};
  for (const k of SALDO_AWAL_KEYS) saldoAwal[k] = numAtau(saldoMentah[k]);

  const rekMentah = t.rekonsiliasi && typeof t.rekonsiliasi === 'object' ? t.rekonsiliasi : {};
  const rekonsiliasi = {
    kasKecilFisik: numAtau(rekMentah.kasKecilFisik),
    saldoRekeningBSI: numAtau(rekMentah.saldoRekeningBSI),
    catatanMutasi: typeof rekMentah.catatanMutasi === 'string' ? rekMentah.catatanMutasi : '',
  };

  const transaksi = (Array.isArray(t.transaksi) ? t.transaksi : [])
    .map((tx, i) => {
      if (!tx || typeof tx !== 'object') return null;
      const tipe = TIPE_VALID.has(tx.tipe) ? tx.tipe : null;
      if (!tipe || typeof tx.kategori !== 'string' || !tx.kategori) return null;
      const item = {
        id:
          typeof tx.id === 'string' && tx.id
            ? tx.id
            : `tx_${Date.now().toString(36)}_${i}`,
        tipe,
        // grup hanya metadata (perhitungan selalu derive dari kategori) —
        // fallback 'operasional' bila data lama tidak menyimpannya.
        grup: GRUP_VALID.has(tx.grup)
          ? tx.grup
          : (cariKategori(tipe, tx.kategori)?.grup ?? 'operasional'),
        kategori: tx.kategori,
        nominal: Math.max(0, numAtau(tx.nominal)),
      };
      if (typeof tx.keterangan === 'string') item.keterangan = tx.keterangan;
      if (typeof tx.nama === 'string') item.nama = tx.nama;
      if (tanggalValid(tx.tanggal)) {
        item.tanggal = tx.tanggal;
      }
      return item;
    })
    .filter(Boolean);

  return {
    version: typeof t.version === 'string' && t.version ? t.version : awal.version,
    periode,
    labelPeriode: labelDariPeriode(periode),
    saldoAwal,
    transaksi,
    rekonsiliasi,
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
  const [sinkron, setSinkron] = useState(SINKRON_IDLE);
  const [pendingSeed, setPendingSeed] = useState(false);
  const sinkronTampil = MODE_SYNC && isAdmin ? sinkron : SINKRON_IDLE;

  // Refs untuk sinkronisasi — dihindari stale closure pada timer/debounce.
  const dataRef = useRef(data);
  const isAdminRef = useRef(isAdmin);
  const revisionRef = useRef(0);
  const siapRef = useRef(false);      // tarik awal selesai (sukses maupun gagal)
  const dirtyRef = useRef(false);     // ada perubahan lokal belum terkirim
  const inFlightRef = useRef(false);  // satu simpan berjalan pada satu waktu
  const skipSyncRef = useRef(false);  // data baru berasal dari server → jangan sync balik
  const timerRef = useRef(null);
  const periodeReqIdRef = useRef(0); // hindari race condition saat ganti periode cepat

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
    const periodeAktif = dataRef.current?.periode ?? '';
    let hasil = await tarikDataPeriode(periodeAktif);
    if (!hasil.ok && hasil.error === 'migrasi_belum_ada') {
      hasil = await tarikDataAdmin();
    }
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

  const doSync = useCallback(async function syncData() {
    if (!MODE_SYNC || !isAdminRef.current) return;
    if (!siapRef.current) {
      // Tarik awal belum selesai — jadwalkan ulang agar dirty tidak macet.
      // (Hanya saat masih login; saat logout effect reset membersihkan timer.)
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(syncData, DEBOUNCE_MS);
      return;
    }
    if (inFlightRef.current) {
      dirtyRef.current = true;
      return;
    }
    if (!dirtyRef.current) return;

    inFlightRef.current = true;
    // Lewati update state bila sudah 'syncing' — hindari render sia-sia.
    setSinkron((s) => (s.status === 'syncing' ? s : { ...s, status: 'syncing' }));
    // Snapshot objek yang dikirim — data immutable, referensi berubah tiap
    // mutasi. Bila berubah saat request berjalan, dirty TIDAK boleh dibersihkan.
    const terkirim = dataRef.current;
    const hasil = await simpanDataPeriode(terkirim, revisionRef.current);
    inFlightRef.current = false;

    if (hasil.ok) {
      revisionRef.current = hasil.revision ?? revisionRef.current + 1;
      dirtyRef.current = dataRef.current !== terkirim;
      if (dirtyRef.current) {
        // Ada edit baru selama request — kirim lagi setelah debounce.
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(syncData, DEBOUNCE_MS);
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

  // Tarik data dari cloud saat admin login (mode Auth/Supabase saja).
  useEffect(() => {
    if (!MODE_SYNC || !isAdmin) {
      siapRef.current = false;
      revisionRef.current = 0;
      dirtyRef.current = false;
      clearTimeout(timerRef.current);
      // This prompt is scoped to the authenticated session, so clear it on logout.
      // eslint-disable-next-line react/set-state-in-effect
      setPendingSeed(false);
      return;
    }

    let batal = false;
    setSinkron({ status: 'syncing', lastSyncAt: null });
    tarikDataAdmin().then((hasil) => {
      if (batal) return;
      siapRef.current = true;

      if (hasil.ok && hasil.ada) {
        setPendingSeed(false);
        terapkanDataRemote(hasil.data, hasil.revision);
        showToast.success('Data terbaru dimuat dari server');
      } else if (hasil.ok && !hasil.ada) {
        revisionRef.current = 0;
        if (dataBernilai(dataRef.current)) {
          setPendingSeed(true);
        } else {
          setPendingSeed(false);
          setSinkron({ status: 'synced', lastSyncAt: Date.now() });
        }
      } else {
        setPendingSeed(false);
        // Gagal tarik (offline/timeout) — tetap aktifkan sync agar edit
        // berikutnya mencoba simpan; status mencerminkan koneksi.
        const offline = hasil.error === 'jaringan' || hasil.error === 'timeout';
        setSinkron({ status: offline ? 'offline' : 'error', lastSyncAt: null });
        dirtyRef.current = true;
        timerRef.current = setTimeout(doSync, DEBOUNCE_MS);
      }
    });
    return () => {
      batal = true;
    };
  }, [doSync, isAdmin, terapkanDataRemote]);

  // Seed cloud dari data lokal (admin menyetujui dialog).
  const setujuiSeed = useCallback(async () => {
    setPendingSeed(false);
    dirtyRef.current = true;
    await doSync();
  }, [doSync]);

  const tolakSeed = useCallback(() => {
    setPendingSeed(false);
    setSinkron({ status: 'synced', lastSyncAt: Date.now() });
  }, []);

  // Setiap perubahan data → localStorage instan + snapshot per periode.
  useEffect(() => {
    simpanData(data);
    simpanSnapshotPeriode(data);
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
    timerRef.current = setTimeout(doSync, DEBOUNCE_MS);
    return () => clearTimeout(timerRef.current);
  }, [data, doSync]);

  // Flush saat tab disembunyikan (best-effort) & retry saat koneksi kembali.
  useEffect(() => {
    function onHidden() {
      if (document.visibilityState === 'hidden' && dirtyRef.current) {
        doSync();
      }
    }
    function onOnline() {
      if (dirtyRef.current) doSync();
    }
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('online', onOnline);
    };
  }, [doSync]);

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

  // Edit transaksi di tempat: mempertahankan `id` dan menerapkan tanggal baru.
  const editTransaksi = useCallback((id, patch) => {
    if (patch.tanggal !== undefined && !tanggalValid(patch.tanggal)) {
      showToast.error('Tanggal transaksi tidak valid.');
      return;
    }
    setData((prev) => ({
      ...prev,
      transaksi: prev.transaksi.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t };
        if (patch.nominal !== undefined) next.nominal = Math.max(0, numAtau(patch.nominal, t.nominal));
        if (patch.tanggal !== undefined) next.tanggal = patch.tanggal;
        if (typeof patch.keterangan === 'string') next.keterangan = patch.keterangan.trim();
        if (typeof patch.nama === 'string') next.nama = patch.nama.trim();
        return next;
      }),
    }));
  }, []);

  const setPeriode = useCallback((periodeBaru) => {
    const target = typeof periodeBaru === 'string' ? periodeBaru : '';
    if (target && !periodeDiizinkanServer(target)) {
      showToast.error('Periode maksimal hanya sampai bulan depan.');
      return;
    }
    const current = dataRef.current;
    if ((current.periode ?? '') === target) return;

    // Jika ada perubahan belum tersinkron di periode lama, flush ke cloud
    // sebelum berpindah agar data periode lama tidak hilang.
    clearTimeout(timerRef.current);
    if (MODE_SYNC && isAdminRef.current && siapRef.current && dirtyRef.current) {
      void simpanDataPeriode(current, revisionRef.current);
    }

    simpanSnapshotPeriode(current);
    const tersimpan = muatSnapshotPeriode(target);
    const base = createInitialData();
    const nextData = normalisasiData({
      version: current.version || base.version,
      periode: target,
      saldoAwal: tersimpan?.saldoAwal ?? base.saldoAwal,
      transaksi: tersimpan?.transaksi ?? base.transaksi,
      rekonsiliasi: tersimpan?.rekonsiliasi ?? base.rekonsiliasi,
    });

    skipSyncRef.current = true;
    dirtyRef.current = false;
    setData({
      ...nextData,
      periode: target,
      labelPeriode: labelDariPeriode(target),
    });

    if (MODE_SYNC && isAdminRef.current) {
      const reqId = ++periodeReqIdRef.current;
      setSinkron((s) => (s.status === 'syncing' ? s : { ...s, status: 'syncing' }));
      tarikDataPeriode(target).then((hasil) => {
        if (reqId !== periodeReqIdRef.current || !isAdminRef.current) return;

        if (hasil.ok && hasil.ada) {
          terapkanDataRemote(hasil.data, hasil.revision);
        } else if (hasil.ok && !hasil.ada) {
          revisionRef.current = 0;
          if (dataBernilai(dataRef.current)) {
            dirtyRef.current = true;
            clearTimeout(timerRef.current);
            timerRef.current = setTimeout(doSync, DEBOUNCE_MS);
          } else {
            setSinkron({ status: 'synced', lastSyncAt: Date.now() });
          }
        } else if (hasil.error === 'migrasi_belum_ada') {
          setSinkron({ status: 'synced', lastSyncAt: Date.now() });
        } else if (hasil.error === 'auth_ditolak' || hasil.error === 'sesi_kedaluwarsa') {
          setSinkron({ status: 'idle', lastSyncAt: null });
          logout();
        } else {
          const offline = hasil.error === 'jaringan' || hasil.error === 'timeout';
          setSinkron({ status: offline ? 'offline' : 'error', lastSyncAt: null });
        }
      });
    }
  }, [doSync, terapkanDataRemote, logout]);

  const updateRekonsiliasi = useCallback((patch) => {
    setData((prev) => ({
      ...prev,
      rekonsiliasi: { ...(prev.rekonsiliasi ?? {}), ...patch },
    }));
  }, []);

  const updateSaldoAwal = useCallback((patch) => {
    setData((prev) => ({
      ...prev,
      saldoAwal: { ...(prev.saldoAwal ?? {}), ...patch },
    }));
  }, []);

  // Tutup Buku: seluruh saldo akhir (On & Off Balance Sheet) menjadi saldoAwal
  // bulan berikutnya, daftar transaksi dikosongkan (docs/02-prd-gmaal.md §6 #6).
  // Perubahan ikut tersinkron ke cloud lewat efek debounce di atas.
  const tutupBuku = useCallback(() => {
    setData((prev) => {
      simpanSnapshotPeriode(prev);
      return terapkanTutupBuku(prev);
    });
  }, []);

  const sinkronValue = useMemo(
    () => ({ sinkron: sinkronTampil, retrySinkron }),
    [sinkronTampil, retrySinkron],
  );

  const value = useMemo(
    () => ({
      data,
      addTransaksi,
      addTransaksiMassal,
      editTransaksi,
      hapusTransaksi,
      setPeriode,
      updateSaldoAwal,
      updateRekonsiliasi,
      tutupBuku,
      sinkron: sinkronTampil,
      retrySinkron,
    }),
    [data, addTransaksi, addTransaksiMassal, editTransaksi, hapusTransaksi, setPeriode, updateSaldoAwal, updateRekonsiliasi, tutupBuku, sinkronTampil, retrySinkron],
  );

  return (
    <DataContext.Provider value={value}>
      <SinkronContext.Provider value={sinkronValue}>
        {children}
        <ConfirmDialog
          open={pendingSeed && isAdmin}
          title="Data lokal ditemukan"
          message="Perangkat ini punya data kerja yang belum ada di cloud. Unggah ke server agar bisa dipakai di perangkat lain?"
          confirmText="Unggah ke cloud"
          cancelText="Biarkan"
          variant="info"
          onConfirm={setujuiSeed}
          onCancel={tolakSeed}
        />
      </SinkronContext.Provider>
    </DataContext.Provider>
  );
}
