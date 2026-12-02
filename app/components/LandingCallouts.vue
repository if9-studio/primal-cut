<script setup lang="ts">
import { computed } from 'vue'
import { catalogFor } from '~/composables/useI18n'
import { WORKSPACE_ENTRY_PATH, siteLocalePath, type SiteLocale } from '~~/shared/site-routes'
import UiIcon from './UiIcon.vue'
const props = defineProps<{ locale: SiteLocale }>()
const c = computed(() => catalogFor(props.locale))
const vsCompareHref = computed(() => siteLocalePath('/vs-iconutil-image2icon', props.locale))
const workbenchHref = computed(() => props.locale !== 'en' ? `${WORKSPACE_ENTRY_PATH}?lang=${encodeURIComponent(props.locale)}` : WORKSPACE_ENTRY_PATH)
</script>
<template>
      <!-- Callouts: Comparison & Workbench -->
      <section class="grid gap-5 md:grid-cols-2">
        <div class="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/80 bg-white/90 p-6 sm:p-7">
          <div class="space-y-2">
            <h2 class="text-lg font-semibold text-slate-900">{{ c.landing.compareCalloutTitle }}</h2>
            <p class="text-sm leading-6 text-slate-600">{{ c.landing.compareCalloutBody }}</p>
          </div>
          <div>
            <NuxtLink
              :to="vsCompareHref"
              class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100"
            >
              <span>{{ c.landing.compareCalloutCta }}</span>
              <UiIcon name="external" :size="13" />
            </NuxtLink>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/80 bg-white/90 p-6 sm:p-7">
          <div class="space-y-2">
            <h2 class="text-lg font-semibold text-slate-900">{{ c.landing.workbenchCalloutTitle }}</h2>
            <p class="text-sm leading-6 text-slate-600">{{ c.landing.workbenchCalloutBody }}</p>
          </div>
          <div>
            <NuxtLink
              :to="workbenchHref"
              class="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
            >
              <span>{{ c.landing.workbenchCalloutCta }}</span>
              <UiIcon name="external" :size="13" />
            </NuxtLink>
          </div>
        </div>
      </section>
</template>
