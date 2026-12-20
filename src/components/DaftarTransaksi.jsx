import { cariKategori, formatRupiah, toCents } from '../lib/financeEngine';

const GRUP_BADGE = {
  operasional: { label: 'Operasional', class: 'bg-primary-soft text-on-primary-soft' },
  renovasi: { label: 'Renovasi', class: 'bg-warning-container text-on-warning-container' },
  amanah: { label: 'Amanah', class: 'bg-info-container text-on-info-container' },
};

// DaftarTransaksi — riwayat transaksi bulan berjalan, terbaru di atas.
export default function DaftarTransaksi({ transaksi, onHapus }) {
  const urut = [...transaksi].reverse();

  return (
    <section className="rounded-lg border border-outline-variant bg-surface-container-lowest">
      <header className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
        <div>
          <h2 className="font-display text-headline-md">Transaksi Bulan Ini</h2>
          <p className="text-body-md text-on-surface-variant">
            {transaksi.length} entri tercatat
          </p>
        </div>
      </header>

      <ul className="divide-y divide-outline-variant/60">
        {urut.map((tx) => {
          const meta = cariKategori(tx.tipe, tx.kategori);
          const badge = GRUP_BADGE[tx.grup] ?? GRUP_BADGE.operasional;
          return (
            <li key={tx.id} className="flex items-center gap-3 px-5 py-3">
              <span
                className={`material-symbols-outlined text-[20px] ${
                  tx.tipe === 'masuk' ? 'text-primary' : 'text-error'
                }`}
                aria-hidden="true"
              >
                {tx.tipe === 'masuk' ? 'arrow_downward' : 'arrow_upward'}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-body-md font-semibold text-on-surface">
                    {meta?.nama ?? tx.kategori}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-label-sm ${badge.class}`}>
                    {badge.label}
                  </span>
                </div>
                {(tx.keterangan || tx.nama) && (
                  <p className="mt-0.5 truncate text-label-sm text-on-surface-variant">
                    {[tx.nama && `Penerima: ${tx.nama}`, tx.keterangan]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <span
                className={`font-mono text-mono-md tabular-nums ${
                  tx.tipe === 'masuk' ? 'text-primary' : 'text-error'
                }`}
              >
                {tx.tipe === 'keluar' ? '−' : '+'}
                {formatRupiah(toCents(tx.nominal) ?? 0)}
              </span>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Hapus transaksi ini?')) onHapus(tx.id);
                }}
                className="rounded-md p-1.5 text-on-surface-variant transition-colors duration-100 hover:bg-error-container/50 hover:text-error"
                aria-label="Hapus transaksi"
                title="Hapus transaksi"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  delete_outline
                </span>
              </button>
            </li>
          );
        })}
        {urut.length === 0 && (
          <li className="px-5 py-10 text-center text-body-md text-on-surface-variant">
            Belum ada transaksi. Mulai catat dari formulir di sebelah kiri.
          </li>
        )}
      </ul>
    </section>
  );
}
