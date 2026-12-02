import en from '../Locales/en.json'
import de from '../Locales/de.json'
import es from '../Locales/es.json'
import fr from '../Locales/fr.json'
import ptBR from '../Locales/pt-BR.json'
import ru from '../Locales/ru.json'
import ja from '../Locales/ja.json'
import ko from '../Locales/ko.json'
import zhCN from '../Locales/zh-CN.json'
import zhTW from '../Locales/zh-TW.json'
import { lookupNestedValue, resolveCatalogMessage, type Language } from './language'

export type LocaleCatalog = typeof zhCN

export const messages: Readonly<Record<Language, LocaleCatalog>> = {
  'en': en,
  'de': de,
  'es': es,
  'fr': fr,
  'pt-BR': ptBR,
  'ru': ru,
  'ja': ja,
  'ko': ko,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
}

export function catalogFor(locale: Language): LocaleCatalog {
  return Object.hasOwn(messages, locale) ? messages[locale] : messages.en
}

export function tFor(
  locale: Language,
  path: string,
  params?: Readonly<Record<string, string | number | null | undefined>>,
): string {
  return resolveCatalogMessage(messages, locale, path, params)
}

export function listFor<T>(locale: Language, path: string): T[] {
  const val = lookupNestedValue(catalogFor(locale), path)
  return Array.isArray(val) ? (val as T[]) : []
}

