import { evaluateHealth } from '@common/health';
import { entity, makeDevice } from '@test/helpers/device';
import { expect } from 'chai';

const base = { device_id: 'dev1' };

describe('evaluateHealth', () => {
  it('is ok for a healthy device', () => {
    expect(evaluateHealth(makeDevice(), base)).to.deep.equal({
      severity: 'ok',
      issues: [],
    });
  });

  it('protection off is critical', () => {
    const h = evaluateHealth(
      makeDevice({ protection: entity('switch.schutz', 'off', 'protection') }),
      base,
    );
    expect(h.severity).to.equal('critical');
    expect(h.issues[0]).to.include({
      kind: 'switch_off',
      severity: 'critical',
    });
  });

  it('other required switch off is a warning', () => {
    const device = makeDevice({
      switches: [entity('switch.filterung', 'off', 'filtering')],
    });
    const h = evaluateHealth(device, base);
    expect(h.severity).to.equal('warning');
    expect(h.issues).to.have.length(1);
    expect(h.issues[0]).to.include({
      kind: 'switch_off',
      entity_id: 'switch.filterung',
    });
  });

  it('respects a custom expected_on list', () => {
    const h = evaluateHealth(makeDevice(), {
      ...base,
      expected_on: ['safe_browsing'],
    });
    expect(h.severity).to.equal('warning');
    expect(h.issues[0]!.entity_id).to.equal('switch.safe_browsing');
    expect(
      evaluateHealth(makeDevice(), { ...base, expected_on: [] }).severity,
    ).to.equal('ok');
  });

  it('unavailable entities are critical', () => {
    const h = evaluateHealth(
      makeDevice({
        dns_queries: entity('sensor.queries', 'unavailable', 'dns_queries'),
      }),
      base,
    );
    expect(h.severity).to.equal('critical');
    expect(h.issues[0]).to.include({ kind: 'unavailable' });
  });

  it('ignores unavailable stats that are not shown', () => {
    const h = evaluateHealth(
      makeDevice({
        dns_queries: entity('sensor.queries', 'unavailable', 'dns_queries'),
      }),
      { ...base, stats: ['average_processing_speed'] },
    );
    expect(h.severity).to.equal('ok');
  });

  it('latency thresholds (defaults 50/200)', () => {
    const at = (v: string, cfg = {}) =>
      evaluateHealth(
        makeDevice({
          average_processing_speed: entity(
            'sensor.speed',
            v,
            'average_processing_speed',
          ),
        }),
        { ...base, ...cfg },
      );
    expect(at('49.9').severity).to.equal('ok');
    expect(at('50').severity).to.equal('warning');
    expect(at('200').severity).to.equal('critical');
    expect(at('200').issues[0]).to.include({ value: 200, limit: 200 });
    expect(at('20', { thresholds: { latency_warning: 10 } }).severity).to.equal(
      'warning',
    );
  });

  it('ratio range is opt-in', () => {
    expect(evaluateHealth(makeDevice(), base).issues).to.have.length(0);
    const low = evaluateHealth(makeDevice(), {
      ...base,
      thresholds: { ratio_min: 30 },
    });
    expect(low.issues[0]).to.include({ kind: 'ratio_low', limit: 30 });
    const high = evaluateHealth(makeDevice(), {
      ...base,
      thresholds: { ratio_max: 20 },
    });
    expect(high.issues[0]).to.include({ kind: 'ratio_high', limit: 20 });
  });

  it('sorts critical before warning', () => {
    const h = evaluateHealth(
      makeDevice({
        protection: entity('switch.schutz', 'off', 'protection'),
        switches: [entity('switch.filterung', 'off', 'filtering')],
      }),
      base,
    );
    expect(h.issues.map((i) => i.severity)).to.deep.equal([
      'critical',
      'warning',
    ]);
  });
});
