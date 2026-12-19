import { configurationUrl } from '@common/admin-url';
import { fireEvent } from '@homeassistant-extras/hass/common/dom/fire_event';
import type { HaFormSchema } from '@homeassistant-extras/hass/components/ha-form/types';
import type { SelectOption } from '@homeassistant-extras/hass/data/selector';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { localize } from '@localize/localize';
import {
  type Config,
  DEFAULT_EXTRA_ACTIONS,
  DEFAULT_STATS,
  DEFAULT_THRESHOLDS,
  DEFAULT_TILE_COLORS,
  type SectionConfig,
  SWITCH_KEYS,
  type Thresholds,
} from '@type/config';
import type { TranslationKey } from '@type/locale';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';

const ADGUARD_INTEGRATION_FILTER = [{ integration: 'adguard' }];

const options = (
  hass: HomeAssistant,
  values: readonly string[],
  prefix: string,
): SelectOption[] =>
  values.map((value) => ({
    value,
    label: localize(hass, `${prefix}.${value}` as TranslationKey),
  }));

const multiSelect = (opts: SelectOption[], reorder = false) => ({
  select: { multiple: true, mode: 'list' as const, reorder, options: opts },
});

/** Configured device ids as a list */
const deviceIds = (config: Config): string[] =>
  (Array.isArray(config.device_id)
    ? config.device_id
    : [config.device_id]
  ).filter(Boolean);

const registryDevice = (hass: HomeAssistant, id: string) =>
  (hass.devices as Record<string, unknown> | undefined)?.[id] as
    { name?: string | null; name_by_user?: string | null } | undefined;

/** Default admin URL per device: the integration's configuration URL */
export const defaultAdminUrls = (
  hass: HomeAssistant | undefined,
  config: Config,
): Record<string, string> => {
  const out: Record<string, string> = {};
  if (!hass) return out;
  for (const id of deviceIds(config)) {
    const url = configurationUrl(registryDevice(hass, id));
    if (url) out[id] = url;
  }
  return out;
};

const ACTION_SCHEMA: HaFormSchema[] = [
  {
    name: 'tap_action',
    label: 'editor.tap_action',
    selector: { ui_action: {} },
  },
  {
    name: 'hold_action',
    label: 'editor.hold_action',
    selector: { ui_action: {} },
  },
  {
    name: 'double_tap_action',
    label: 'editor.double_tap_action',
    selector: { ui_action: {} },
  },
];

export const getSchema = (
  hass: HomeAssistant,
  config: Config,
): HaFormSchema[] => {
  const switchOpts = options(hass, SWITCH_KEYS, 'editor.switch');
  return [
    {
      name: 'device_id',
      selector: {
        device: { filter: ADGUARD_INTEGRATION_FILTER, multiple: true },
      },
      required: true,
      label: 'editor.adguard_device',
    },
    {
      name: 'content',
      label: 'editor.content',
      type: 'expandable',
      flatten: true,
      icon: 'mdi:text-short',
      schema: [
        { name: 'title', label: 'editor.card_title', selector: { text: {} } },
        {
          name: 'icon',
          label: 'editor.card_icon',
          selector: { icon: { placeholder: 'mdi:shield-check' } },
        },
      ],
    },
    {
      name: 'statistics',
      label: 'editor.statistics',
      type: 'expandable',
      flatten: true,
      icon: 'mdi:chart-box-outline',
      schema: [
        {
          name: 'stats',
          label: 'editor.stats',
          selector: multiSelect(
            options(hass, DEFAULT_STATS, 'card.stats'),
            true,
          ),
        },
        {
          name: 'sparklines',
          label: 'editor.sparklines',
          selector: multiSelect(options(hass, DEFAULT_STATS, 'card.stats')),
        },
        {
          name: 'tile_style',
          label: 'editor.tile_style',
          selector: {
            select: {
              mode: 'dropdown',
              options: ['colored', 'plain'].map((v) => ({
                value: v,
                label: localize(
                  hass,
                  `editor.tile_style_${v}` as TranslationKey,
                ),
              })),
            },
          },
        },
      ],
    },
    ...((config.tile_style ?? 'colored') === 'colored'
      ? [
          {
            name: 'tile_colors',
            label: 'editor.tile_colors',
            type: 'expandable',
            icon: 'mdi:palette',
            schema: DEFAULT_STATS.map((key) => ({
              name: key,
              label: `card.stats.${key}`,
              selector: {
                ui_color: { default_color: DEFAULT_TILE_COLORS[key] },
              },
            })),
          },
        ]
      : []),
    {
      name: 'switches_group',
      label: 'editor.switches',
      type: 'expandable',
      flatten: true,
      icon: 'mdi:toggle-switch-outline',
      schema: [
        {
          name: 'switches',
          label: 'editor.switch_mode',
          selector: {
            select: {
              mode: 'dropdown',
              options: ['active', 'all', 'list'].map((v) => ({
                value: v,
                label: localize(
                  hass,
                  `editor.switch_mode_${v}` as TranslationKey,
                ),
              })),
            },
          },
        },
        ...(config.switches === 'list'
          ? [
              {
                name: 'switch_list',
                label: 'editor.switch_list',
                selector: multiSelect(switchOpts, true),
              },
            ]
          : []),
        {
          name: 'pause_durations',
          label: 'editor.pause_durations',
          selector: {
            select: {
              multiple: true,
              custom_value: true,
              reorder: true,
              options: ['1', '5', '10', '15', '30', '60'],
            },
          },
        },
        {
          name: 'expected_on',
          label: 'editor.expected_on',
          selector: multiSelect(switchOpts),
        },
        {
          name: 'extra_actions',
          label: 'editor.extra_actions',
          selector: multiSelect(
            options(hass, DEFAULT_EXTRA_ACTIONS, 'editor.extra_action'),
          ),
        },
        ...((config.extra_actions ?? DEFAULT_EXTRA_ACTIONS).includes('admin')
          ? [
              {
                name: 'admin_link',
                label: 'editor.admin_link',
                selector: { boolean: {} },
              },
              {
                name: 'admin_urls',
                label: 'editor.admin_urls',
                type: 'expandable',
                icon: 'mdi:open-in-new',
                schema: deviceIds(config).map((id) => {
                  const dev = registryDevice(hass, id);
                  return {
                    name: id,
                    // device names are shown as is (see computeLabel)
                    label: dev?.name_by_user ?? dev?.name ?? id,
                    selector: { text: { type: 'url' } },
                  };
                }),
              },
            ]
          : []),
      ],
    },
    {
      name: 'thresholds',
      label: 'editor.health',
      type: 'expandable',
      icon: 'mdi:heart-pulse',
      schema: (
        [
          'latency_warning',
          'latency_critical',
          'ratio_min',
          'ratio_max',
        ] as const
      ).map((name) => ({
        name,
        label: `editor.${name}`,
        selector: {
          number: {
            mode: 'box',
            min: 0,
            ...(name.startsWith('ratio') ? { max: 100 } : {}),
          },
        },
      })),
    },
    {
      name: 'layout',
      label: 'editor.layout',
      type: 'expandable',
      flatten: true,
      icon: 'mdi:view-grid-plus',
      schema: [
        {
          name: 'exclude_sections',
          label: 'editor.sections_to_exclude',
          selector: multiSelect(
            options(
              hass,
              ['header', 'health', 'statistics', 'switches', 'details'],
              'editor.section',
            ),
          ),
        },
        {
          name: 'collapsed_sections',
          label: 'editor.sections_collapsed_by_default',
          selector: multiSelect(
            options(
              hass,
              ['statistics', 'switches', 'details'],
              'editor.section',
            ),
          ),
        },
        {
          name: 'exclude_entities',
          label: 'editor.entities_to_exclude',
          selector: {
            entity: {
              multiple: true,
              filter: { integration: 'adguard' },
            },
          },
        },
      ],
    },
    {
      name: 'stat_actions',
      label: 'editor.interactions',
      type: 'expandable',
      icon: 'mdi:gesture-tap',
      schema: ACTION_SCHEMA,
    },
  ] as HaFormSchema[];
};

const isEmpty = (obj: object | undefined) =>
  !!obj &&
  (Object.keys(obj).length === 0 ||
    Object.values(obj).every((v) => v === undefined || v === null || v === ''));

/**
 * Cleans an editor value: drops empty lists/objects, collapses a single
 * device id to a string.
 */
export const cleanConfig = (input: Config, hass?: HomeAssistant): Config => {
  const config = { ...input };

  if (Array.isArray(config.device_id) && config.device_id.length === 1) {
    config.device_id = config.device_id[0]!;
  }

  if (isEmpty(config.stat_actions as SectionConfig | undefined)) {
    delete config.stat_actions;
  }
  // values equal to the defaults are not written
  if (config.thresholds) {
    const t = { ...config.thresholds };
    for (const key of ['latency_warning', 'latency_critical'] as const) {
      if (t[key] === DEFAULT_THRESHOLDS[key]) delete t[key];
    }
    config.thresholds = t;
  }
  if (isEmpty(config.thresholds as Thresholds | undefined)) {
    delete config.thresholds;
  }
  if (isEmpty(config.tile_colors)) {
    delete config.tile_colors;
  }
  if (config.switches !== 'list') {
    delete config.switch_list;
  }
  // second row: defaults are not written; an empty list (hidden) is kept
  const extra = config.extra_actions;
  if (
    extra &&
    extra.length === DEFAULT_EXTRA_ACTIONS.length &&
    DEFAULT_EXTRA_ACTIONS.every((a) => extra.includes(a))
  ) {
    delete config.extra_actions;
  }
  if (!config.admin_link) delete config.admin_link;
  // admin URLs: only real overrides for configured devices
  if (config.admin_urls) {
    const defaults = defaultAdminUrls(hass, config);
    const ids = deviceIds(config);
    const urls: Record<string, string> = {};
    for (const [id, url] of Object.entries(config.admin_urls)) {
      const value = url?.trim();
      if (value && ids.includes(id) && value !== defaults[id]) urls[id] = value;
    }
    if (Object.keys(urls).length) config.admin_urls = urls;
    else delete config.admin_urls;
  }

  // the select returns strings; keep minutes numeric
  if (config.pause_durations) {
    config.pause_durations = config.pause_durations
      .map(Number)
      .filter((m) => Number.isFinite(m) && m > 0);
  }

  for (const key of [
    'exclude_entities',
    'exclude_sections',
    'entity_order',
    'collapsed_sections',
  ] as const) {
    if (!config[key]?.length) delete config[key];
  }

  return config;
};

/**
 * Form data with the threshold defaults filled in, so the editor shows them.
 */
export const withDefaults = (config: Config, hass?: HomeAssistant): Config => ({
  ...config,
  thresholds: { ...DEFAULT_THRESHOLDS, ...config.thresholds },
  extra_actions: config.extra_actions ?? DEFAULT_EXTRA_ACTIONS,
  admin_urls: { ...defaultAdminUrls(hass, config), ...config.admin_urls },
});

const HELPERS: Record<string, TranslationKey> = {
  ratio_min: 'editor.helper.ratio',
  ratio_max: 'editor.helper.ratio',
  latency_warning: 'editor.helper.latency',
  pause_durations: 'editor.helper.pause',
  extra_actions: 'editor.helper.extra',
  admin_link: 'editor.helper.admin_link',
};

/** Translation keys are localized, device names (admin URLs) shown as is */
export const computeLabel = (hass: HomeAssistant, label = ''): string =>
  /^(editor|card)\./.test(label)
    ? localize(hass, label as TranslationKey)
    : label;

/** Helper text below a field, if any */
export const computeHelper = (
  hass: HomeAssistant,
  name: string,
): string | undefined =>
  HELPERS[name] ? localize(hass, HELPERS[name]) : undefined;

export class AdGuardCardEditor extends LitElement {
  @state()
  private _config!: Config;

  public hass!: HomeAssistant;

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config) {
      return nothing;
    }

    return html`
      <ha-form
        .hass=${this.hass}
        .data=${withDefaults(this._config, this.hass)}
        .schema=${getSchema(this.hass, this._config)}
        .computeLabel=${(s: HaFormSchema) => computeLabel(this.hass, s.label)}
        .computeHelper=${(s: HaFormSchema) => computeHelper(this.hass, s.name)}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  setConfig(config: Config) {
    // the device selector is multiple → always hand it an array
    this._config =
      typeof config.device_id === 'string'
        ? { ...config, device_id: [config.device_id] }
        : config;
  }

  private _valueChanged(ev: CustomEvent) {
    const config = cleanConfig(ev.detail.value as Config, this.hass);

    // @ts-expect-error config-changed is a HA editor event not in the local fireEvent map
    fireEvent(this, 'config-changed', { config });
  }
}
