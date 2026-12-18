import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import type { Config } from '@type/config';
import type { AdGuardSetup } from '@type/types';
import { getAdGuard } from './get-adguard';

/**
 * Discovers every configured AdGuard Home device. Each device keeps its own
 * entities; with several devices the card shows them as tabs.
 * @param hass - The Home Assistant instance
 * @param config - The card configuration
 * @returns The setup, or undefined when no device id is configured
 */
export const getAdGuardSetup = (
  hass: HomeAssistant,
  config: Config,
): AdGuardSetup | undefined => {
  const deviceIds = Array.isArray(config.device_id)
    ? config.device_id
    : [config.device_id];

  if (deviceIds.length === 0) {
    return undefined;
  }

  const holes = deviceIds
    .map((deviceId) => getAdGuard(hass, config, deviceId))
    .filter((hole) => hole !== undefined);

  return { holes };
};
