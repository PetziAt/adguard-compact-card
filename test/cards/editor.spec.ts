import {
  AdGuardCardEditor,
  cleanConfig,
  computeHelper,
  computeLabel,
  getSchema,
  withDefaults,
} from '@cards/editor';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import type { Config } from '@type/config';
import { expect } from 'chai';

const hass = { language: 'de' } as HomeAssistant;

const names = (schema: unknown[]): string[] =>
  schema.flatMap((s) => {
    const item = s as { name: string; schema?: unknown[] };
    return item.schema ? [item.name, ...names(item.schema)] : [item.name];
  });

describe('editor', () => {
  it('schema covers all options', () => {
    const n = names(getSchema(hass, { device_id: 'x' }));
    for (const key of [
      'device_id',
      'title',
      'icon',
      'stats',
      'sparklines',
      'switches',
      'expected_on',
      'pause_durations',
      'thresholds',
      'latency_warning',
      'exclude_sections',
      'collapsed_sections',
      'exclude_entities',
      'stat_actions',
      'tap_action',
    ]) {
      expect(n, key).to.include(key);
    }
    expect(n).to.not.include('switch_list');
    expect(n).to.include('tile_colors');
    expect(n).to.include('tile_style');
  });

  it('stats selector is sortable', () => {
    const find = (schema: unknown[], name: string): unknown =>
      schema
        .map((s) => s as { name: string; schema?: unknown[] })
        .map((s) =>
          s.name === name ? s : s.schema ? find(s.schema, name) : undefined,
        )
        .find(Boolean);
    const stats = find(getSchema(hass, { device_id: 'x' }), 'stats') as {
      selector: { select: { reorder: boolean } };
    };
    expect(stats.selector.select.reorder).to.equal(true);
  });

  it('hides tile colors for plain tiles', () => {
    expect(
      names(getSchema(hass, { device_id: 'x', tile_style: 'plain' })),
    ).to.not.include('tile_colors');
  });

  it('shows switch_list only in list mode', () => {
    expect(
      names(getSchema(hass, { device_id: 'x', switches: 'list' })),
    ).to.include('switch_list');
  });

  it('cleanConfig collapses a single device and drops empty values', () => {
    const out = cleanConfig({
      device_id: ['abc'],
      exclude_sections: [],
      collapsed_sections: [],
      exclude_entities: [],
      stat_actions: {},
      tile_colors: {},
      thresholds: { latency_warning: undefined },
      switches: 'active',
      switch_list: ['dhcp'],
    } as unknown as Config);
    expect(out).to.deep.equal({ device_id: 'abc', switches: 'active' });
  });

  it('cleanConfig turns pause durations into numbers', () => {
    const out = cleanConfig({
      device_id: 'a',
      pause_durations: ['5', '15', 'x'] as unknown as number[],
    });
    expect(out.pause_durations).to.deep.equal([5, 15]);
  });

  it('shows threshold defaults and does not write them back', () => {
    expect(withDefaults({ device_id: 'a' }).thresholds).to.deep.equal({
      latency_warning: 50,
      latency_critical: 200,
    });
    expect(
      withDefaults({ device_id: 'a', thresholds: { latency_warning: 30 } })
        .thresholds,
    ).to.deep.equal({ latency_warning: 30, latency_critical: 200 });
    expect(
      cleanConfig({
        device_id: 'a',
        thresholds: { latency_warning: 50, latency_critical: 200 },
      }),
    ).to.deep.equal({ device_id: 'a' });
    expect(
      cleanConfig({
        device_id: 'a',
        thresholds: { latency_warning: 50, latency_critical: 300 },
      }).thresholds,
    ).to.deep.equal({ latency_critical: 300 });
  });

  it('has helper texts for thresholds and pause', () => {
    expect(computeHelper(hass, 'ratio_min')).to.equal('Leer = keine Prüfung');
    expect(computeHelper(hass, 'pause_durations')).to.contain('alle');
    expect(computeHelper(hass, 'title')).to.equal(undefined);
  });

  it('editor labels use the card terms, no "Blockquote"', () => {
    const de = JSON.stringify(require('../../src/translations/de.json'));
    expect(de).to.not.contain('Blockquote');
  });

  it('second row: shows defaults, writes only real changes', () => {
    const h = {
      language: 'de',
      devices: {
        a: { name: 'AdGuard Home', configuration_url: 'http://10.0.0.2:3000' },
      },
    } as unknown as HomeAssistant;
    const data = withDefaults({ device_id: 'a' }, h);
    expect(data.extra_actions).to.deep.equal(['refresh', 'admin']);
    expect(data.admin_urls).to.deep.equal({ a: 'http://10.0.0.2:3000' });

    expect(cleanConfig({ ...data, admin_link: false }, h)).to.deep.equal({
      device_id: 'a',
    });
    expect(
      cleanConfig(
        {
          device_id: 'a',
          extra_actions: [],
          admin_link: true,
          admin_urls: { a: 'https://ag.example', gone: 'http://x' },
        },
        h,
      ),
    ).to.deep.equal({
      device_id: 'a',
      extra_actions: [],
      admin_link: true,
      admin_urls: { a: 'https://ag.example' },
    });
  });

  it('lists one admin URL field per device, labelled with its name', () => {
    const h = {
      language: 'de',
      devices: { a: { name: 'AdGuard Home', name_by_user: 'Primär' } },
    } as unknown as HomeAssistant;
    const schema = getSchema(h, { device_id: ['a'] }) as unknown[];
    const urls = JSON.stringify(schema);
    expect(names(schema)).to.include.members(['admin_link', 'admin_urls', 'a']);
    expect(urls).to.contain('Primär');
    expect(
      names(getSchema(h, { device_id: 'a', extra_actions: ['refresh'] })),
    ).to.not.include('admin_link');
    expect(computeLabel(h, 'editor.admin_link')).to.equal(
      'Admin-Link aktivieren',
    );
    expect(computeLabel(h, 'Primär')).to.equal('Primär');
  });

  it('cleanConfig keeps meaningful values', () => {
    const cfg: Config = {
      device_id: ['a', 'b'],
      switches: 'list',
      switch_list: ['dhcp'],
      thresholds: { latency_warning: 30 },
      collapsed_sections: ['details'],
    };
    expect(cleanConfig(cfg)).to.deep.equal(cfg);
  });

  it('setConfig turns a string device id into an array for the selector', () => {
    if (!customElements.get('adguard-compact-card-editor')) {
      customElements.define('adguard-compact-card-editor', AdGuardCardEditor);
    }
    const ed = new AdGuardCardEditor();
    ed.setConfig({ device_id: 'abc' });
    expect(
      (ed as unknown as { _config: Config })._config.device_id,
    ).to.deep.equal(['abc']);
  });
});
