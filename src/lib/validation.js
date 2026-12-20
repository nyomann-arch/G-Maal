import { z } from 'zod';

// Schema validation untuk transaksi
export const transaksiSchema = z.object({
  tipe: z.enum(['masuk', 'keluar']),
  kategori: z.string().min(1, 'Kategori wajib dipilih'),
  nominal: z.string()
    .min(1, 'Nominal wajib diisi')
    .refine(
      (val) => {
        const angka = val.replace(/[.,]/g, '');
        const num = parseInt(angka, 10);
        return !isNaN(num) && num > 0;
      },
      { message: 'Nominal harus berupa angka positif' }
    ),
  keterangan: z.string().optional(),
  nama: z.string().optional(),
});

// Schema untuk pasword admin
export const passcodeSchema = z.object({
  passcode: z.string()
    .min(1, 'Passcode wajib diisi')
    .min(6, 'Passcode minimal 6 karakter'),
});

// Schema untuk search/filter
export const searchSchema = z.object({
  query: z.string().optional(),
  tipe: z.enum(['all', 'masuk', 'keluar']).optional(),
  kategori: z.string().optional(),
  tanggalDari: z.string().optional(),
  tanggalSampai: z.string().optional(),
});

// Helper function untuk parse nominal dengan zod
export function parseNominalWithZod(val) {
  const result = z.string()
    .transform((v) => {
      // Remove non-numeric characters except digits
      const cleaned = v.replace(/[^0-9]/g, '');
      const num = parseInt(cleaned, 10);
      return isNaN(num) ? 0 : num;
    })
    .parse(val);
  return result;
}
