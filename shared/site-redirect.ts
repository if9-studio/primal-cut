import { normalizeLanguage } from './language'
import { parsePublicSeoPath, siteLocalePath, SITE_DEFAULT_LOCALE, type SiteLocale } from './site-route-definitions'

function parseLangQuery(value: unknown): SiteLocale | null {
  const raw = Array.isArray(value) ? value[0] : value
  return normalizeLanguage(raw)
}

/**
 * 统一计算服务端单跳 301 永久重定向目标：
 * 1. 公开 SEO 页携带 `/en`、`/en/*`、`/zh/*`、`/zh-CN/*`、`/zh-TW/*`、`/pt*`、`/ru-RU/*`、大小写前缀、尾部斜杠或 `?lang=` 查询参数时，单跳 301 收敛至规范路径；
 * 2. 严禁按 `Accept-Language` 对 `/` 做动态跳转；
 * 3. 非公开 SEO 页（`/app`、`/api/*`、`/_nuxt/*`）保持原样不拦截。
 */
export function resolvePrimalCutSeoRedirect(
  pathname: string,
  query: Record<string, unknown> = {},
  method = 'GET',
): { location: string; statusCode: 301 } | null {
  const upper = method.toUpperCase()
  if (upper !== 'GET' && upper !== 'HEAD') return null
  const rawWithoutQuery = (pathname.split('?')[0] || '/').trim() || '/'
  if (rawWithoutQuery.startsWith('/api/') || rawWithoutQuery.startsWith('/_nuxt/')) return null

  const parsed = parsePublicSeoPath(rawWithoutQuery)
  if (!parsed.isPublicSeo) return null

  const hasLangParam = Object.prototype.hasOwnProperty.call(query, 'lang')
  const queryLocale = parseLangQuery(query.lang)

  if (!parsed.needsPathNormalization && !hasLangParam) return null

  const targetLocale = queryLocale ?? parsed.locale ?? SITE_DEFAULT_LOCALE
  const destPath = siteLocalePath(parsed.barePath, targetLocale)

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (key === 'lang' || value === undefined || value === null) continue
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string') params.append(key, item)
      }
    } else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      params.set(key, String(value))
    }
  }
  const qs = params.toString()
  return {
    location: qs ? `${destPath}?${qs}` : destPath,
    statusCode: 301,
  }
}

