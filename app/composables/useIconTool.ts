import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { exportIcon } from '~~/utils/icon-export'
import { downloadBlob } from '~~/utils/file'
import { readPngDimensions, validImageDimensions } from '~~/utils/image-limits'
import { useI18n } from '~/composables/useI18n'
import type { Language } from '~~/shared/language'

interface ExportRecord { id: string; filename: string; format: 'icns' | 'png-set'; bytes: number; timestamp: string }

export function useIconTool(locale: () => Language | undefined) {
const MAX_FILE_BYTES = 10 * 1024 * 1024
const { t, currentLang } = useI18n(locale)

const file = ref<File | null>(null)
const fileDimensions = ref<{ width: number; height: number } | null>(null)
const customBaseName = ref('')
const editingName = ref(false)

const conversionType = ref<'icns' | 'png-set'>('icns')
const showOptions = ref(false)
const useRoundedCorners = ref(true)
const useSafePadding = ref(true)
const pngPreset = ref<'extension' | 'macos'>('extension')
const showSettings = ref(false)

const isConverting = ref(false)
const error = ref<string | null>(null)
const exportsHistory = ref<ExportRecord[]>([])

const activeLocale = computed(() => locale() ?? currentLang.value)

const formatNumber = (val: number, digits = 1) => {
  try {
    return new Intl.NumberFormat(activeLocale.value, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(val)
  } catch {
    return val.toFixed(digits)
  }
}

let bitmap: ImageBitmap | null = null
let selection = 0
const lifetime = new AbortController()
let decoding: Promise<void> = Promise.resolve()

const acceptPngFile = async (candidate: File | undefined | null) => {
  if (!candidate || isConverting.value) return
  const current = ++selection
  if (candidate.size > MAX_FILE_BYTES) {
    error.value = t('tool.errorTooLarge', { maxMb: 10 })
    return
  }
  try {
    const dimensions = await readPngDimensions(candidate)
    if (current !== selection) return
    if (!validImageDimensions(dimensions.width, dimensions.height)) {
      error.value = t('tool.errorDimensions')
      return
    }
    // Serialize decodes so rapid drops never allocate several full-size bitmaps at once.
    const previous = decoding
    let release!: () => void
    decoding = new Promise<void>((resolve) => { release = resolve })
    await previous
    try {
      if (current !== selection) return
      bitmap?.close()
      bitmap = null
      file.value = null
      fileDimensions.value = null
      const decoded = await createImageBitmap(candidate, { imageOrientation: 'from-image' })
      if (current !== selection || lifetime.signal.aborted) {
        decoded.close()
        return
      }
      if (!validImageDimensions(decoded.width, decoded.height)) {
        decoded.close()
        error.value = t('tool.errorDimensions')
        return
      }
      bitmap = decoded
      fileDimensions.value = { width: decoded.width, height: decoded.height }
    } finally {
      release()
    }
  } catch {
    if (current === selection) error.value = t('tool.errorNotPng')
    return
  }
  file.value = candidate
  customBaseName.value = candidate.name.replace(/\.[^/.]+$/, '') || 'icon'
  editingName.value = false
  error.value = null
}

const clearCurrentFile = () => {
  if (isConverting.value) return
  selection++
  bitmap?.close()
  bitmap = null
  file.value = null
  fileDimensions.value = null
  customBaseName.value = ''
  editingName.value = false
  error.value = null
}

const pushExportHistory = (filename: string, format: 'icns' | 'png-set', bytes: number) => {
  let timeStr = ''
  try {
    timeStr = new Intl.DateTimeFormat(activeLocale.value, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date())
  } catch {
    timeStr = new Date().toTimeString().slice(0, 8)
  }
  exportsHistory.value.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    filename,
    format,
    bytes,
    timestamp: timeStr,
  })
  if (exportsHistory.value.length > 6) {
    exportsHistory.value.length = 6
  }
}

const convert = async () => {
  if (!file.value || !bitmap || isConverting.value) return
  selection++

  isConverting.value = true
  error.value = null

  try {
    const rawName = customBaseName.value.trim() || file.value.name.replace(/\.[^/.]+$/, '') || 'icon'
    const safeFilename = rawName.replace(/[\\/:*?"<>|]/g, '-')

    const format = conversionType.value
    const blob = await exportIcon(file.value, bitmap, {
      format, preset: pngPreset.value, rounded: useRoundedCorners.value, padding: useSafePadding.value,
    }, lifetime.signal)
    if (lifetime.signal.aborted) return
    if (!blob) throw new Error(t('tool.errorIcnsFailed'))
    const outputName = format === 'icns' ? `${safeFilename}.icns` : `${safeFilename}-icons.zip`
    downloadBlob(blob, outputName)
    pushExportHistory(outputName, format, blob.size)
  } catch (e: unknown) {
    if (lifetime.signal.aborted) return
    console.error(e)
    error.value = e instanceof Error && e.message ? e.message : t('tool.errorConvertFailed')
  } finally {
    isConverting.value = false
  }
}

onBeforeUnmount(() => {
  selection++
  lifetime.abort()
  bitmap?.close()
  bitmap = null
})

watch(activeLocale, () => {
  error.value = null
})

return { t, file, fileDimensions, customBaseName, editingName, conversionType, showOptions, useRoundedCorners, useSafePadding, pngPreset, showSettings, isConverting, error, exportsHistory, formatNumber, clearCurrentFile, acceptPngFile, convert }
}
