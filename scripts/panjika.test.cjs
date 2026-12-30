const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../tools/astronomy.browser.min.js');
const source = fs.readFileSync(path.join(__dirname, '../tools/panjika.js'), 'utf8');
const calendar = new Function('Astronomy', source + '\nreturn Panjika;')(engine);

test('Kolkata sunrise changes the ritual weekday, midnight does not', () => {
  const date = new Date(2026, 11, 30);
  const {sr, ss, idx} = calendar.solar(date);
  assert.ok(sr > 360 && sr < 390 && ss > 990 && ss < 1030);
  assert.equal(idx, 21);
  assert.deepEqual(calendar.details(date, sr - 1).points, [1, 1, 2]);
  assert.deepEqual(calendar.details(date, sr + 1).points, [0, 1, 2]);
  const noon = calendar.details(date, 720);
  assert.equal(noon.star, 'উত্তরফাল্গুনী');
  assert.equal(calendar.details(date, noon.endMinutes + 1).idx, 22);
});

test('lagna intervals cover the civil day without gaps across seasons', () => {
  for (const year of [1950, 2000, 2027, 2050]) {
    for (const month of [0, 3, 6, 9]) {
      const d = new Date(year, month, 15);
      let cursor = 0;
      const rows = calendar.lagnas(d);
      assert.equal(new Set(rows.map(row => row[0])).size, 12);
      for (const [sign, from, to] of rows) {
        assert.equal(from, cursor);
        assert.ok(to > from);
        assert.equal(calendar.details(d, (from + to) / 2).sign, sign);
        cursor = to;
      }
      assert.equal(cursor, 1440);
    }
  }
});
