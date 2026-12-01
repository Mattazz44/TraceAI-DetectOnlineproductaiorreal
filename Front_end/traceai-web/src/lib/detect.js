import { scanProductImage } from './api.js'

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_FILE_SIZE_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 10

export function validateImage(file) {
  if (!file) return 'Pilih satu file gambar terlebih dahulu.'
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return 'Format file belum didukung. Gunakan gambar berformat JPG, PNG, atau WebP.'
  }
  if (file.size === 0) {
    return 'File gambar kosong (0 byte). Pilih file gambar yang utuh.'
  }
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    return `Ukuran file melebihi batas maksimal ${MAX_FILE_SIZE_MB} MB.`
  }
  return null
}

export function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'))
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
}

const CONFIDENCE_MAP = {
  tinggi: 90,
  sedang: 74,
  rendah: 58,
}

const FINDING_MAP = {
  texture: 'texture',
  'tekstur permukaan': 'texture',
  text_logo: 'text',
  text: 'text',
  'teks dan detail logo': 'text',
  lighting: 'lighting',
  'cahaya dan bayangan': 'lighting',
  metadata: 'metadata',
}

const CATEGORY_LABELS = {
  texture: 'Tekstur permukaan',
  text: 'Teks dan detail logo',
  lighting: 'Cahaya dan bayangan',
  metadata: 'Metadata perangkat (EXIF)',
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

function resolveFindingId(rawFinding, rawCategory) {
  if (typeof rawFinding === 'string') {
    const key = rawFinding.trim().toLowerCase()
    if (FINDING_MAP[key]) return FINDING_MAP[key]
  }
  if (typeof rawCategory === 'string') {
    const key = rawCategory.trim().toLowerCase()
    if (FINDING_MAP[key]) return FINDING_MAP[key]
  }
  return 'texture'
}

function parsePercentageDetection(item, index) {
  const boxObj = item?.box
  if (!boxObj || typeof boxObj !== 'object' || Array.isArray(boxObj)) return null

  const rawX = Number(boxObj.x)
  const rawY = Number(boxObj.y)
  const rawW = Number(boxObj.width ?? boxObj.w)
  const rawH = Number(boxObj.height ?? boxObj.h)
  if (![rawX, rawY, rawW, rawH].every(Number.isFinite)) return null

  const x = clamp(rawX, 0, 96)
  const y = clamp(rawY, 0, 96)
  const width = clamp(rawW, 4, 100 - x)
  const height = clamp(rawH, 4, 100 - y)

  const finding = resolveFindingId(item.finding, item.category)
  const category = item.category || CATEGORY_LABELS[finding] || 'Tekstur permukaan'
  const label = item.label || category
  const rawConf = typeof item.confidence === 'number' ? item.confidence : item.score
  const confidence =
    typeof rawConf === 'number' && Number.isFinite(rawConf)
      ? clamp(rawConf > 1 ? rawConf / 100 : rawConf, 0, 1)
      : null

  return {
    id: item.id ?? index + 1,
    finding,
    category,
    label,
    confidence,
    box: {
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      width: Number(width.toFixed(1)),
      height: Number(height.toFixed(1)),
    },
  }
}

function parseLegacyAnomalyToDetection(item, index) {
  const rawBox = Array.isArray(item?.box)
    ? item.box
    : Array.isArray(item?.bbox)
      ? item.bbox
      : null

  let xPct
  let yPct
  let wPct
  let hPct

  if (rawBox && rawBox.length === 4) {
    const nums = rawBox.map(Number)
    if (!nums.every(Number.isFinite)) return null
    const maxVal = Math.max(...nums)
    const scale = maxVal > 1.0 ? 1000 : 1
    const [ymin, xmin, ymax, xmax] = nums.map((v) => clamp(v / scale, 0, 1))
    xPct = xmin * 100
    yPct = ymin * 100
    wPct = Math.max(4, Math.min(100 - xPct, (xmax - xmin) * 100))
    hPct = Math.max(4, Math.min(100 - yPct, (ymax - ymin) * 100))
  } else if ([item?.x, item?.y, item?.w, item?.h].every(Number.isFinite)) {
    xPct = clamp(item.x, 0, 1) * 100
    yPct = clamp(item.y, 0, 1) * 100
    wPct = Math.max(4, Math.min(100 - xPct, clamp(item.w, 0, 1) * 100))
    hPct = Math.max(4, Math.min(100 - yPct, clamp(item.h, 0, 1) * 100))
  } else {
    return null
  }

  const finding = resolveFindingId(item?.finding, item?.category)
  const category = item?.category || CATEGORY_LABELS[finding] || 'Tekstur permukaan'
  const label = item?.label || category
  const rawConf = typeof item?.confidence === 'number' ? item.confidence : item?.score
  const confidence =
    typeof rawConf === 'number' && Number.isFinite(rawConf)
      ? clamp(rawConf > 1 ? rawConf / 100 : rawConf, 0, 1)
      : null

  return {
    id: item?.id ?? index + 1,
    finding,
    category,
    label,
    confidence,
    box: {
      x: Number(xPct.toFixed(1)),
      y: Number(yPct.toFixed(1)),
      width: Number(wPct.toFixed(1)),
      height: Number(hPct.toFixed(1)),
    },
  }
}

export function extractDetectionsFromDetails(source) {
  if (!source) return []

  if (Array.isArray(source.detections) && source.detections.length > 0) {
    return source.detections.map(parsePercentageDetection).filter(Boolean)
  }

  if (Array.isArray(source.anomalies) && source.anomalies.length > 0) {
    return source.anomalies.map(parseLegacyAnomalyToDetection).filter(Boolean)
  }

  if (Array.isArray(source.regions) && source.regions.length > 0) {
    return source.regions.map(parseLegacyAnomalyToDetection).filter(Boolean)
  }

  return []
}

export function normaliseBackendData(data) {
  const rawProb =
    typeof data.ai_probability === 'number'
      ? data.ai_probability
      : (data.is_ai_generated ? data.confidence_score : 1 - data.confidence_score) * 100

  const probability = Math.min(100, Math.max(0, Math.round(rawProb)))
  const exactAiProb = Math.min(100, Math.max(0, Number(rawProb.toFixed(1))))
  const exactNonAiProb =
    typeof data.non_ai_probability === 'number'
      ? Number(data.non_ai_probability.toFixed(1))
      : Number((100 - exactAiProb).toFixed(1))

  const threshold = typeof data.threshold === 'number' ? data.threshold : 65
  const isAiGenerated =
    typeof data.is_ai_generated === 'boolean' ? data.is_ai_generated : rawProb >= threshold

  let confidencePercent =
    typeof data.confidence_percent === 'number' ? Math.round(data.confidence_percent) : undefined
  if (confidencePercent === undefined && typeof data.model_confidence === 'string') {
    confidencePercent = CONFIDENCE_MAP[data.model_confidence.toLowerCase()]
  }

  const detections = isAiGenerated
    ? extractDetectionsFromDetails({
        detections: data.detections ?? data.details?.detections,
        anomalies: data.anomalies,
        regions: data.details?.regions,
      })
    : []

  const regions = detections.map((det) => ({
    id: `det-${det.id}`,
    x: det.box.x / 100,
    y: det.box.y / 100,
    w: det.box.width / 100,
    h: det.box.height / 100,
    finding: det.finding,
    category: det.category,
    label: det.label,
    confidence: det.confidence,
  }))

  const heatmap =
    typeof data.heatmap === 'string' && data.heatmap.startsWith('data:image/')
      ? data.heatmap
      : data.details?.heatmap ?? null

  const details = {
    breakdown: data.breakdown ?? data.details?.breakdown ?? null,
    detections,
    regions,
    heatmap,
    imageMeta: data.image_meta ?? data.details?.imageMeta ?? null,
    modelInfo: data.model_info ?? data.details?.modelInfo ?? null,
  }

  return {
    scanId: data.scan_id ?? null,
    timestamp: data.timestamp ?? null,
    probability,
    exactAiProb,
    exactNonAiProb,
    isAiGenerated,
    threshold,
    classification: data.classification ?? null,
    modelConfidence: data.model_confidence ?? null,
    confidencePercent,
    verdictText: data.verdict_text ?? null,
    modelFile: data.model_file ?? null,
    isFallbackModel: data.is_final_model === false,
    modelWarning: data.model_warning ?? null,
    detections,
    details,
  }
}

export async function detectImage(file, { signal } = {}) {
  const data = await scanProductImage(file, { signal })
  if (!data) {
    throw new Error('Respons server kosong atau tidak sesuai format.')
  }
  return normaliseBackendData(data)
}
