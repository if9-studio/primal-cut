<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { exportIcon } from '~~/utils/icon-export'
import IconPresetOptions from './IconPresetOptions.vue'
import { downloadBlob } from '~~/utils/file'
import { useI18n } from '~/composables/useI18n'
import type { Language } from '~~/shared/language'
import UiIcon from './UiIcon.vue'
import SettingsModal from './SettingsModal.vue'

interface ExportRecord {
  id: string
  filename: string
  format: 'icns' | 'png-set'
  bytes: number
  timestamp: string
}

const props = withDefaults(
  defineProps<{
    locale?: Language
    allowLanguageSetting?: boolean
  }>(),
  {
    locale: undefined,
    allowLanguageSetting: false,
  },
)

const MAX_FILE_BYTES = 10 * 1024 * 1024
const { t, currentLang } = useI18n(() => props.locale)

const file = ref<File | null>(null)
const fileDimensions = ref<{ width: number; height: number } | null>(null)
const customBaseName = ref('')
const editingName = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const conversionType = ref<'icns' | 'png-set'>('icns')
const showOptions = ref(false)
const useRoundedCorners = ref(true)
const useSafePadding = ref(true)
const pngPreset = ref<'extension' | 'macos'>('extension')
const showSettings = ref(false)

const isDragging = ref(false)
const isConverting = ref(false)
const error = ref<string | null>(null)
const exportsHistory = ref<ExportRecord[]>([])

const activeLocale = computed(() => props.locale ?? currentLang.value)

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

const acceptPngFile = async (candidate: File | undefined | null) => {
  if (!candidate || isConverting.value) return
  const current = ++selection
  if (candidate.size > MAX_FILE_BYTES) {
    error.value = t('tool.errorTooLarge', { maxMb: 10 })
    return
  }
  try {
    const signature = new Uint8Array(await candidate.slice(0, 8).arrayBuffer())
    const expected = [137, 80, 78, 71, 13, 10, 26, 10]
    if (current !== selection) return
    if (!expected.every((byte, i) => byte === signature[i])) {
      error.value = t('tool.errorNotPng')
      return
    }
    const decoded = await createImageBitmap(candidate)
    if (current !== selection) {
      decoded.close()
      return
    }
    bitmap?.close()
    bitmap = decoded
    fileDimensions.value = { width: decoded.width, height: decoded.height }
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
  if (fileInput.value) fileInput.value.value = ''
}

const handleDrop = (e: DragEvent) => {
  isDragging.value = false
  acceptPngFile(e.dataTransfer?.files[0])
}

const handleFileSelect = (e: Event) => {
  const target = e.target as HTMLInputElement
  acceptPngFile(target.files?.[0])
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
</script>

<template>
  <div class="w-full">
    <div class="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/85 shadow-[0_8px_40px_rgb(15,23,42,0.05)] backdrop-blur-xl transition-all duration-300">
      <div class="space-y-6 p-6 sm:p-8">
        <!-- Toolbar Header -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-xs text-slate-600">
            <UiIcon name="hard-drive" :size="14" class="text-sky-600" />
            <span>{{ t('landing.privacyBadge') }}</span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              :class="{ 'border-sky-300 bg-sky-50/60 text-sky-900': showOptions }"
              @click="showOptions = !showOptions"
            >
              <UiIcon name="sliders" :size="14" />
              <span>{{ t('tool.optionsToggle') }}</span>
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              :aria-label="t('nav.settings')"
              @click="showSettings = true"
            >
              <UiIcon name="settings" :size="14" />
              <span>{{ t('nav.settings') }}</span>
            </button>
          </div>
        </div>

        <!-- Drop Zone -->
        <div
          class="group relative cursor-pointer overflow-hidden rounded-2xl border border-dashed p-8 text-center transition-all duration-300 sm:p-10"
          :class="[
            isDragging
              ? 'scale-[1.01] border-sky-400 bg-sky-50/40'
              : 'border-slate-200 hover:border-sky-300 hover:bg-slate-50/60',
          ]"
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="handleDrop"
          @click="fileInput?.click()"
        >
          <input
            ref="fileInput"
            type="file"
            accept="image/png"
            class="hidden"
            @change="handleFileSelect"
          />

          <!-- Empty State -->
          <div v-if="!file" class="flex flex-col items-center space-y-4 transition-transform duration-300 group-hover:-translate-y-0.5">
            <div class="rounded-2xl border border-slate-100 bg-white p-4 text-slate-400 shadow-sm transition-all duration-300 group-hover:border-sky-100 group-hover:text-sky-600 group-hover:shadow-md">
              <UiIcon name="upload" :size="32" :stroke-width="1.5" />
            </div>
            <div class="space-y-1.5">
              <p class="text-base font-medium text-slate-700 sm:text-lg">{{ t('tool.dropTitle') }}</p>
              <p class="text-xs text-slate-500 sm:text-sm">{{ t('tool.dropSubtitle', { maxMb: 10 }) }}</p>
            </div>
          </div>

          <!-- File Selected State -->
          <div v-else class="flex flex-col items-center space-y-4">
            <div class="relative">
              <div class="rounded-2xl border border-emerald-100 bg-white p-4 text-emerald-600 shadow-sm">
                <UiIcon name="image" :size="32" :stroke-width="1.5" />
              </div>
              <button
                type="button"
                :aria-label="t('tool.clearFile')"
                :title="t('tool.clearFile')"
                class="absolute -top-2 -right-2 rounded-full border border-slate-200 bg-white p-1.5 text-slate-400 shadow-sm transition-colors hover:border-rose-200 hover:text-rose-600"
                @click.stop="clearCurrentFile"
              >
                <UiIcon name="trash" :size="13" />
              </button>
            </div>

            <div class="space-y-1">
              <p class="max-w-xs truncate text-base font-medium text-slate-800 sm:max-w-sm sm:text-lg">{{ file.name }}</p>
              <p v-if="fileDimensions" class="text-xs text-slate-500 tabular-nums sm:text-sm">
                {{ t('tool.fileMeta', { width: fileDimensions.width, height: fileDimensions.height, kb: formatNumber(file.size / 1024, 1) }) }}
              </p>
              <p v-else class="text-xs text-slate-500 tabular-nums sm:text-sm">
                {{ formatNumber(file.size / 1024, 1) }} {{ t('common.kbUnit') }}
              </p>
              <p class="text-xs text-emerald-700 tabular-nums">
                {{ t('tool.selectedFileCount', { count: 1 }) }}
              </p>
            </div>
          </div>
        </div>

        <!-- Output Filename Rename Bar (visible when file loaded) -->
        <div v-if="file" class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label for="primalcut-output-name" class="text-xs font-medium text-slate-600">
              {{ t('tool.renameLabel') }}
            </label>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-slate-500 transition-colors hover:bg-white hover:text-slate-800"
              :aria-label="t('tool.editNameAria')"
              @click="editingName = !editingName"
            >
              <UiIcon name="pencil" :size="13" />
              <span class="font-mono text-xs text-slate-700">{{ customBaseName || 'icon' }}</span>
            </button>
          </div>
          <div v-if="editingName" class="mt-2.5">
            <input
              id="primalcut-output-name"
              v-model="customBaseName"
              type="text"
              :placeholder="t('tool.renamePlaceholder')"
              class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 outline-none transition-colors focus:border-sky-400"
            />
          </div>
        </div>

        <IconPresetOptions
          v-model:conversion-type="conversionType"
          v-model:png-preset="pngPreset"
          v-model:rounded="useRoundedCorners"
          v-model:padding="useSafePadding"
          :locale="props.locale"
          :show-options="showOptions"
        />

        <!-- Error Message -->
        <div v-if="error" class="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-sm text-rose-700">
          <UiIcon name="alert" :size="18" class="shrink-0" />
          <span>{{ error }}</span>
        </div>

        <!-- Action Button -->
        <button
          type="button"
          :disabled="!file || isConverting"
          class="group relative flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-4 text-base font-medium text-white shadow-lg shadow-slate-200/60 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none sm:text-lg"
          @click="convert"
        >
          <UiIcon v-if="isConverting" name="loader" :size="20" class="animate-spin text-slate-300" />
          <UiIcon v-else name="download" :size="20" class="text-slate-300 transition-colors group-hover:text-white" />
          <span>{{ isConverting ? t('tool.convertingButton') : t('tool.convertButton') }}</span>
        </button>

        <!-- Session Export History -->
        <div v-if="exportsHistory.length > 0" class="space-y-2.5 border-t border-slate-100 pt-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="font-medium text-slate-600">
              {{ t('tool.recentTitle') }} · <span class="tabular-nums text-slate-500">{{ t('tool.queuedCount', { count: exportsHistory.length }) }}</span>
            </span>
            <button
              type="button"
              class="inline-flex items-center gap-1 text-slate-400 transition-colors hover:text-rose-600"
              @click="exportsHistory = []"
            >
              <UiIcon name="trash" :size="12" />
              <span>{{ t('tool.clearHistory') }}</span>
            </button>
          </div>
          <ul class="space-y-1.5">
            <li
              v-for="item in exportsHistory"
              :key="item.id"
              class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs text-slate-600"
            >
              <span class="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <UiIcon name="check-circle" :size="14" class="text-emerald-600" />
                <span>{{ item.filename }}</span>
              </span>
              <span class="font-mono text-[11px] text-slate-400 tabular-nums">
                {{ formatNumber(item.bytes / 1024, 1) }} {{ t('common.kbUnit') }} · {{ item.timestamp }}
              </span>
            </li>
          </ul>
        </div>

        <p class="text-center text-xs text-slate-400">
          {{ t('tool.localPrivacyNote') }}
        </p>
      </div>
    </div>

    <SettingsModal
      :open="showSettings"
      :locale="props.locale"
      :allow-language-setting="props.allowLanguageSetting"
      :rounded-corners="useRoundedCorners"
      :safe-padding="useSafePadding"
      :png-preset="pngPreset"
      @close="showSettings = false"
      @update:rounded-corners="useRoundedCorners = $event"
      @update:safe-padding="useSafePadding = $event"
      @update:png-preset="pngPreset = $event"
    />
  </div>
</template>
