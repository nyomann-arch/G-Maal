import { Toaster } from 'react-hot-toast';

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
      border: '1px solid #0F0F0F',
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
