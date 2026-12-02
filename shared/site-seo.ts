import { productNameFor } from './language'
import { DEFAULT_LD_DESCRIPTIONS } from './site-seo-descriptions'
import { SITE_ORIGIN, IF9_ORIGIN, SITE_DEFAULT_LOCALE, SITE_LOCALES, PUBLIC_BARE_PATHS, siteLocalePath, buildPrimalCutAlternates, type SiteLocale, type PublicBarePath } from './site-route-definitions'

export interface BuildPrimalCutJsonLdOptions {
  origin?: string
  locale?: SiteLocale
  barePath?: PublicBarePath
  title?: string
  description?: string
  faqItems?: ReadonlyArray<{ q: string; a: string }>
  breadcrumbName?: string
}

export function buildPrimalCutJsonLd(input: string | BuildPrimalCutJsonLdOptions = SITE_ORIGIN) {
  const opts: BuildPrimalCutJsonLdOptions = typeof input === 'string' ? { origin: input } : input
  const cleanOrigin = (opts.origin || SITE_ORIGIN).replace(/\/+$/, '')
  const locale = opts.locale ?? SITE_DEFAULT_LOCALE
  const barePath = opts.barePath ?? '/'
  const localProductName = productNameFor(locale)
  const appName = locale === 'zh-CN' || locale === 'zh-TW' ? `${localProductName} PrimalCut` : 'PrimalCut'
  const homeUrl = `${cleanOrigin}${siteLocalePath('/', locale)}`
  const pageUrl = `${cleanOrigin}${siteLocalePath(barePath, locale)}`
  const description = opts.description || DEFAULT_LD_DESCRIPTIONS[locale]

  const publisher = {
    '@type': 'Organization',
    '@id': `${IF9_ORIGIN}/#organization`,
    'name': 'if9 Studio',
    'legalName': 'IF9 Studio LLC',
    'url': `${IF9_ORIGIN}/`,
  }

  const softwareApp: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    'name': appName,
    'alternateName': 'PrimalCut',
    ...(opts.title ? { headline: opts.title } : {}),
    'description': description,
    'url': homeUrl,
    'inLanguage': locale,
    'applicationCategory': 'DesignApplication',
    'operatingSystem': 'Web, macOS, Windows, Linux',
    'offers': [
      {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'USD',
      },
    ],
    'author': {
      '@id': `${IF9_ORIGIN}/#organization`,
    },
    'publisher': publisher,
  }

  if (!opts.faqItems?.length && !(barePath !== '/' && opts.breadcrumbName)) {
    return softwareApp
  }

  const graph: Array<Record<string, unknown>> = [softwareApp]

  if (opts.faqItems && opts.faqItems.length > 0) {
    graph.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      'inLanguage': locale,
      'mainEntity': opts.faqItems.map((item) => ({
        '@type': 'Question',
        'name': item.q,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': item.a,
        },
      })),
    })
  }

  if (barePath !== '/' && opts.breadcrumbName) {
    graph.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': [
        { '@type': 'ListItem', 'position': 1, 'name': localProductName, 'item': homeUrl },
        { '@type': 'ListItem', 'position': 2, 'name': opts.breadcrumbName, 'item': pageUrl },
      ],
    })
  }

  return graph
}

export function buildRobotsTxt(origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '')
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /app',
    'Disallow: /api/',
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
    '',
  ].join('\n')
}

export function buildSitemapXml(origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '')
  const entries = PUBLIC_BARE_PATHS.flatMap((barePath) =>
    SITE_LOCALES.map((locale) => {
      const { canonical, alternates } = buildPrimalCutAlternates(barePath, locale, cleanOrigin)
      const altTags = alternates
        .map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${alt.href}" />`)
        .join('\n')
      return `  <url>\n    <loc>${canonical}</loc>\n${altTags}\n  </url>`
    }),
  ).join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    entries,
    '</urlset>',
    '',
  ].join('\n')
}

export function buildLlmsTxt(origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '')
  return [
    '# PrimalCut',
    '',
    '> Client-side PNG to macOS .icns and multi-size PNG icon generator. Applies Apple 22.37% rounded corners, 120px safe padding on a 1264x1264 canvas, and bicubic resampling directly in the browser without uploading files. Built by if9 (IF9 Studio LLC).',
    '',
    '## Key Pages (10 Languages)',
    `- [Overview — English](${cleanOrigin}/): Local PNG to macOS .icns converter and multi-size PNG ZIP exporter.`,
    `- [Comparison: PrimalCut vs iconutil CLI & Image2icon](${cleanOrigin}/vs-iconutil-image2icon): Side-by-side comparison of browser-based zero-install ICNS generation, Apple iconutil scripts, and native macOS desktop utilities.`,
    `- [Deutsch](${cleanOrigin}/de): Clientseitiger PNG-zu-macOS-.icns- und Multi-Size-PNG-Konverter ohne Datei-Upload.`,
    `- [Español](${cleanOrigin}/es): Conversor local en navegador de PNG a .icns de macOS y paquetes PNG multiresolución sin subir archivos.`,
    `- [Français](${cleanOrigin}/fr): Générateur local de PNG vers .icns macOS et jeux d’icônes PNG multi-tailles sans téléversement.`,
    `- [Português](${cleanOrigin}/pt-br): Conversor local de PNG para .icns do macOS e conjuntos PNG em vários tamanhos, sem envio de arquivos.`,
    `- [Русский](${cleanOrigin}/ru): Локальный конвертер PNG в .icns для macOS и наборы PNG разных размеров без загрузки файлов на сервер.`,
    `- [日本語](${cleanOrigin}/ja): ブラウザ完結型の PNG → macOS .icns・複数サイズ PNG アイコン生成ツール。`,
    `- [한국어](${cleanOrigin}/ko): 업로드 없이 브라우저에서 바로 처리하는 PNG → macOS .icns 및 다중 크기 PNG 아이콘 생성기.`,
    `- [简体中文（素裁）](${cleanOrigin}/zh-cn): 纯浏览器本地运行的 PNG 转 macOS .icns 与多尺寸 PNG 图标工具。`,
    `- [繁體中文（素裁）](${cleanOrigin}/zh-tw): 純瀏覽器本機運行的 PNG 轉 macOS .icns 與多尺寸 PNG 圖示工具。`,
    '- [if9 Studio](https://if9.cool/): Independent software studio behind PrimalCut, MasCopy, MOA, Firn, and Mioo.',
    '',
  ].join('\n')
}
