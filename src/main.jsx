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
    toast('Versi baru tersedia', {
      duration: Infinity,
      icon: (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ghifari-green text-white">
          <span className="material-symbols-outlined text-[16px]">system_update</span>
        </div>
      ),
      action: {
        label: 'Muat Ulang',
        onClick: () => updateSW?.(true),
      },
    })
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
