<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  LANGUAGES,
  LANGUAGE_LABELS,
  normalizeLanguage,
  normalizeLanguagePreference,
  type Language,
  type LanguagePreference,
} from '~~/shared/language'
import { parsePublicSeoPath, siteLocalePath, type PublicBarePath } from '~~/shared/site-routes'
import { useI18n } from '~/composables/useI18n'
import UiIcon from './UiIcon.vue'

const props = withDefaults(defineProps<{
  locale?: Language
  barePath?: PublicBarePath
  label: string
  variant?: 'icon' | 'field'
  includeAuto?: boolean
  fullWidth?: boolean
}>(), {
  locale: undefined,
  barePath: undefined,
  variant: 'icon',
  includeAuto: false,
  fullWidth: false,
})

const route = useRoute()
const { t, currentLang, languagePreference, setLanguage } = useI18n(() => props.locale)

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)

function handleOutsidePointerDown(event: Event) {
  if (!open.value || !rootRef.value) return
  if (event.target instanceof Node && !rootRef.value.contains(event.target)) {
    open.value = false
  }
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    open.value = false
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleOutsidePointerDown)
  document.addEventListener('keydown', handleDocumentKeydown)
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('pointerdown', handleOutsidePointerDown)
    document.removeEventListener('keydown', handleDocumentKeydown)
  }
})

const routeQueryLang = computed<Language | null>(() => {
  if (parsePublicSeoPath(route.path || '/').isPublicSeo) return null
  const raw = Array.isArray(route.query?.lang) ? route.query.lang[0] : route.query?.lang
  return normalizeLanguage(raw)
})

const activeValue = computed<LanguagePreference>(() => {
  if (props.includeAuto) return routeQueryLang.value ?? languagePreference.value
  return props.locale ?? currentLang.value
})

const activeFieldLabel = computed(() => {
  if (props.includeAuto && activeValue.value === 'auto') {
    return t('settings.languageAuto')
  }
  const lang = activeValue.value === 'auto' ? currentLang.value : activeValue.value
  return LANGUAGE_LABELS[lang]
})

const activeFieldLang = computed(() => {
  if (props.includeAuto && activeValue.value === 'auto') {
    return currentLang.value
  }
  return activeValue.value === 'auto' ? currentLang.value : activeValue.value
})

const displayedLocales: readonly Language[] = LANGUAGES

function selectOption(raw: LanguagePreference) {
  open.value = false

  if (props.includeAuto) {
    const pref = normalizeLanguagePreference(raw)
    if (!pref) return
    setLanguage(pref)
    const query = { ...route.query }
    if (pref === 'auto') {
      delete query.lang
    } else {
      query.lang = pref
    }
    void navigateTo({ path: route.path, query }, { replace: true })
    return
  }

  const next = normalizeLanguage(raw)
  if (!next || next === activeValue.value) return

  const parsed = parsePublicSeoPath(route.path || '/')
  const targetBare = props.barePath ?? (parsed.isPublicSeo ? (parsed.barePath as PublicBarePath) : null)

  if (targetBare) {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(route.query || {})) {
      if (k === 'lang' || v === undefined || v === null) continue
      if (Array.isArray(v)) {
        for (const item of v) {
          if (typeof item === 'string') params.append(k, item)
        }
      } else if (typeof v === 'string') {
        params.set(k, v)
      }
    }
    const qs = params.toString()
    const dest = siteLocalePath(targetBare, next)
    void navigateTo(qs ? `${dest}?${qs}` : dest)
    return
  }

  setLanguage(next)
  void navigateTo({ path: route.path, query: { ...route.query, lang: next } }, { replace: true })
}
</script>

<template>
  <div ref="rootRef" class="relative" :class="props.fullWidth ? 'w-full' : 'inline-flex'">
    <button
      v-if="props.variant === 'field'"
      type="button"
      :aria-label="props.label"
      :aria-expanded="open"
      aria-haspopup="menu"
      data-testid="locale-select"
      class="flex h-10 cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition-colors hover:border-slate-300 focus-visible:border-slate-500"
      :class="props.fullWidth ? 'w-full' : 'min-w-44'"
      @click="open = !open"
    >
      <span class="inline-flex min-w-0 items-center gap-2">
        <UiIcon name="globe" :size="15" :stroke-width="1.75" class="shrink-0 text-slate-400" />
        <span :lang="activeFieldLang" class="truncate">{{ activeFieldLabel }}</span>
      </span>
      <UiIcon
        name="chevron-down"
        :size="14"
        :stroke-width="1.75"
        class="shrink-0 text-slate-400 transition-transform"
        :class="{ 'rotate-180': open }"
      />
    </button>

    <button
      v-else
      type="button"
      :aria-label="props.label"
      :title="props.label"
      :aria-expanded="open"
      aria-haspopup="menu"
      data-testid="locale-select"
      class="inline-grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-transparent text-slate-700 opacity-80 outline-none transition-[opacity,border-color,background-color] hover:border-slate-200 hover:bg-slate-50 hover:opacity-100 focus-visible:border-slate-500 focus-visible:opacity-100"
      :class="{ 'border-slate-200 bg-slate-50 opacity-100': open }"
      @click="open = !open"
    >
      <UiIcon name="globe" :size="16" :stroke-width="1.75" />
    </button>

    <div
      v-show="open"
      role="menu"
      :aria-label="props.label"
      class="absolute top-full z-50 mt-2 min-w-[10.5rem] rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.14)]"
      :class="props.fullWidth ? 'left-0 w-full' : 'right-0'"
    >
      <button
        v-if="props.includeAuto"
        type="button"
        role="menuitemradio"
        :aria-checked="activeValue === 'auto'"
        :aria-current="activeValue === 'auto' ? 'true' : undefined"
        :lang="currentLang"
        class="flex h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-left text-sm outline-none transition-colors"
        :class="activeValue === 'auto'
          ? 'bg-black/[0.05] font-medium text-slate-900'
          : 'text-slate-600 hover:bg-black/[0.04] hover:text-slate-900'"
        @click="selectOption('auto')"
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
        v-if="props.includeAuto"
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
        @click="selectOption(loc)"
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
  </div>
</template>
