import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { entityName, localize } from '@localize/localize';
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

  it('uses the base language for regional variants', () => {
    expect(localize(hass('de-AT'), 'card.stats.dns_queries')).to.equal(
      'Abfragen',
    );
    expect(localize(hass('en-GB'), 'card.stats.dns_queries')).to.equal(
      'Queries',
    );
  });

  describe('entityName', () => {
    it('translates default names from a German server for English users', () => {
      expect(entityName(hass('en'), 'Schutz', 'protection')).to.equal(
        'Protection',
      );
      expect(entityName(hass('en'), 'Anzahl Regeln', 'rules_count')).to.equal(
        'Rules count',
      );
    });

    it('translates default English names for German users', () => {
      expect(entityName(hass('de'), 'Query log', 'query_log')).to.equal(
        'Abfrageprotokoll',
      );
    });

    it('keeps names the user set', () => {
      expect(entityName(hass('en'), 'Protokoll', 'query_log')).to.equal(
        'Protokoll',
      );
    });

    it('keeps names without translation key', () => {
      expect(entityName(hass('en'), 'Schutz', undefined)).to.equal('Schutz');
    });
  });

  it('de has exactly the same keys as en', () => {
    expect(keysOf(de).sort()).to.deep.equal(keysOf(en).sort());
  });
});
