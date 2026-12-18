# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> Cross-agent instructions live in [AGENTS.md](./AGENTS.md), with scoped `AGENTS.md` files under several `src/` and `test/` subdirectories. Read the nearest one before editing.

## Package Manager

Yarn project — use `yarn`, not `npm`.

## Commands

- `yarn build` — Parcel build, outputs `dist/adguard-compact-card.js` (single bundled module entry from `src/index.ts`).
- `yarn watch` — Parcel watch mode.
- `yarn lint` / `yarn lint:fix` — ESLint via `@homeassistant-extras/config`.
- `yarn typecheck` — `tsc --noEmit` for src and test configs.
- `yarn pass` — format + typecheck + lint + test.
- `yarn test` — Mocha + ts-node, picks up `test/**/*.spec.ts` via `.mocharc.json`.
- `yarn test:watch` — Mocha watch mode (re-runs on `src/` or `test/` changes).
- `yarn test:coverage` — NYC/Istanbul coverage over the test run.
- `yarn format` — Prettier write across the repo (shared prettier config from `@homeassistant-extras/config`).
- `yarn update` — `npm-check-updates -u` then `yarn install`.

Run a single test file:

```bash
TS_NODE_PROJECT='./tsconfig.test.json' npx mocha test/path/to/file.spec.ts
```

Tests must be invoked with `TS_NODE_PROJECT` pointing at `tsconfig.test.json` (the `yarn test` script does this) — without it, ts-node uses the build tsconfig and path aliases / decorators behave differently.

## Architecture

This is a **Home Assistant custom Lovelace card** for monitoring and controlling AdGuard Home instances. Built with **Lit 3** and bundled by **Parcel 2** into a single JS module that HA loads as a dashboard resource.

### Entry point and registration

`src/index.ts` registers two custom elements with the browser and pushes one entry into `window.customCards` so the HA card picker shows it:

- `adguard-compact-card` → `AdGuardCard` from `@cards/card`
- `adguard-compact-card-editor` → `AdGuardCardEditor` from `@cards/editor` (visual YAML editor)

The card type users reference in YAML is `custom:adguard-compact-card`.

### Layered layout under `src/`

- `cards/` — Lit components: the main `card.ts`, the `editor.ts`, plus `components/` (sub-elements rendered by the card) and `mixins/` (shared Lit mixin classes).
- `delegates/` — Non-UI logic. `retrievers/` pull entities/devices/state out of HASS; `utils/` are pure helpers; `action-handler-delegate.ts` wires tap/hold/double-tap from HA's action system.
- Home Assistant types/helpers come from `@homeassistant-extras/hass` (not vendored in this repo).
- `html/compact.ts` — all Lit render functions (header, health bar, tiles + sparklines, switch chips, details). Takes a `RenderContext` from the card; UI state lives in `cards/card.ts`.
- `config/` — Card configuration schema and defaults.
- `types/` — Shared TypeScript types (config shape, sensor shape, etc.).
- `common/` — Cross-layer utilities.
- `localize/` + `translations/` — i18n (`en`, `de`). `types/locale.ts` mirrors `en.json`; a test enforces identical key sets across languages.
- `common/health.ts`, `common/switch-filter.ts`, `common/sparkline.ts` — pure logic, unit-tested.
- `delegates/retrievers/statistics.ts` — single `recorder/statistics_during_period` call (5-minute means, 24h) for the sparklines.
- `styles.ts` — Shared CSS at the card level.

### Data flow

1. HA passes a config object (single `device_id` or array) into the card.
2. `delegates/retrievers` walk the HA device/entity registries and current state to discover the AdGuard entities (sensors, switches, buttons, binary sensors, update entities) attached to those device(s). Discovery uses entity naming patterns and translation keys — see `README.md` "Auto-discovery".
3. The card evaluates health, fetches sparkline statistics every 5 minutes (aligned to the recorder, paused while the tab is hidden) and renders header, health bar, tiles, switches and details via `html/compact.ts`.
4. Tile actions (`stat_actions`) go through `action-handler-delegate.ts`; switch chips are handled in the card (toggle, protection-off confirmation, hold → more-info).

### Multi-AdGuard mode

When `device_id` is an array, every device is discovered completely (no merging). The card shows a tab bar; header, health, stats, sparklines, controls and details all use the selected device (`_deviceIndex` in `cards/card.ts`). `adguard.pause_protection` has no device target, so pause buttons are labelled as affecting all instances.

### TypeScript path aliases

Defined in `tsconfig.json` (and mirrored for tests via `tsconfig-paths/register` in `.mocharc.json`):

`@cards/*`, `@delegates/*`, `@html/*`, `@localize/*`, `@common/*`, `@config/*`, `@type/*`, `@util/*`, `@test/*`, `@/*` → `src/*`.

Prefer these aliases over relative paths in new code. Import Home Assistant types/helpers from `@homeassistant-extras/hass/...`.

### Testing setup

- Mocha + Chai + Sinon, plus `@open-wc/testing` and `@testing-library/dom` for Lit component tests.
- DOM setup comes from `@homeassistant-extras/config/mocha/setup.card` (required in `.mocharc.json`).
- `proxyquire` is available for swapping module imports in isolation.
- Coverage config extends `@homeassistant-extras/config/nyc`.

### Build target

Parcel `targets.module` with `includeNodeModules: true` — every dependency (Lit, `@lit/task`, `fast-deep-equal`) is inlined into `dist/adguard-compact-card.js`. Adding a runtime dep means it ships in the bundle that every user's browser downloads; weigh size before adding.

### Distribution

Released through HACS (see `hacs.json`) and as `dist/adguard-compact-card.js`, attached to each GitHub release by `.github/workflows/release.yaml`.
