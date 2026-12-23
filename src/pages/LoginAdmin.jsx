import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { showToast } from '../components/Toast';
import { passcodeSchema } from '../lib/validation';
import { passcodeAdmin } from '../lib/passcode';
import { pesanErrorSupabase } from '../lib/supabase';

export default function LoginAdmin() {
  const { isAdmin, login, modeAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [passcode, setPasscode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [salah, setSalah] = useState(false);
  const [pesanSalah, setPesanSalah] = useState('');
  const [memuat, setMemuat] = useState(false);
  // Mode passcode: tanpa VITE_ADMIN_PASSCODE login mustahil — beri tahu
  // admin daripada membiarkan "Passcode salah" yang menyesatkan.
  const passcodeTerKonfigurasi = passcodeAdmin() !== null;

  if (isAdmin) {
    return <Navigate to="/admin/pencatatan" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (memuat) return;

    if (modeAuth) {
      const em = email.trim();
      if (!em || !em.includes('@') || !password) {
        showToast.error('Isi email dan password dengan benar');
        return;
      }
      setMemuat(true);
      setSalah(false);
      try {
        const hasil = await login(em, password);
        if (hasil.ok) {
          const tujuan = location.state?.from?.pathname || '/admin/pencatatan';
          navigate(tujuan, { replace: true });
          showToast.loginBerhasil();
        } else {
          setSalah(true);
          setPesanSalah(pesanErrorSupabase(hasil.error));
          setPassword('');
        }
      } finally {
        setMemuat(false);
      }
      return;
    }

    const validationResult = passcodeSchema.safeParse({ passcode });
    if (!validationResult.success) {
      const firstError = validationResult.error.issues[0];
      showToast.error(firstError.message);
      return;
    }

    const hasil = await login(passcode);
    if (hasil.ok) {
      const tujuan = location.state?.from?.pathname || '/admin/pencatatan';
      navigate(tujuan, { replace: true });
      showToast.loginBerhasil();
    } else {
      setSalah(true);
      setPesanSalah('Passcode salah. Coba lagi.');
      setPasscode('');
      showToast.loginGagal('Passcode salah');
    }
  }

  const inputClass = (error) =>
    `w-full rounded-md border bg-surface-container-lowest px-4 py-2.5 font-body text-body-md text-on-surface outline-none transition-colors duration-100 focus:border-ghifari-green focus:ring-1 focus:ring-ghifari-green ${
      error ? 'border-error focus:border-error focus:ring-error' : 'border-outline-variant'
    }`;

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

          {!modeAuth && !passcodeTerKonfigurasi && (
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
            {modeAuth ? (
              <>
                <label
                  className="animate-fade-up flex flex-col gap-1.5"
                  style={{ animationDelay: '100ms' }}
                >
                  <span className="font-label text-label-lg text-on-surface">Email</span>
                  <div className="relative flex items-center">
                    <span aria-hidden="true" className="absolute left-4 text-on-surface-variant">
                      <span className="material-symbols-outlined text-[20px]">mail</span>
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setSalah(false);
                      }}
                      autoFocus
                      autoComplete="username"
                      className={`pl-11 ${inputClass(salah)}`}
                      placeholder="bendahara@contoh.id"
                    />
                  </div>
                </label>
                <label
                  className="animate-fade-up flex flex-col gap-1.5"
                  style={{ animationDelay: '140ms' }}
                >
                  <span className="font-label text-label-lg text-on-surface">Password</span>
                  <div className="relative flex items-center">
                    <span aria-hidden="true" className="absolute left-4 text-on-surface-variant">
                      <span className="material-symbols-outlined text-[20px]">lock</span>
                    </span>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setSalah(false);
                      }}
                      autoComplete="current-password"
                      className={`pl-11 ${inputClass(salah)}`}
                      placeholder="••••••••"
                    />
                  </div>
                </label>
              </>
            ) : (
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
                    className={`pl-11 font-mono tabular-nums ${inputClass(salah)}`}
                    placeholder="••••••••"
                  />
                </div>
              </label>
            )}

            {salah && (
              <p
                className="animate-fade-in flex items-center gap-1.5 text-label-lg text-error"
                role="alert"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  error
                </span>
                {pesanSalah || 'Login gagal. Coba lagi.'}
              </p>
            )}

            <button
              type="submit"
              disabled={memuat || (!modeAuth && !passcodeTerKonfigurasi)}
              className="animate-fade-up mt-1 inline-flex w-full items-center justify-center gap-2 rounded-md bg-ghifari-green px-6 py-2.5 font-label text-label-lg text-on-ghifari-green transition duration-150 hover:bg-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ animationDelay: '180ms' }}
            >
              {memuat && (
                <span
                  className="material-symbols-outlined animate-spin text-[18px]"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
              )}
              {memuat ? 'Memeriksa…' : 'Masuk'}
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
