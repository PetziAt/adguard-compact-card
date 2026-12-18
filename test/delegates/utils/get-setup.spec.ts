import * as getAdGuardModule from '@delegates/utils/get-adguard';
import { getAdGuardSetup } from '@delegates/utils/get-setup';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import type { Config } from '@type/config';
import { expect } from 'chai';
import { restore, stub } from 'sinon';

describe('get-setup.ts', () => {
  let mockHass: HomeAssistant;
  let mockConfig: Config;
  let getAdGuardStub: sinon.SinonStub;

  beforeEach(() => {
    // Create mock HomeAssistant instance
    mockHass = {} as HomeAssistant;

    // Create mock config with a single device_id
    mockConfig = {
      device_id: 'adguard_device_1',
    };

    // Stub the getAdGuard function
    getAdGuardStub = stub(getAdGuardModule, 'getAdGuard');

    // Default behavior returns mock device for the first device ID
    getAdGuardStub.withArgs(mockHass, mockConfig, 'adguard_device_1').returns({
      device_id: 'adguard_device_1',
      sensors: [],
      switches: [],
      updates: [],
    });

    // Default behavior returns undefined for this second device ID
    getAdGuardStub
      .withArgs(mockHass, mockConfig, 'non_existent_device')
      .returns(undefined);

    // Mock a second valid device
    getAdGuardStub.withArgs(mockHass, mockConfig, 'adguard_device_2').returns({
      device_id: 'adguard_device_2',
      sensors: [],
      switches: [],
      updates: [],
    });
  });

  afterEach(() => {
    // Restore all stubs
    restore();
  });

  it('should handle a single device_id string', () => {
    // Arrange - using default mockConfig with single device_id

    // Act
    const result = getAdGuardSetup(mockHass, mockConfig);

    // Assert
    expect(result).to.exist;
    expect(result?.holes).to.be.an('array').with.lengthOf(1);
    expect(result?.holes[0]?.device_id).to.equal('adguard_device_1');

    // Verify getAdGuard was called exactly once with the correct parameters
    expect(getAdGuardStub.calledOnce).to.be.true;
    expect(getAdGuardStub.firstCall.args[0]).to.equal(mockHass);
    expect(getAdGuardStub.firstCall.args[1]).to.equal(mockConfig);
    expect(getAdGuardStub.firstCall.args[2]).to.equal('adguard_device_1');
  });

  it('should handle an array of device_ids', () => {
    // Arrange - update config to have multiple device IDs
    mockConfig.device_id = ['adguard_device_1', 'adguard_device_2'];

    // Act
    const result = getAdGuardSetup(mockHass, mockConfig);

    // Assert
    expect(result).to.exist;
    expect(result?.holes).to.be.an('array').with.lengthOf(2);
    expect(result?.holes[0]?.device_id).to.equal('adguard_device_1');
    expect(result?.holes[1]?.device_id).to.equal('adguard_device_2');

    // Verify getAdGuard was called twice with the correct parameters
    expect(getAdGuardStub.calledTwice).to.be.true;
    expect(getAdGuardStub.firstCall.args[2]).to.equal('adguard_device_1');
    expect(getAdGuardStub.secondCall.args[2]).to.equal('adguard_device_2');
  });

  it('should filter out non-existent devices', () => {
    // Arrange - config with mix of valid and invalid device IDs
    mockConfig.device_id = [
      'adguard_device_1',
      'non_existent_device',
      'adguard_device_2',
    ];

    // Act
    const result = getAdGuardSetup(mockHass, mockConfig);

    // Assert
    expect(result).to.exist;
    expect(result?.holes).to.be.an('array').with.lengthOf(2);
    expect(result?.holes[0]?.device_id).to.equal('adguard_device_1');
    expect(result?.holes[1]?.device_id).to.equal('adguard_device_2');

    // Verify getAdGuard was called three times but only two valid devices were returned
    expect(getAdGuardStub.calledThrice).to.be.true;
  });

  it('should return undefined if device_id array is empty', () => {
    // Arrange - config with empty device_id array
    const configWithEmptyDevices: Config = {
      ...mockConfig,
      device_id: [],
    };

    // Act
    const result = getAdGuardSetup(mockHass, configWithEmptyDevices);

    // Assert
    expect(result).to.be.undefined;

    // Verify getAdGuard was not called at all
    expect(getAdGuardStub.called).to.be.false;
  });

  it('should return empty holes array if all devices are invalid', () => {
    // Arrange - config with only invalid device IDs
    const configWithInvalidDevices: Config = {
      ...mockConfig,
      device_id: ['non_existent_device_1', 'non_existent_device_2'],
    };

    // Set up stub to return undefined for both device IDs
    getAdGuardStub
      .withArgs(mockHass, configWithInvalidDevices, 'non_existent_device_1')
      .returns(undefined);
    getAdGuardStub
      .withArgs(mockHass, configWithInvalidDevices, 'non_existent_device_2')
      .returns(undefined);

    // Act
    const result = getAdGuardSetup(mockHass, configWithInvalidDevices);

    // Assert
    expect(result).to.exist;
    expect(result?.holes).to.be.an('array').with.lengthOf(0);

    // Verify getAdGuard was called twice but no valid devices were found
    expect(getAdGuardStub.calledTwice).to.be.true;
  });

  it('keeps every device complete without merging switches', () => {
    const d1 = {
      device_id: 'adguard_device_1',
      switches: [{ entity_id: 'switch.a1' }],
      sensors: [],
      updates: [],
    };
    const d2 = {
      device_id: 'adguard_device_2',
      switches: [{ entity_id: 'switch.b1' }, { entity_id: 'switch.b2' }],
      sensors: [{ entity_id: 'sensor.b' }],
      updates: [],
    };
    getAdGuardStub.onFirstCall().returns(d1).onSecondCall().returns(d2);

    const result = getAdGuardSetup(mockHass, {
      device_id: ['adguard_device_1', 'adguard_device_2'],
    });

    expect(result?.holes).to.deep.equal([d1, d2]);
    expect(result?.holes[0]!.switches).to.have.length(1);
  });
});
