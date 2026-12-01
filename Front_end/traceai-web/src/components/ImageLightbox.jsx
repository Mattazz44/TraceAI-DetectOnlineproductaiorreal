import { useEffect, useRef, useState } from 'react'
import { Eye, Flame, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'

const ZOOM_STEPS = [1, 1.5, 2, 3]

export default function ImageLightbox({
  open,
  onClose,
  url,
  name,
  dimensions,
  heatmap = null,
  detections = [],
  showHeatmap = false,
  showBoxes = false,
  onToggleHeatmap,
  onToggleBoxes,
}) {
  const [zoomIndex, setZoomIndex] = useState(0)
  const closeButtonRef = useRef(null)
  const previousFocusRef = useRef(null)

  const zoom = ZOOM_STEPS[zoomIndex] ?? 1
  const canZoomOut = zoomIndex > 0
  const canZoomIn = zoomIndex < ZOOM_STEPS.length - 1

  useEffect(() => {
    if (!open) return

    previousFocusRef.current = document.activeElement
    setZoomIndex(0)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))
      } else if (e.key === '-') {
        e.preventDefault()
        setZoomIndex((i) => Math.max(0, i - 1))
      } else if (e.key === '0') {
        e.preventDefault()
        setZoomIndex(0)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus()
      }
    }
  }, [open, onClose])

  if (!open || !url) return null

  const dimsLabel =
    dimensions?.width && dimensions?.height
      ? `${dimensions.width} x ${dimensions.height} px`
      : null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      className="fixed inset-0 z-50 flex flex-col bg-[#0b0f17]/95 text-[#f1f5f9] backdrop-blur-xs animate-fade-in"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 border-b border-[#243044] bg-[#121824]/95 px-3.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-3">
        <div className="col-start-1 row-start-1 min-w-0 overflow-hidden sm:flex-1">
          <h2
            id="lightbox-title"
            className="truncate text-sm font-bold text-[#f1f5f9] sm:text-base"
            title={name}
          >
            {name}
          </h2>
          <p className="truncate text-xs text-[#94a3b8]">
            {dimsLabel && (
              <>
                <span className="font-mono text-[#f1f5f9]">{dimsLabel}</span>
                {' · '}
              </>
            )}
            <span className="sm:hidden">Gunakan tombol perbesaran untuk memeriksa tekstur</span>
            <span className="hidden sm:inline">
              Tekan Esc untuk menutup atau tombol zoom untuk memeriksa detail tekstur
            </span>
          </p>
        </div>

        <div className="col-span-2 row-start-2 flex flex-wrap items-center justify-between gap-1.5 sm:col-auto sm:row-auto sm:shrink-0 sm:justify-end">
          <div className="flex items-center gap-1.5">
            {detections.length > 0 && onToggleBoxes && (
              <button
                type="button"
                onClick={onToggleBoxes}
                aria-pressed={showBoxes}
                aria-label="Tampilkan area deteksi"
                title="Tampilkan area deteksi"
                className={[
                  'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition active:scale-95',
                  showBoxes
                    ? 'border-[#34d399] bg-[#082f23] text-[#6ee7b7]'
                    : 'border-[#243044] bg-[#1a2232] text-[#f1f5f9] hover:border-[#64748b]',
                ].join(' ')}
              >
                <Eye className="size-4 shrink-0 sm:size-3.5" strokeWidth={2} aria-hidden="true" />
                <span className="hidden md:inline">Tampilkan Area Deteksi</span>
              </button>
            )}

            {heatmap && onToggleHeatmap && (
              <button
                type="button"
                onClick={onToggleHeatmap}
                aria-pressed={showHeatmap}
                aria-label="Tampilkan peta panas"
                title="Tampilkan peta panas"
                className={[
                  'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition active:scale-95',
                  showHeatmap
                    ? 'border-[#34d399] bg-[#082f23] text-[#6ee7b7]'
                    : 'border-[#243044] bg-[#1a2232] text-[#f1f5f9] hover:border-[#64748b]',
                ].join(' ')}
              >
                <Flame className="size-4 shrink-0 sm:size-3.5" strokeWidth={2} aria-hidden="true" />
                <span className="hidden md:inline">Peta Panas</span>
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Kontrol perbesaran gambar"
            className="inline-flex items-center gap-1 rounded-xl border border-[#243044] bg-[#1a2232] p-0.5"
          >
            <button
              type="button"
              onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
              disabled={!canZoomOut}
              aria-label="Perkecil gambar"
              className="grid size-11 place-items-center rounded-lg text-[#f1f5f9] transition hover:bg-[#232e42] active:scale-95 disabled:opacity-40"
            >
              <ZoomOut className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>

            <span className="min-w-11 px-0.5 text-center font-mono text-xs font-semibold text-[#f1f5f9] sm:min-w-12">
              {Math.round(zoom * 100)}%
            </span>

            <button
              type="button"
              onClick={() => setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
              disabled={!canZoomIn}
              aria-label="Perbesar gambar"
              className="grid size-11 place-items-center rounded-lg text-[#f1f5f9] transition hover:bg-[#232e42] active:scale-95 disabled:opacity-40"
            >
              <ZoomIn className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setZoomIndex(0)}
              disabled={zoomIndex === 0}
              aria-label="Atur ulang perbesaran ke 100 persen"
              className="grid size-11 place-items-center rounded-lg text-[#f1f5f9] transition hover:bg-[#232e42] active:scale-95 disabled:opacity-40"
            >
              <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup tampilan perbesaran"
          className="col-start-2 row-start-1 grid size-11 shrink-0 place-items-center rounded-xl border border-[#243044] bg-[#1a2232] text-[#f1f5f9] transition hover:border-[#64748b] hover:bg-[#232e42] active:scale-95 sm:col-auto sm:row-auto"
        >
          <X className="size-5" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div
        className="flex-1 overflow-auto p-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <div
          className="flex min-h-full min-w-full items-center justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <div
            className="relative inline-flex origin-center items-center justify-center transition-transform duration-300 ease-out animate-zoom-reveal"
            style={{
              transform: `scale(${zoom})`,
            }}
          >
            <img
              src={url}
              alt={`Tampilan penuh ${name}`}
              width={dimensions?.width || 1200}
              height={dimensions?.height || 800}
              className="block max-h-[calc(100dvh-11.5rem)] max-w-full h-auto w-auto rounded-lg object-contain shadow-2xl sm:max-h-[calc(100dvh-10rem)]"
            />

            {heatmap && showHeatmap && (
              <img
                src={heatmap}
                alt=""
                width={dimensions?.width || 1200}
                height={dimensions?.height || 800}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full rounded-lg object-fill opacity-80"
              />
            )}

            {showBoxes &&
              detections.map((det) => {
                const isHigh = (det.confidence ?? 0.8) >= 0.78
                const pct =
                  typeof det.confidence === 'number'
                    ? `${Math.round(det.confidence * 100)}%`
                    : null
                const placeInside = det.box.y < 13
                const alignRight = det.box.x > 50

                const badgePos = placeInside
                  ? alignRight
                    ? 'top-1 right-1'
                    : 'top-1 left-1'
                  : alignRight
                    ? '-top-6 right-0'
                    : '-top-6 left-0'

                return (
                  <div
                    key={det.id}
                    aria-hidden="true"
                    className={[
                      'pointer-events-none absolute rounded-lg border-2',
                      isHigh
                        ? 'border-[#ef4444] bg-[#ef4444]/18'
                        : 'border-[#f59e0b] bg-[#f59e0b]/18',
                    ].join(' ')}
                    style={{
                      left: `${det.box.x}%`,
                      top: `${det.box.y}%`,
                      width: `${det.box.width}%`,
                      height: `${det.box.height}%`,
                    }}
                  >
                    <span
                      className={[
                        'absolute inline-flex max-w-[10.5rem] items-center gap-1 truncate rounded-md px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm sm:max-w-[14rem]',
                        badgePos,
                        isHigh ? 'bg-[#991b1b]' : 'bg-[#92400e]',
                      ].join(' ')}
                    >
                      <span className="truncate">{det.category}</span>
                      {pct && <span className="font-mono font-bold">· {pct}</span>}
                    </span>
                  </div>
                )
              })}
          </div>
        </div>
      </div>
    </div>
  )
}
