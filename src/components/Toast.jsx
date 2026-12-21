import { Toaster, toast } from 'react-hot-toast';

// Toast configuration untuk G-Maal — sesuai design system
const toastOptions = {
  duration: 3000,
  style: {
    background: '#FFFFFF',
    color: '#181D18',
    border: '1px solid #BFC9BD',
    borderRadius: '12px',
    fontSize: '14px',
    fontFamily: 'Instrument Sans, sans-serif',
    padding: '12px 16px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
  },
  success: {
    style: {
      border: '1px solid #126B37',
    },
  },
  error: {
    style: {
      border: '1px solid #BA1A1A',
    },
  },
  loading: {
    icon: '⏳',
  },
};

// Toast container component
export function ToastContainer() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: toastOptions.duration,
        style: toastOptions.style,
        className: 'toast-custom',
        success: {
          ...toastOptions.success,
          icon: (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ghifari-green text-white">
              <span className="material-symbols-outlined text-[16px]">check</span>
            </div>
          ),
        },
        error: {
          ...toastOptions.error,
          icon: (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-white">
              <span className="material-symbols-outlined text-[16px]">close</span>
            </div>
          ),
        },
        loading: toastOptions.loading,
      }}
    />
  );
}

// Predefined toast functions untuk konsistensi
export const showToast = {
  success: (message) => toast.success(message),
  error: (message) => toast.error(message),
  loading: (message) => toast.loading(message),
  dismiss: () => toast.dismiss(),

  // Custom toast messages untuk G-Maal
  transaksiDitambahkan: () => showToast.success('Transaksi berhasil ditambahkan!'),
  transaksiDihapus: () => showToast.success('Transaksi berhasil dihapus!'),
  pasteMassalBerhasil: (count) =>
    showToast.success(`${count} transaksi berhasil ditambahkan!`),
  pasteMassalGagal: (error) =>
    showToast.error(`Gagal paste massal: ${error}`),
  linkDisalin: () => showToast.success('Link publik berhasil disalin!'),
  linkDisalinGagal: () => showToast.error('Gagal menyalin link publik'),
  loginBerhasil: () => showToast.success('Login berhasil!'),
  loginGagal: (error) => showToast.error(`Login gagal: ${error}`),
  logoutBerhasil: () => showToast.success('Logout berhasil!'),
  dataDisimpan: () => showToast.success('Data berhasil disimpan!'),
  dataGagalDisimpan: () => showToast.error('Gagal menyimpan data'),
};

export default showToast;
