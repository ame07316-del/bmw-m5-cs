import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INTENSITY,
  DEFAULT_LIGHT_PRESET,
  LIGHT_PRESETS,
  clampIntensity,
  getLighting,
  nextPresetId,
} from '../src/light.js';

test('intensity is clamped to whole percentages', () => {
  assert.equal(clampIntensity(42), 42);
  assert.equal(clampIntensity('37'), 37);
  assert.equal(clampIntensity(-20), 0);
  assert.equal(clampIntensity(140), 100);
  assert.equal(clampIntensity('nope'), DEFAULT_INTENSITY);
  assert.equal(clampIntensity(undefined), DEFAULT_INTENSITY);
  assert.equal(clampIntensity(12.6), 13);
});

test('every preset resolves to CSS-ready values, even at zero intensity', () => {
  for (const preset of LIGHT_PRESETS) {
    const lighting = getLighting(preset.id, 0);
    assert.match(lighting.glow, /^\d{1,3}, \d{1,3}, \d{1,3}$/);
    assert.match(lighting.room, /^\d{1,3}, \d{1,3}, \d{1,3}$/);
    assert.ok(lighting.strength > 0, 'the room is never fully black');
    assert.ok(lighting.strength <= 1);
  }
});

test('intensity only ever brightens the room', () => {
  let previous = -1;
  for (const level of [0, 10, 50, 75, 100]) {
    const { strength } = getLighting(DEFAULT_LIGHT_PRESET, level);
    assert.ok(strength >= previous);
    previous = strength;
  }
  assert.equal(getLighting(DEFAULT_LIGHT_PRESET, 100).strength, 1);
});

test('an unknown preset falls back to the first one, and the ring cycles', () => {
  assert.equal(getLighting('nope', 50).id, LIGHT_PRESETS[0].id);
  const seen = new Set();
  let id = DEFAULT_LIGHT_PRESET;
  for (let i = 0; i < LIGHT_PRESETS.length; i += 1) {
    seen.add(id);
    id = nextPresetId(id);
  }
  assert.equal(seen.size, LIGHT_PRESETS.length);
  assert.equal(id, DEFAULT_LIGHT_PRESET);
});
