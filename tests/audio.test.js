import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/audio.js';

/** The smallest thing that behaves like an <audio> element. */
class FakeAudio {
  constructor(src) {
    this.src = src;
    this.preload = 'auto';
    this.volume = 1;
    this.currentTime = 0;
    this.paused = true;
    this.played = 0;
    this.listeners = new Map();
  }
  addEventListener(type, handler) { this.listeners.set(type, handler); }
  emit(type) { this.listeners.get(type)?.(); }
  play() { this.played += 1; this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}

test('nothing is requested until the visitor asks for the engine', () => {
  const made = [];
  const engine = new Engine({ AudioClass: class extends FakeAudio { constructor(src) { super(src); made.push(src); } } });
  assert.equal(made.length, 0);
  assert.equal(engine.enabled, true);
});

test('playing fetches only the two small clips, start first then rev', async () => {
  const made = [];
  const engine = new Engine({ AudioClass: class extends FakeAudio { constructor(src) { super(src); made.push(src); } } });
  assert.equal(await engine.play(), true);
  assert.deepEqual(made, ['/audio/m4-start.mp3', '/audio/m4-rev.mp3']);
  assert.equal(engine.start.paused, false);
  assert.equal(engine.rev.played, 0, 'the rev waits for the start to finish');

  engine.start.emit('ended');
  assert.equal(engine.rev.played, 1);
});

test('a muted engine never starts, and muting stops the clip', async () => {
  const engine = new Engine({ AudioClass: FakeAudio });
  engine.setEnabled(false);
  assert.equal(await engine.play(), false);
  assert.equal(engine.start, null, 'no clip is created while muted');

  engine.setEnabled(true);
  await engine.play();
  assert.equal(engine.start.paused, false);
  engine.setEnabled(false);
  assert.equal(engine.start.paused, true);
  assert.equal(engine.rev.paused, true);
  assert.equal(engine.enabled, false);
});

test('toggling flips the state and a blocked autoplay is not fatal', async () => {
  const engine = new Engine({ AudioClass: FakeAudio });
  assert.equal(engine.toggle(), false);
  assert.equal(engine.toggle(), true);

  const blocked = new Engine({
    AudioClass: class extends FakeAudio { play() { return Promise.reject(new Error('blocked')); } },
  });
  assert.equal(await blocked.play(), false);
  assert.equal(blocked.playing, null);
});
