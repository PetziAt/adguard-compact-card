# Translations

## Supported languages

| Language | Code |
| -------- | ---- |
| English  | en   |
| German   | de   |

Planned: Spanish (es), Hebrew (he, RTL).

## Adding a language

1. Copy `src/translations/en.json` to `src/translations/<code>.json` and translate the values. Keep `{placeholders}` unchanged.
2. Import it in `src/localize/localize.ts` and add it to `languages` (alphabetical).
3. Add the language to the key-parity test in `test/localize/localize.spec.ts`.
4. Run `yarn pass`.

Switch and sensor names are not translated here: the card shows the entity names Home Assistant provides in the user's language.
