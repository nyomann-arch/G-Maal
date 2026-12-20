import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/admin/pencatatan', label: 'Pencatatan Harian' },
  { to: '/admin/laporan', label: 'Laporan & Rekonsiliasi' },
  { to: '/admin/kesimpulan', label: 'Kesimpulan' },
];

// AdminLayout — kerangka navigasi area admin (docs/03-design-systems.md).
export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="min-h-svh bg-surface">
      <header className="border-b border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex max-w-admin flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ghifari-green text-on-ghifari-green">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                account_balance_wallet
              </span>
            </span>
            <div>
              <p className="font-display text-title-md leading-tight">G-Maal</p>
              <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
                Area Admin
              </p>
            </div>
          </div>

          <nav className="flex flex-1 flex-wrap items-center gap-1" aria-label="Navigasi admin">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-label-lg transition-colors duration-100 ${
                    isActive
                      ? 'bg-primary-soft text-on-primary-soft'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-md border border-outline-variant px-3 py-2 text-label-lg text-on-surface-variant transition-colors duration-100 hover:bg-surface-container hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-admin px-4 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  );
}
