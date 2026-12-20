function App() {
  return (
    <div className="mx-auto flex min-h-svh max-w-admin flex-col justify-center px-4 py-16 sm:px-8">
      <p className="font-mono text-mono-sm uppercase tracking-widest text-ghifari-green">
        Ghifari Financial App
      </p>
      <h1 className="mt-4 font-display text-display-md-mobile sm:text-display-md">
        G-Maal
      </h1>
      <p className="mt-4 max-w-xl text-body-lg text-on-surface-variant">
        Aplikasi pencatatan dan pelaporan keuangan yang amanah, tenang, dan
        transparan.
      </p>
      <div className="mt-10 flex flex-wrap items-center gap-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-4 py-2 text-label-lg text-on-primary-soft">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            check_circle
          </span>
          KLIR / COCOK
        </span>
        <span className="inline-flex items-center gap-2 rounded-full bg-error-container px-4 py-2 text-label-lg text-on-error-container">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            warning
          </span>
          PERLU CEK
        </span>
      </div>
      <p className="mt-12 font-mono text-mono-md tabular-nums text-on-surface-variant">
        Rp51.750.925,87
      </p>
    </div>
  )
}

export default App
