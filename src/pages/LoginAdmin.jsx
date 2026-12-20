import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { showToast } from '../components/Toast';
import { passcodeSchema } from '../lib/validation';

export default function LoginAdmin() {
  const { isAdmin, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [passcode, setPasscode] = useState('');
  const [salah, setSalah] = useState(false);

  if (isAdmin) {
    return <Navigate to="/admin/pencatatan" replace />;
  }

  function handleSubmit(e) {
    e.preventDefault();

    // Validate dengan zod schema
    const validationResult = passcodeSchema.safeParse({ passcode });
    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0];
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
    <div className="flex min-h-svh items-center justify-center bg-surface px-4">
      <div className="animate-pop w-full max-w-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-8">
        <div className="mb-6 flex items-center gap-3">
          <picture>
            <source srcSet="/g-maal-icon.webp" type="image/webp" />
            <img src="/g-maal-icon.png" alt="G-Maal Icon" className="h-11 w-11 rounded-xl" loading="eager" />
          </picture>
          <div>
            <h1 className="font-display text-headline-md">Masuk Admin</h1>
            <p className="text-body-md text-on-surface-variant">
              Area khusus bendahara G-Maal
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-lg text-on-surface">Passcode Admin</span>
            <input
              type="password"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setSalah(false);
              }}
              autoFocus
              autoComplete="current-password"
              className={`rounded-md border bg-surface px-3 py-2.5 text-body-lg text-on-surface outline-none transition-colors duration-100 focus:border-ghifari-green focus:ring-2 focus:ring-ghifari-green/20 ${
                salah ? 'border-error focus:ring-error/20' : 'border-outline-variant'
              }`}
              placeholder="Masukkan passcode"
            />
          </label>

          {salah && (
            <p className="flex items-center gap-1.5 text-label-lg text-error" role="alert">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                error
              </span>
              Passcode salah. Coba lagi.
            </p>
          )}

          <button
            type="submit"
            className="mt-2 rounded-md bg-ghifari-green px-4 py-2.5 text-label-lg text-on-ghifari-green transition duration-150 hover:bg-primary active:scale-[0.98]"
          >
            Masuk
          </button>
        </form>

        <p className="mt-6 text-center">
          <a href="#/" className="text-label-lg text-on-surface-variant underline-offset-4 hover:underline">
            ← Kembali ke halaman publik
          </a>
        </p>
      </div>
    </div>
  );
}
