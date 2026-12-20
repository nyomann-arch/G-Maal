import { ErrorBoundary as ReactErrorBoundary } from 'react-error-boundary';
import { useEffect } from 'react';

// ErrorBoundary — menangani runtime errors yang bisa crash app
function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ghifari-forest p-4">
      <div className="max-w-md rounded-lg bg-ghifari-card p-6 text-center shadow-lg">
        <div className="mb-4 text-6xl text-ghifari-gold">⚠️</div>
        <h2 className="mb-2 text-2xl font-bold text-white">Terjadi Kesalahan</h2>
        <p className="mb-4 text-gray-300">
          Maaf, terjadi kesalahan yang tidak terduga. Silakan coba muat ulang halaman.
        </p>
        {import.meta.env.DEV && (
          <details className="mb-4 text-left">
            <summary className="cursor-pointer text-sm text-ghifari-gold">
              Detail Error (Development Only)
            </summary>
            <pre className="mt-2 overflow-auto rounded bg-gray-800 p-2 text-xs text-gray-300">
              {error.message}
            </pre>
          </details>
        )}
        <button
          onClick={resetErrorBoundary}
          className="rounded bg-ghifari-gold px-6 py-2 font-bold text-ghifari-forest transition-colors hover:bg-ghifari-gold-hover"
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
