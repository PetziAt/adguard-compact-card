import { openAdmin } from '@common/admin-url';
import { evaluateHealth, type Health } from '@common/health';
import type { SparkPoint } from '@common/sparkline';
import {
  fetchSparklines,
  msUntilNextRefresh,
  SPARK_WINDOW_MS,
} from '@delegates/retrievers/statistics';
import { getConfigDevice } from '@delegates/utils/get-config-device';
import { getAdGuardSetup } from '@delegates/utils/get-setup';
import { fireEvent } from '@homeassistant-extras/hass/common/dom/fire_event';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { renderCompactCard } from '@html/compact';
import { localize } from '@localize/localize';
import {
  type CollapsibleSections,
  type Config,
  DEFAULT_COLLAPSED,
  DEFAULT_SPARKLINES,
  DEFAULT_STATS,
} from '@type/config';
import type { AdGuardSetup, EntityInformation } from '@type/types';
import equal from 'fast-deep-equal';
import { type CSSResult, html, LitElement } from 'lit';
import { state } from 'lit/decorators.js';
import { styles } from '../styles';

/** Time window for the confirmation tap */
export const CONFIRM_MS = 5000;

/** How long "sent" is shown after a confirmed action */
export const SENT_MS = 2500;

/** Duration object for `adguard.pause_protection`, e.g. `{ hours: 24, minutes: 0, seconds: 0 }` */
export interface PauseDuration {
  hours: number;
  minutes: number;
  seconds: number;
}

/** Splits minutes into the duration object `adguard.pause_protection` takes */
export const pauseDuration = (minutes: number): PauseDuration => {
  const total = Math.round(minutes * 60);
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
};

/**
 * AdGuard compact card
 * @extends {LitElement}
 */
export class AdGuardCard extends LitElement {
  @state()
  private _config!: Config;

  @state()
  protected _setup!: AdGuardSetup;

  @state()
  private _sparks: Record<string, SparkPoint[]> = {};

  @state()
  private _sparkTo = Date.now();

  @state()
  private _collapsed = new Set<CollapsibleSections>(DEFAULT_COLLAPSED);

  @state()
  private _healthOpen = false;

  /** Selected device tab */
  @state()
  private _deviceIndex = 0;

  @state()
  private _armed?: string;

  @state()
  private _sent?: string;

  private _hass!: HomeAssistant;
  private _refreshTimer?: ReturnType<typeof setTimeout>;
  private _confirmTimer?: ReturnType<typeof setTimeout>;
  private _sentTimer?: ReturnType<typeof setTimeout>;
  private _sparkIds = '';
  private readonly _onVisibility = () => {
    if (!document.hidden && Date.now() - this._sparkTo > 5 * 60 * 1000) {
      void this._refreshSparks();
    }
  };

  static override get styles(): CSSResult {
    return styles;
  }

  setConfig(config: Config) {
    if (!config?.device_id) {
      throw new Error('device_id is required');
    }
    if (!equal(config, this._config)) {
      this._config = config;
      this._collapsed = new Set(config.collapsed_sections ?? DEFAULT_COLLAPSED);
      this._sparkIds = '';
    }
  }

  set hass(hass: HomeAssistant) {
    this._hass = hass;
    if (!this._config) return;

    const setup = getAdGuardSetup(hass, this._config);
    if (setup && !equal(setup, this._setup)) {
      this._setup = setup;
    }

    // (re)load sparklines when the set of graphed entities changes
    const ids = this._sparkEntityIds().join(',');
    if (ids !== this._sparkIds) {
      this._sparkIds = ids;
      void this._refreshSparks();
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('visibilitychange', this._onVisibility);
    if (this._hass && this._config) {
      void this._refreshSparks();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('visibilitychange', this._onVisibility);
    clearTimeout(this._refreshTimer);
    clearTimeout(this._confirmTimer);
    clearTimeout(this._sentTimer);
    this._refreshTimer = undefined;
  }

  static getConfigElement() {
    return document.createElement('adguard-compact-card-editor');
  }

  public static async getStubConfig(hass: HomeAssistant): Promise<Config> {
    const device = await getConfigDevice(hass);
    return {
      device_id: device?.id ?? '',
    };
  }

  /** Sections view sizing */
  public getGridOptions() {
    return { columns: 12, min_columns: 6, rows: 'auto' };
  }

  /** Masonry view sizing (≈ 50 px per unit) */
  public getCardSize() {
    return 3;
  }

  /** Device of the selected tab (falls back to the first) */
  private _device() {
    const holes = this._setup?.holes ?? [];
    return holes[this._deviceIndex] ?? holes[0];
  }

  private _selectDevice(index: number) {
    if (index === this._deviceIndex) return;
    this._deviceIndex = index;
    this._healthOpen = false;
    this._armed = undefined;
    this._sparks = {};
    this._sparkIds = this._sparkEntityIds().join(',');
    void this._refreshSparks();
  }

  private _sparkEntityIds(): string[] {
    const device = this._device();
    if (!device) return [];
    const stats = this._config.stats ?? DEFAULT_STATS;
    const sparks = this._config.sparklines ?? DEFAULT_SPARKLINES;
    return stats
      .filter((k) => sparks.includes(k))
      .map((k) => device[k]?.entity_id)
      .filter((id): id is string => id !== undefined);
  }

  private async _refreshSparks(): Promise<void> {
    clearTimeout(this._refreshTimer);
    if (!this.isConnected || !this._hass) return;

    this._refreshTimer = setTimeout(
      () => void this._refreshSparks(),
      msUntilNextRefresh(),
    );
    if (document.hidden) return;

    const ids = this._sparkEntityIds();
    if (ids.length === 0) return;
    const now = Date.now();
    try {
      this._sparks = await fetchSparklines(this._hass, ids, now);
      this._sparkTo = now;
    } catch (err) {
      // keep the last data; the tiles still show the live state
      console.warn('adguard-compact-card: statistics fetch failed', err);
    }
  }

  private _toggleSection(section: CollapsibleSections) {
    const next = new Set(this._collapsed);
    if (next.has(section)) next.delete(section);
    else next.add(section);
    this._collapsed = next;
  }

  /**
   * Two-step control (like the slzb-card restart): the first tap arms it
   * (red, "Confirm"), a second tap within 5 s runs it and shows "Sent".
   * @returns true when the action should run now
   */
  private _confirm(key: string): boolean {
    if (this._armed !== key) {
      this._armed = key;
      clearTimeout(this._confirmTimer);
      this._confirmTimer = setTimeout(() => {
        this._armed = undefined;
      }, CONFIRM_MS);
      return false;
    }
    clearTimeout(this._confirmTimer);
    this._armed = undefined;
    this._flashSent(key);
    return true;
  }

  /** Shows "sent" on a control for a moment */
  private _flashSent(key: string) {
    this._sent = key;
    clearTimeout(this._sentTimer);
    this._sentTimer = setTimeout(() => {
      this._sent = undefined;
    }, SENT_MS);
  }

  /** Reloads all filter lists (`adguard.refresh`, force), no confirmation */
  private _refresh() {
    clearTimeout(this._confirmTimer);
    this._armed = undefined;
    this._flashSent('refresh');
    void this._hass.callService('adguard', 'refresh', { force: true });
  }

  /**
   * Tap toggles; turning protection off needs the confirmation tap.
   * Hold / double tap opens more-info.
   */
  private _switchAction(entity: EntityInformation, action: string) {
    if (action === 'hold' || action === 'double_tap') {
      fireEvent(this, 'hass-more-info', { entityId: entity.entity_id });
      return;
    }

    const needsConfirm =
      entity.translation_key === 'protection' && entity.state === 'on';
    if (needsConfirm && !this._confirm(entity.entity_id)) return;

    if (!needsConfirm) {
      clearTimeout(this._confirmTimer);
      this._armed = undefined;
    }
    void this._hass.callService('switch', 'toggle', {
      entity_id: entity.entity_id,
    });
  }

  /** Pauses protection via the core service, after confirmation */
  private _pause(minutes: number) {
    if (!this._confirm(`pause:${minutes}`)) return;
    void this._hass.callService('adguard', 'pause_protection', {
      duration: pauseDuration(minutes),
    });
  }

  /** `services` is part of HA's hass object, not of the slim local type */
  private _hasService(service: string): boolean {
    return !!(
      this._hass as HomeAssistant & {
        services?: Record<string, Record<string, unknown>>;
      }
    ).services?.adguard?.[service];
  }

  override render() {
    if (!this._hass || !this._config) {
      return html`<ha-card
        ><div class="message">
          ${this._hass ? localize(this._hass, 'card.ui.loading') : '…'}
        </div></ha-card
      >`;
    }

    const primary = this._device();
    if (!primary) {
      return html`<ha-card
        ><div class="message">
          ${localize(this._hass, 'card.ui.no_setup')}
        </div></ha-card
      >`;
    }

    const health: Health = evaluateHealth(primary, this._config);

    return renderCompactCard({
      element: this,
      hass: this._hass,
      config: this._config,
      setup: this._setup,
      device: primary,
      deviceIndex: this._setup.holes.indexOf(primary),
      deviceSeverity: this._setup.holes.map(
        (d) => evaluateHealth(d, this._config).severity,
      ),
      health,
      sparks: this._sparks,
      sparkTo: this._sparkTo,
      sparkFrom: this._sparkTo - SPARK_WINDOW_MS,
      collapsed: this._collapsed,
      healthOpen: this._healthOpen,
      armed: this._armed,
      sent: this._sent,
      canPause: this._hasService('pause_protection'),
      canRefresh: this._hasService('refresh'),
      onToggleSection: (s) => this._toggleSection(s),
      onToggleHealth: () => {
        this._healthOpen = !this._healthOpen;
      },
      onSwitchAction: (e, a) => this._switchAction(e, a),
      onPause: (m) => this._pause(m),
      onRefresh: () => this._refresh(),
      onOpenAdmin: (href) => openAdmin(href),
      onSelectDevice: (i) => this._selectDevice(i),
    });
  }
}
