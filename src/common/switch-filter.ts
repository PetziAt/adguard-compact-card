import { type Config, DEFAULT_EXPECTED_ON, type SwitchKey } from '@type/config';
import type { AdGuardDevice, EntityInformation } from '@type/types';

/**
 * All switches of a device, protection first.
 */
export const allSwitches = (device: AdGuardDevice): EntityInformation[] => [
  ...(device.protection ? [device.protection] : []),
  ...device.switches,
];

/**
 * Finds a switch by its translation key.
 */
export const findSwitch = (
  device: AdGuardDevice,
  key: SwitchKey,
): EntityInformation | undefined =>
  allSwitches(device).find((s) => s.translation_key === key);

/**
 * Returns the switches to render according to `switches` / `switch_list`.
 *
 * - `active` (default): switches that are on, plus every switch in
 *   `expected_on` so a required switch that dropped off stays visible
 * - `all`: every switch
 * - `list`: the switches named in `switch_list`, in that order
 */
export const visibleSwitches = (
  device: AdGuardDevice,
  config: Config,
): EntityInformation[] => {
  const switches = allSwitches(device);
  const mode = config.switches ?? 'active';

  if (mode === 'all') return switches;

  if (mode === 'list') {
    return (config.switch_list ?? [])
      .map((key) => switches.find((s) => s.translation_key === key))
      .filter((s): s is EntityInformation => s !== undefined);
  }

  const expected = config.expected_on ?? DEFAULT_EXPECTED_ON;
  return switches.filter(
    (s) =>
      s.state === 'on' ||
      (s.translation_key !== undefined &&
        expected.includes(s.translation_key as SwitchKey)),
  );
};
