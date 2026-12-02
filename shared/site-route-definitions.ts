// 素裁 PrimalCut 公开官网 10 语言路径路由、单跳 301 归一化、边缘缓存洁净度、Hreflang 矩阵与 Schema.org 结构化数据契约。
// 纯函数无外部依赖：供服务端中间件、前端视图与裸 Node 单测直接导入。

import { LANGUAGES } from './language'

export const SITE_ORIGIN = 'https://primal-cut.if9.cool'
export const IF9_ORIGIN = 'https://if9.cool'

export const SITE_LOCALES = LANGUAGES
export type SiteLocale = (typeof SITE_LOCALES)[number]
export const SITE_DEFAULT_LOCALE: SiteLocale = 'en'

export const SITE_LOCALE_SEGMENTS: Readonly<Record<SiteLocale, string>> = {
  'en': '',
  'de': 'de',
  'es': 'es',
  'fr': 'fr',
  'pt-BR': 'pt-br',
  'ru': 'ru',
  'ja': 'ja',
  'ko': 'ko',
  'zh-CN': 'zh-cn',
  'zh-TW': 'zh-tw',
}

const SEGMENT_TO_SITE_LOCALE: Readonly<Record<string, SiteLocale>> = {
  'en': 'en',
  'de': 'de',
  'es': 'es',
  'fr': 'fr',
  'pt': 'pt-BR',
  'pt-br': 'pt-BR',
  'pt-pt': 'pt-BR',
  'ru': 'ru',
  'ru-ru': 'ru',
  'ja': 'ja',
  'ko': 'ko',
  'zh': 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-sg': 'zh-CN',
  'zh-tw': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-mo': 'zh-TW',
  'zh-hant': 'zh-TW',
}

export const PUBLIC_BARE_PATHS = ['/', '/vs-iconutil-image2icon'] as const
export type PublicBarePath = (typeof PUBLIC_BARE_PATHS)[number]

export const WORKSPACE_ENTRY_PATH = '/app'

export function isPublicBarePath(barePath: string): barePath is PublicBarePath {
  return (PUBLIC_BARE_PATHS as readonly string[]).includes(barePath)
}

/** 校验动态路由 `[locale]` 首段：仅放行规范小写非默认公开语言前缀（9 语），其余抛 404。 */
export function parseSiteLocaleSegment(segment: unknown): SiteLocale | null {
  if (typeof segment !== 'string') return null
  const trimmed = segment.trim()
  if (!trimmed || trimmed !== trimmed.toLowerCase()) return null
  for (const locale of SITE_LOCALES) {
    if (locale === SITE_DEFAULT_LOCALE) continue
    if (SITE_LOCALE_SEGMENTS[locale] === trimmed) return locale
  }
  return null
}

export function normalizePathname(pathname: string): string {
  const raw = (pathname.split('?')[0] || '/').trim()
  if (!raw || raw === '/') return '/'
  const withLead = raw.startsWith('/') ? raw : `/${raw}`
  return withLead.length > 1 ? withLead.replace(/\/+$/, '') : '/'
}

export interface ParsedSeoPath {
  locale: SiteLocale | null
  barePath: string
  isPublicSeo: boolean
  /** 携带了 `/en`、`/zh`、`/zh-CN`、`/zh-TW`、大写或尾部斜杠等非规范前缀，需 301 归一化 */
  needsPathNormalization: boolean
}

export function parsePublicSeoPath(pathname: string): ParsedSeoPath {
  const rawWithoutQuery = (pathname.split('?')[0] || '/').trim() || '/'
  const hasTrailingSlash = rawWithoutQuery.length > 1 && rawWithoutQuery.endsWith('/')
  const clean = normalizePathname(pathname)
  if (clean === '/') {
    return { locale: SITE_DEFAULT_LOCALE, barePath: '/', isPublicSeo: true, needsPathNormalization: false }
  }
  const parts = clean.slice(1).split('/')
  const rawFirst = parts[0]!
  const lowerFirst = rawFirst.toLowerCase()
  const matched = SEGMENT_TO_SITE_LOCALE[lowerFirst]
    ?? (lowerFirst.startsWith('pt-') ? 'pt-BR' : lowerFirst.startsWith('ru-') ? 'ru' : null)
  if (matched) {
    const rest = parts.length > 1 ? `/${parts.slice(1).join('/')}` : '/'
    if (isPublicBarePath(rest)) {
      const canonicalSeg = SITE_LOCALE_SEGMENTS[matched]
      return {
        locale: matched,
        barePath: rest,
        isPublicSeo: true,
        needsPathNormalization: rawFirst !== canonicalSeg || hasTrailingSlash,
      }
    }
  }
  if (isPublicBarePath(clean)) {
    return {
      locale: SITE_DEFAULT_LOCALE,
      barePath: clean,
      isPublicSeo: true,
      needsPathNormalization: hasTrailingSlash,
    }
  }
  return { locale: null, barePath: clean, isPublicSeo: false, needsPathNormalization: false }
}

export function siteLocalePath(barePath: string, locale: SiteLocale = SITE_DEFAULT_LOCALE): string {
  const parsed = parsePublicSeoPath(barePath)
  const targetBare = parsed.isPublicSeo ? parsed.barePath : normalizePathname(barePath)
  if (!isPublicBarePath(targetBare)) return targetBare
  const seg = SITE_LOCALE_SEGMENTS[locale]
  if (!seg) return targetBare
  return targetBare === '/' ? `/${seg}` : `/${seg}${targetBare}`
}

/** 返回全部 20 条公开规范 HTML 路径（10 语言 × 2 个公开页面），供边缘缓存与自动化测试枚举。 */
export function listAllPublicSeoPaths(): string[] {
  return PUBLIC_BARE_PATHS.flatMap((barePath) =>
    SITE_LOCALES.map((locale) => siteLocalePath(barePath, locale)),
  )
}

export const PUBLIC_SITE_PATHS: readonly string[] = listAllPublicSeoPaths()

export function isPublicSitePath(pathname: string): boolean {
  const clean = normalizePathname(pathname)
  return PUBLIC_SITE_PATHS.includes(clean)
}

export { resolvePrimalCutSeoRedirect } from './site-redirect'

/** 匿名无 Cookie 访问公开路径零 Vary: Cookie、零 Set-Cookie，仅下发纯净公共缓存头。 */
export function siteCacheHeaders(): Record<string, string> {
  return {
    'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
  }
}

export interface AlternateLink {
  hreflang: string
  href: string
}

export function buildPrimalCutAlternates(
  barePath: PublicBarePath,
  currentLocale: SiteLocale,
  origin = SITE_ORIGIN,
): { canonical: string; alternates: AlternateLink[] } {
  const clean = origin.replace(/\/+$/, '')
  const canonical = `${clean}${siteLocalePath(barePath, currentLocale)}`
  const alternates: AlternateLink[] = SITE_LOCALES.map((locale) => ({
    hreflang: locale,
    href: `${clean}${siteLocalePath(barePath, locale)}`,
  }))
  alternates.push({
    hreflang: 'x-default',
    href: `${clean}${siteLocalePath(barePath, SITE_DEFAULT_LOCALE)}`,
  })
  return { canonical, alternates }
}

/** 构造指向主站 `if9.cool` 同语种规范路径的纯净链接（避免 `?lang=` 301 跳转）。 */
export function if9HubHref(locale: SiteLocale, barePath = '/'): string {
  const clean = barePath.startsWith('/') ? barePath : `/${barePath}`
  const seg = SITE_LOCALE_SEGMENTS[locale]
  if (!seg) return `${IF9_ORIGIN}${clean}`
  return clean === '/' ? `${IF9_ORIGIN}/${seg}` : `${IF9_ORIGIN}/${seg}${clean}`
}

