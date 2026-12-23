import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useSinkron } from '../context/useData';
import { showToast } from '../lib/toast';

const navItems = [
  { to: '/admin/pencatatan', label: 'Pencatatan Harian', shortLabel: 'Pencatatan', icon: 'edit_calendar' },
  { to: '/admin/laporan', label: 'Laporan & Rekonsiliasi', shortLabel: 'Laporan', icon: 'assessment' },
];

function statusSinkronMeta(sinkron) {
  switch (sinkron.status) {
    case 'syncing':
      return {
        icon: 'progress_activity',
        label: 'Menyinkronkan…',
        title: 'Menyinkronkan ke server…',
        spin: true,
      };
    case 'synced':
      return {
        icon: 'cloud_done',
        label: 'Tersinkron',
        title: `Tersinkron ${
          sinkron.lastSyncAt
            ? new Date(sinkron.lastSyncAt).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : ''
        }`.trim(),
        spin: false,
      };
    case 'offline':
      return {
        icon: 'cloud_off',
        label: 'Offline',
        title: 'Offline — perubahan tersimpan lokal, akan tersinkron saat online',
        spin: false,
      };
    default:
      return {
        icon: 'cloud_off',
        label: 'Gagal sinkron',
        title: 'Sinkronisasi gagal — klik untuk coba lagi',
        spin: false,
      };
  }
}

// AdminLayout — kerangka navigasi top navbar responsif untuk area admin.
export default function AdminLayout() {
  const { logout } = useAuth();
  const { sinkron, retrySinkron } = useSinkron();
  const location = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    showToast.logoutBerhasil();
    // Sedikit delay agar React router unggul render state auth yang baru
    // sebelum navigasi — mencegah mendarat di /login karena sesi belum
    // terupdate di saat render.
    setTimeout(() => navigate('/', { replace: true }), 50);
  }

  const syncMeta = sinkron.status !== 'idle' ? statusSinkronMeta(sinkron) : null;

  return (
    <div className="min-h-svh bg-surface flex flex-col">
      <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex h-16 max-w-admin items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <img
              src="/logo-g-sidebar.png"
              alt="Logo Al-Ghifari"
              className="h-9 w-9 shrink-0 object-contain sm:hidden"
              loading="eager"
            />
            <img
              src="/logo-g-maal-utama.svg"
              alt="Logo Al-Ghifari"
              className="hidden h-10 w-auto shrink-0 object-contain sm:block"
              loading="eager"
            />
            <span className="inline-flex shrink-0 items-center rounded-full bg-surface-container px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
              Area Admin
            </span>
          </div>

          {/* Desktop & tablet nav */}
          <nav className="hidden md:flex md:items-center md:gap-1" aria-label="Navigasi admin">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-label-lg transition duration-150 active:scale-95 ${
                    isActive
                      ? 'bg-primary-soft text-on-primary-soft'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`
                }
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Status sync & keluar */}
          <div className="flex shrink-0 items-center gap-2">
            {syncMeta && (
              <button
                type="button"
                onClick={sinkron.status === 'error' ? retrySinkron : undefined}
                title={syncMeta.title}
                aria-label={syncMeta.title}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-label-sm transition duration-150 active:scale-[0.98] sm:px-3 ${
                  sinkron.status === 'error'
                    ? 'cursor-pointer bg-error-container text-on-error-container hover:opacity-80'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                <span
                  key={`icon-${sinkron.status}`}
                  className={`material-symbols-outlined text-[16px] ${
                    syncMeta.spin ? 'animate-spin' : 'animate-pop'
                  }`}
                  aria-hidden="true"
                >
                  {syncMeta.icon}
                </span>
                <span
                  key={`label-${sinkron.status}`}
                  className="hidden animate-fade-in sm:inline"
                >
                  {syncMeta.label}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-outline-variant px-2.5 py-1.5 text-label-lg text-on-surface-variant transition duration-150 hover:bg-surface-container hover:text-on-surface active:scale-95 sm:px-3.5"
              title="Keluar"
              aria-label="Keluar"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        {/* Mobile quick-switch tabs (< md) */}
        <nav
          className="grid grid-cols-2 gap-1.5 border-t border-outline-variant/70 px-4 py-2 md:hidden"
          aria-label="Navigasi admin seluler"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-label-md transition duration-150 active:scale-95 ${
                  isActive
                    ? 'bg-primary-soft text-on-primary-soft'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`
              }
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {item.icon}
              </span>
              <span className="truncate">{item.shortLabel}</span>
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div key={location.pathname} className="animate-fade-up mx-auto max-w-admin">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
