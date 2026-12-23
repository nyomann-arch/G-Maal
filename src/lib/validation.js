import { z } from 'zod';

// Schema validation untuk transaksi
export const transaksiSchema = z.object({
  tipe: z.enum(['masuk', 'keluar']),
  kategori: z.string().min(1, 'Kategori wajib dipilih'),
  nominal: z.string()
    .min(1, 'Nominal wajib diisi')
    .refine(
      (val) => {
        const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
        return !isNaN(num) && num > 0;
      },
      { message: 'Nominal harus berupa angka positif' }
    ),
  keterangan: z.string().optional(),
  nama: z.string().optional(),
});

// Schema untuk pasword admin — hanya pastikan tidak kosong; kebenaran nilai
// diverifikasi terhadap VITE_ADMIN_PASSCODE (passcode bisa lebih pendek dari 6).
export const passcodeSchema = z.object({
  passcode: z.string().min(1, 'Passcode wajib diisi'),
});
