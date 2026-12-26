import { z } from 'zod';
import { parseRupiahInput, tanggalValid } from './financeEngine';

// Schema validation untuk transaksi
export const transaksiSchema = z.object({
  tipe: z.enum(['masuk', 'keluar']),
  kategori: z.string().min(1, 'Kategori wajib dipilih'),
  tanggal: z.string().refine(tanggalValid, 'Tanggal transaksi tidak valid'),
  nominal: z.string()
    .min(1, 'Nominal wajib diisi')
    .refine(
      (val) => {
        const cents = parseRupiahInput(val);
        return cents !== null && cents > 0;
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
