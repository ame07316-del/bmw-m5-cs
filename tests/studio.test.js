import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BRIGHTNESS, LIGHT_PRESETS, TURN_SPEED,
  advanceRotation, clampBrightness, getLighting, performanceProfile, rotationForDrag,
} from '../src/studio.js';

test('the studio has three unique, meaningful light presets', () => {
  assert.deepEqual(LIGHT_PRESETS.map((preset) => preset.id), ['studio', 'dramatic', 'warm']);
  assert.equal(new Set(LIGHT_PRESETS.map((preset) => preset.keyColor)).size, 3);
  assert.notEqual(getLighting('studio', 75).fill, getLighting('dramatic', 75).fill);
});

test('brightness actually changes scene lights, environment and exposure', () => {
  const dark = getLighting('studio', 0);
  const bright = getLighting('studio', 100);
  for (const property of ['key', 'fill', 'rim', 'hemisphere', 'environment', 'exposure']) {
    assert.ok(bright[property] > dark[property], `${property} should increase`);
  }
  assert.equal(getLighting('unknown', 50).id, 'studio');
  assert.equal(clampBrightness(-20), 0);
  assert.equal(clampBrightness(120), 100);
  assert.equal(clampBrightness('bad'), DEFAULT_BRIGHTNESS);
});

test('the quality tier follows the device, not the wish', () => {
  // desktop: plenty of memory, many cores, wide window
  const desktop = performanceProfile('ANGLE (NVIDIA, GeForce RTX 3060)', 1400, 2, { deviceMemory: 8, cores: 12 });
  assert.equal(desktop.tier, 'high');
  assert.equal(desktop.pixelRatio, 1.5);
  assert.equal(desktop.fps, 30);
  assert.equal(desktop.model, 'full');
  assert.equal(desktop.reflective, true);
  assert.equal(desktop.multisample, 4);

  // a 4 GB phone: the same scene at half the texture budget and no multisampling
  const phone = performanceProfile('Adreno (TM) 610', 390, 3, { deviceMemory: 4, cores: 8 });
  assert.equal(phone.tier, 'mid');
  assert.equal(phone.pixelRatio, 1);
  assert.equal(phone.model, 'mobile');
  assert.equal(phone.multisample, 0);
  assert.equal(phone.mirrorSize, 512);

  // an old, small phone: no mirror, no multisampling, the smallest car
  const old = performanceProfile('Adreno (TM) 505', 360, 2, { deviceMemory: 2, cores: 4 });
  assert.equal(old.tier, 'low');
  assert.equal(old.model, 'mini');
  assert.equal(old.reflective, false);
  assert.equal(old.antialias, false);
  assert.equal(old.pixelRatio, 0.9);
  assert.equal(old.fps, 24);
});

test('the GPU string alone can demote a device, as browsers report it', () => {
  const tier = (name) => performanceProfile(name, 390, 3, { deviceMemory: 8, cores: 8 }).tier;
  // old phone and laptop GPUs
  for (const name of [
    'ANGLE (Qualcomm, Adreno (TM) 505, OpenGL ES 3.1)',
    'Mali-400 MP',
    'Mali-G52 MC2',
    'PowerVR Rogue GE8320',
    'Intel(R) HD Graphics 4000',
  ]) assert.equal(tier(name), 'low', name);
  // modern ones stay on the phone tier
  for (const name of [
    'ANGLE (Qualcomm, Adreno (TM) 610, OpenGL ES 3.2)',
    'Adreno (TM) 640',
    'Mali-G76 MP12',
    'ANGLE (Intel, Intel(R) Iris Xe Graphics)',
    'Apple GPU',
  ]) assert.equal(tier(name), 'mid', name);
});

test('software WebGL always falls back to the lightest tier', () => {
  for (const name of ['ANGLE (Google, Vulkan SwiftShader)', 'Microsoft Basic Render Driver', 'llvmpipe (LLVM 15.0.7)']) {
    const profile = performanceProfile(name, 1200, 2, { deviceMemory: 8, cores: 8 });
    assert.equal(profile.software, true, name);
    assert.equal(profile.tier, 'low', name);
    assert.equal(profile.antialias, false, name);
  }
  assert.equal(performanceProfile('ANGLE (Intel, Iris Xe)', 1000, 2).software, false);
});

test('a narrow window never gets the desktop car, whatever the machine', () => {
  const small = performanceProfile('ANGLE (NVIDIA, GeForce RTX 3060)', 390, 3, { deviceMemory: 8, cores: 12 });
  assert.equal(small.tier, 'mid');
  assert.ok(small.pixelRatio <= 1);
});

test('automatic rotation is time-based and does not jump after a stalled frame', () => {
  assert.ok(Math.abs(advanceRotation(1, 0.05) - (1 + TURN_SPEED * 0.05)) < 1e-10);
  assert.equal(advanceRotation(1, 10), advanceRotation(1, 0.1));
  assert.equal(advanceRotation(1, -1), 1);
});

test('a horizontal drag turns the car and one full sweep is one rotation', () => {
  assert.equal(rotationForDrag(400, 400), Math.PI * 2);
  assert.equal(rotationForDrag(-100, 400), -Math.PI / 2);
  assert.equal(rotationForDrag(10, 0), 0);
});
