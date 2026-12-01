import { useEffect, useState } from 'react'
import { ChevronRight, Clock, Trash2 } from 'lucide-react'
import ScanThumb from './ScanThumb.jsx'
import ScoreBadge from './ScoreBadge.jsx'

const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export default function RecentScans({
  scans,
  limit = 5,
  onSelect,
  onRemove,
  onClearAll,
  onSeeAll,
}) {
  const [confirmClear, setConfirmClear] = useState(false)
  const visible = scans.slice(0, limit)

  useEffect(() => {
    if (!confirmClear) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setConfirmClear(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [confirmClear])

  useEffect(() => {
    if (scans.length === 0 && confirmClear) {
      setConfirmClear(false)
    }
  }, [scans.length, confirmClear])

  return (
    <section
      aria-labelledby="recent-heading"
      className="w-full max-w-full min-w-0 overflow-hidden rounded-2xl border border-line bg-card/95 p-4 shadow-card transition-all duration-300 hover:shadow-card-hover sm:p-5"
    >
      <div className="grid w-full min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-2 sm:gap-y-1">
        <h2
          id="recent-heading"
          className="min-w-0 truncate text-[15px] font-bold tracking-[-0.02em] text-ink transition-colors duration-300 sm:text-base"
        >
          Riwayat Terbaru
        </h2>

        <p className="-mt-1.5 text-xs text-muted transition-colors duration-300 sm:col-span-2 sm:row-start-2 sm:mt-0">
          Tersimpan lokal di peramban perangkat ini
        </p>

        {scans.length > 0 && (
          <div className="flex w-full shrink-0 flex-row flex-nowrap items-center gap-1.5 sm:col-start-2 sm:row-start-1 sm:w-auto">
            {onClearAll && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="relative inline-flex flex-1 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-muted transition-all duration-200 after:absolute after:-inset-x-0 after:-inset-y-2 after:content-[''] hover:border-ai-border hover:bg-ai-bg hover:text-ai-fg active:scale-95 sm:flex-none lg:px-2 lg:text-[11px] xl:px-2.5 xl:text-xs"
              >
                <Trash2 className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Hapus Semua</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSeeAll}
              className="relative inline-flex flex-1 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-line bg-subtle px-2.5 py-1.5 text-xs font-semibold text-ink tabular-nums transition-all duration-200 after:absolute after:-inset-x-0 after:-inset-y-2 after:content-[''] hover:-translate-y-[1px] hover:border-edge active:scale-95 sm:flex-none lg:px-2 lg:text-[11px] xl:px-2.5 xl:text-xs"
            >
              <span>Lihat Semua ({scans.length})</span>
              <ChevronRight className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {confirmClear && scans.length > 0 && (
        <div
          role="group"
          aria-label="Konfirmasi hapus seluruh riwayat terbaru"
          className="mt-3 flex w-full max-w-full flex-col gap-2.5 rounded-xl border border-ai-border bg-ai-bg p-3 transition-colors duration-300 sm:flex-row sm:items-center sm:justify-between animate-fade-in"
        >
          <p className="text-xs font-semibold text-ai-fg tabular-nums">
            Hapus seluruh {scans.length} riwayat tersimpan?
          </p>
          <div className="flex shrink-0 flex-row flex-nowrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClearAll?.()
                setConfirmClear(false)
              }}
              className="min-h-11 flex-1 shrink-0 whitespace-nowrap rounded-lg bg-ai-bar px-3 text-xs font-bold text-white transition-all duration-200 hover:opacity-90 active:scale-95 sm:flex-none"
            >
              Ya, Hapus
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="min-h-11 flex-1 shrink-0 whitespace-nowrap rounded-lg bg-card px-3 text-xs font-semibold text-ink transition-all duration-200 hover:bg-subtle active:scale-95 sm:flex-none"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="mt-4 flex w-full max-w-full flex-col items-center rounded-xl border border-dashed border-line bg-subtle/50 px-4 py-8 text-center transition-colors duration-300">
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-xl border border-line bg-card text-muted transition-colors duration-300"
          >
            <Clock className="size-4.5" strokeWidth={1.75} />
          </span>
          <p className="mt-3 text-sm font-semibold text-ink transition-colors duration-300">
            Belum ada pemeriksaan tersimpan
          </p>
          <p className="mt-1 max-w-full text-xs leading-relaxed text-muted transition-colors duration-300 sm:max-w-xs">
            Unggah foto produk di panel unggah untuk melihat skor keaslian, peta panas area janggal, dan rincian EXIF.
          </p>
        </div>
      ) : (
        <ul className="mt-4 grid w-full max-w-full grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-1">
          {visible.map((scan) => {
            const stamp = scan.scannedAt ? timeFormatter.format(scan.scannedAt) : 'Waktu tidak tercatat'
            const dims = scan.details?.imageMeta
            const metaLine =
              dims?.width && dims?.height
                ? `${stamp} · ${dims.width}x${dims.height} px`
                : stamp

            return (
              <li
                key={scan.id}
                className="flex w-full max-w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-xl border border-line bg-subtle/40 p-2.5 transition-all duration-200 hover:border-edge hover:bg-subtle/80"
              >
                <button
                  type="button"
                  onClick={() => onSelect(scan)}
                  className="group flex min-h-11 w-0 min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-lg text-left transition-transform duration-150 active:scale-[0.99]"
                  aria-label={`Buka laporan ${scan.name}, skor AI ${scan.probability} persen`}
                >
                  <ScanThumb scan={scan} />
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <p
                      className="block w-full truncate text-sm font-semibold text-ink transition-colors duration-300"
                      title={scan.name}
                    >
                      {scan.name}
                    </p>
                    <p
                      className="mt-0.5 block w-full truncate text-xs text-muted tabular-nums transition-colors duration-300"
                      title={metaLine}
                    >
                      {metaLine}
                    </p>
                  </div>
                  <ScoreBadge
                    probability={scan.probability}
                    isAiGenerated={scan.isAiGenerated}
                    threshold={scan.threshold ?? 65}
                    showLabel={false}
                  />
                </button>

                {onRemove && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onRemove(scan.id)
                    }}
                    aria-label={`Hapus ${scan.name} dari riwayat`}
                    title="Hapus item riwayat"
                    className="grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-all duration-200 hover:bg-ai-bg hover:text-ai-fg active:scale-95"
                  >
                    <Trash2 className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
