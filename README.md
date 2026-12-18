# AdGuard Compact Card

Compact Home Assistant Lovelace card to monitor and control **AdGuard Home** (core integration).

> **Status:** early development (v0.1.0). Not released yet.

## Goals

- Takes about a quarter of the height of the original adguard-card
- Compact stat tiles with 24h sparklines (recorder statistics, 5-minute resolution)
- Health bar (healthy / warning / critical): unavailable entities, required switches turned off, latency thresholds
- Switches as tile chips, `active | all | list` modes; confirm before turning off protection
- Version and update notice in the header, no footer
- No card-mod / UIX required, no dependencies on other cards

## Installation

### HACS (custom repository)

1. HACS → ⋮ → Custom repositories → `https://github.com/PetziAt/adguard-compact-card`, category **Dashboard**
2. Install **AdGuard Compact Card**, reload the browser

### Manual

Copy `adguard-compact-card.js` from the latest release to `/config/www/` and add it as a dashboard resource (JavaScript module).

## Configuration

Minimal:

```yaml
type: custom:adguard-compact-card
device_id: <your AdGuard Home device id>
```

| Option                              | Default                                        | Description                                                                                                                                                   |
| ----------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `device_id`                         | –                                              | AdGuard Home device (required). With a list, each device gets its own tab.                                                                                    |
| `title` / `icon`                    | `AdGuard` / `mdi:shield-check`                 | Header                                                                                                                                                        |
| `stats`                             | all four                                       | `dns_queries`, `dns_queries_blocked`, `dns_queries_blocked_ratio`, `average_processing_speed` – order = display order (drag to sort in the editor)            |
| `sparklines`                        | ratio, speed                                   | Tiles with a 24h sparkline (recorder statistics, 5-min mean, one request every 5 minutes)                                                                     |
| `tile_style`                        | `colored`                                      | `colored` (blue/red/orange/green like adguard-card) or `plain`                                                                                                |
| `tile_colors`                       | –                                              | Per tile: HA color name (`red`, `teal`, …) or any CSS color, e.g. `tile_colors: { dns_queries: purple }`                                                      |
| `switches`                          | `active`                                       | `active` (on + required), `all`, `list`                                                                                                                       |
| `switch_list`                       | –                                              | Switches for `list` mode: `protection`, `filtering`, `query_log`, `safe_browsing`, `parental`, `safe_search`, `dhcp`                                          |
| `pause_durations`                   | `[5, 15]`                                      | Pause buttons in minutes (first row under Controls, two-step confirm). Uses `adguard.pause_protection`; hidden if the service is missing or the list is empty |
| `expected_on`                       | `[protection, filtering]`                      | Required switches; off → warning (protection → critical)                                                                                                      |
| `thresholds`                        | `latency_warning: 50`, `latency_critical: 200` | Plus optional `ratio_min` / `ratio_max` (%, empty = not checked). The editor shows the defaults.                                                              |
| `exclude_sections`                  | –                                              | `header`, `health`, `statistics`, `switches`, `details`                                                                                                       |
| `collapsed_sections`                | `[details]`                                    | `statistics`, `switches`, `details`                                                                                                                           |
| `exclude_entities` / `entity_order` | –                                              | Same as adguard-card                                                                                                                                          |
| `stat_actions`                      | tap → more-info                                | `tap_action` / `hold_action` / `double_tap_action` for the tiles                                                                                              |

Controls: tap toggles. Turning **protection** off and the pause buttons need a second tap within 5 s (button turns red, "Confirm"). Hold opens more-info. The health bar only appears when there is a problem; tiles and controls follow the HA Server Health card look and HA's day/night mode (colored tiles are darker at night).

> Sparklines need the sensors to be recorded. If they are excluded from the recorder, tiles show the value only.
>
> `dns_queries` and `dns_queries_blocked` are totals over AdGuard's statistics interval (rolling), so their sparkline shows a slowly moving sum, not a rate. That's why they have no sparkline by default.

### Several AdGuard Home instances

Give `device_id` a list. A tab bar below the header switches between the devices; each tab has a dot for its health. Stats, controls, details and sparklines always belong to the selected device. The pause buttons use `adguard.pause_protection`, which has no device target, so with several devices they are labelled "(all)" and pause every instance.

### Languages

English, German. More languages are planned, see [`ROADMAP.md`](ROADMAP.md). Native speakers can help without Git: [`TRANSLATIONS.md`](TRANSLATIONS.md).

## Development

```bash
yarn install
yarn pass    # format, typecheck, lint, test
yarn build   # dist/adguard-compact-card.js
```

## Credits

Based on [homeassistant-extras/adguard-card](https://github.com/homeassistant-extras/adguard-card) by Patrick Masters (MIT), itself a fork of [pi-hole-card](https://github.com/homeassistant-extras/pi-hole-card). UX ideas from [KroFR/ha-server-health-card](https://github.com/KroFR/ha-server-health-card) and [Marlboro62/serveur-ha-card](https://github.com/Marlboro62/serveur-ha-card) (no code taken).

## License

[MIT](LICENSE)
