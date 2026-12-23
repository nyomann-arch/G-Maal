import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useSinkron } from '../context/useData';
import { showToast } from '../lib/toast';

const navItems = [
  { to: '/admin/pencatatan', label: 'Pencatatan Harian', icon: 'edit_calendar' },
  { to: '/admin/laporan', label: 'Laporan & Rekonsiliasi', icon: 'assessment' },
];

// AdminLayout — kerangka navigasi area admin (docs/03-design-systems.md).
export default function AdminLayout() {
  const { logout } = useAuth();
  const { sinkron, retrySinkron } = useSinkron();
  const location = useLocation();
  const navigate = useNavigate();
  // Di layar kecil sidebar mulai dalam keadaan collapsed (80px) agar area
  // konten utama tidak terjepit; pengguna tetap bisa expand manual.
  const [isCollapsed, setIsCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024,
  );

  function handleLogout() {
    logout();
    showToast.logoutBerhasil();
    // Sedikit delay agar React router unggul render state auth yang baru
    // sebelum navigasi — mencegah mendarat di /login karena sesi belum
    // terupdate di saat render.
    setTimeout(() => navigate('/', { replace: true }), 50);
  }

  return (
    <div className="min-h-svh bg-surface flex">
      <aside className={`${isCollapsed ? 'w-20' : 'w-64'} border-r border-outline-variant bg-surface-container-lowest print:hidden flex flex-col transition-all duration-300 sticky top-0 h-screen`}>
        <div className={`flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-6'} py-8 border-b border-outline-variant`}>
          {isCollapsed ? (
            <img
              src="/logo-g-sidebar.png"
              alt="Logo Al-Ghifari"
              className="h-12 w-12 object-contain flex-shrink-0"
              loading="eager"
            />
          ) : (
            <>
              <img
                src="/logo-g-maal-utama.svg"
                alt="Logo Al-Ghifari"
                className="h-14 w-auto object-contain flex-shrink-0"
                loading="eager"
              />
              <div className="text-label-md font-semibold uppercase tracking-widest text-on-surface-variant">
                Area Admin
              </div>
            </>
          )}
        </div>

        {/* Indikator sinkronisasi cloud (Fase 4) — blok tersendiri di bawah
            header, terpisah dari nav & tombol Ciutkan/Keluar. */}
        {sinkron.status !== 'idle' && (
          <div className={`${isCollapsed ? 'px-2' : 'px-3'} pt-3`}>
            <button
              type="button"
              onClick={sinkron.status === 'error' ? retrySinkron : undefined}
              title={
                sinkron.status === 'syncing'
                  ? 'Menyinkronkan ke server…'
                  : sinkron.status === 'synced'
                    ? `Tersinkron ${sinkron.lastSyncAt ? new Date(sinkron.lastSyncAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''}`
                    : sinkron.status === 'offline'
                      ? 'Offline — perubahan tersimpan lokal, akan tersinkron saat online'
                      : 'Sinkronisasi gagal — klik untuk coba lagi'
              }
              className={`animate-fade-in flex w-full items-center ${isCollapsed ? 'justify-center px-2' : 'gap-2 px-3'} rounded-md py-2 text-label-sm transition duration-150 active:scale-[0.98] ${
                sinkron.status === 'error'
                  ? 'bg-error-container text-on-error-container hover:opacity-80'
                  : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              <span
                key={sinkron.status}
                className={`material-symbols-outlined text-[16px] ${
                  sinkron.status === 'syncing' ? 'animate-spin' : 'animate-pop'
                }`}
                aria-hidden="true"
              >
                {sinkron.status === 'syncing'
                  ? 'progress_activity'
                  : sinkron.status === 'synced'
                    ? 'cloud_done'
                    : 'cloud_off'}
              </span>
              {!isCollapsed && (
                <span key={sinkron.status} className="animate-fade-in truncate">
                  {sinkron.status === 'syncing'
                    ? 'Menyinkronkan…'
                    : sinkron.status === 'synced'
                      ? 'Tersinkron'
                      : sinkron.status === 'offline'
                        ? 'Offline — lokal'
                        : 'Gagal sinkron'}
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
                    `flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} rounded-md py-3 text-label-lg transition duration-150 active:scale-95 ${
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

        <div className={`${isCollapsed ? 'px-2' : 'px-3'} py-4 border-t border-outline-variant space-y-2`}>
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-outline-variant px-3 py-3 text-on-surface-variant transition duration-150 hover:bg-surface-container hover:text-on-surface active:scale-95"
            title={isCollapsed ? 'Perluas' : 'Ciutkan'}
          >
            <span
              className={`material-symbols-outlined text-[20px] transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`}
              aria-hidden="true"
            >
              {isCollapsed ? 'menu_open' : 'menu'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-outline-variant px-3 py-3 text-label-lg text-on-surface-variant transition duration-150 hover:bg-surface-container hover:text-on-surface active:scale-95"
            title="Keluar"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            {!isCollapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 px-4 py-8 sm:px-8">
        <div key={location.pathname} className="animate-fade-up max-w-admin mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
