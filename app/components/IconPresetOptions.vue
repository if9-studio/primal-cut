<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Language } from '~~/shared/language'
import { PNG_SIZES } from '~~/utils/icon-export'
import { useI18n } from '~/composables/useI18n'
import UiIcon from './UiIcon.vue'

const props = defineProps<{ locale?: Language; showOptions: boolean }>()
const { t } = useI18n(() => props.locale)
const conversionType = defineModel<'icns' | 'png-set'>('conversionType', { required: true })
const pngPreset = defineModel<'extension' | 'macos'>('pngPreset', { required: true })
const useRoundedCorners = defineModel<boolean>('rounded', { required: true })
const useSafePadding = defineModel<boolean>('padding', { required: true })
const specViewMode = ref<'grid' | 'list'>('grid')
const activePngSizes = computed<readonly number[]>(() =>
  PNG_SIZES[pngPreset.value],
)

const activePngFileCount = computed(() =>
  activePngSizes.value.length + Number(pngPreset.value === 'extension'),
)

const targetSpecTags = computed<string[]>(() => {
  if (conversionType.value === 'icns') {
    const tags = ['ICNS', useSafePadding.value ? '1264 × 1264 px' : '1024 × 1024 px']
    if (useRoundedCorners.value) tags.push('22.37%')
    tags.push('Bicubic')
    return tags
  }
  const sizeTags = activePngSizes.value.map((s) => `${s} × ${s} px`)
  return pngPreset.value === 'extension' ? ['icon.png', ...sizeTags] : sizeTags
})
</script>

<template>
  <!-- Crop & Export Options Panel -->
  <div v-if="showOptions" class="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 sm:p-5">
    <div class="grid gap-3 sm:grid-cols-2">
      <label class="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300">
        <div class="min-w-0 space-y-0.5">
          <div class="text-sm font-medium text-slate-800">{{ t('tool.roundedCorners') }}</div>
          <div class="text-xs text-slate-500">{{ t('tool.roundedCornersHint') }}</div>
        </div>
        <input v-model="useRoundedCorners" type="checkbox" class="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900" />
      </label>

      <label
        class="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300"
        :class="{ 'opacity-60': conversionType !== 'icns' }"
      >
        <div class="min-w-0 space-y-0.5">
          <div class="text-sm font-medium text-slate-800">{{ t('tool.safePadding') }}</div>
          <div class="text-xs text-slate-500">{{ t('tool.safePaddingHint') }}</div>
        </div>
        <input v-model="useSafePadding" type="checkbox" :disabled="conversionType !== 'icns'" class="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900" />
      </label>
    </div>

    <div v-if="conversionType === 'png-set'" class="space-y-2">
      <p class="text-xs font-medium text-slate-600">{{ t('tool.pngPresetLabel') }}</p>
      <div class="grid gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          class="rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors"
          :class="pngPreset === 'extension' ? 'border-sky-300 bg-sky-50/60 font-medium text-sky-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'"
          @click="pngPreset = 'extension'"
        >
          {{ t('tool.presetExtension') }}
        </button>
        <button
          type="button"
          class="rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors"
          :class="pngPreset === 'macos' ? 'border-sky-300 bg-sky-50/60 font-medium text-sky-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'"
          @click="pngPreset = 'macos'"
        >
          {{ t('tool.presetMacApp') }}
        </button>
      </div>
      <p class="text-xs text-slate-500 tabular-nums">{{ t('tool.pngSizeCount', { count: activePngFileCount }) }}</p>
    </div>
  </div>

  <!-- Format Selection -->
  <div class="space-y-3">
    <label class="block text-xs font-medium text-slate-500">{{ t('tool.formatLabel') }}</label>
    <div class="grid gap-3.5 sm:grid-cols-2">
      <button
        type="button"
        class="group relative min-w-0 rounded-2xl border p-4 text-left transition-all duration-200 sm:p-5"
        :class="[
          conversionType === 'icns'
            ? 'border-sky-300 bg-sky-50/40 text-sky-950 shadow-sm'
            : 'border-slate-200 bg-white text-slate-600 hover:border-sky-200 hover:bg-slate-50/70',
        ]"
        @click="conversionType = 'icns'"
      >
        <div class="pr-4 text-base font-medium sm:text-lg">{{ t('tool.formatIcnsTitle') }}</div>
        <div class="mt-1 text-xs opacity-75">{{ t('tool.formatIcnsDesc') }}</div>
        <div v-if="conversionType === 'icns'" class="absolute top-4 right-4 h-2 w-2 rounded-full bg-sky-500"></div>
      </button>

      <button
        type="button"
        class="group relative min-w-0 rounded-2xl border p-4 text-left transition-all duration-200 sm:p-5"
        :class="[
          conversionType === 'png-set'
            ? 'border-sky-300 bg-sky-50/40 text-sky-950 shadow-sm'
            : 'border-slate-200 bg-white text-slate-600 hover:border-sky-200 hover:bg-slate-50/70',
        ]"
        @click="conversionType = 'png-set'"
      >
        <div class="pr-4 text-base font-medium sm:text-lg">{{ t('tool.formatPngTitle') }}</div>
        <div class="mt-1 text-xs opacity-75">{{ t('tool.formatPngDesc') }}</div>
        <div v-if="conversionType === 'png-set'" class="absolute top-4 right-4 h-2 w-2 rounded-full bg-sky-500"></div>
      </button>
    </div>
  </div>

  <!-- Output Specs Tags + Grid/List View Toggle -->
  <div class="space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="text-xs font-medium text-slate-500">{{ t('tool.specTagsTitle') }}</span>
      <div class="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
        <button
          type="button"
          :aria-label="t('tool.viewGrid')"
          :title="t('tool.viewGrid')"
          class="rounded-md p-1 transition-colors"
          :class="specViewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-700'"
          @click="specViewMode = 'grid'"
        >
          <UiIcon name="grid" :size="13" />
        </button>
        <button
          type="button"
          :aria-label="t('tool.viewList')"
          :title="t('tool.viewList')"
          class="rounded-md p-1 transition-colors"
          :class="specViewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-700'"
          @click="specViewMode = 'list'"
        >
          <UiIcon name="list" :size="13" />
        </button>
      </div>
    </div>

    <div
      :class="specViewMode === 'grid' ? 'flex flex-wrap gap-2' : 'space-y-1.5'"
    >
      <div
        v-for="tag in targetSpecTags"
        :key="tag"
        class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs text-slate-600 tabular-nums"
        :class="specViewMode === 'list' ? 'flex w-full justify-between' : ''"
      >
        <span class="inline-flex items-center gap-1">
          <UiIcon name="hash" :size="12" class="text-slate-400" />
          <span>{{ tag }}</span>
        </span>
      </div>
    </div>
  </div>
</template>
