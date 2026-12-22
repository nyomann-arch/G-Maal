import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmText = 'Oke',
  cancelText = 'Batal',
  onConfirm,
  onCancel,
  variant = 'danger', // 'danger' | 'info'
  busy = false, // true → kedua tombol nonaktif saat aksi async berjalan
}) {
  // Handle Escape key
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !busy) onCancel?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel, busy]);

  if (!open) return null;

  const dangerColors = {
    overlay: 'bg-black/70',
    bg: 'bg-surface-container-lowest',
    border: 'border-outline-variant',
    title: 'text-on-surface',
    message: 'text-on-surface-variant',
    confirmBg: 'bg-secondary',
    confirmText: 'text-on-secondary',
    confirmHover: 'hover:bg-error',
    cancelBg: 'bg-surface-container',
    cancelText: 'text-on-surface-variant',
    cancelHover: 'hover:bg-surface-container-high',
  };

  const infoColors = {
    overlay: 'bg-black/70',
    bg: 'bg-surface-container-lowest',
    border: 'border-outline-variant',
    title: 'text-on-surface',
    message: 'text-on-surface-variant',
    confirmBg: 'bg-ghifari-green',
    confirmText: 'text-on-ghifari-green',
    confirmHover: 'hover:bg-primary',
    cancelBg: 'bg-surface-container',
    cancelText: 'text-on-surface-variant',
    cancelHover: 'hover:bg-surface-container-high',
  };

  const colors = variant === 'danger' ? dangerColors : infoColors;

  function handleOverlayClick(e) {
    if (e.target === e.currentTarget && !busy) onCancel?.();
  }

  return createPortal(
    <div
      className={`animate-fade-in flex items-center justify-center p-4 ${colors.overlay}`}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 9999,
      }}
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className={`animate-pop flex w-full max-w-sm flex-col gap-4 rounded-lg border ${colors.bg} ${colors.border} p-6 shadow-lg`}
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h3 id="confirm-dialog-title" className={`font-display text-headline-md ${colors.title}`}>
            {title}
          </h3>
          {message && (
            <p className={`mt-2 font-body text-body-md whitespace-pre-line ${colors.message}`}>
              {message}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className={`rounded-md px-4 py-2.5 font-label text-label-lg transition duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${colors.cancelBg} ${colors.cancelText} ${colors.cancelHover}`}
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-4 py-2.5 font-label text-label-lg transition duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${colors.confirmBg} ${colors.confirmText} ${colors.confirmHover}`}
          >
            {busy && (
              <span
                className="material-symbols-outlined animate-spin text-[16px]"
                aria-hidden="true"
              >
                progress_activity
              </span>
            )}
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
