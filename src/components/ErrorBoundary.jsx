import { ErrorBoundary as ReactErrorBoundary } from 'react-error-boundary';
import { useEffect } from 'react';

// ErrorBoundary — menangani runtime errors yang bisa crash app
function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-publik-dark p-4">
      <div className="animate-pop max-w-md rounded-lg border border-white/10 bg-surface-container-lowest p-6 text-center shadow-lg">
        <div className="mb-4 flex justify-center">
          <span className="material-symbols-outlined text-[56px] text-error" aria-hidden="true">
            error
          </span>
        </div>
        <h2 className="mb-2 font-display text-headline-md text-on-surface">Terjadi Kesalahan</h2>
        <p className="mb-4 font-body text-body-md text-on-surface-variant">
          Maaf, terjadi kesalahan yang tidak terduga. Silakan coba muat ulang halaman.
        </p>
        {import.meta.env.DEV && (
          <details className="mb-4 text-left">
            <summary className="cursor-pointer font-label text-label-sm text-on-surface-variant">
              Detail Error (Development Only)
            </summary>
            <pre className="mt-2 overflow-auto rounded border border-outline-variant bg-surface-container-low p-2 font-mono text-mono-sm text-on-surface-variant">
              {error.message}
            </pre>
          </details>
        )}
        <button
          onClick={resetErrorBoundary}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-ghifari-green px-6 py-2.5 font-label text-label-lg text-on-ghifari-green transition duration-150 hover:bg-primary active:scale-[0.98]"
        >
          Coba Lagi
        </button>
      </div>
    </div>
  );
}

export default function ErrorBoundary({ children }) {
  useEffect(() => {
    // Log error ke console untuk debugging
    const handleError = (event) => {
      console.error('Global error:', event.error);
    };

    const handleUnhandledRejection = (event) => {
      console.error('Unhandled promise rejection:', event.reason);
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return (
    <ReactErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={(error, info) => {
        console.error('ErrorBoundary caught error:', error, info);
      }}
    >
      {children}
    </ReactErrorBoundary>
  );
}
