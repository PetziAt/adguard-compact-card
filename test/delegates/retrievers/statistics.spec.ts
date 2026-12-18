import {
  fetchSparklines,
  msUntilNextRefresh,
  SPARK_WINDOW_MS,
} from '@delegates/retrievers/statistics';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { expect } from 'chai';
import { stub } from 'sinon';

describe('statistics', () => {
  describe('fetchSparklines', () => {
    it('does not call the API without entities', async () => {
      const callWS = stub();
      const out = await fetchSparklines(
        { callWS } as unknown as HomeAssistant,
        [],
      );
      expect(out).to.deep.equal({});
      expect(callWS.called).to.equal(false);
    });

    it('makes one 5-minute request over the last 24h and maps means', async () => {
      const now = Date.UTC(2026, 11, 18, 12, 0, 0);
      const callWS = stub().resolves({
        'sensor.a': [
          { start: 1000, mean: 1.5 },
          { start: 2000, mean: null },
          { start: '1970-01-01T00:00:03.000Z', mean: 2 },
        ],
      });
      const out = await fetchSparklines(
        { callWS } as unknown as HomeAssistant,
        ['sensor.a', 'sensor.b'],
        now,
      );

      expect(callWS.calledOnce).to.equal(true);
      expect(callWS.firstCall.args[0]).to.deep.equal({
        type: 'recorder/statistics_during_period',
        start_time: new Date(now - SPARK_WINDOW_MS).toISOString(),
        end_time: new Date(now).toISOString(),
        statistic_ids: ['sensor.a', 'sensor.b'],
        period: '5minute',
        types: ['mean'],
      });
      expect(out).to.deep.equal({
        'sensor.a': [
          { t: 1000, v: 1.5 },
          { t: 3000, v: 2 },
        ],
        'sensor.b': [],
      });
    });
  });

  describe('msUntilNextRefresh', () => {
    const at = (min: number, sec: number) =>
      Date.UTC(2026, 11, 18, 12, min, sec);

    it('waits for boundary + 30 s', () => {
      expect(msUntilNextRefresh(at(0, 0))).to.equal(30_000);
      expect(msUntilNextRefresh(at(1, 0))).to.equal(4 * 60_000 + 30_000);
    });

    it('rolls over to the next period after the offset', () => {
      expect(msUntilNextRefresh(at(0, 30))).to.equal(5 * 60_000);
      expect(msUntilNextRefresh(at(4, 59))).to.equal(31_000);
    });
  });
});
