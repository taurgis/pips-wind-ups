import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyDevice, iosMajor } from '../../src/platform/device-class.js';

const safari = (os, version = os) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${os}_7 like Mac OS X) `
  + `AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version}.6 Mobile/15E148 Safari/604.1`;
const DESKTOP_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) Version/15.6 Safari/605.1.15';
const IPAD = { userAgent: DESKTOP_IPAD, platform: 'MacIntel', maxTouchPoints: 5 };

test('the iOS version comes from iPhones and from iPads that call themselves a Mac', () => {
  assert.equal(iosMajor({ userAgent: safari(15) }), 15);
  assert.equal(iosMajor(IPAD), 15);
  assert.equal(iosMajor({ ...IPAD, maxTouchPoints: 0 }), 0, 'a real Mac');
  assert.equal(iosMajor(), 0);
});

test('an iPad on iOS 15 stays at balanced', () => {
  const air2 = classifyDevice(IPAD, { width: 768, height: 1024 });
  assert.deepEqual([air2.legacy, air2.startQuality, air2.ceiling], [true, 'balanced', 'balanced']);
});

test('iOS 16 and 17 start at balanced and may climb, newer devices have no opinion', () => {
  const middle = classifyDevice({ userAgent: safari(17) });
  assert.deepEqual([middle.startQuality, middle.ceiling], ['balanced', 'high']);
  assert.equal(classifyDevice({ userAgent: safari(18, 26) }).startQuality, null);
  assert.equal(classifyDevice({ userAgent: safari(18, 26) }, { width: 320, height: 568 }).legacy, true);
  assert.equal(classifyDevice({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)' }).ceiling, 'high');
});
