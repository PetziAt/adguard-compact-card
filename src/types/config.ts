import type { ActionConfig } from '@homeassistant-extras/hass/data/lovelace/config/action';

/** Translation keys of the stat sensors that can be shown as tiles */
export type StatKey =
  | 'dns_queries'
  | 'dns_queries_blocked'
  | 'dns_queries_blocked_ratio'
  | 'average_processing_speed';

/** Translation keys of the AdGuard Home switches (core integration) */
export type SwitchKey =
  | 'protection'
  | 'filtering'
  | 'query_log'
  | 'safe_browsing'
  | 'parental'
  | 'safe_search'
  | 'dhcp';

export type TileStyle = 'colored' | 'plain';

/** Buttons of the second control row */
export type ExtraAction = 'refresh' | 'admin';

/** Which switches are shown */
export type SwitchMode = 'active' | 'all' | 'list';

export type Sections =
  'header' | 'health' | 'statistics' | 'switches' | 'details';
export type CollapsibleSections = 'statistics' | 'switches' | 'details';

export interface Thresholds {
  /** Average processing speed (ms) at which the health turns to warning */
  latency_warning?: number;

  /** Average processing speed (ms) at which the health turns to critical */
  latency_critical?: number;

  /** Lower bound of the block ratio (%), below → warning */
  ratio_min?: number;

  /** Upper bound of the block ratio (%), above → warning */
  ratio_max?: number;
}

/**
 * Configuration settings for the AdGuard compact card
 */
export interface Config {
  /** AdGuard Home device id(s). Stats and health come from the first one. */
  device_id: string | string[];

  /** Card title */
  title?: string;

  /** Card icon */
  icon?: string;

  /** Stat tiles in display order (default: all four) */
  stats?: StatKey[];

  /** Stat tiles that get a 24h sparkline (default: ratio + speed) */
  sparklines?: StatKey[];

  /** Tile look: colored backgrounds (default) or plain */
  tile_style?: TileStyle;

  /** Tile colors: HA color name (red, blue, …) or any CSS color */
  tile_colors?: Partial<Record<StatKey, string>>;

  /** Which switches to show (default: active) */
  switches?: SwitchMode;

  /** Switches to show when `switches: list`, in order */
  switch_list?: SwitchKey[];

  /** Pause buttons in minutes (default 5, 15). Empty list hides them. Needs `adguard.pause_protection`. */
  pause_durations?: number[];

  /** Second control row: filter refresh and admin link (default: both). Empty list hides the row. */
  extra_actions?: ExtraAction[];

  /** Admin link is clickable only when enabled (default: false → greyed out) */
  admin_link?: boolean;

  /** Admin URL per device id (default: the device's configuration URL from the integration) */
  admin_urls?: Record<string, string>;

  /** Switches that must be on; off → health warning/critical (default: protection, filtering) */
  expected_on?: SwitchKey[];

  /** Health thresholds */
  thresholds?: Thresholds;

  /** Sections to hide */
  exclude_sections?: Sections[];

  /** Sections collapsed by default (default: details) */
  collapsed_sections?: CollapsibleSections[];

  /** Entities to remove */
  exclude_entities?: string[];

  /** Custom entity order (applies to switches and details) */
  entity_order?: string[];

  /** Actions for the stat tiles (default: more-info) */
  stat_actions?: SectionConfig;
}

export interface SectionConfig {
  /** Action to perform on tap */
  tap_action?: ActionConfig;

  /** Action to perform on hold */
  hold_action?: ActionConfig;

  /** Action to perform on double tap */
  double_tap_action?: ActionConfig;
}

export const DEFAULT_STATS: StatKey[] = [
  'dns_queries',
  'dns_queries_blocked',
  'dns_queries_blocked_ratio',
  'average_processing_speed',
];

export const DEFAULT_SPARKLINES: StatKey[] = [
  'dns_queries_blocked_ratio',
  'average_processing_speed',
];

/** Defaults follow the original adguard-card: blue, red, orange, green */
export const DEFAULT_TILE_COLORS: Record<StatKey, string> = {
  dns_queries: 'blue',
  dns_queries_blocked: 'red',
  dns_queries_blocked_ratio: 'orange',
  average_processing_speed: 'green',
};

/** HA theme color names usable via the ui_color selector */
export const HA_COLOR_NAMES = [
  'primary',
  'accent',
  'red',
  'pink',
  'purple',
  'deep-purple',
  'indigo',
  'blue',
  'light-blue',
  'cyan',
  'teal',
  'green',
  'light-green',
  'lime',
  'yellow',
  'amber',
  'orange',
  'deep-orange',
  'brown',
  'light-grey',
  'grey',
  'dark-grey',
  'blue-grey',
  'black',
  'white',
];

/** Resolves a configured color to CSS */
export const resolveColor = (color: string): string =>
  HA_COLOR_NAMES.includes(color) ? `var(--${color}-color)` : color;

export const DEFAULT_PAUSE_DURATIONS = [5, 15];

export const DEFAULT_EXTRA_ACTIONS: ExtraAction[] = ['refresh', 'admin'];

export const DEFAULT_EXPECTED_ON: SwitchKey[] = ['protection', 'filtering'];

export const DEFAULT_COLLAPSED: CollapsibleSections[] = ['details'];

export const DEFAULT_THRESHOLDS: Required<
  Pick<Thresholds, 'latency_warning' | 'latency_critical'>
> = {
  latency_warning: 50,
  latency_critical: 200,
};

export const SWITCH_KEYS: SwitchKey[] = [
  'protection',
  'filtering',
  'query_log',
  'safe_browsing',
  'parental',
  'safe_search',
  'dhcp',
];
