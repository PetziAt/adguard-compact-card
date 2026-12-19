# Roadmap

Plans for **AdGuard Compact Card**. Bugs, ideas and translation fixes go to the
[issue tracker](https://github.com/PetziAt/adguard-compact-card/issues); technical
details live in [`docs/design.md`](docs/design.md).

Status: ✅ done · 🚧 in progress · ⏳ planned

## ✅ 0.1 – 0.4 Compact layout

- ✅ Header with version and update hint, no footer
- ✅ Health bar (only when there is an issue): unavailable entities, required switches off, latency thresholds, optional percent range
- ✅ Collapsible sections Statistics / Controls / Details (HA Server Health card look)
- ✅ Stat tiles: colored (adjustable, darker at night) or plain, sortable, 24h sparklines from recorder statistics
- ✅ Controls: active / all / selected switches, pause buttons via `adguard.pause_protection`, two-step confirm
- ✅ Several AdGuard Home devices as tabs
- ✅ English and German, entity names in the user language
- ✅ 0.4.3: second control row – update filters (`adguard.refresh`), open the AdGuard Home web UI

## ⏳ 0.5 Entity names from Home Assistant

- ⏳ Load the official AdGuard entity names via `frontend/get_translations` (server and user language) instead of keeping them in the card's translation files
- ⏳ Placeholder check for translations in CI

## ⏳ 0.6 Translations, batch 1

- ⏳ French (fr), Dutch (nl), Spanish (es), Italian (it)

## ⏳ 0.7 Translations, batch 2

- ⏳ Chinese simplified (zh-Hans), Portuguese (pt, pt-BR), Polish (pl), Swedish (sv), Russian (ru), Czech (cs)

## ⏳ 0.8 Translations, batch 3

- ⏳ Danish (da), Norwegian Bokmål (nb), Romanian (ro), Ukrainian (uk), Hungarian (hu), Finnish (fi), Japanese (ja), Slovak (sk)

## ⏳ 0.9 Right-to-left

- ⏳ RTL layout check (tabs, chevrons, indentation, confirm buttons; sparklines stay left-to-right)
- ⏳ Hebrew (he)

## ⏳ 1.0 HACS default repository

- ⏳ Stable release, screenshots (day / night) in the README
- ⏳ Submission to the HACS default repositories

Order of the languages follows the number of Home Assistant installations per language.
Machine translations are marked in [`TRANSLATIONS.md`](TRANSLATIONS.md) until a native speaker has reviewed them.
