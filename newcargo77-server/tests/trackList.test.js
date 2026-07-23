const test = require('node:test');
const assert = require('node:assert/strict');
const { getTrackDisplayStatus, normalizeTrackNumber } = require('../utils/trackList');

test('normalizeTrackNumber removes spaces and uppercases', () => {
  assert.equal(normalizeTrackNumber(' ab 12 '), 'AB12');
});

test('getTrackDisplayStatus prefers populated status text', () => {
  const track = {
    history: [
      { status: { statusText: 'В пути' } }
    ]
  };

  assert.equal(getTrackDisplayStatus(track), 'В пути');
});

test('getTrackDisplayStatus falls back to unknown', () => {
  const track = { history: [] };
  assert.equal(getTrackDisplayStatus(track), 'Неизвестен');
});
