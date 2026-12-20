import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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
    if (login(passcode)) {
      const tujuan = location.state?.from?.pathname || '/admin/pencatatan';
      navigate(tujuan, { replace: true });
    } else {
      setSalah(true);
      setPasscode('');
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-ghifari-green text-on-ghifari-green">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              lock
            </span>
          </span>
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
              className={`rounded-md border bg-surface px-3 py-2.5 text-body-lg text-on-surface outline-none transition-colors duration-100 focus:border-ghifari-green ${
                salah ? 'border-error' : 'border-outline-variant'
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
            className="mt-2 rounded-md bg-ghifari-green px-4 py-2.5 text-label-lg text-on-ghifari-green transition-colors duration-100 hover:bg-primary"
          >
            Masuk
          </button>
        </form>

        <p className="mt-6 text-center">
          <a href="/" className="text-label-lg text-on-surface-variant underline-offset-4 hover:underline">
            ← Kembali ke halaman publik
          </a>
        </p>
      </div>
    </div>
  );
}
