import { formatNumber } from '@common/format-number';
import type { Health } from '@common/health';
import { show } from '@common/show-section';
import { sparkPaths, type SparkPoint } from '@common/sparkline';
import { allSwitches, visibleSwitches } from '@common/switch-filter';
import {
  actionHandler,
  handleClickAction,
} from '@delegates/action-handler-delegate';
import { fireEvent } from '@homeassistant-extras/hass/common/dom/fire_event';
import type { ActionHandlerEvent } from '@homeassistant-extras/hass/data/lovelace/action_handler';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { localize } from '@localize/localize';
import {
  type CollapsibleSections,
  type Config,
  DEFAULT_SPARKLINES,
  DEFAULT_STATS,
  DEFAULT_THRESHOLDS,
  DEFAULT_TILE_COLORS,
  resolveColor,
  type StatKey,
} from '@type/config';
import type { TranslationKey } from '@type/locale';
import type {
  AdGuardDevice,
  AdGuardSetup,
  EntityInformation,
} from '@type/types';
import { html, nothing, svg, type TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';

/**
 * Everything the templates need. The card owns the UI state and passes
 * callbacks for interactions.
 */
export interface RenderContext {
  element: HTMLElement;
  hass: HomeAssistant;
  config: Config;
  setup: AdGuardSetup;
  health: Health;
  sparks: Record<string, SparkPoint[]>;
  /** End of the sparkline window (ms) */
  sparkTo: number;
  /** Start of the sparkline window (ms) */
  sparkFrom: number;
  collapsed: Set<CollapsibleSections>;
  healthOpen: boolean;
  /** Entity currently waiting for the turn-off confirmation */
  confirmEntity?: string;
  onToggleSection: (section: CollapsibleSections) => void;
  onToggleHealth: () => void;
  onSwitchAction: (entity: EntityInformation, action: string) => void;
}

const STAT_ICONS: Record<StatKey, string> = {
  dns_queries: 'mdi:earth',
  dns_queries_blocked: 'mdi:hand-back-left',
  dns_queries_blocked_ratio: 'mdi:chart-pie',
  average_processing_speed: 'mdi:speedometer',
};

const SEVERITY_ICON = {
  ok: 'mdi:check-circle',
  warning: 'mdi:alert',
  critical: 'mdi:alert-octagon',
} as const;

const moreInfo = (element: HTMLElement, entityId: string) =>
  fireEvent(element, 'hass-more-info', { entityId });

const unit = (e: EntityInformation) => {
  const u = e.attributes.unit_of_measurement ?? '';
  return ['%', 'ms'].includes(u) ? u : '';
};

const value = (hass: HomeAssistant, e: EntityInformation) =>
  formatNumber(e.state, hass.language, { maximumFractionDigits: 1 });

/* ------------------------------------------------------------------ header */

const header = (ctx: RenderContext): TemplateResult | typeof nothing => {
  if (!show(ctx.config, 'header')) return nothing;
  const { hass, element, config } = ctx;
  const primary = ctx.setup.holes[0]!;
  const protectionOn = primary.protection?.state === 'on';
  const update = primary.updates[0];
  const installed = update?.attributes.installed_version;
  const latest = update?.attributes.latest_version;
  const hasUpdate = update?.state === 'on';

  return html`
    <div class="header">
      <ha-icon
        class="header-icon ${protectionOn ? 'on' : 'off'}"
        icon=${config.icon ?? 'mdi:shield-check'}
      ></ha-icon>
      <span class="title">${config.title ?? 'AdGuard'}</span>
      ${
        update && installed
          ? html`<span
              class="version ${hasUpdate ? 'has-update' : ''}"
              title=${hasUpdate ? localize(hass, 'card.ui.update_available') : ''}
              @click=${() => moreInfo(element, update.entity_id)}
            >
              ${installed}
              ${
                hasUpdate && latest
                  ? html`<ha-icon icon="mdi:arrow-up-circle"></ha-icon
                      >${latest}`
                  : nothing
              }
            </span>`
          : nothing
      }
    </div>
  `;
};

/* ------------------------------------------------------------------ health */

const issueText = (hass: HomeAssistant, i: Health['issues'][number]) =>
  localize(hass, `card.health.${i.kind}` as TranslationKey, {
    name: i.name,
    value:
      i.value !== undefined
        ? formatNumber(i.value, hass.language, { maximumFractionDigits: 1 })
        : '',
    limit: i.limit ?? '',
  });

const healthBar = (ctx: RenderContext): TemplateResult | typeof nothing => {
  if (!show(ctx.config, 'health')) return nothing;
  const { hass, health } = ctx;
  const hasIssues = health.issues.length > 0;

  return html`
    <div
      class="health ${health.severity} ${hasIssues ? 'clickable' : ''}"
      @click=${hasIssues ? ctx.onToggleHealth : undefined}
    >
      <ha-icon icon=${SEVERITY_ICON[health.severity]}></ha-icon>
      <span class="health-label"
        >${localize(hass, `card.health.${health.severity}` as TranslationKey)}</span
      >
      ${
        hasIssues
          ? html`<span class="health-count"
                >${localize(hass, 'card.health.issues', {
                  count: health.issues.length,
                })}</span
              >
              <ha-icon
                class="caret"
                icon="mdi:chevron-${ctx.healthOpen ? 'up' : 'down'}"
              ></ha-icon>`
          : nothing
      }
    </div>
    ${
      hasIssues && ctx.healthOpen
        ? html`<ul class="issues">
            ${health.issues.map(
              (i) =>
                html`<li
                  class=${i.severity}
                  @click=${() => moreInfo(ctx.element, i.entity_id)}
                >
                  ${issueText(hass, i)}
                </li>`,
            )}
          </ul>`
        : nothing
    }
  `;
};

/* ------------------------------------------------------------------- tiles */

const tileSeverity = (
  key: StatKey,
  entity: EntityInformation,
  config: Config,
): string => {
  const v = Number(entity.state);
  if (!Number.isFinite(v)) return '';
  const t = config.thresholds ?? {};
  if (key === 'average_processing_speed') {
    if (v >= (t.latency_critical ?? DEFAULT_THRESHOLDS.latency_critical))
      return 'critical';
    if (v >= (t.latency_warning ?? DEFAULT_THRESHOLDS.latency_warning))
      return 'warning';
  }
  if (key === 'dns_queries_blocked_ratio') {
    if (
      (t.ratio_min !== undefined && v < t.ratio_min) ||
      (t.ratio_max !== undefined && v > t.ratio_max)
    )
      return 'warning';
  }
  return '';
};

const sparkline = (ctx: RenderContext, entityId: string) => {
  const paths = sparkPaths(
    ctx.sparks[entityId] ?? [],
    ctx.sparkFrom,
    ctx.sparkTo,
  );
  // no data (e.g. entity not recorded) → no reserved space
  if (!paths) return nothing;
  return html`<svg
    class="spark"
    viewBox="0 0 100 24"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    ${svg`<path class="spark-area" d=${paths.area}></path>
      <path class="spark-line" d=${paths.line} vector-effect="non-scaling-stroke"></path>`}
  </svg>`;
};

const tile = (
  ctx: RenderContext,
  device: AdGuardDevice,
  key: StatKey,
  withSpark: boolean,
): TemplateResult | typeof nothing => {
  const entity = device[key];
  if (!entity) return nothing;
  const { hass, element, config } = ctx;
  const actions = config.stat_actions ?? {
    tap_action: { action: 'more-info' },
  };
  const colored = (config.tile_style ?? 'colored') === 'colored';
  const color = config.tile_colors?.[key] ?? DEFAULT_TILE_COLORS[key];

  return html`
    <div
      class="tile ${colored ? 'colored' : ''} ${tileSeverity(key, entity, config)}"
      style=${styleMap(colored ? { '--tile-color': resolveColor(color) } : {})}
      @action=${handleClickAction(element, actions, entity)}
      .actionHandler=${actionHandler(actions)}
    >
      <div class="tile-head">
        <ha-icon icon=${STAT_ICONS[key]}></ha-icon>
        <span class="tile-label"
          >${localize(hass, `card.stats.${key}` as TranslationKey)}</span
        >
      </div>
      <div class="tile-value">
        ${value(hass, entity)}<span class="unit">${unit(entity)}</span>
      </div>
      ${withSpark ? sparkline(ctx, entity.entity_id) : nothing}
    </div>
  `;
};

const tiles = (ctx: RenderContext): TemplateResult | typeof nothing => {
  if (!show(ctx.config, 'statistics')) return nothing;
  const device = ctx.setup.holes[0]!;
  const keys = ctx.config.stats ?? DEFAULT_STATS;
  const sparks = ctx.config.sparklines ?? DEFAULT_SPARKLINES;
  const anySpark = keys.some((k) => sparks.includes(k));

  return html`<div class="tiles ${anySpark ? 'with-spark' : ''}">
    ${keys.map((k) => tile(ctx, device, k, sparks.includes(k)))}
  </div>`;
};

/* --------------------------------------------------------------- sections */

const section = (
  ctx: RenderContext,
  name: CollapsibleSections,
  title: string,
  summary: TemplateResult | string,
  body: TemplateResult,
): TemplateResult => {
  const collapsed = ctx.collapsed.has(name);
  return html`
    <div class="section ${name}">
      <div class="section-head" @click=${() => ctx.onToggleSection(name)}>
        <ha-icon
          class="caret"
          icon="mdi:chevron-${collapsed ? 'right' : 'down'}"
        ></ha-icon>
        <span class="section-title">${title}</span>
        ${collapsed ? html`<span class="summary">${summary}</span>` : nothing}
      </div>
      ${collapsed ? nothing : body}
    </div>
  `;
};

const switchChip = (ctx: RenderContext, entity: EntityInformation) => {
  const on = entity.state === 'on';
  const confirming = ctx.confirmEntity === entity.entity_id;
  const stateObj = ctx.hass.states[entity.entity_id];
  return html`
    <div
      class="chip ${on ? 'on' : 'off'} ${confirming ? 'confirming' : ''}"
      role="switch"
      aria-checked=${on ? 'true' : 'false'}
      @action=${(ev: ActionHandlerEvent) =>
        ctx.onSwitchAction(entity, ev.detail?.action ?? 'tap')}
      .actionHandler=${actionHandler({ hold_action: { action: 'more-info' } })}
    >
      <ha-state-icon .hass=${ctx.hass} .stateObj=${stateObj}></ha-state-icon>
      <span class="chip-label"
        >${
          confirming
            ? localize(ctx.hass, 'card.ui.confirm_off')
            : entity.attributes.friendly_name
        }</span
      >
    </div>
  `;
};

const switches = (ctx: RenderContext): TemplateResult | typeof nothing => {
  if (!show(ctx.config, 'switches')) return nothing;
  const device = ctx.setup.holes[0]!;
  const list = visibleSwitches(device, ctx.config);
  if (list.length === 0) return nothing;
  const onCount = allSwitches(device).filter((s) => s.state === 'on').length;

  return section(
    ctx,
    'switches',
    localize(ctx.hass, 'card.sections.switches'),
    `${onCount}/${allSwitches(device).length}`,
    html`<div class="chips">${list.map((s) => switchChip(ctx, s))}</div>`,
  );
};

const details = (ctx: RenderContext): TemplateResult | typeof nothing => {
  if (!show(ctx.config, 'details')) return nothing;
  const device = ctx.setup.holes[0]!;
  const items = [
    ...(device.safe_searches_enforced ? [device.safe_searches_enforced] : []),
    ...device.sensors,
  ];
  if (items.length === 0) return nothing;

  return section(
    ctx,
    'details',
    localize(ctx.hass, 'card.sections.details'),
    '',
    html`<div class="details-list">
      ${items.map(
        (e) =>
          html`<div
            class="detail"
            @click=${() => moreInfo(ctx.element, e.entity_id)}
          >
            <span class="detail-name">${e.attributes.friendly_name}</span>
            <span class="detail-value">${value(ctx.hass, e)}${unit(e)}</span>
          </div>`,
      )}
    </div>`,
  );
};

/**
 * Renders the compact card.
 */
export const renderCompactCard = (ctx: RenderContext): TemplateResult => html`
  <ha-card lang=${ctx.hass.language ?? 'en'}>
    ${header(ctx)} ${healthBar(ctx)} ${tiles(ctx)} ${switches(ctx)}
    ${details(ctx)}
  </ha-card>
`;
