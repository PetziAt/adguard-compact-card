# AdGuard Compact Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories/)
[![Release](https://img.shields.io/github/v/release/PetziAt/adguard-compact-card)](https://github.com/PetziAt/adguard-compact-card/releases)
[![License: MIT](https://img.shields.io/github/license/PetziAt/adguard-compact-card)](LICENSE)

A compact Home Assistant dashboard card to monitor and control **AdGuard Home** – statistics, health and controls in about a quarter of the space of a classic AdGuard card.

![AdGuard Compact Card at night and during the day](https://raw.githubusercontent.com/PetziAt/adguard-compact-card/main/assets/hero.png)

Works with the **AdGuard Home core integration** – no extra integration, no card-mod, no other custom cards.

## Features

- **Statistics** – queries, blocked, percent and latency as tiles; colored (adjustable, darker at night) or plain; sortable; optional 24h sparklines from the recorder
- **Health bar** – appears only when something is wrong: unavailable entities, required switches turned off, latency above the thresholds, percent outside a range
- **Controls** – switches as tiles, showing active + required ones by default; **pause buttons** (5 / 15 min, configurable) via `adguard.pause_protection`; a second row to **update the filter lists** and **open the AdGuard Home web UI**
- **Two-step confirm** – turning protection off and pausing need a second tap (red "Confirm"), so nothing happens by accident
- **Several AdGuard instances** as tabs, with a health dot per instance
- **Version and update hint** in the header
- **Day / night** – follows Home Assistant's dark mode; look aligned with the [HA Server Health card](https://github.com/KroFR/ha-server-health-card)
- **Visual editor** for every option, **English and German** (more planned, see [Roadmap](ROADMAP.md))

## Screenshots

| Warning with details                                                                                                  | Pause with confirmation                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| ![Health bar with issue list](https://raw.githubusercontent.com/PetziAt/adguard-compact-card/main/assets/warning.png) | ![Pause button waiting for confirmation](https://raw.githubusercontent.com/PetziAt/adguard-compact-card/main/assets/confirm.png) |
| **Two AdGuard instances as tabs**                                                                                     | **Plain tiles, details open**                                                                                                    |
| ![Device tabs](https://raw.githubusercontent.com/PetziAt/adguard-compact-card/main/assets/tabs.png)                   | ![Details section](https://raw.githubusercontent.com/PetziAt/adguard-compact-card/main/assets/details.png)                       |

## Requirements

- Home Assistant 2026.6 or newer
- [AdGuard Home integration](https://www.home-assistant.io/integrations/adguard/) set up
- For sparklines: the AdGuard sensors must be recorded (see [Sparklines](#sparklines))

## Installation

### HACS

1. HACS → ⋮ → **Custom repositories** → `https://github.com/PetziAt/adguard-compact-card`, type **Dashboard**
2. Search for **AdGuard Compact Card** and download it
3. Reload the browser (clear the cache if the card does not appear)

### Manual

1. Download `adguard-compact-card.js` from the [latest release](https://github.com/PetziAt/adguard-compact-card/releases/latest)
2. Copy it to `/config/www/`
3. **Settings → Dashboards → ⋮ → Resources → Add resource**: URL `/local/adguard-compact-card.js`, type **JavaScript module**

## Quick start

Add the card in the dashboard editor (search for "AdGuard") and pick your AdGuard Home device – that's all. In YAML:

```yaml
type: custom:adguard-compact-card
device_id: ce76bd55d8e9587c90f289b0b3a7dddd
```

The device id is in the URL of the device page (**Settings → Devices & services → AdGuard Home → device**).

### Full example

```yaml
type: custom:adguard-compact-card
device_id: ce76bd55d8e9587c90f289b0b3a7dddd
title: AdGuard
stats: # order = display order
  - dns_queries_blocked_ratio
  - average_processing_speed
  - dns_queries
  - dns_queries_blocked
sparklines:
  - dns_queries_blocked_ratio
  - average_processing_speed
tile_style: colored
tile_colors:
  dns_queries: purple
switches: active
pause_durations: [5, 15, 60]
extra_actions: [refresh, admin]
admin_link: true
admin_urls:
  ce76bd55d8e9587c90f289b0b3a7dddd: https://adguard.example.com
expected_on: [protection, filtering, query_log]
thresholds:
  latency_warning: 30
  latency_critical: 150
  ratio_min: 5
collapsed_sections: [details]
```

## Options

| Option               | Default                                        | Description                                                                                                                                        |
| -------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `device_id`          | –                                              | AdGuard Home device (**required**). A list shows one tab per device.                                                                               |
| `title` / `icon`     | `AdGuard` / `mdi:shield-check`                 | Header                                                                                                                                             |
| `stats`              | all four                                       | `dns_queries`, `dns_queries_blocked`, `dns_queries_blocked_ratio`, `average_processing_speed` – order = display order (drag to sort in the editor) |
| `sparklines`         | percent, latency                               | Tiles with a 24h sparkline                                                                                                                         |
| `tile_style`         | `colored`                                      | `colored` or `plain`                                                                                                                               |
| `tile_colors`        | blue, red, orange, green                       | Per tile: HA color name (`red`, `teal`, …) or any CSS color                                                                                        |
| `switches`           | `active`                                       | `active` (on + required), `all`, `list`                                                                                                            |
| `switch_list`        | –                                              | Switches for `list` mode, in order: `protection`, `filtering`, `query_log`, `safe_browsing`, `parental`, `safe_search`, `dhcp`                     |
| `pause_durations`    | `[5, 15]`                                      | Pause buttons in minutes; `[]` hides them                                                                                                          |
| `extra_actions`      | `[refresh, admin]`                             | Second control row: `refresh` (update filters), `admin` (open AdGuard); `[]` hides the row                                                         |
| `admin_link`         | `false`                                        | Enables the admin button; until then it is greyed out                                                                                              |
| `admin_urls`         | URL from the integration                       | Admin URL per device id, e.g. your reverse proxy address                                                                                           |
| `expected_on`        | `[protection, filtering]`                      | Required switches: off → warning (protection → critical)                                                                                           |
| `thresholds`         | `latency_warning: 50`, `latency_critical: 200` | Plus optional `ratio_min` / `ratio_max` (%)                                                                                                        |
| `exclude_sections`   | –                                              | `header`, `health`, `statistics`, `switches`, `details`                                                                                            |
| `collapsed_sections` | `[details]`                                    | `statistics`, `switches`, `details`                                                                                                                |
| `exclude_entities`   | –                                              | Entities to leave out                                                                                                                              |
| `entity_order`       | –                                              | Order of switches and details (YAML only)                                                                                                          |
| `stat_actions`       | tap → more-info                                | `tap_action` / `hold_action` / `double_tap_action` for the tiles                                                                                   |

## How it works

### Health bar

Hidden while everything is fine. It shows **warning** or **critical** and lists the issues on tap:

| Check                                                        | Severity           |
| ------------------------------------------------------------ | ------------------ |
| An entity of the card is `unavailable` / `unknown`           | critical           |
| Protection is off (if in `expected_on`)                      | critical           |
| Another switch in `expected_on` is off                       | warning            |
| Latency ≥ `latency_critical` / ≥ `latency_warning`           | critical / warning |
| Percent below `ratio_min` or above `ratio_max` (only if set) | warning            |

Affected tiles get a colored border.

### Controls

- **Tap** toggles a switch, **hold** opens the entity's details.
- **Turning protection off** and the **pause buttons** need a second tap within 5 seconds: the button turns red ("Confirm"), the second tap runs it and shows "Sent".
- **Pause** calls `adguard.pause_protection`; AdGuard Home turns protection back on by itself afterwards. The buttons are greyed out while protection is already off and hidden if the service is not available.
- **Update filters** calls `adguard.refresh` with `force: true` (no confirmation) and reloads all filter lists. Hidden if the service is not available.
- **Open AdGuard** opens the web UI of the selected device. The URL comes from the integration (the address you set it up with, or the app page if AdGuard Home runs as a Home Assistant app) and can be changed per device. App pages open in place, other URLs in a new tab. The button stays greyed out until you enable it (`admin_link: true`) – the integration's address is often a LAN IP that doesn't work from outside.
- The second row has a subtle tint; change it with the CSS variable `--acc-extra-tint` (theme or card-mod).

### Sparklines

The card loads 24 hours of 5-minute averages from Home Assistant's recorder – one request for all tiles, every 5 minutes, paused while the browser tab is hidden. The tiles keep their height; the line sits behind the value.

- The sensors must be **recorded**. If they are excluded from the recorder, the tiles show the value only.
- `dns_queries` and `dns_queries_blocked` are totals over AdGuard's statistics interval (rolling), so their line is a slowly moving sum, not a rate. That's why only percent and latency have a sparkline by default.

### Several AdGuard Home instances

Give `device_id` a list. A tab bar below the header switches between the devices; each tab has a dot showing its health. Everything below belongs to the selected device. `adguard.pause_protection` has no device target, so with several devices the pause buttons are labelled "(all)" and pause every instance. The same goes for `adguard.refresh` ("Update filters (all)"). The admin button always opens the selected device.

### Languages

The card follows the language of your Home Assistant profile: English and German so far. Switch and sensor names are shown in your language as well, even if your server runs in another one – unless you renamed the entity yourself. More languages: [Roadmap](ROADMAP.md) · help as a native speaker: [Translations](TRANSLATIONS.md).

## Troubleshooting

| Problem                                      | Cause / fix                                                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Card not found after installing              | Reload the browser and clear its cache; check the resource under **Settings → Dashboards → Resources** |
| No sparklines                                | The sensors are not recorded – check `recorder: exclude` in your configuration                         |
| No pause buttons                             | `adguard.pause_protection` not available (update Home Assistant) or `pause_durations: []`              |
| "Open AdGuard" is grey                       | Enable it (`admin_link: true`); without a URL from the integration set one in `admin_urls`             |
| A switch is missing                          | Default `switches: active` shows only switches that are on plus `expected_on`; use `switches: all`     |
| Warning for a switch you turn off on purpose | Remove it from `expected_on`                                                                           |

## Contributing

Bugs and ideas: [issues](https://github.com/PetziAt/adguard-compact-card/issues/new/choose) · Translations: [TRANSLATIONS.md](TRANSLATIONS.md) · Code: [CONTRIBUTING.md](CONTRIBUTING.md) · Plans: [ROADMAP.md](ROADMAP.md)

## Credits

Based on [homeassistant-extras/adguard-card](https://github.com/homeassistant-extras/adguard-card) by Patrick Masters (MIT), itself a fork of [pi-hole-card](https://github.com/homeassistant-extras/pi-hole-card). Look and UX ideas from [KroFR/ha-server-health-card](https://github.com/KroFR/ha-server-health-card) and [Marlboro62/serveur-ha-card](https://github.com/Marlboro62/serveur-ha-card) (no code taken).

## License

[MIT](LICENSE)
