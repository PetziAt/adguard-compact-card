import { sparkPaths } from '@common/sparkline';
import { expect } from 'chai';

describe('sparkPaths', () => {
  it('returns undefined for fewer than two points', () => {
    expect(sparkPaths([], 0, 100)).to.equal(undefined);
    expect(sparkPaths([{ t: 0, v: 1 }], 0, 100)).to.equal(undefined);
  });

  it('returns undefined for an empty window', () => {
    expect(
      sparkPaths(
        [
          { t: 0, v: 1 },
          { t: 1, v: 2 },
        ],
        10,
        10,
      ),
    ).to.equal(undefined);
  });

  it('scales into the viewBox, min at the bottom', () => {
    const p = sparkPaths(
      [
        { t: 0, v: 0 },
        { t: 50, v: 10 },
        { t: 100, v: 0 },
      ],
      0,
      100,
      100,
      24,
    )!;
    expect(p.line).to.equal('M0,22.5L50,1.5L100,22.5');
    expect(p.area).to.equal('M0,22.5L50,1.5L100,22.5L100,24L0,24Z');
  });

  it('draws a flat series in the middle', () => {
    const p = sparkPaths(
      [
        { t: 0, v: 5 },
        { t: 100, v: 5 },
      ],
      0,
      100,
    )!;
    expect(p.line).to.equal('M0,12L100,12');
  });

  it('keeps a gap at the start of the window', () => {
    const p = sparkPaths(
      [
        { t: 50, v: 1 },
        { t: 100, v: 2 },
      ],
      0,
      100,
    )!;
    expect(p.line.startsWith('M50,')).to.equal(true);
  });

  it('skips non-finite values', () => {
    const p = sparkPaths(
      [
        { t: 0, v: 1 },
        { t: 50, v: Number.NaN },
        { t: 100, v: 2 },
      ],
      0,
      100,
    )!;
    expect(p.line.split('L')).to.have.length(2);
  });
});
