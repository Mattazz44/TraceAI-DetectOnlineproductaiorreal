import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  Eye,
  Flame,
  ImageIcon,
  Info,
  RotateCcw,
  Share2,
  ZoomIn,
} from 'lucide-react'
import ImageLightbox from './ImageLightbox.jsx'
import ScoreBadge from './ScoreBadge.jsx'
import Toast from './Toast.jsx'
import { STATUS, buildEvidence } from '../lib/evidence.js'
import { formatBytes } from '../lib/image.js'
import { shareOrCopy } from '../lib/share.js'
import { getVerdict } from '../lib/verdict.js'

const TABS = [
  { id: 'findings', label: 'Indikator Visual' },
  { id: 'metadata', label: 'Metadata & Parameter' },
]

export default function EvidenceScreen({ scan, onBack, onHome }) {
  const { findings, detections, heatmap, imageMeta, modelInfo } = buildEvidence(scan.result)
  const [activeTab, setActiveTab] = useState('findings')
  const [expandedId, setExpandedId] = useState(findings[0]?.id ?? null)
  const [hoveredFindingId, setHoveredFindingId] = useState(null)
  const [showDetections, setShowDetections] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [isSharing, setIsSharing] = useState(false)
  const [copied, setCopied] = useState(false)

  const headingRef = useRef(null)
  const tabRefs = useRef({})
  const cardRefs = useRef({})

  useEffect(() => {
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  const toggleFinding = (id) => {
    setExpandedId((cur) => (cur === id ? null : id))
  }

  const focusFindingFromBox = (findingId) => {
    if (!findingId) return
    setActiveTab('findings')
    setExpandedId(findingId)
    setHoveredFindingId(findingId)
    requestAnimationFrame(() => {
      cardRefs.current[findingId]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  const handleTabKeyDown = (e, index) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const nextIndex =
      e.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : (index - 1 + TABS.length) % TABS.length
    const nextTab = TABS[nextIndex]
    setActiveTab(nextTab.id)
    tabRefs.current[nextTab.id]?.focus()
  }

  const dismissToast = useCallback(() => setToast(null), [])

  const handleShare = async () => {
    if (isSharing) return
    setIsSharing(true)

    const { probability, isAiGenerated, threshold = 65, verdictText } = scan.result
    const verdict = getVerdict(probability, isAiGenerated, threshold)
    const lines = findings.map((f) => `- ${f.title}: ${STATUS[f.status].label}`)
    const text = [
      `Laporan Pemeriksaan TraceAI untuk "${scan.name}": ${verdict.headline} (${probability}% skor AI).`,
      verdictText || verdict.text,
      lines.length ? `\nIndikator forensik:\n${lines.join('\n')}` : '',
    ]
      .filter(Boolean)
      .join('\n')

    try {
      const outcome = await shareOrCopy({
        title: `TraceAI: ${scan.name}`,
        text,
        url: `${window.location.origin}${window.location.pathname}`,
      })

      if (outcome === 'copied') {
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
        setToast({
          id: Date.now(),
          title: 'Ringkasan laporan berhasil disalin',
          message: 'Anda dapat menempelkannya langsung ke ruang diskusi atau catatan audit.',
        })
      } else if (outcome === 'failed') {
        setToast({
          id: Date.now(),
          tone: 'error',
          title: 'Gagal menyalin laporan',
          message: 'Peramban menolak akses papan klip. Silakan coba kembali.',
        })
      }
    } finally {
      setIsSharing(false)
    }
  }

  const threshold = scan.result?.threshold ?? 65
  const dimensions = imageMeta || scan.dimensions || null
  const highlightedFindingId =
    hoveredFindingId ?? (activeTab === 'findings' ? expandedId : null)

  return (
    <div className="mx-auto w-full max-w-full px-4 py-5 sm:max-w-6xl sm:px-6 sm:py-8 lg:px-8 animate-fade-in">
      <div className="flex w-full max-w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-card/95 text-ink transition hover:border-edge hover:bg-subtle active:scale-95"
            aria-label="Kembali ke ringkasan hasil"
          >
            <ChevronLeft className="size-5" strokeWidth={2.25} aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1 overflow-hidden">
            <p className="truncate text-xs font-medium text-muted" title={scan.name}>
              {scan.name}
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-base leading-snug font-extrabold tracking-[-0.025em] text-ink outline-none sm:text-xl"
            >
              Bukti Temuan & Metadata
            </h1>
          </div>
        </div>

        <div className="self-start sm:self-auto">
          <ScoreBadge
            probability={scan.result.probability}
            isAiGenerated={scan.result.isAiGenerated}
            threshold={threshold}
            size="lg"
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 items-start gap-6 sm:mt-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:col-span-6">
          <AnnotatedViewport
            url={scan.url}
            name={scan.name}
            dimensions={dimensions}
            detections={detections}
            heatmap={heatmap}
            showDetections={showDetections}
            showHeatmap={showHeatmap}
            onToggleDetections={() => setShowDetections((v) => !v)}
            onToggleHeatmap={() => setShowHeatmap((v) => !v)}
            onOpenLightbox={() => setLightboxOpen(true)}
            highlightedFindingId={highlightedFindingId}
            onHoverFinding={setHoveredFindingId}
            onSelectDetection={focusFindingFromBox}
          />

          <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-3">
            <button
              type="button"
              onClick={handleShare}
              aria-busy={isSharing}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-brand px-4 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-emerald-brand-hover active:scale-95 sm:flex-1"
            >
              {copied ? (
                <>
                  <Check className="size-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>Laporan Tersalin</span>
                </>
              ) : (
                <>
                  <Share2 className="size-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                  <span>Salin & Bagikan Laporan</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onHome}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-edge bg-card/95 px-4 text-sm font-semibold text-ink transition-all duration-200 hover:-translate-y-[1px] hover:bg-subtle active:scale-95 sm:flex-1"
            >
              <RotateCcw className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Periksa Gambar Baru</span>
            </button>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <div
            role="tablist"
            aria-label="Kategori rincian bukti"
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-subtle/90 p-1.5 transition-colors duration-300"
          >
            {TABS.map((tab, index) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el
                  }}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={[
                    'min-h-11 rounded-xl px-2 text-[11.5px] leading-tight font-bold transition-all duration-200 min-[390px]:text-xs sm:px-3 sm:text-sm',
                    selected ? 'bg-card text-ink shadow-card' : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {activeTab === 'findings' ? (
            <section
              id="panel-findings"
              role="tabpanel"
              aria-labelledby="tab-findings"
              className="mt-4 space-y-3"
            >
              <h2 className="sr-only">Daftar Indikator Forensik</h2>

              {findings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-card/95 p-6 text-center text-sm text-muted">
                  Rincian indikator tidak tersedia pada data pemindaian ini.
                </div>
              ) : (
                <ul className="space-y-3">
                  {findings.map((finding) => {
                    const matchedCount = detections.filter((d) => d.finding === finding.id).length
                    return (
                      <li
                        key={finding.id}
                        ref={(el) => {
                          cardRefs.current[finding.id] = el
                        }}
                        className="scroll-my-24"
                      >
                        <FindingCard
                          finding={finding}
                          expanded={expandedId === finding.id}
                          highlighted={highlightedFindingId === finding.id && matchedCount > 0}
                          regionCount={matchedCount}
                          onToggle={() => toggleFinding(finding.id)}
                          onMouseEnter={() => setHoveredFindingId(finding.id)}
                          onMouseLeave={() =>
                            setHoveredFindingId((cur) => (cur === finding.id ? null : cur))
                          }
                        />
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          ) : (
            <section
              id="panel-metadata"
              role="tabpanel"
              aria-labelledby="tab-metadata"
              className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1"
            >
              <h2 className="sr-only">Rincian Metadata dan Konfigurasi Mesin</h2>
              <MetadataPanel scan={scan} imageMeta={imageMeta} modelInfo={modelInfo} />
            </section>
          )}
        </div>
      </div>

      <ImageLightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        url={scan.url}
        name={scan.name}
        dimensions={dimensions}
        heatmap={heatmap}
        detections={detections}
        showHeatmap={showHeatmap}
        showBoxes={showDetections}
        onToggleHeatmap={() => setShowHeatmap((v) => !v)}
        onToggleBoxes={() => setShowDetections((v) => !v)}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

function AnnotatedViewport({
  url,
  name,
  dimensions,
  detections,
  heatmap,
  showDetections,
  showHeatmap,
  onToggleDetections,
  onToggleHeatmap,
  onOpenLightbox,
  highlightedFindingId,
  onHoverFinding,
  onSelectDetection,
}) {
  const hasHighlightedMatch =
    Boolean(highlightedFindingId) &&
    detections.some((d) => d.finding === highlightedFindingId)

  const detectionBoxes =
    showDetections &&
    detections.map((det) => {
      const isHighlighted = hasHighlightedMatch && det.finding === highlightedFindingId
      const isDimmed = hasHighlightedMatch && det.finding !== highlightedFindingId
      const isHigh = (det.confidence ?? 0.8) >= 0.78
      const pctText =
        typeof det.confidence === 'number' ? `${Math.round(det.confidence * 100)}%` : null
      const placeBadgeInside = det.box.y < 14
      const alignRight = det.box.x > 50

      const badgePos = placeBadgeInside
        ? alignRight
          ? 'top-1 right-1'
          : 'top-1 left-1'
        : alignRight
          ? '-top-6 right-0'
          : '-top-6 left-0'

      return (
        <button
          key={det.id}
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onSelectDetection(det.finding)
          }}
          onMouseEnter={() => onHoverFinding(det.finding)}
          onMouseLeave={() => onHoverFinding(null)}
          onFocus={() => onHoverFinding(det.finding)}
          onBlur={() => onHoverFinding(null)}
          aria-label={`Area deteksi ${det.category}${pctText ? `, keyakinan ${pctText}` : ''}`}
          className={[
            'absolute z-10 min-h-11 min-w-11 rounded-lg border-2 text-left transition-all duration-200 active:scale-[0.98]',
            isHigh
              ? isHighlighted
                ? 'scale-[1.015] border-[#dc2626] bg-[#ef4444]/28 ring-2 ring-white/95 shadow-lg dark:border-[#f87171]'
                : 'border-[#ef4444] bg-[#ef4444]/16 hover:bg-[#ef4444]/24'
              : isHighlighted
                ? 'scale-[1.015] border-[#d97706] bg-[#f59e0b]/28 ring-2 ring-white/95 shadow-lg dark:border-[#fbbf24]'
                : 'border-[#f59e0b] bg-[#f59e0b]/16 hover:bg-[#f59e0b]/24',
            isDimmed ? 'opacity-30' : 'opacity-100',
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
              'pointer-events-none absolute inline-flex max-w-[10.5rem] items-center gap-1 truncate rounded-md px-2 py-0.5 text-[11px] leading-tight font-semibold text-white shadow-sm transition-transform duration-200 sm:max-w-[13.5rem]',
              badgePos,
              isHighlighted ? 'scale-105' : '',
              isHigh ? 'bg-[#991b1b]' : 'bg-[#92400e]',
            ].join(' ')}
          >
            <span className="truncate">{det.category}</span>
            {pctText && <span className="font-mono font-bold">· {pctText}</span>}
          </span>
        </button>
      )
    })

  const statusCaption =
    detections.length > 0
      ? `Ditemukan ${detections.length} area anomali lokal pada bidang gambar`
      : 'Tidak ditemukan anomali lokal pada bidang gambar'

  return (
    <section
      aria-labelledby="viewport-heading"
      className="w-full overflow-hidden rounded-2xl border border-line bg-card/95 p-3.5 shadow-card transition-colors duration-300 sm:p-4"
    >
      <h2 id="viewport-heading" className="sr-only">
        Peta Area dan Anotasi Visual
      </h2>

      <div className="forensic-frame flex min-h-[240px] w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-stage p-3 transition-colors duration-300 sm:min-h-[340px] sm:p-5 lg:min-h-[400px]">
        {url ? (
          <div className="group relative inline-flex max-w-full items-center justify-center transition-transform duration-300 ease-out hover:scale-[1.015] animate-zoom-reveal">
            <img
              src={url}
              alt={`Gambar ${name} dengan lapisan inspeksi visual`}
              width={dimensions?.width || 800}
              height={dimensions?.height || 500}
              fetchPriority="high"
              className="block max-h-[224px] max-w-full h-auto w-auto object-contain sm:max-h-[308px] lg:max-h-[368px]"
            />

            <button
              type="button"
              onClick={onOpenLightbox}
              aria-label={`Perbesar gambar ${name} untuk inspeksi tekstur penuh`}
              className="absolute inset-0 z-0 rounded-sm bg-transparent"
            />

            {heatmap && showHeatmap && (
              <img
                src={heatmap}
                alt=""
                width={dimensions?.width || 800}
                height={dimensions?.height || 500}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[5] size-full object-fill opacity-75"
              />
            )}

            {detectionBoxes}
          </div>
        ) : (
          <div className="relative flex size-full min-h-[220px] flex-col items-center justify-center p-6 text-center">
            <div className="flex flex-col items-center text-muted">
              <ImageIcon className="size-10 opacity-50" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-2 text-xs">Gambar asli tidak tersimpan pada entri riwayat ini</p>
            </div>
            {heatmap && showHeatmap && (
              <img
                src={heatmap}
                alt=""
                width={224}
                height={224}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full object-contain opacity-75"
              />
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-xs font-medium text-muted tabular-nums">{statusCaption}</p>

        <div className="flex flex-col gap-2 min-[420px]:flex-row min-[420px]:flex-wrap sm:items-center">
          {url && (
            <button
              type="button"
              onClick={onOpenLightbox}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-subtle px-3 text-xs font-semibold text-ink transition-all duration-200 hover:border-edge active:scale-95 min-[420px]:w-auto min-[420px]:flex-1 sm:flex-none"
            >
              <ZoomIn className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Perbesar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDetections}
            disabled={detections.length === 0}
            aria-pressed={detections.length > 0 ? showDetections : false}
            title={
              detections.length === 0
                ? 'Tidak ada area anomali lokal untuk ditampilkan'
                : 'Nyalakan atau matikan penanda area deteksi'
            }
            className={[
              'inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all duration-200 active:scale-95 disabled:opacity-45 min-[420px]:w-auto min-[420px]:flex-1 sm:flex-none',
              detections.length > 0 && showDetections
                ? 'border-ink bg-action text-action-fg'
                : 'border-line bg-subtle text-ink hover:border-edge',
            ].join(' ')}
          >
            <Eye className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>Tampilkan Area Deteksi</span>
          </button>

          {heatmap && (
            <button
              type="button"
              onClick={onToggleHeatmap}
              aria-pressed={showHeatmap}
              className={[
                'inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all duration-200 active:scale-95 min-[420px]:w-auto min-[420px]:flex-1 sm:flex-none',
                showHeatmap
                  ? 'border-ink bg-action text-action-fg'
                  : 'border-line bg-subtle text-ink hover:border-edge',
              ].join(' ')}
            >
              <Flame className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Peta Panas</span>
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

function FindingCard({
  finding,
  expanded,
  highlighted,
  regionCount,
  onToggle,
  onMouseEnter,
  onMouseLeave,
}) {
  const status = STATUS[finding.status] ?? STATUS.ragu
  const panelId = `finding-panel-${finding.id}`

  return (
    <article
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={[
        'rounded-2xl border bg-card/95 shadow-card transition-all duration-200',
        highlighted
          ? 'border-ai-bar ring-2 ring-ai-bar/25'
          : expanded
            ? 'border-edge'
            : 'border-line hover:border-edge/70',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={onToggle}
        onFocus={onMouseEnter}
        onBlur={onMouseLeave}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="min-h-12 w-full rounded-2xl p-4 text-left transition-transform duration-150 active:scale-[0.995] sm:p-5"
      >
        <div className="flex items-start justify-between gap-2.5 sm:gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-bold text-ink sm:text-base">{finding.title}</h3>
            {regionCount > 0 && (
              <p className="mt-0.5 text-xs font-medium text-ai-fg tabular-nums">
                {regionCount} area ditandai pada gambar · ketuk kartu untuk menyorot
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className={`rounded-lg px-2 py-0.5 text-xs font-bold sm:px-2.5 ${status.className}`}>
              {status.label}
            </span>
            <ChevronDown
              className={`size-4 text-muted transition-transform duration-200 ${expanded ? 'rotate-180 text-ink' : ''}`}
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-muted">{finding.description}</p>
      </button>

      {expanded && (
        <div id={panelId} className="border-t border-line px-4 pt-3 pb-4 sm:px-5">
          <div className="flex items-start gap-2.5 rounded-xl bg-subtle/70 p-3 text-xs leading-relaxed text-ink">
            <Info className="mt-0.5 size-4 shrink-0 text-muted" strokeWidth={2} aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold text-ink">Cara memeriksa manual:</p>
              <p className="mt-0.5 text-muted">{finding.tip}</p>
              {regionCount > 0 && (
                <p className="mt-1.5 text-xs font-semibold text-ai-fg tabular-nums">
                  Terkait dengan {regionCount} kotak deteksi yang sedang disorot pada gambar.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  )
}

function MetadataPanel({ scan, imageMeta, modelInfo }) {
  const result = scan.result ?? {}
  const dims = imageMeta || scan.dimensions
  const hasDims = Boolean(dims?.width && dims?.height)
  const widthHeight = hasDims ? `${dims.width} x ${dims.height} px` : 'Tidak tercatat'
  const formatText = imageMeta?.format || scan.fileFormat || null
  const byteSize = imageMeta?.file_size_bytes ?? scan.fileSize
  const hasFormatOrSize = Boolean(formatText || byteSize)
  const formatSizeValue = hasFormatOrSize
    ? [formatText, byteSize ? formatBytes(byteSize) : null].filter(Boolean).join(' · ')
    : 'Tidak tercatat'

  const cameraDevice =
    [imageMeta?.camera_make, imageMeta?.camera_model].filter(Boolean).join(' ') || 'Tidak tercatat'
  const softwareText = imageMeta?.software || 'Tidak tercatat'
  const hasCaptureTime = Boolean(imageMeta?.datetime_original)
  const captureTime = imageMeta?.datetime_original || 'Tidak tercatat'
  const exifBadge =
    imageMeta == null
      ? 'Tidak tercatat'
      : imageMeta.has_exif
        ? 'Atribut EXIF ditemukan'
        : 'Kosong / telah dihapus'

  const hasScanTime = Boolean(result.timestamp)
  const scanTime = hasScanTime ? new Date(result.timestamp).toLocaleString('id-ID') : 'Sesi lokal'

  return (
    <>
      <article className="min-w-0 rounded-2xl border border-line bg-card/95 p-4 shadow-card transition-colors duration-300 sm:p-5">
        <h3 className="text-sm font-bold text-ink">Metadata File & Kamera (EXIF)</h3>
        <p className="mt-1 text-xs text-muted">
          Data teknis yang diekstrak langsung dari header berkas gambar yang diunggah.
        </p>

        <dl className="mt-4 divide-y divide-line text-xs sm:text-sm">
          <MetaRow label="Nama Berkas" value={scan.name} />
          <MetaRow label="Dimensi Asli" value={widthHeight} mono={hasDims} />
          <MetaRow label="Format & Ukuran" value={formatSizeValue} mono={hasFormatOrSize} />
          <MetaRow label="Status EXIF" value={exifBadge} />
          <MetaRow label="Perangkat Kamera" value={cameraDevice} />
          <MetaRow label="Perangkat Lunak" value={softwareText} />
          <MetaRow label="Waktu Pengambilan" value={captureTime} mono={hasCaptureTime} />
        </dl>
      </article>

      <article className="min-w-0 rounded-2xl border border-line bg-card/95 p-4 shadow-card transition-colors duration-300 sm:p-5">
        <h3 className="text-sm font-bold text-ink">Parameter Mesin Deteksi</h3>
        <p className="mt-1 text-xs text-muted">
          Konfigurasi model klasifikasi dan kalibrasi ambang yang digunakan pada pemeriksaan ini.
        </p>

        <dl className="mt-4 divide-y divide-line text-xs sm:text-sm">
          <MetaRow
            label="ID Pemindaian"
            value={result.scanId || 'Lokal'}
            mono={Boolean(result.scanId)}
          />
          <MetaRow
            label="Arsitektur"
            value={
              modelInfo?.architecture === 'swin_transformer'
                ? 'Swin Transformer'
                : modelInfo?.architecture || 'Swin Transformer'
            }
          />
          <MetaRow
            label="Versi Bobot"
            value={modelInfo?.version || result.modelFile || 'v6_product_matched'}
            mono
          />
          <MetaRow
            label="Ukuran Input & Metode"
            value={
              modelInfo
                ? `${modelInfo.image_size}x${modelInfo.image_size} · ${modelInfo.preprocessing}`
                : '224x224 · center_crop_fit'
            }
            mono
          />
          <MetaRow
            label="Augmentasi Uji (TTA)"
            value={modelInfo?.tta === false ? 'Nonaktif' : 'Aktif (2 arah horizontal)'}
          />
          <MetaRow
            label="Ambang Keputusan AI"
            value={`${Math.round(result.threshold ?? 65)}%`}
            mono
          />
          <MetaRow label="Waktu Pemeriksaan" value={scanTime} />
        </dl>
      </article>
    </>
  )
}

function MetaRow({ label, value, mono = false }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd
        className={[
          'min-w-0 break-all font-semibold text-ink sm:text-right',
          mono ? 'font-mono text-xs' : '',
        ].join(' ')}
      >
        {value}
      </dd>
    </div>
  )
}
