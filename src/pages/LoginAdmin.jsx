import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { showToast } from '../components/Toast';
import { passcodeSchema } from '../lib/validation';
import { passcodeAdmin } from '../lib/passcode';

export default function LoginAdmin() {
  const { isAdmin, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [passcode, setPasscode] = useState('');
  const [salah, setSalah] = useState(false);
  // Fase 3: tanpa VITE_ADMIN_PASSCODE login mustahil — beri tahu admin
  // daripada membiarkan "Passcode salah" yang menyesatkan.
  const passcodeTerKonfigurasi = passcodeAdmin() !== null;

  if (isAdmin) {
    return <Navigate to="/admin/pencatatan" replace />;
  }

  function handleSubmit(e) {
    e.preventDefault();

    const validationResult = passcodeSchema.safeParse({ passcode });
    if (!validationResult.success) {
      const firstError = validationResult.error.issues[0];
      showToast.error(firstError.message);
      return;
    }

    if (login(passcode)) {
      const tujuan = location.state?.from?.pathname || '/admin/pencatatan';
      navigate(tujuan, { replace: true });
      showToast.loginBerhasil();
    } else {
      setSalah(true);
      setPasscode('');
      showToast.loginGagal('Passcode salah');
    }
  }

  return (
    <div className="flex min-h-svh flex-col bg-surface lg:flex-row">
      {/* Panel editorial — selaras dengan hero halaman Kesimpulan publik */}
      <section className="flex flex-col justify-center gap-6 bg-publik-dark px-6 py-10 text-white lg:w-5/12 lg:px-14">
        <div className="animate-fade-up flex items-center gap-3" style={{ animationDelay: '0ms' }}>
          <picture>
            <source srcSet="/g-maal-icon.webp" type="image/webp" />
            <img src="/g-maal-icon.png" alt="G-Maal Icon" className="h-11 w-11 rounded-xl" loading="eager" />
          </picture>
          <p className="font-display text-title-md font-semibold text-white">G-Maal</p>
        </div>

        <h1
          className="animate-fade-up font-display text-display-md-mobile text-balance text-white lg:text-display-md"
          style={{ animationDelay: '80ms' }}
        >
          Laporan keuangan Masjid Ghifari.
        </h1>
      </section>

      {/* Panel form */}
      <section className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <div className="animate-fade-up flex flex-col gap-1" style={{ animationDelay: '60ms' }}>
            <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-variant">
              Area Admin
            </span>
            <h2 className="font-display text-headline-lg text-on-surface">Masuk</h2>
          </div>

          {!passcodeTerKonfigurasi && (
            <p
              className="animate-fade-in flex items-center gap-1.5 rounded-md border border-warning/40 bg-warning-container px-3 py-2 text-label-lg text-on-warning-container"
              role="alert"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                warning
              </span>
              Passcode admin belum dikonfigurasi. Isi VITE_ADMIN_PASSCODE di
              environment build.
            </p>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <label
              className="animate-fade-up flex flex-col gap-1.5"
              style={{ animationDelay: '120ms' }}
            >
              <span className="font-label text-label-lg text-on-surface">Passcode</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-4 text-on-surface-variant">
                  <span className="material-symbols-outlined text-[20px]">lock</span>
                </span>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    setSalah(false);
                  }}
                  autoFocus
                  autoComplete="current-password"
                  className={`w-full rounded-md border bg-surface-container-lowest py-2.5 pl-11 pr-4 font-mono text-mono-md tabular-nums text-on-surface outline-none transition-colors duration-100 focus:border-ghifari-green focus:ring-1 focus:ring-ghifari-green ${
                    salah ? 'border-error focus:border-error focus:ring-error' : 'border-outline-variant'
                  }`}
                  placeholder="••••••••"
                />
              </div>
            </label>

            {salah && (
              <p
                className="animate-fade-in flex items-center gap-1.5 text-label-lg text-error"
                role="alert"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  error
                </span>
                Passcode salah. Coba lagi.
              </p>
            )}

            <button
              type="submit"
              disabled={!passcodeTerKonfigurasi}
              className="animate-fade-up mt-1 inline-flex w-full items-center justify-center gap-2 rounded-md bg-ghifari-green px-6 py-2.5 font-label text-label-lg text-on-ghifari-green transition duration-150 hover:bg-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ animationDelay: '180ms' }}
            >
              Masuk
            </button>
          </form>

          <p className="animate-fade-up" style={{ animationDelay: '240ms' }}>
            <Link
              to="/"
              className="inline-flex items-center gap-1 font-label text-label-lg text-on-surface-variant transition-colors duration-150 hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
              Halaman publik
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
