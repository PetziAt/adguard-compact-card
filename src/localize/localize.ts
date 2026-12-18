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
    getNestedTranslation(languages[hass.language], key) ??
    getNestedTranslation(languages.en, key) ??
    key;

  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replaceAll(`{${k}}`, String(v)),
    translated,
  );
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
