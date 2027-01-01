const assert = require('assert');
const ble = require('../src/RePanel.Host/wwwroot/ble.js');

assert.strictEqual(ble.SERVICE_UUID, '7b5c0001-9e3d-4a2b-8f1c-6a2d4e8f1000');
assert.strictEqual(ble.isValidPin('12345678'), true);
assert.strictEqual(ble.isValidPin('1234567'), false);
assert.strictEqual(ble.isValidPin('1234abcd'), false);

assert.strictEqual(ble.formatUptime(45), '0m');
assert.strictEqual(ble.formatUptime(3660), '1h 1m');
assert.strictEqual(ble.formatUptime(90000), '1d 1h');

assert.strictEqual(ble.formatAiTitle('ChatGPT', 'RP:running:0123456789ab', 'it'), 'In esecuzione');
assert.strictEqual(ble.formatAiTitle('Gemini', 'RP:done:0123456789ab', 'en'), 'Ended');
assert.strictEqual(ble.formatAiTitle('RePanel', 'High CPU usage', 'en'), 'High CPU usage');

assert.deepStrictEqual(ble.parseMetrics('{"locked":true}'), { locked: true });
const m = ble.parseMetrics('{"h":"DESK-PC","c":32.5,"m":61.2,"mu":9.8,"mt":16,"d":44,"u":7200}');
assert.strictEqual(m.locked, false);
assert.strictEqual(m.host, 'DESK-PC');
assert.strictEqual(m.cpu, 32.5);
assert.strictEqual(m.memUsed, 9.8);
assert.strictEqual(ble.parseMetrics('invalid'), null);

assert.strictEqual(ble.parseAlert('{"locked":true}'), null);
const a = ble.parseAlert('{"id":7,"s":"Claude","t":"RP:done:abcdef012345","m":""}');
assert.strictEqual(a.id, 7);
assert.strictEqual(a.source, 'Claude');
assert.strictEqual(ble.formatAiTitle(a.source, a.title, 'it'), 'Terminata');

console.log('BLE protocol and UI helpers passed');
