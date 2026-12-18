# AdGuard Compact Card

Compact Home Assistant Lovelace card to monitor and control **AdGuard Home** (core integration).

> **Status:** early development (v0.1.0 scaffold). The current build still renders the original adguard-card layout; the compact layout from [`docs/design.md`](docs/design.md) is in progress.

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

## Configuration (current scaffold)

```yaml
type: custom:adguard-compact-card
device_id: <your AdGuard Home device id>
```

The full v1 schema is documented in [`docs/design.md`](docs/design.md).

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
