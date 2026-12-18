import { resolveColor } from '@type/config';
import { expect } from 'chai';

describe('resolveColor', () => {
  it('maps HA color names to theme variables', () => {
    expect(resolveColor('red')).to.equal('var(--red-color)');
    expect(resolveColor('light-blue')).to.equal('var(--light-blue-color)');
  });

  it('passes other CSS colors through', () => {
    expect(resolveColor('#ff0000')).to.equal('#ff0000');
    expect(resolveColor('rgb(1, 2, 3)')).to.equal('rgb(1, 2, 3)');
  });
});
