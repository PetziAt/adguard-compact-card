import { findSwitch } from '@common/switch-filter';
import {
  type Config,
  DEFAULT_EXPECTED_ON,
  DEFAULT_STATS,
  DEFAULT_THRESHOLDS,
} from '@type/config';
import type { AdGuardDevice, EntityInformation } from '@type/types';

export type Severity = 'ok' | 'warning' | 'critical';

export type IssueKind =
  'unavailable' | 'switch_off' | 'latency' | 'ratio_low' | 'ratio_high';

export interface HealthIssue {
  severity: Exclude<Severity, 'ok'>;
  kind: IssueKind;
  entity_id: string;
  name: string;
  /** Translation key of the entity, to localize `name` */
  translation_key?: string;
  /** Current value, for numeric checks */
  value?: number;
  /** Limit that was crossed, for numeric checks */
  limit?: number;
}

export interface Health {
  severity: Severity;
  issues: HealthIssue[];
}

const UNAVAILABLE = ['unavailable', 'unknown'];

const rank: Record<Severity, number> = { ok: 0, warning: 1, critical: 2 };

const nameOf = (e: EntityInformation) =>
  e.attributes.friendly_name ?? e.entity_id;

const numeric = (e: EntityInformation | undefined): number | undefined => {
  if (!e || UNAVAILABLE.includes(e.state)) return undefined;
  const v = Number(e.state);
  return Number.isFinite(v) ? v : undefined;
};

/**
 * Evaluates the health of one AdGuard device.
 *
 * Checks: unavailable entities (critical), required switches that are off
 * (protection → critical, others → warning), processing speed thresholds,
 * optional block ratio range.
 */
export const evaluateHealth = (
  device: AdGuardDevice,
  config: Config,
): Health => {
  const issues: HealthIssue[] = [];

  // unavailable: protection, shown stats, all switches
  const watched: EntityInformation[] = [
    ...(device.protection ? [device.protection] : []),
    ...(config.stats ?? DEFAULT_STATS)
      .map((k) => device[k])
      .filter((e): e is EntityInformation => e !== undefined),
    ...device.switches,
  ];
  for (const e of watched) {
    if (UNAVAILABLE.includes(e.state)) {
      issues.push({
        severity: 'critical',
        kind: 'unavailable',
        entity_id: e.entity_id,
        name: nameOf(e),
        translation_key: e.translation_key,
      });
    }
  }

  // required switches
  for (const key of config.expected_on ?? DEFAULT_EXPECTED_ON) {
    const sw = findSwitch(device, key);
    if (sw?.state === 'off') {
      issues.push({
        severity: key === 'protection' ? 'critical' : 'warning',
        kind: 'switch_off',
        entity_id: sw.entity_id,
        name: nameOf(sw),
        translation_key: sw.translation_key,
      });
    }
  }

  // processing speed
  const speed = numeric(device.average_processing_speed);
  if (speed !== undefined && device.average_processing_speed) {
    const crit =
      config.thresholds?.latency_critical ??
      DEFAULT_THRESHOLDS.latency_critical;
    const warn =
      config.thresholds?.latency_warning ?? DEFAULT_THRESHOLDS.latency_warning;
    const hit =
      speed >= crit
        ? { severity: 'critical' as const, limit: crit }
        : speed >= warn
          ? { severity: 'warning' as const, limit: warn }
          : undefined;
    if (hit) {
      issues.push({
        ...hit,
        kind: 'latency',
        entity_id: device.average_processing_speed.entity_id,
        name: nameOf(device.average_processing_speed),
        translation_key: device.average_processing_speed.translation_key,
        value: speed,
      });
    }
  }

  // block ratio range (opt-in)
  const ratio = numeric(device.dns_queries_blocked_ratio);
  if (ratio !== undefined && device.dns_queries_blocked_ratio) {
    const { ratio_min: min, ratio_max: max } = config.thresholds ?? {};
    const base = {
      severity: 'warning' as const,
      entity_id: device.dns_queries_blocked_ratio.entity_id,
      name: nameOf(device.dns_queries_blocked_ratio),
      translation_key: device.dns_queries_blocked_ratio.translation_key,
      value: ratio,
    };
    if (min !== undefined && ratio < min) {
      issues.push({ ...base, kind: 'ratio_low', limit: min });
    } else if (max !== undefined && ratio > max) {
      issues.push({ ...base, kind: 'ratio_high', limit: max });
    }
  }

  const severity = issues.reduce<Severity>(
    (acc, i) => (rank[i.severity] > rank[acc] ? i.severity : acc),
    'ok',
  );
  issues.sort((a, b) => rank[b.severity] - rank[a.severity]);

  return { severity, issues };
};
