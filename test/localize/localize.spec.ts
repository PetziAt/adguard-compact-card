import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { localize } from '@localize/localize';
import { expect } from 'chai';
import * as de from '../../src/translations/de.json';
import * as en from '../../src/translations/en.json';

const hass = (language: string) => ({ language }) as HomeAssistant;

const keysOf = (obj: object, prefix = ''): string[] =>
  Object.entries(obj)
    .filter(([k]) => k !== 'default')
    .flatMap(([k, v]) =>
      typeof v === 'object' ? keysOf(v, `${prefix}${k}.`) : [`${prefix}${k}`],
    );

describe('localize', () => {
  it('translates to the user language', () => {
    expect(localize(hass('de'), 'card.stats.dns_queries')).to.equal('Abfragen');
    expect(localize(hass('en'), 'card.stats.dns_queries')).to.equal('Queries');
  });

  it('falls back to English for unknown languages', () => {
    expect(localize(hass('xx'), 'card.health.ok')).to.equal('Healthy');
  });

  it('falls back to the key when missing', () => {
    expect(localize(hass('en'), 'nope' as never)).to.equal('nope');
  });

  it('replaces placeholders', () => {
    expect(
      localize(hass('de'), 'card.health.switch_off', { name: 'Filterung' }),
    ).to.equal('Filterung ist aus');
    expect(
      localize(hass('en'), 'card.health.latency', {
        name: 'Latency',
        value: 60,
        limit: 50,
      }),
    ).to.equal('Latency 60 ms ≥ 50 ms');
  });

  it('de has exactly the same keys as en', () => {
    expect(keysOf(de).sort()).to.deep.equal(keysOf(en).sort());
  });
});
