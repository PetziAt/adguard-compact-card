import type { AdGuardDevice, EntityInformation } from '@type/types';

export const entity = (
  entity_id: string,
  state: string,
  translation_key?: string,
  attributes: EntityInformation['attributes'] = {},
): EntityInformation => ({
  entity_id,
  state,
  translation_key,
  attributes: { friendly_name: entity_id.split('.')[1], ...attributes },
});

/** A complete AdGuard Home device as the core integration exposes it */
export const makeDevice = (
  overrides: Partial<AdGuardDevice> = {},
): AdGuardDevice => ({
  device_id: 'dev1',
  protection: entity('switch.schutz', 'on', 'protection', {
    friendly_name: 'Schutz',
  }),
  dns_queries: entity('sensor.queries', '249949', 'dns_queries', {
    unit_of_measurement: 'queries',
  }),
  dns_queries_blocked: entity(
    'sensor.blocked',
    '65238',
    'dns_queries_blocked',
    {
      unit_of_measurement: 'queries',
    },
  ),
  dns_queries_blocked_ratio: entity(
    'sensor.ratio',
    '26.1',
    'dns_queries_blocked_ratio',
    { unit_of_measurement: '%' },
  ),
  average_processing_speed: entity(
    'sensor.speed',
    '9.6',
    'average_processing_speed',
    { unit_of_measurement: 'ms' },
  ),
  safe_searches_enforced: entity(
    'sensor.safe_search_count',
    '0',
    'safe_searches_enforced',
  ),
  sensors: [entity('sensor.rules', '729865', 'rules_count')],
  switches: [
    entity('switch.filterung', 'on', 'filtering', {
      friendly_name: 'Filterung',
    }),
    entity('switch.log', 'on', 'query_log'),
    entity('switch.safe_browsing', 'off', 'safe_browsing'),
    entity('switch.parental', 'off', 'parental'),
    entity('switch.dhcp', 'off', 'dhcp'),
  ],
  updates: [
    entity('update.adguard', 'off', undefined, {
      installed_version: 'v0.107.71',
      latest_version: 'v0.107.71',
    }),
  ],
  ...overrides,
});
