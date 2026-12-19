import { AdGuardCard, CONFIRM_MS, pauseDuration } from '@cards/card';
import * as getConfigDeviceModule from '@delegates/utils/get-config-device';
import * as getSetupModule from '@delegates/utils/get-setup';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { fixture, fixtureCleanup } from '@open-wc/testing-helpers';
import { entity, makeDevice } from '@test/helpers/device';
import type { Config } from '@type/config';
import type { AdGuardDevice } from '@type/types';
import { expect } from 'chai';
import { html } from 'lit';
import {
  type SinonFakeTimers,
  type SinonStub,
  stub,
  useFakeTimers,
} from 'sinon';

const tag = 'adguard-compact-card';

describe('AdGuardCard', () => {
  let hass: HomeAssistant;
  let device: AdGuardDevice;
  let setupStub: SinonStub;
  let callWS: SinonStub;

  const mount = async (config: Partial<Config> = {}) => {
    const el = await fixture<AdGuardCard>(
      html`<adguard-compact-card></adguard-compact-card>`,
    );
    el.setConfig({ device_id: 'dev1', ...config });
    el.hass = hass;
    await el.updateComplete;
    return el;
  };

  const $ = (el: AdGuardCard, sel: string) => el.shadowRoot!.querySelector(sel);
  const $$ = (el: AdGuardCard, sel: string) =>
    Array.from(el.shadowRoot!.querySelectorAll(sel));

  before(() => {
    if (!customElements.get(tag)) customElements.define(tag, AdGuardCard);
    // HA provides <action-handler>; a no-op stand-in for the directive
    if (!customElements.get('action-handler')) {
      customElements.define(
        'action-handler',
        class extends HTMLElement {
          bind() {}
        },
      );
    }
  });

  beforeEach(() => {
    device = makeDevice();
    callWS = stub().resolves({
      'sensor.ratio': [
        { start: Date.now() - 600_000, mean: 25 },
        { start: Date.now() - 300_000, mean: 27 },
      ],
    });
    hass = {
      language: 'de',
      states: {},
      services: { adguard: { pause_protection: {} } },
      themes: { darkMode: true },
      callService: stub().resolves(),
      callWS,
    } as unknown as HomeAssistant;
    setupStub = stub(getSetupModule, 'getAdGuardSetup').callsFake(() => ({
      holes: [device],
    }));
  });

  afterEach(() => {
    setupStub.restore();
    fixtureCleanup();
  });

  describe('pauseDuration', () => {
    it('splits minutes into hours / minutes / seconds', () => {
      expect(pauseDuration(5)).to.deep.equal({
        hours: 0,
        minutes: 5,
        seconds: 0,
      });
      expect(pauseDuration(1440)).to.deep.equal({
        hours: 24,
        minutes: 0,
        seconds: 0,
      });
      expect(pauseDuration(0.5)).to.deep.equal({
        hours: 0,
        minutes: 0,
        seconds: 30,
      });
    });
  });

  describe('config', () => {
    it('requires device_id', () => {
      const el = new AdGuardCard();
      expect(() => el.setConfig({} as Config)).to.throw('device_id');
    });

    it('stub config uses the first AdGuard device', async () => {
      const s = stub(getConfigDeviceModule, 'getConfigDevice').resolves({
        id: 'abc',
      } as never);
      expect(await AdGuardCard.getStubConfig(hass)).to.deep.equal({
        device_id: 'abc',
      });
      s.restore();
    });

    it('returns the editor element and grid options', () => {
      expect(AdGuardCard.getConfigElement().tagName.toLowerCase()).to.equal(
        'adguard-compact-card-editor',
      );
      expect(new AdGuardCard().getGridOptions()).to.include({ columns: 12 });
    });
  });

  describe('render', () => {
    it('shows a message without a device', async () => {
      setupStub.returns(undefined);
      const el = await mount();
      expect($(el, '.message')!.textContent).to.contain('Kein AdGuard');
    });

    it('renders header with version, healthy bar, 4 tiles, no footer', async () => {
      const el = await mount();
      expect($(el, '.title')!.textContent).to.equal('AdGuard');
      expect($(el, '.version')!.textContent).to.contain('v0.107.71');
      expect($(el, '.version.has-update')).to.equal(null);
      // healthy → no status bar
      expect($(el, '.health')).to.equal(null);
      expect($(el, 'ha-card.dark')).to.not.equal(null);
      expect($$(el, '.tile')).to.have.length(4);
      expect($$(el, '.tile-label').map((e) => e.textContent)).to.deep.equal([
        'Abfragen',
        'Blockiert',
        'Prozent',
        'Latenz',
      ]);
      expect($(el, '.footer')).to.equal(null);
    });

    it('shows the update hint in the header', async () => {
      device.updates = [
        entity('update.adguard', 'on', undefined, {
          installed_version: 'v1',
          latest_version: 'v2',
        }),
      ];
      const el = await mount();
      expect($(el, '.version.has-update')!.textContent).to.contain('v2');
    });

    it('only shows the configured stats', async () => {
      const el = await mount({ stats: ['average_processing_speed'] });
      expect($$(el, '.tile')).to.have.length(1);
    });

    it('marks latency tiles above the threshold', async () => {
      device.average_processing_speed = entity(
        'sensor.speed',
        '80',
        'average_processing_speed',
        { unit_of_measurement: 'ms' },
      );
      const el = await mount();
      expect($(el, '.tile.warning')).to.not.equal(null);
      expect($(el, '.health.warning')).to.not.equal(null);
    });

    it('lists health issues on click', async () => {
      device.switches = [
        entity('switch.filterung', 'off', 'filtering', {
          friendly_name: 'Filterung',
        }),
      ];
      const el = await mount();
      expect($(el, '.issues')).to.equal(null);
      ($(el, '.health') as HTMLElement).click();
      await el.updateComplete;
      expect($(el, '.issues li')!.textContent).to.contain('Filterung ist aus');
    });

    it('hides excluded sections', async () => {
      const el = await mount({
        exclude_sections: [
          'header',
          'health',
          'statistics',
          'switches',
          'details',
        ],
      });
      expect($$(el, '.header, .health, .tiles, .section')).to.have.length(0);
    });

    it('collapses details by default and toggles sections', async () => {
      const el = await mount();
      expect($(el, '.details-list')).to.equal(null);
      expect($(el, '.chips')).to.not.equal(null);
      ($(el, '.details .section-head') as HTMLElement).click();
      ($(el, '.switches .section-head') as HTMLElement).click();
      await el.updateComplete;
      expect($(el, '.details-list')).to.not.equal(null);
      expect($(el, '.chips')).to.equal(null);
      expect($(el, '.switches .summary')!.textContent).to.equal('3/6');
      expect($(el, '.switches .section-title')!.textContent).to.contain(
        'Steuerelemente',
      );
    });

    it('colors tiles by default and allows overrides / plain style', async () => {
      let el = await mount({ tile_colors: { dns_queries: '#123456' } });
      const tiles = $$(el, '.tile') as HTMLElement[];
      expect(tiles.every((t) => t.classList.contains('colored'))).to.equal(
        true,
      );
      expect(tiles[0]!.style.getPropertyValue('--tile-color')).to.equal(
        '#123456',
      );
      expect(tiles[1]!.style.getPropertyValue('--tile-color')).to.equal(
        'var(--red-color)',
      );
      fixtureCleanup();
      el = await mount({ tile_style: 'plain' });
      expect($$(el, '.tile.colored')).to.have.length(0);
    });

    it('renders tiles in the configured order', async () => {
      const el = await mount({
        stats: ['average_processing_speed', 'dns_queries'],
      });
      expect($$(el, '.tile-label').map((e) => e.textContent)).to.deep.equal([
        'Latenz',
        'Abfragen',
      ]);
    });

    it('statistics is a collapsible section with a summary', async () => {
      const el = await mount({ collapsed_sections: ['statistics'] });
      expect($(el, '.tiles')).to.equal(null);
      expect($(el, '.statistics .section-title')!.textContent).to.contain(
        'Statistik',
      );
      expect($(el, '.statistics .summary')!.textContent).to.contain('26,1 %');
      ($(el, '.statistics .section-head') as HTMLElement).click();
      await el.updateComplete;
      expect($$(el, '.tile')).to.have.length(4);
    });

    it('shows no tabs with a single device', async () => {
      const el = await mount();
      expect($(el, '.tabs')).to.equal(null);
    });

    it('tabs between several devices without merging their switches', async () => {
      const second = makeDevice({
        device_id: 'dev2',
        name: 'AdGuard Zweit',
        protection: entity('switch.schutz2', 'off', 'protection'),
        switches: [entity('switch.filter2', 'on', 'filtering')],
      });
      device.name = 'AdGuard Home';
      setupStub.callsFake(() => ({ holes: [device, second] }));
      const el = await mount({ device_id: ['dev1', 'dev2'] });

      const tabs = $$(el, '.tab');
      expect(tabs.map((t) => t.textContent!.trim())).to.deep.equal([
        'AdGuard Home',
        'AdGuard Zweit',
      ]);
      expect(tabs[0]!.classList.contains('active')).to.equal(true);
      // second device has protection off → critical marker
      expect($(el, '.tab:nth-child(2) .tab-dot.critical')).to.not.equal(null);
      expect($$(el, '.chip.switch')).to.have.length(3);
      expect($(el, '.chip.pause')!.textContent).to.contain('(alle)');

      (tabs[1] as HTMLElement).click();
      await el.updateComplete;
      expect($(el, '.tab.active')!.textContent).to.contain('Zweit');
      expect(
        $$(el, '.chip.switch').map((c) => c.textContent!.trim()),
      ).to.deep.equal(['schutz2', 'filter2']);
      expect($(el, '.health.critical')).to.not.equal(null);
    });

    it('shows entity names in the user language (German server, English user)', async () => {
      (hass as unknown as { language: string }).language = 'en';
      device.switches = [
        entity('switch.filterung', 'on', 'filtering', {
          friendly_name: 'Filterung',
        }),
        entity('switch.log', 'on', 'query_log', { friendly_name: 'Protokoll' }),
      ];
      device.sensors = [
        entity('sensor.rules', '1', 'rules_count', {
          friendly_name: 'Anzahl Regeln',
        }),
      ];
      const el = await mount({ collapsed_sections: [] });
      expect(
        $$(el, '.chip.switch .chip-label').map((c) => c.textContent!.trim()),
      ).to.deep.equal(['Protection', 'Filtering', 'Protokoll']);
      expect(
        $$(el, '.detail-name').map((c) => c.textContent!.trim()),
      ).to.include('Rules count');
      expect($(el, '.statistics .section-title')!.textContent).to.contain(
        'Statistics',
      );
      expect($(el, '.chip.pause')!.textContent).to.contain('Pause 5 min');
    });

    it('renders active switches as chips', async () => {
      const el = await mount();
      expect($$(el, '.chip.switch')).to.have.length(3);
      expect($$(el, '.chip.on')).to.have.length(3);
    });

    it('shows pause buttons with a divider when the service exists', async () => {
      const el = await mount();
      expect(
        $$(el, '.chip.pause .chip-label').map((e) => e.textContent!.trim()),
      ).to.deep.equal(['5 Min Schutz aus', '15 Min Schutz aus']);
      expect($(el, '.row-divider')).to.not.equal(null);
    });

    it('hides pause buttons without the service or with an empty list', async () => {
      let el = await mount({ pause_durations: [], extra_actions: [] });
      expect($$(el, '.chip.pause')).to.have.length(0);
      expect($(el, '.row-divider')).to.equal(null);
      fixtureCleanup();
      (hass as unknown as { services: object }).services = {};
      el = await mount();
      expect($$(el, '.chip.pause')).to.have.length(0);
    });

    it('disables pause buttons while protection is off', async () => {
      device.protection = entity('switch.schutz', 'off', 'protection');
      const el = await mount();
      expect(($(el, '.chip.pause') as HTMLButtonElement).disabled).to.equal(
        true,
      );
    });

    it('shows icons in detail rows', async () => {
      const el = await mount({ collapsed_sections: [] });
      expect($$(el, '.detail ha-state-icon')).to.have.length(2);
    });
  });

  describe('sparklines', () => {
    it('fetches once for the default sparkline stats and draws them', async () => {
      const el = await mount();
      await new Promise((r) => setTimeout(r, 0));
      await el.updateComplete;
      expect(callWS.calledOnce).to.equal(true);
      expect(callWS.firstCall.args[0].statistic_ids).to.deep.equal([
        'sensor.ratio',
        'sensor.speed',
      ]);
      expect($$(el, 'svg.spark')).to.have.length(1);
      // no data for sensor.speed → nothing reserved
      expect($$(el, '.spark')).to.have.length(1);
      el.remove();
    });

    it('does not fetch without sparkline stats', async () => {
      const el = await mount({ sparklines: [] });
      expect(callWS.called).to.equal(false);
      expect($$(el, '.spark')).to.have.length(0);
      el.remove();
    });
  });

  describe('second row (refresh, admin)', () => {
    beforeEach(() => {
      (hass as unknown as { services: object }).services = {
        adguard: { pause_protection: {}, refresh: {} },
      };
    });

    it('shows refresh and a greyed out admin link by default', async () => {
      device.config_url = 'http://10.0.0.2:3000';
      const el = await mount();
      expect(
        $$(el, '.chip.extra .chip-label').map((e) => e.textContent!.trim()),
      ).to.deep.equal(['Filter aktualisieren', 'AdGuard öffnen']);
      expect(($(el, '.chip.admin') as HTMLButtonElement).disabled).to.equal(
        true,
      );
      // pause row + second row each get a divider
      expect($$(el, '.row-divider')).to.have.length(2);
    });

    it('enables the admin link only when switched on and a URL exists', async () => {
      let el = await mount({ admin_link: true });
      expect(($(el, '.chip.admin') as HTMLButtonElement).disabled).to.equal(
        true,
      );
      fixtureCleanup();
      el = await mount({
        admin_link: true,
        admin_urls: { dev1: 'https://ag.example' },
      });
      expect(($(el, '.chip.admin') as HTMLButtonElement).disabled).to.equal(
        false,
      );
    });

    it('hides the row with an empty list, refresh without the service', async () => {
      let el = await mount({ extra_actions: [] });
      expect($$(el, '.chip.extra')).to.have.length(0);
      fixtureCleanup();
      (hass as unknown as { services: object }).services = {
        adguard: { pause_protection: {} },
      };
      el = await mount();
      expect($$(el, '.chip.refresh')).to.have.length(0);
      expect($$(el, '.chip.admin')).to.have.length(1);
    });

    it('labels refresh as affecting all instances with several devices', async () => {
      const second = makeDevice({ device_id: 'dev2' });
      setupStub.callsFake(() => ({ holes: [device, second] }));
      const el = await mount({ device_id: ['dev1', 'dev2'] });
      expect($(el, '.chip.refresh')!.textContent).to.contain('(alle)');
    });

    it('calls adguard.refresh with force at once and shows "sent"', async () => {
      const el = await mount();
      ($(el, '.chip.refresh') as HTMLButtonElement).click();
      expect((hass.callService as SinonStub).firstCall.args).to.deep.equal([
        'adguard',
        'refresh',
        { force: true },
      ]);
      await el.updateComplete;
      expect($(el, '.chip.refresh')!.classList.contains('sent')).to.equal(true);
    });
  });

  describe('pause', () => {
    let clock: SinonFakeTimers;
    afterEach(() => clock?.restore());

    it('needs a confirmation tap, then calls adguard.pause_protection', async () => {
      const el = await mount({ pause_durations: [15] });
      clock = useFakeTimers({
        now: Date.now(),
        toFake: ['setTimeout', 'clearTimeout'],
      });
      const btn = () => $(el, '.chip.pause') as HTMLButtonElement;
      btn().click();
      await el.updateComplete;
      expect((hass.callService as SinonStub).called).to.equal(false);
      expect(btn().classList.contains('armed')).to.equal(true);
      expect(btn().textContent).to.contain('Bestätigen');

      btn().click();
      expect((hass.callService as SinonStub).firstCall.args).to.deep.equal([
        'adguard',
        'pause_protection',
        { duration: { hours: 0, minutes: 15, seconds: 0 } },
      ]);
      await el.updateComplete;
      expect(btn().classList.contains('sent')).to.equal(true);
    });
  });

  describe('switch actions', () => {
    let clock: SinonFakeTimers;
    afterEach(() => clock?.restore());

    const act = (el: AdGuardCard, entityId: string, action = 'tap') =>
      (
        el as unknown as {
          _switchAction: (e: unknown, a: string) => void;
        }
      )._switchAction(
        [device.protection!, ...device.switches].find(
          (s) => s.entity_id === entityId,
        ),
        action,
      );

    it('toggles a normal switch on tap', async () => {
      const el = await mount();
      act(el, 'switch.filterung');
      expect((hass.callService as SinonStub).firstCall.args).to.deep.equal([
        'switch',
        'toggle',
        { entity_id: 'switch.filterung' },
      ]);
    });

    it('needs a second tap within 5 s to turn protection off', async () => {
      const el = await mount();
      clock = useFakeTimers({
        now: Date.now(),
        toFake: ['setTimeout', 'clearTimeout'],
      });
      act(el, 'switch.schutz');
      await el.updateComplete;
      expect((hass.callService as SinonStub).called).to.equal(false);
      expect($(el, '.chip.armed')!.textContent).to.contain('Bestätigen');

      act(el, 'switch.schutz');
      expect((hass.callService as SinonStub).calledOnce).to.equal(true);
      await el.updateComplete;
      expect($(el, '.chip.sent')!.textContent).to.contain('Gesendet');
    });

    it('confirmation expires after 5 s', async () => {
      const el = await mount();
      clock = useFakeTimers({
        now: Date.now(),
        toFake: ['setTimeout', 'clearTimeout'],
      });
      act(el, 'switch.schutz');
      clock.tick(CONFIRM_MS + 1);
      act(el, 'switch.schutz');
      expect((hass.callService as SinonStub).called).to.equal(false);
    });

    it('turning protection on needs no confirmation', async () => {
      device.protection = entity('switch.schutz', 'off', 'protection');
      const el = await mount();
      act(el, 'switch.schutz');
      expect((hass.callService as SinonStub).calledOnce).to.equal(true);
      await el.updateComplete;
      expect($(el, '.chip.sent')).to.equal(null);
    });

    it('hold opens more-info', async () => {
      const el = await mount();
      const events: CustomEvent[] = [];
      el.addEventListener('hass-more-info', (e) =>
        events.push(e as CustomEvent),
      );
      act(el, 'switch.filterung', 'hold');
      expect(events[0]!.detail).to.deep.equal({ entityId: 'switch.filterung' });
      expect((hass.callService as SinonStub).called).to.equal(false);
    });
  });
});
