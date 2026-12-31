// node --test tests/qr.test.cjs
// The optional decode check runs only when Python, NumPy and OpenCV are available.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { spawnSync } = require('node:child_process');

const window = {};
const source = readFileSync(join(__dirname, '../docs/vendor/room-qr.js'), 'utf8');
runInNewContext(source, { window });
const { cafeQR } = window;
const caps = [14,26,42,62,84,106,122,152,180,213];
const sample = 'https://example.invalid/lantern-cafe/?view=3d&hall=3#room=' + 'DEMO_'.repeat(7);
const longLink = n => sample.replace('/lantern-cafe/', '/' + 'path'.repeat(32).slice(0,n - sample.length) + 'lantern-cafe/');

test('QR level M selects the smallest supported version at byte boundaries', () => {
  for (const [i,cap] of caps.entries()) {
    for (const length of [i ? caps[i-1]+1 : 1, cap]) {
      const rows = cafeQR('A'.repeat(length));
      const n = 21 + 4*i;
      assert.equal(rows.length, n);
      for (const row of rows) {
        assert.equal(row.length, n);
        assert.ok(row.every(value => typeof value === 'boolean'));
      }
      assert.ok(rows[n-8][8]);
      for (const [x,y] of [[0,0],[n-7,0],[0,n-7]]) {
        for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
          assert.equal(rows[y+r][x+c], Math.max(Math.abs(c-3), Math.abs(r-3)) !== 2);
        }
      }
    }
  }
});

test('room links are deterministic, each matrix is fresh, malformed and oversized input fails explicitly', () => {
  const copy = cafeQR(sample);
  assert.deepEqual(cafeQR(sample), copy);
  copy[0][0] = false;
  assert.equal(cafeQR(sample)[0][0], true);
  assert.notDeepEqual(cafeQR(sample), cafeQR(sample.replace('hall=3', 'hall=5')));
  for (const invalid of [null, {}, 5, '', '한글']) assert.throws(() => cafeQR(invalid), { name:'TypeError' });
  assert.throws(() => cafeQR(longLink(214)), { name:'RangeError' });
});

test('offline optical decode preserves query, fragment and full URL up to 213 bytes', t => {
  const python = process.platform === 'win32' ? 'python' : 'python3';
  const installed = spawnSync(python, ['-B', '-c', 'import cv2, numpy']);
  if (installed.status !== 0) return t.skip('Python OpenCV or NumPy unavailable');
  const links = [...caps.map(n => 'A'.repeat(n)), sample, longLink(200), longLink(213)];
  const script = [
    'import json, sys, cv2, numpy as np',
    'reader = cv2.QRCodeDetector()',
    'for i, (expected, rows) in enumerate(json.load(sys.stdin)):',
    '    modules = np.pad(np.asarray(rows, dtype=np.uint8), 4)',
    '    image = np.repeat(np.repeat((1-modules)*255, 8, axis=0), 8, axis=1)',
    '    decoded, _, _ = reader.detectAndDecode(image)',
    '    if decoded != expected: sys.exit(f"Decode failed at sample {i}, {len(rows)} modules")'
  ].join('\n');
  const result = spawnSync(python, ['-B', '-c', script], {
    input: JSON.stringify(links.map(link => [link, cafeQR(link)])),
    encoding: 'utf8'
  });
  assert.equal(result.status, 0, result.stderr);
});
