import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useSinkron } from '../context/useData';
import { showToast } from '../lib/toast';

const navItems = [
  { to: '/admin/pencatatan', label: 'Pencatatan Harian', icon: 'edit_calendar' },
  { to: '/admin/laporan', label: 'Laporan & Rekonsiliasi', icon: 'assessment' },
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
        label: 'Offline — lokal',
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

// AdminLayout — sidebar di desktop/laptop (md+), top navbar + hamburger menu di mobile (< md).
export default function AdminLayout() {
  const { logout } = useAuth();
  const { sinkron, retrySinkron } = useSinkron();
  const location = useLocation();
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleLogout() {
    setMobileMenuOpen(false);
    logout();
    showToast.logoutBerhasil();
    // Sedikit delay agar React router unggul render state auth yang baru
    // sebelum navigasi — mencegah mendarat di /login karena sesi belum
    // terupdate di saat render.
    setTimeout(() => navigate('/', { replace: true }), 50);
  }

  const syncMeta = sinkron.status !== 'idle' ? statusSinkronMeta(sinkron) : null;

  return (
    <div className="min-h-svh bg-surface flex flex-col md:flex-row">
      {/* Mobile Top Navbar (< md) */}
      <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur-sm print:hidden md:hidden">
        <div className="flex h-16 items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo-g-sidebar.png"
              alt="Logo Al-Ghifari"
              className="h-9 w-9 shrink-0 object-contain"
              loading="eager"
            />
            <span className="inline-flex items-center rounded-full bg-surface-container px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
              Area Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            {syncMeta && (
              <button
                type="button"
                onClick={sinkron.status === 'error' ? retrySinkron : undefined}
                title={syncMeta.title}
                aria-label={syncMeta.title}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-label-sm transition duration-150 active:scale-[0.98] ${
                  sinkron.status === 'error'
                    ? 'cursor-pointer bg-error-container text-on-error-container hover:opacity-80'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                <span
                  key={`m-icon-${sinkron.status}`}
                  className={`material-symbols-outlined text-[16px] ${
                    syncMeta.spin ? 'animate-spin' : 'animate-pop'
                  }`}
                  aria-hidden="true"
                >
                  {syncMeta.icon}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline-variant text-on-surface-variant transition duration-150 hover:bg-surface-container hover:text-on-surface active:scale-95"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Hamburger dropdown menu (< md) */}
        {mobileMenuOpen && (
          <nav
            className="animate-fade-in border-t border-outline-variant bg-surface-container-lowest px-4 py-3 space-y-1"
            aria-label="Navigasi admin seluler"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2.5 text-label-lg transition duration-150 ${
                    isActive
                      ? 'bg-primary-soft text-on-primary-soft'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`
                }
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}

            <div className="pt-2 mt-2 border-t border-outline-variant">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-label-lg text-on-surface-variant transition duration-150 hover:bg-surface-container hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  logout
                </span>
                <span>Keluar</span>
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Desktop/Laptop Sidebar (md+) */}
      <aside
        className={`hidden md:flex ${
          isCollapsed ? 'w-20' : 'w-64'
        } sticky top-0 h-screen shrink-0 flex-col border-r border-outline-variant bg-surface-container-lowest transition-all duration-300 print:hidden`}
      >
        <div
          className={`flex items-center ${
            isCollapsed ? 'justify-center px-2' : 'gap-3 px-6'
          } border-b border-outline-variant py-8`}
        >
          {isCollapsed ? (
            <img
              src="/logo-g-sidebar.png"
              alt="Logo Al-Ghifari"
              className="h-12 w-12 shrink-0 object-contain"
              loading="eager"
            />
          ) : (
            <>
              <img
                src="/logo-g-maal-utama.svg"
                alt="Logo Al-Ghifari"
                className="h-14 w-auto shrink-0 object-contain"
                loading="eager"
              />
              <div className="text-label-md font-semibold uppercase tracking-widest text-on-surface-variant">
                Area Admin
              </div>
            </>
          )}
        </div>

        {/* Indikator sinkronisasi cloud (key unik agar tidak duplikasi DOM) */}
        {syncMeta && (
          <div className={`${isCollapsed ? 'px-2' : 'px-3'} pt-3`}>
            <button
              type="button"
              onClick={sinkron.status === 'error' ? retrySinkron : undefined}
              title={syncMeta.title}
              aria-label={syncMeta.title}
              className={`animate-fade-in flex w-full items-center ${
                isCollapsed ? 'justify-center px-2' : 'gap-2 px-3'
              } rounded-md py-2 text-label-sm transition duration-150 active:scale-[0.98] ${
                sinkron.status === 'error'
                  ? 'cursor-pointer bg-error-container text-on-error-container hover:opacity-80'
                  : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              <span
                key={`d-icon-${sinkron.status}`}
                className={`material-symbols-outlined text-[16px] ${
                  syncMeta.spin ? 'animate-spin' : 'animate-pop'
                }`}
                aria-hidden="true"
              >
                {syncMeta.icon}
              </span>
              {!isCollapsed && (
                <span key={`d-label-${sinkron.status}`} className="animate-fade-in truncate">
                  {syncMeta.label}
                </span>
              )}
            </button>
          </div>
        )}

        <nav className={`flex-1 ${isCollapsed ? 'px-2' : 'px-3'} py-4`} aria-label="Navigasi admin">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  title={item.label}
                  className={({ isActive }) =>
                    `flex items-center ${
                      isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                    } rounded-md py-3 text-label-lg transition duration-150 active:scale-95 ${
                      isActive
                        ? 'bg-primary-soft text-on-primary-soft'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`
                  }
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  {!isCollapsed && <span>{item.label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={`${isCollapsed ? 'px-2' : 'px-3'} space-y-2 border-t border-outline-variant py-4`}>
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-outline-variant px-3 py-3 text-on-surface-variant transition duration-150 hover:bg-surface-container hover:text-on-surface active:scale-95"
            title={isCollapsed ? 'Perluas' : 'Ciutkan'}
          >
            <span
              className={`material-symbols-outlined text-[20px] transition-transform duration-300 ${
                isCollapsed ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            >
              {isCollapsed ? 'menu_open' : 'menu'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-outline-variant px-3 py-3 text-label-lg text-on-surface-variant transition duration-150 hover:bg-surface-container hover:text-on-surface active:scale-95"
            title="Keluar"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            {!isCollapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div key={location.pathname} className="animate-fade-up mx-auto max-w-admin">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
