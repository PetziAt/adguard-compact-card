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

/** Which switches are shown */
export type SwitchMode = 'active' | 'all' | 'list';

export type Sections =
  'header' | 'health' | 'statistics' | 'switches' | 'details';
export type CollapsibleSections = 'switches' | 'details';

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

  /** Which switches to show (default: active) */
  switches?: SwitchMode;

  /** Switches to show when `switches: list`, in order */
  switch_list?: SwitchKey[];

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
