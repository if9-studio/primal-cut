import { DEFAULT_FALLBACK_LANGUAGE, PLURAL_ONE_LANGUAGES, type Language } from './language'

/** 单遍替换 `{name}` 具名占位符，避免动态值中自带 `{...}` 被二次误解析。 */
export function formatMessage(
  template: string,
  params?: Readonly<Record<string, string | number | null | undefined>>,
): string {
  if (!params) return template
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) => {
    if (!Object.prototype.hasOwnProperty.call(params, key)) return full
    const val = params[key]
    return val === undefined || val === null ? '' : String(val)
  })
}

export function lookupNestedValue(root: unknown, dottedPath: string): unknown {
  let cursor: unknown = root
  for (const segment of dottedPath.split('.')) {
    if (!cursor || typeof cursor !== 'object' || !Object.prototype.hasOwnProperty.call(cursor, segment)) {
      return undefined
    }
    cursor = (cursor as Record<string, unknown>)[segment]
  }
  return cursor
}

export function lookupNestedString(root: unknown, dottedPath: string): string | undefined {
  const val = lookupNestedValue(root, dottedPath)
  return typeof val === 'string' ? val : undefined
}

export function resolveCatalogMessage(
  catalogs: Readonly<Record<Language, unknown>>,
  language: Language,
  path: string,
  params?: Readonly<Record<string, string | number | null | undefined>>,
): string {
  if (!Object.hasOwn(catalogs, language)) language = DEFAULT_FALLBACK_LANGUAGE
  const trySingular = Boolean(params && Number(params.count) === 1 && PLURAL_ONE_LANGUAGES.has(language))
  const singularPath = `${path}One`

  let raw: string | undefined
  if (trySingular) {
    raw = lookupNestedString(catalogs[language], singularPath)
  }
  if (raw === undefined) {
    raw = lookupNestedString(catalogs[language], path)
  }
  if (raw === undefined && trySingular) {
    raw = lookupNestedString(catalogs[DEFAULT_FALLBACK_LANGUAGE], singularPath)
  }
  if (raw === undefined) {
    raw = lookupNestedString(catalogs[DEFAULT_FALLBACK_LANGUAGE], path)
  }
  if (raw === undefined) return path
  return formatMessage(raw, params)
}
