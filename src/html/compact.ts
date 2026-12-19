import { adminHref } from '@common/admin-url';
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
import { entityName, localize } from '@localize/localize';
import {
  type CollapsibleSections,
  type Config,
  DEFAULT_EXTRA_ACTIONS,
  DEFAULT_PAUSE_DURATIONS,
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
  /** Device shown (selected tab) */
  device: AdGuardDevice;
  deviceIndex: number;
  /** Health severity per device, for the tab markers */
  deviceSeverity: Health['severity'][];
  health: Health;
  sparks: Record<string, SparkPoint[]>;
  /** End of the sparkline window (ms) */
  sparkTo: number;
  /** Start of the sparkline window (ms) */
  sparkFrom: number;
  collapsed: Set<CollapsibleSections>;
  healthOpen: boolean;
  /** Control waiting for its confirmation tap (entity id or `pause:<min>`) */
  armed?: string;
  /** Control that just fired (shows "sent" briefly) */
  sent?: string;
  /** `adguard.pause_protection` is available */
  canPause: boolean;
  /** `adguard.refresh` is available */
  canRefresh: boolean;
  onToggleSection: (section: CollapsibleSections) => void;
  onToggleHealth: () => void;
  onSwitchAction: (entity: EntityInformation, action: string) => void;
  onPause: (minutes: number) => void;
  onRefresh: () => void;
  onOpenAdmin: (href: string) => void;
  onSelectDevice: (index: number) => void;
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
  const primary = ctx.device;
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

/* -------------------------------------------------------------------- tabs */

/**
 * Device tabs, only with more than one device.
 */
const deviceTabs = (ctx: RenderContext): TemplateResult | typeof nothing => {
  const { holes } = ctx.setup;
  if (holes.length < 2) return nothing;
  return html`<div class="tabs" role="tablist">
    ${holes.map((d, i) => {
      const sev = ctx.deviceSeverity[i] ?? 'ok';
      return html`<button
        class="tab ${i === ctx.deviceIndex ? 'active' : ''}"
        role="tab"
        aria-selected=${i === ctx.deviceIndex ? 'true' : 'false'}
        @click=${() => ctx.onSelectDevice(i)}
      >
        <span class="tab-dot ${sev}"></span>
        <span class="tab-label">${d.name ?? `AdGuard ${i + 1}`}</span>
      </button>`;
    })}
  </div>`;
};

/* ------------------------------------------------------------------ health */

const issueText = (hass: HomeAssistant, i: Health['issues'][number]) =>
  localize(hass, `card.health.${i.kind}` as TranslationKey, {
    name: entityName(hass, i.name, i.translation_key),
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
  // nothing to report → no bar
  if (!hasIssues) return nothing;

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
  const device = ctx.device;
  const keys = ctx.config.stats ?? DEFAULT_STATS;
  const sparks = ctx.config.sparklines ?? DEFAULT_SPARKLINES;
  const anySpark = keys.some((k) => sparks.includes(k));

  const summary = [
    device.dns_queries_blocked_ratio,
    device.average_processing_speed,
  ]
    .filter((e): e is EntityInformation => e !== undefined)
    .map((e) => `${value(ctx.hass, e)} ${unit(e)}`.trim())
    .join(' · ');

  return section(
    ctx,
    'statistics',
    localize(ctx.hass, 'card.sections.statistics'),
    summary,
    html`<div class="tiles ${anySpark ? 'with-spark' : ''}">
      ${keys.map((k) => tile(ctx, device, k, sparks.includes(k)))}
    </div>`,
  );
};

/* --------------------------------------------------------------- sections */

const SECTION_ICONS: Record<CollapsibleSections, string> = {
  statistics: 'mdi:chart-box-outline',
  switches: 'mdi:toggle-switch-outline',
  details: 'mdi:information-outline',
};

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
      <div
        class="section-head"
        role="button"
        aria-expanded=${collapsed ? 'false' : 'true'}
        @click=${() => ctx.onToggleSection(name)}
      >
        <span class="section-title">
          <ha-icon icon=${SECTION_ICONS[name]}></ha-icon>${title}
        </span>
        <span class="section-side">
          ${summary ? html`<span class="summary">${summary}</span>` : nothing}
          <ha-icon
            class="caret"
            icon="mdi:chevron-${collapsed ? 'down' : 'up'}"
          ></ha-icon>
        </span>
      </div>
      ${collapsed ? nothing : html`<div class="section-body">${body}</div>`}
    </div>
  `;
};

/** Label of a control: confirm / sent / normal */
const controlLabel = (ctx: RenderContext, key: string, normal: string) =>
  ctx.armed === key
    ? localize(ctx.hass, 'card.ui.confirm')
    : ctx.sent === key
      ? localize(ctx.hass, 'card.ui.sent')
      : normal;

const controlState = (ctx: RenderContext, key: string) =>
  ctx.armed === key ? 'armed' : ctx.sent === key ? 'sent' : '';

const pauseRow = (
  ctx: RenderContext,
  device: AdGuardDevice,
): TemplateResult | typeof nothing => {
  const durations = (ctx.config.pause_durations ?? DEFAULT_PAUSE_DURATIONS)
    .map(Number)
    .filter((m) => Number.isFinite(m) && m > 0);
  if (!ctx.canPause || durations.length === 0) return nothing;
  const protectionOn = device.protection?.state === 'on';

  return html`<div class="chips pause-row">
      ${durations.map((m) => {
        const key = `pause:${m}`;
        return html`<button
          class="chip pause ${controlState(ctx, key)}"
          ?disabled=${!protectionOn}
          @click=${() => ctx.onPause(m)}
        >
          <ha-icon icon="mdi:timer-pause-outline"></ha-icon>
          <span class="chip-label"
            >${controlLabel(
              ctx,
              key,
              localize(
                ctx.hass,
                ctx.setup.holes.length > 1
                  ? 'card.ui.pause_all'
                  : 'card.ui.pause',
                { minutes: m },
              ),
            )}</span
          >
        </button>`;
      })}
    </div>
    <div class="row-divider"></div>`;
};

/**
 * Second fixed row: filter refresh (all instances) and the admin link of the
 * selected device. The admin link stays greyed out until it is enabled.
 */
const extraRow = (
  ctx: RenderContext,
  device: AdGuardDevice,
): TemplateResult | typeof nothing => {
  const actions = ctx.config.extra_actions ?? DEFAULT_EXTRA_ACTIONS;
  const showRefresh = actions.includes('refresh') && ctx.canRefresh;
  const showAdmin = actions.includes('admin');
  if (!showRefresh && !showAdmin) return nothing;
  const href = adminHref(ctx.config, device);
  const adminOn = !!ctx.config.admin_link && !!href;

  return html`<div class="chips extra-row">
      ${
        showRefresh
          ? html`<button
              class="chip extra refresh ${controlState(ctx, 'refresh')}"
              @click=${() => ctx.onRefresh()}
            >
              <ha-icon icon="mdi:refresh"></ha-icon>
              <span class="chip-label"
                >${controlLabel(
                  ctx,
                  'refresh',
                  localize(
                    ctx.hass,
                    ctx.setup.holes.length > 1
                      ? 'card.ui.refresh_all'
                      : 'card.ui.refresh',
                  ),
                )}</span
              >
            </button>`
          : nothing
      }
      ${
        showAdmin
          ? html`<button
              class="chip extra admin"
              ?disabled=${!adminOn}
              title=${adminOn ? href! : ''}
              @click=${() => href && ctx.onOpenAdmin(href)}
            >
              <ha-icon icon="mdi:open-in-new"></ha-icon>
              <span class="chip-label"
                >${localize(ctx.hass, 'card.ui.admin')}</span
              >
            </button>`
          : nothing
      }
    </div>
    <div class="row-divider"></div>`;
};

const switchChip = (ctx: RenderContext, entity: EntityInformation) => {
  const on = entity.state === 'on';
  const stateObj = ctx.hass.states[entity.entity_id];
  return html`
    <div
      class="chip switch ${on ? 'on' : 'off'} ${controlState(ctx, entity.entity_id)}"
      role="switch"
      aria-checked=${on ? 'true' : 'false'}
      @action=${(ev: ActionHandlerEvent) =>
        ctx.onSwitchAction(entity, ev.detail?.action ?? 'tap')}
      .actionHandler=${actionHandler({ hold_action: { action: 'more-info' } })}
    >
      <ha-state-icon .hass=${ctx.hass} .stateObj=${stateObj}></ha-state-icon>
      <span class="chip-label"
        >${controlLabel(
          ctx,
          entity.entity_id,
          entityName(
            ctx.hass,
            entity.attributes.friendly_name ?? entity.entity_id,
            entity.translation_key,
          ),
        )}</span
      >
    </div>
  `;
};

const switches = (ctx: RenderContext): TemplateResult | typeof nothing => {
  if (!show(ctx.config, 'switches')) return nothing;
  const device = ctx.device;
  const list = visibleSwitches(device, ctx.config);
  if (list.length === 0) return nothing;
  const onCount = allSwitches(device).filter((s) => s.state === 'on').length;

  return section(
    ctx,
    'switches',
    localize(ctx.hass, 'card.sections.switches'),
    `${onCount}/${allSwitches(device).length}`,
    html`${pauseRow(ctx, device)}${extraRow(ctx, device)}
      <div class="chips">${list.map((s) => switchChip(ctx, s))}</div>`,
  );
};

const details = (ctx: RenderContext): TemplateResult | typeof nothing => {
  if (!show(ctx.config, 'details')) return nothing;
  const device = ctx.device;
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
            <ha-state-icon
              .hass=${ctx.hass}
              .stateObj=${ctx.hass.states[e.entity_id]}
            ></ha-state-icon>
            <span class="detail-name"
              >${entityName(
                ctx.hass,
                e.attributes.friendly_name ?? e.entity_id,
                e.translation_key,
              )}</span
            >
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
  <ha-card
    lang=${ctx.hass.language ?? 'en'}
    class=${ctx.hass.themes?.darkMode ? 'dark' : ''}
  >
    ${header(ctx)} ${deviceTabs(ctx)} ${healthBar(ctx)} ${tiles(ctx)}
    ${switches(ctx)} ${details(ctx)}
  </ha-card>
`;
