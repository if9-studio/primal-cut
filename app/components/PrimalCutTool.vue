<script setup lang="ts">
import type { Language } from '~~/shared/language'
import { useIconTool } from '~/composables/useIconTool'
import IconPresetOptions from './IconPresetOptions.vue'
import IconDropZone from './IconDropZone.vue'
import UiIcon from './UiIcon.vue'
import SettingsModal from './SettingsModal.vue'

const props = withDefaults(defineProps<{ locale?: Language; allowLanguageSetting?: boolean }>(), {
  locale: undefined, allowLanguageSetting: false,
})
const { t, file, fileDimensions, customBaseName, editingName, conversionType, showOptions,
  useRoundedCorners, useSafePadding, pngPreset, showSettings, isConverting, error,
  exportsHistory, formatNumber, clearCurrentFile, acceptPngFile, convert } = useIconTool(() => props.locale)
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

        <IconDropZone :file="file" :file-dimensions="fileDimensions" :locale="props.locale"
          :format-number="formatNumber" @select="acceptPngFile" @clear="clearCurrentFile" />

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
