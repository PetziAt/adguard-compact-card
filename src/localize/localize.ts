import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import type { TranslationKey } from '@type/locale';

import * as de from '../translations/de.json';
import * as en from '../translations/en.json';
// Import other languages as needed above this line and in order

// Define supported languages
const languages: Record<string, unknown> = {
  de: de,
  en: en,
  // Add more languages here in order
};

/** Translations of the user's language: exact (de-AT), then base (de) */
const forLanguage = (language: string | undefined): unknown =>
  language
    ? (languages[language] ?? languages[language.split('-')[0]!])
    : undefined;

/**
 * Localize a string based on the user's language preference, falling back
 * to English, then to the key itself. `{placeholders}` are replaced from `vars`.
 * @param hass - Home Assistant object (language)
 * @param key - Translation key
 * @param vars - Placeholder values, e.g. `{ name: 'Filtering' }`
 * @returns The localized string
 */
export const localize = (
  hass: HomeAssistant,
  key: TranslationKey,
  vars: Record<string, string | number> = {},
): string => {
  const translated =
    getNestedTranslation(forLanguage(hass.language), key) ??
    getNestedTranslation(languages.en, key) ??
    key;

  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replaceAll(`{${k}}`, String(v)),
    translated,
  );
};

/**
 * Name of an AdGuard entity in the user's language.
 *
 * HA builds entity names in the server language, so a German server shows
 * "Schutz" to an English user. If the name is still one of the integration's
 * default names (in any language we know), the card's own translation for the
 * `translation_key` is used. Any other name was set by the user and is kept.
 * @param hass - Home Assistant object (language)
 * @param name - Name HA provides (device prefix already stripped)
 * @param translationKey - Entity translation key
 * @returns The name to show
 */
export const entityName = (
  hass: HomeAssistant,
  name: string,
  translationKey: string | undefined,
): string => {
  if (!translationKey) return name;
  const path = `card.entity.${translationKey}`;
  const defaults = Object.values(languages)
    .map((lang) => getNestedTranslation(lang, path)?.toLowerCase())
    .filter((n): n is string => n !== undefined);
  if (!defaults.includes(name.trim().toLowerCase())) return name;
  return localize(hass, path as TranslationKey);
};

// Helper function to safely navigate nested objects
function getNestedTranslation(obj: unknown, path: string): string | undefined {
  if (!obj) return undefined;

  const keys = path.split('.');
  let result: unknown = obj;

  for (const key of keys) {
    if (result === undefined || result === null || typeof result !== 'object') {
      return undefined;
    }
    result = (result as Record<string, unknown>)[key];
  }

  return typeof result === 'string' ? result : undefined;
}
