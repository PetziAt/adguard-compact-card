# Translations

The card's own texts live in `src/translations/<code>.json`. Codes follow
Home Assistant's language codes (`de`, `pt-BR`, `zh-Hans`, …); a regional
variant falls back to its base language (`de-AT` → `de`), then to English.

## Status

| Language | Code | Status    | Reviewed by |
| -------- | ---- | --------- | ----------- |
| English  | `en` | ✅ source | –           |
| German   | `de` | ✅ native | @PetziAt    |

Status values: **✅ native** (written or reviewed by a native speaker) · **🤖 machine** (machine-translated, review wanted) · **🚧 incomplete**

Planned languages and their order: see [`ROADMAP.md`](ROADMAP.md).

## Help as a native speaker

**Without Git:** open a [translation issue](https://github.com/PetziAt/adguard-compact-card/issues/new?template=translation.yml), name the language and paste your corrections. That's all.

**With a pull request:**

1. Edit `src/translations/<code>.json`. Keep the keys and every `{placeholder}` (e.g. `{minutes}`, `{name}`) unchanged; only translate the values.
2. Run `yarn test`. It checks that your language has exactly the keys of `en.json` and the same placeholders.
3. Open the pull request and mention whether you are a native speaker. After the merge the language is marked ✅ above.

What to translate, and what not:

- **Translate:** everything under `card` and `editor`, including `card.entity` (the names of the AdGuard switches and sensors).
- **Not needed:** names of entities a user renamed and HA's own editor fields (actions, color picker) – those come from Home Assistant.
- Keep it short: labels sit in small tiles and buttons. Hyphenation is automatic.

## Adding a new language (maintainers)

1. Copy `src/translations/en.json` to `src/translations/<code>.json` and translate it.
2. Import it in `src/localize/localize.ts` and add it to `languages` (alphabetical).
3. Add the row to the status table above.
4. Run `yarn pass`.
