import {
  adminHref,
  configurationUrl,
  isInternal,
  openAdmin,
  toHref,
} from '@common/admin-url';
import { makeDevice } from '@test/helpers/device';
import { expect } from 'chai';
import { stub } from 'sinon';

describe('admin-url', () => {
  it('maps the HA app scheme to the internal ingress path', () => {
    expect(toHref('homeassistant://app/a0d7b954_adguard')).to.equal(
      '/app/a0d7b954_adguard',
    );
    expect(toHref('http://10.0.0.2:3000')).to.equal('http://10.0.0.2:3000');
  });

  it('tells internal paths from external URLs', () => {
    expect(isInternal('/app/a0d7b954_adguard')).to.equal(true);
    expect(isInternal('https://adguard.example')).to.equal(false);
    expect(isInternal('//evil.example')).to.equal(false);
  });

  it('reads configuration_url from a registry entry', () => {
    expect(configurationUrl({ configuration_url: 'http://x' })).to.equal(
      'http://x',
    );
    expect(configurationUrl({ configuration_url: null })).to.equal(undefined);
    expect(configurationUrl(undefined)).to.equal(undefined);
  });

  it('prefers the configured override over the integration URL', () => {
    const device = makeDevice({ config_url: 'http://10.0.0.2:3000' });
    expect(adminHref({ device_id: 'dev1' }, device)).to.equal(
      'http://10.0.0.2:3000',
    );
    expect(
      adminHref(
        { device_id: 'dev1', admin_urls: { dev1: ' https://ag.example ' } },
        device,
      ),
    ).to.equal('https://ag.example');
    expect(
      adminHref({ device_id: 'dev1' }, makeDevice({ config_url: undefined })),
    ).to.equal(undefined);
  });

  it('opens external URLs in a new tab, internal paths in place', () => {
    const open = stub(window, 'open');
    const push = stub(window.history, 'pushState');
    const events: string[] = [];
    const listener = (e: Event) => events.push(e.type);
    window.addEventListener('location-changed', listener);
    try {
      openAdmin('https://ag.example');
      expect(open.firstCall.args).to.deep.equal([
        'https://ag.example',
        '_blank',
        'noopener',
      ]);
      openAdmin('/app/a0d7b954_adguard');
      expect(push.firstCall.args[2]).to.equal('/app/a0d7b954_adguard');
      expect(events).to.deep.equal(['location-changed']);
    } finally {
      open.restore();
      push.restore();
      window.removeEventListener('location-changed', listener);
    }
  });
});
