import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { entityName, localize } from '@localize/localize';
import { expect } from 'chai';
import * as fs from 'node:fs';
import * as path from 'node:path';

const hass = (language: string) => ({ language }) as HomeAssistant;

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

  describe('translation files', () => {
    const dir = path.join(__dirname, '../../src/translations');
    const flatten = (obj: object, prefix = ''): Record<string, string> =>
      Object.entries(obj)
        .filter(([k]) => k !== 'default')
        .reduce<Record<string, string>>(
          (acc, [k, v]) =>
            typeof v === 'object'
              ? { ...acc, ...flatten(v as object, `${prefix}${k}.`) }
              : { ...acc, [`${prefix}${k}`]: String(v) },
          {},
        );
    const placeholders = (text: string) =>
      (text.match(/\{\w+\}/g) ?? []).sort().join(',');
    const load = (file: string) =>
      flatten(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')));
    const source = load('en.json');
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));

    it('finds the language files', () => {
      expect(files).to.include.members(['en.json', 'de.json']);
    });

    for (const file of files.filter((f) => f !== 'en.json')) {
      describe(file, () => {
        const target = load(file);

        it('has exactly the keys of en.json', () => {
          expect(Object.keys(target).sort()).to.deep.equal(
            Object.keys(source).sort(),
          );
        });

        it('keeps every {placeholder}', () => {
          const wrong = Object.keys(source).filter(
            (k) =>
              k in target &&
              placeholders(target[k]!) !== placeholders(source[k]!),
          );
          expect(wrong, `placeholders differ in: ${wrong.join(', ')}`).to.be
            .empty;
        });

        it('has no empty texts', () => {
          const empty = Object.keys(target).filter((k) => !target[k]!.trim());
          expect(empty, `empty: ${empty.join(', ')}`).to.be.empty;
        });
      });
    }
  });
});
