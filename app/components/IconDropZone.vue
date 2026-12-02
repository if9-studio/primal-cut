<script setup lang="ts">
import { ref } from 'vue'
import type { Language } from '~~/shared/language'
import { useI18n } from '~/composables/useI18n'
import UiIcon from './UiIcon.vue'
const props = defineProps<{ file: File | null; fileDimensions: { width: number; height: number } | null; locale?: Language; formatNumber: (value: number, digits?: number) => string }>()
const emit = defineEmits<{ select: [file: File | undefined]; clear: [] }>()
const { t } = useI18n(() => props.locale)
const isDragging = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
function selectFile(event: Event) {
  const input = event.target as HTMLInputElement
  emit('select', input.files?.[0])
  input.value = ''
}
</script>
<template>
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
          @drop.prevent="isDragging = false; emit('select', $event.dataTransfer?.files[0])"
          @click="fileInput?.click()"
        >
          <input
            ref="fileInput"
            type="file"
            accept="image/png"
            class="hidden"
            @change="selectFile"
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
                @click.stop="emit('clear')"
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

</template>
