import {
  allSwitches,
  findSwitch,
  visibleSwitches,
} from '@common/switch-filter';
import { entity, makeDevice } from '@test/helpers/device';
import { expect } from 'chai';

const ids = (list: { entity_id: string }[]) => list.map((e) => e.entity_id);

describe('switch-filter', () => {
  it('allSwitches puts protection first', () => {
    expect(ids(allSwitches(makeDevice()))[0]).to.equal('switch.schutz');
    expect(allSwitches(makeDevice({ protection: undefined }))).to.have.length(
      5,
    );
  });

  it('findSwitch finds by translation key, including protection', () => {
    expect(findSwitch(makeDevice(), 'protection')?.entity_id).to.equal(
      'switch.schutz',
    );
    expect(findSwitch(makeDevice(), 'dhcp')?.entity_id).to.equal('switch.dhcp');
    expect(findSwitch(makeDevice(), 'safe_search')).to.equal(undefined);
  });

  it('active (default) shows on switches', () => {
    expect(
      ids(visibleSwitches(makeDevice(), { device_id: 'dev1' })),
    ).to.deep.equal(['switch.schutz', 'switch.filterung', 'switch.log']);
  });

  it('active keeps required switches that are off', () => {
    const device = makeDevice({
      switches: [
        entity('switch.filterung', 'off', 'filtering'),
        entity('switch.log', 'on', 'query_log'),
      ],
    });
    expect(ids(visibleSwitches(device, { device_id: 'dev1' }))).to.deep.equal([
      'switch.schutz',
      'switch.filterung',
      'switch.log',
    ]);
    expect(
      ids(visibleSwitches(device, { device_id: 'dev1', expected_on: [] })),
    ).to.deep.equal(['switch.schutz', 'switch.log']);
  });

  it('all shows every switch', () => {
    expect(
      visibleSwitches(makeDevice(), { device_id: 'dev1', switches: 'all' }),
    ).to.have.length(6);
  });

  it('list follows switch_list order and skips unknown keys', () => {
    expect(
      ids(
        visibleSwitches(makeDevice(), {
          device_id: 'dev1',
          switches: 'list',
          switch_list: ['dhcp', 'safe_search', 'protection'],
        }),
      ),
    ).to.deep.equal(['switch.dhcp', 'switch.schutz']);
    expect(
      visibleSwitches(makeDevice(), { device_id: 'dev1', switches: 'list' }),
    ).to.deep.equal([]);
  });
});
