// The engine note is the only sound on the page, and it is only fetched when a
// visitor actually asks for it: two small files, no preload, no idle loop.
const BASE = import.meta.env?.BASE_URL || '/';

export const SOUND_FILES = {
  start: `${BASE}audio/m4-start.mp3`,
  rev: `${BASE}audio/m4-rev.mp3`,
};

/**
 * Create the player lazily. Nothing is requested until `play()` is called from
 * a real tap, which keeps the first load down to the markup and one image.
 */
export class Engine {
  constructor({ AudioClass = globalThis.Audio, files = SOUND_FILES } = {}) {
    this.AudioClass = AudioClass;
    this.files = files;
    this.enabled = true;
    this.start = null;
    this.rev = null;
    this.playing = null;
  }

  /** Build (once) and remember the two clips. */
  tracks() {
    if (!this.start) {
      this.start = new this.AudioClass(this.files.start);
      this.start.preload = 'auto';
      this.start.volume = 0.55;
      this.start.addEventListener('ended', () => this.playRev());
    }
    if (!this.rev) {
      this.rev = new this.AudioClass(this.files.rev);
      this.rev.preload = 'auto';
      this.rev.volume = 0.42;
    }
    return { start: this.start, rev: this.rev };
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.stop();
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  stop() {
    for (const track of [this.start, this.rev]) {
      if (!track) continue;
      try {
        track.pause();
        track.currentTime = 0;
      } catch {
        /* a clip that never started has nothing to reset */
      }
    }
    this.playing = null;
  }

  /** Start the real recording; the rev follows when the start finishes. */
  async play() {
    if (!this.enabled) return false;
    this.stop();
    const { start } = this.tracks();
    this.playing = start;
    try {
      await start.play();
      return true;
    } catch {
      this.playing = null;
      return false;
    }
  }

  playRev() {
    if (!this.enabled || !this.rev) return;
    this.playing = this.rev;
    try {
      this.rev.currentTime = 0;
      const result = this.rev.play();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch {
      /* autoplay refusals are silent here; the button stays available */
    }
  }

  dispose() {
    this.stop();
    this.start = null;
    this.rev = null;
  }
}
