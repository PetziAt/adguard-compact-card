import type { SparkPoint } from '@common/sparkline';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';

/** Sparkline window */
export const SPARK_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Refresh interval, matches the recorder's short-term statistics */
export const SPARK_PERIOD_MS = 5 * 60 * 1000;

/** Delay after the 5-minute boundary so the recorder run is through */
export const SPARK_OFFSET_MS = 30 * 1000;

interface StatisticValue {
  start: number | string;
  mean?: number | null;
}

/**
 * Fetches 24h of 5-minute mean statistics for all given entities
 * in a single `recorder/statistics_during_period` call.
 */
export const fetchSparklines = async (
  hass: HomeAssistant,
  entityIds: string[],
  now: number = Date.now(),
): Promise<Record<string, SparkPoint[]>> => {
  if (entityIds.length === 0) return {};

  const result = await hass.callWS<Record<string, StatisticValue[]>>({
    type: 'recorder/statistics_during_period',
    start_time: new Date(now - SPARK_WINDOW_MS).toISOString(),
    end_time: new Date(now).toISOString(),
    statistic_ids: entityIds,
    period: '5minute',
    types: ['mean'],
  });

  const out: Record<string, SparkPoint[]> = {};
  for (const id of entityIds) {
    out[id] = (result?.[id] ?? [])
      .filter((s) => typeof s.mean === 'number')
      .map((s) => ({
        t: typeof s.start === 'number' ? s.start : Date.parse(s.start),
        v: s.mean as number,
      }));
  }
  return out;
};

/**
 * Milliseconds until the next refresh: next 5-minute boundary + offset.
 */
export const msUntilNextRefresh = (now: number = Date.now()): number => {
  const next = Math.floor(now / SPARK_PERIOD_MS) * SPARK_PERIOD_MS;
  const target = next + SPARK_OFFSET_MS;
  return target > now ? target - now : target + SPARK_PERIOD_MS - now;
};
