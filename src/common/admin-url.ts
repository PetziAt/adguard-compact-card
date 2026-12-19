import type { Config } from '@type/config';
import type { AdGuardDevice } from '@type/types';

const HA_SCHEME = 'homeassistant://';

/**
 * Configuration URL of a device registry entry. The slim local type has no
 * `configuration_url`, HA's registry entries do.
 */
export const configurationUrl = (device: unknown): string | undefined => {
  const url = (device as { configuration_url?: string | null } | undefined)
    ?.configuration_url;
  return url ? url : undefined;
};

/**
 * Turns a configuration URL into a link: `homeassistant://app/<slug>` (AdGuard
 * as HA app, ingress) becomes the internal path `/app/<slug>`.
 */
export const toHref = (url: string): string =>
  url.startsWith(HA_SCHEME) ? `/${url.slice(HA_SCHEME.length)}` : url;

/** Internal HA path (navigated in place) vs. external URL (new tab) */
export const isInternal = (href: string): boolean =>
  href.startsWith('/') && !href.startsWith('//');

/** Admin link of a device: configured override, else the integration's URL */
export const adminHref = (
  config: Config,
  device: AdGuardDevice,
): string | undefined => {
  const url =
    config.admin_urls?.[device.device_id]?.trim() || device.config_url;
  return url ? toHref(url) : undefined;
};

/** Opens the admin UI: internal paths in place, external URLs in a new tab */
export const openAdmin = (href: string): void => {
  if (isInternal(href)) {
    window.history.pushState(null, '', href);
    window.dispatchEvent(
      new window.CustomEvent('location-changed', {
        detail: { replace: false },
      }),
    );
    return;
  }
  window.open(href, '_blank', 'noopener');
};
