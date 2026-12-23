import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { toast } from 'react-hot-toast'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

// Registrasi service worker PWA. Saat versi baru terdeteksi, tampilkan toast
// dengan tombol reload — user tidak dipaksa reload di tengah input form.
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    toast(
      (t) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ghifari-green text-white">
            <span className="material-symbols-outlined text-[16px]">system_update</span>
          </div>
          <span className="text-sm font-medium text-[#181D18]">Versi baru tersedia</span>
          <button
            type="button"
            onClick={() => {
              toast.dismiss(t.id)
              updateSW?.(true)
            }}
            className="ml-1 shrink-0 rounded-lg bg-ghifari-green px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
          >
            Muat Ulang
          </button>
          <button
            type="button"
            aria-label="Tutup"
            onClick={() => toast.dismiss(t.id)}
            className="shrink-0 text-xs text-neutral-500 hover:text-neutral-800"
          >
            ✕
          </button>
        </div>
      ),
      {
        id: 'pwa-update',
        duration: Infinity,
      },
    )
  },
  onOfflineReady() {
    toast.success('Aplikasi siap digunakan offline!')
  },
  onRegisterError(error) {
    console.error('Gagal mendaftarkan service worker:', error)
  },
})

// StrictMode hanya aktif di development (double-render check); no-op di production build.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
