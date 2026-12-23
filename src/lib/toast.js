import { toast } from 'react-hot-toast';

// Predefined toast functions untuk konsistensi
export const showToast = {
  success: (message) => toast.success(message),
  error: (message) => toast.error(message),

  // Custom toast messages untuk G-Maal
  transaksiDitambahkan: () => showToast.success('Transaksi berhasil ditambahkan!'),
  transaksiDihapus: () => showToast.success('Transaksi berhasil dihapus!'),
  pasteMassalBerhasil: (count) =>
    showToast.success(`${count} transaksi berhasil ditambahkan!`),
  linkDisalin: () => showToast.success('Link publik berhasil disalin!'),
  linkDisalinGagal: () => showToast.error('Gagal menyalin link publik'),
  loginBerhasil: () => showToast.success('Login berhasil!'),
  loginGagal: (error) => showToast.error(`Login gagal: ${error}`),
  logoutBerhasil: () => showToast.success('Logout berhasil!'),
};

export default showToast;
