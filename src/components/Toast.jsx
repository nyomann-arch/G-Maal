import { Toaster, toast } from 'react-hot-toast';

// Toast configuration untuk G-Maal
const toastOptions = {
  duration: 3000,
  style: {
    background: '#1F2B24', // ghifari-card
    color: '#F7F4EC', // ghifari-ivory
    border: '1px solid #E8E2D2',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'Instrument Sans, sans-serif',
  },
  success: {
    icon: '✅',
    style: {
      border: '1px solid #16a34a',
    },
  },
  error: {
    icon: '❌',
    style: {
      border: '1px solid #dc2626',
    },
  },
  loading: {
    icon: '⏳',
  },
};

// Toast container component
export function ToastContainer() {
  return <Toaster {...toastOptions} position="top-right" />;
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
