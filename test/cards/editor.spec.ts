import { AdGuardCardEditor, cleanConfig, getSchema } from '@cards/editor';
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
      thresholds: { latency_warning: undefined },
      switches: 'active',
      switch_list: ['dhcp'],
    } as unknown as Config);
    expect(out).to.deep.equal({ device_id: 'abc', switches: 'active' });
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
