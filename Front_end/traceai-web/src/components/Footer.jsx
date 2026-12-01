import { Pause, Play } from 'lucide-react'

export default function Footer({ bgPaused = false, onToggleBgMotion }) {
  const toggleLabel = bgPaused ? 'Aktifkan animasi latar' : 'Jeda animasi latar'

  return (
    <footer className="mt-auto w-full max-w-full border-t border-line bg-card/95 font-sans transition-colors duration-300">
      <div className="mx-auto flex w-full max-w-full flex-col items-center justify-between gap-2 px-4 py-4 text-center text-xs leading-snug text-muted transition-colors duration-300 sm:max-w-6xl sm:px-6 md:flex-row md:gap-4 md:text-left lg:px-8">
        <p className="max-w-full break-words text-xs text-muted transition-colors duration-300 sm:max-w-xl md:text-left">
          TraceAI memeriksa pola tekstur piksel, anomali pencahayaan, dan metadata EXIF pada foto produk.
        </p>

        <div className="flex w-full max-w-full flex-col items-center gap-2 md:w-auto md:flex-row md:items-center md:justify-end md:gap-3 md:text-right">
          <p className="max-w-full break-words text-xs text-muted transition-colors duration-300 sm:max-w-md md:text-right">
            Riwayat pemeriksaan disimpan lokal di peramban perangkat ini · Swin Transformer v6
          </p>

          {onToggleBgMotion && (
            <button
              type="button"
              onClick={onToggleBgMotion}
              aria-pressed={bgPaused}
              aria-label={toggleLabel}
              title={toggleLabel}
              className="relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line bg-subtle/70 px-3 py-1.5 text-xs font-medium text-muted transition-all duration-200 after:absolute after:-inset-x-1 after:-inset-y-2 after:content-[''] hover:border-edge hover:bg-subtle hover:text-ink active:scale-95 md:size-9 md:rounded-xl md:p-0"
            >
              {bgPaused ? (
                <Play className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Pause className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              )}
              <span className="md:sr-only">{toggleLabel}</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  )
}
