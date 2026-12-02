<script setup lang="ts">
import { LANGUAGES as displayedLocales, LANGUAGE_LABELS, type Language, type LanguagePreference } from '~~/shared/language'
import { useI18n } from '~/composables/useI18n'
import UiIcon from './UiIcon.vue'
const props = defineProps<{ open: boolean; label: string; fullWidth: boolean; includeAuto: boolean; currentLang: Language; activeValue: LanguagePreference }>()
const emit = defineEmits<{ select: [value: LanguagePreference] }>()
const { t } = useI18n(() => props.currentLang)
</script>
<template>
    <div
      v-show="open"
      role="menu"
      :aria-label="label"
      class="absolute top-full z-50 mt-2 min-w-[10.5rem] rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.14)]"
      :class="fullWidth ? 'left-0 w-full' : 'right-0'"
    >
      <button
        v-if="includeAuto"
        type="button"
        role="menuitemradio"
        :aria-checked="activeValue === 'auto'"
        :aria-current="activeValue === 'auto' ? 'true' : undefined"
        :lang="currentLang"
        class="flex h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-left text-sm outline-none transition-colors"
        :class="activeValue === 'auto'
          ? 'bg-black/[0.05] font-medium text-slate-900'
          : 'text-slate-600 hover:bg-black/[0.04] hover:text-slate-900'"
        @click="emit('select', 'auto')"
      >
        <span class="whitespace-nowrap">{{ t('settings.languageAuto') }}</span>
        <UiIcon
          v-if="activeValue === 'auto'"
          name="check"
          :size="14"
          :stroke-width="2"
          class="shrink-0 text-slate-900"
        />
      </button>

      <hr
        v-if="includeAuto"
        role="separator"
        class="mx-1 my-1 h-px border-0 bg-slate-200/80"
      />

      <button
        v-for="loc in displayedLocales"
        :key="loc"
        type="button"
        role="menuitemradio"
        :aria-checked="loc === activeValue"
        :aria-current="loc === activeValue ? 'true' : undefined"
        :lang="loc"
        class="flex h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-left text-sm outline-none transition-colors"
        :class="loc === activeValue
          ? 'bg-black/[0.05] font-medium text-slate-900'
          : 'text-slate-600 hover:bg-black/[0.04] hover:text-slate-900'"
        @click="emit('select', loc)"
      >
        <span class="whitespace-nowrap">{{ LANGUAGE_LABELS[loc] }}</span>
        <UiIcon
          v-if="loc === activeValue"
          name="check"
          :size="14"
          :stroke-width="2"
          class="shrink-0 text-slate-900"
        />
      </button>
    </div>
</template>
