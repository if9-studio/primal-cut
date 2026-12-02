<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  LANGUAGE_LABELS,
  normalizeLanguage,
  normalizeLanguagePreference,
  type Language,
  type LanguagePreference,
} from '~~/shared/language'
import { parsePublicSeoPath, siteLocalePath, type PublicBarePath } from '~~/shared/site-routes'
import { useI18n } from '~/composables/useI18n'
import UiIcon from './UiIcon.vue'
import LocaleSelectMenu from './LocaleSelectMenu.vue'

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

    <LocaleSelectMenu :open="open" :label="props.label" :full-width="props.fullWidth"
      :include-auto="props.includeAuto" :current-lang="currentLang" :active-value="activeValue"
      @select="selectOption" />
  </div>
</template>
