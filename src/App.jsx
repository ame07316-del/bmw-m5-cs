import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_INTENSITY,
  DEFAULT_LIGHT_PRESET,
  LIGHT_PRESETS,
  clampIntensity,
  getLighting,
} from './light.js';
import { Engine } from './audio.js';

// One image, several framings. Every chapter re-crops the same photograph in
// CSS, so the whole tour costs a single 36 KB download.
const CHAPTERS = [
  {
    id: 'the-face',
    num: '01',
    kicker: 'THE FACE',
    title: ['An unmistakable ', 'entrance.'],
    body: 'The bold twin-kidney grille and distinctive headlights bring the M4 into focus, even before it moves.',
    detail: 'DESIGNED TO BE SEEN',
    crop: '24% 72%',
  },
  {
    id: 'the-profile',
    num: '02',
    kicker: 'THE PROFILE',
    title: ['Sculpted for ', 'motion.'],
    body: 'A long hood, low roofline and muscular proportions give the coupé its unmistakable silhouette.',
    detail: 'FORM FOLLOWS FEELING',
    crop: '66% 38%',
  },
  {
    id: 'the-wheels',
    num: '03',
    kicker: 'THE DETAILS',
    title: ['Every detail ', 'matters.'],
    body: 'From the multi-spoke wheels to the dark carbon-look finish, every line adds to its presence.',
    detail: 'A CLOSER LOOK',
    crop: '46% 80%',
  },
  {
    id: 'the-rear',
    num: '04',
    kicker: 'THE REAR',
    title: ['Leave an ', 'impression.'],
    body: 'Broad shoulders, a purposeful stance and a note that stays with you long after it passes.',
    detail: 'A NOTE THAT STAYS',
    crop: '88% 50%',
  },
];

const SPECS = [
  { label: 'DISPLACEMENT', value: '3.0', unit: 'L' },
  { label: 'ENGINE', value: 'Inline', unit: '6' },
  { label: 'TECHNOLOGY', value: 'M TwinPower' },
];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function SoundIcon({ on }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9h3l4-3v12l-4-3H4V9Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      {on ? (
        <path d="M14.5 9a4.5 4.5 0 0 1 0 6M17 6.5a8 8 0 0 1 0 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      ) : (
        <path d="m15 9 5 6m0-6-5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

function LightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4m0-13.4-1.4 1.4M6.7 17.3l-1.4 1.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  const [lightPreset, setLightPreset] = useState(DEFAULT_LIGHT_PRESET);
  const [intensity, setIntensity] = useState(DEFAULT_INTENSITY);
  const [lightsOpen, setLightsOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [igniting, setIgniting] = useState(false);
  const [started, setStarted] = useState(false);
  const [notice, setNotice] = useState('');

  const stageRef = useRef(null);
  const engineRef = useRef(null);
  const igniteTimer = useRef(null);
  const lighting = useMemo(() => getLighting(lightPreset, intensity), [lightPreset, intensity]);

  // Motion is a nicety here, never a requirement.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.documentElement.classList.toggle('reduced-motion', query.matches);
    return () => document.documentElement.classList.remove('reduced-motion');
  }, []);

  // Reveal chapters as they come into view.
  useEffect(() => {
    const items = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
      items.forEach((item) => item.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.15 },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  // A few pixels of parallax on the hero: transform only, one frame per scroll.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const stage = stageRef.current;
      if (!stage) return;
      const shift = Math.min(window.scrollY, window.innerHeight) * 0.14;
      stage.style.setProperty('--shift', `${shift.toFixed(1)}px`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Escape closes the lighting panel from anywhere on the page.
  useEffect(() => {
    if (!lightsOpen) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setLightsOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [lightsOpen]);

  useEffect(() => () => clearTimeout(igniteTimer.current), []);

  const engine = useCallback(() => {
    if (!engineRef.current) engineRef.current = new Engine();
    return engineRef.current;
  }, []);

  const ignite = useCallback(async () => {
    const player = engine();
    if (soundOn) await player.play();
    setStarted(true);
    setIgniting(true);
    clearTimeout(igniteTimer.current);
    igniteTimer.current = setTimeout(() => setIgniting(false), 1700);
    setNotice(soundOn ? 'Engine sound playing.' : 'Sound is off — turn it on to hear the engine.');
  }, [engine, soundOn]);

  const toggleSound = useCallback(async () => {
    const player = engine();
    const next = player.toggle();
    setSoundOn(next);
    if (!next) {
      setNotice('Sound off.');
      return;
    }
    // Turning sound back on plays the engine once, inside the same tap.
    await player.play();
    setNotice('Sound on — engine playing.');
  }, [engine]);

  return (
    <main
      className={`page ${igniting ? 'is-igniting' : ''}`}
      style={{
        '--glow': lighting.glow,
        '--glow-strength': lighting.strength.toFixed(2),
        '--room': lighting.room,
        '--room-opacity': lighting.roomOpacity.toFixed(2),
        '--accent': lighting.accent,
      }}
    >
      <a className="skip" href="#the-face">Skip to the tour</a>

      <header className="top">
        <a className="brand" href="#top" aria-label="BMW M4 — back to the top">
          <span className="brand__mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand__name">BMW <strong>M4</strong></span>
          <span className="brand__caption">AN EXPERIENCE<br />IN MOTION</span>
        </a>
        <div className="top__actions">
          <button
            className="chip"
            type="button"
            aria-expanded={lightsOpen}
            aria-controls="lighting"
            onClick={() => setLightsOpen((open) => !open)}
          >
            <LightIcon />
            <span>LIGHT</span>
          </button>
          <button
            className="chip"
            type="button"
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Turn engine sound off' : 'Turn engine sound on'}
            onClick={toggleSound}
          >
            <SoundIcon on={soundOn} />
            <span>SOUND<b>{soundOn ? 'ON' : 'OFF'}</b></span>
          </button>
        </div>
      </header>

      <section
        className="lighting"
        id="lighting"
        aria-label="Studio lighting"
        hidden={!lightsOpen}
      >
          <div className="lighting__head">
            <p className="kicker">THE STUDIO</p>
            <button type="button" className="lighting__close" onClick={() => setLightsOpen(false)} aria-label="Close lighting controls">×</button>
          </div>
          <div className="lighting__presets" role="group" aria-label="Lighting preset">
            {LIGHT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={preset.id === lightPreset ? 'is-active' : ''}
                aria-pressed={preset.id === lightPreset}
                onClick={() => setLightPreset(preset.id)}
              >
                <i style={{ background: `rgb(${preset.glow})` }} aria-hidden="true" />
                {preset.label}
              </button>
            ))}
          </div>
          <div className="lighting__range">
            <label htmlFor="intensity">INTENSITY</label>
            <output htmlFor="intensity">{intensity}%</output>
            <input
              id="intensity"
              type="range"
              min="0"
              max="100"
              value={intensity}
              onChange={(event) => setIntensity(clampIntensity(event.target.value))}
            />
          </div>
      </section>

      <section className="hero" id="top" ref={stageRef}>
        <p className="kicker">THE BMW</p>
        <h1>M4<span className="sr-only"> — an experience in motion</span></h1>
        <div className="hero__stage">
          <span className="hero__glow" aria-hidden="true" />
          <div className="hero__car">
            <img
              src="/images/m4-car.webp"
              srcSet="/images/m4-car-480.webp 480w, /images/m4-car.webp 732w"
              sizes="(max-width: 780px) 96vw, 780px"
              width="732"
              height="471"
              alt="A red BMW M4 Coupé with a carbon-fibre hood, seen from the front three-quarter angle."
              fetchPriority="high"
              decoding="async"
            />
          </div>
          <span className="hero__floor" aria-hidden="true" />
        </div>
        <p className="hero__line">Made to be <em>felt.</em></p>
        <p className="hero__body">A closer look at the machine behind the feeling.</p>
        <div className="hero__actions">
          <button className="ignite" type="button" onClick={ignite}>
            <span aria-hidden="true">▶</span>
            <span>{started ? 'REPLAY ENGINE' : 'START THE ENGINE'}</span>
            <span aria-hidden="true">↗</span>
          </button>
          <a className="ghost" href="#the-face">SCROLL TO EXPLORE <span aria-hidden="true">↓</span></a>
        </div>
      </section>

      <div className="chapters">
        {CHAPTERS.map((chapter, index) => (
          <section
            className={`chapter ${index % 2 ? 'chapter--flip' : ''}`}
            id={chapter.id}
            key={chapter.id}
          >
            <div className="chapter__inner">
              <figure className="chapter__frame" data-reveal>
                <span
                  className="chapter__crop"
                  role="img"
                  aria-label={`${chapter.kicker.toLowerCase()} of the BMW M4`}
                  style={{ backgroundPosition: chapter.crop }}
                />
                <figcaption>{chapter.detail}</figcaption>
              </figure>
              <div className="chapter__copy" data-reveal>
                <p className="chapter__index">{chapter.num}<span aria-hidden="true" />{chapter.kicker}</p>
                <h2>{chapter.title[0]}<em>{chapter.title[1]}</em></h2>
                <p>{chapter.body}</p>
              </div>
            </div>
          </section>
        ))}

        <section className="chapter chapter--engine" id="the-engine">
          <div className="chapter__inner">
            <div className="chapter__copy chapter__copy--wide" data-reveal>
              <p className="chapter__index">05<span aria-hidden="true" />THE ENGINE</p>
              <h2>Power you can <em>feel.</em></h2>
              <p>At its heart, the M4 pairs an inline six-cylinder engine with M TwinPower Turbo technology.</p>
              <dl className="specs">
                {SPECS.map((spec) => (
                  <div key={spec.label}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}{spec.unit && <small>{spec.unit}</small>}</dd>
                  </div>
                ))}
              </dl>
              <p className="note">
                BMW M4 Coupé · specifications vary by version.{' '}
                <a href="https://www.bmwusa.com/vehicles/m-series/bmw-4-series-m-models/bmw-m4-coupe.html" target="_blank" rel="noreferrer">BMW source ↗</a>
              </p>
            </div>
          </div>
        </section>

        <section className="end" id="end">
          <div className="end__inner" data-reveal>
            <p className="kicker">THE BMW M4</p>
            <h2>Made to be <em>felt.</em></h2>
            <p>Every angle tells a story. Make it yours.</p>
            <div className="end__actions">
              <button className="ignite" type="button" onClick={ignite}>
                <span aria-hidden="true">▶</span>
                <span>REPLAY ENGINE</span>
                <span aria-hidden="true">↗</span>
              </button>
              <a className="ghost" href="#top">BACK TO THE TOP <span aria-hidden="true">↑</span></a>
            </div>
          </div>
          <footer className="foot">
            <span>AN INDEPENDENT EXPERIENCE</span>
            <a href="/credits.html" target="_blank" rel="noreferrer">::made with :amr eskander</a>
          </footer>
        </section>
      </div>

      <span className="sr-only" role="status" aria-live="polite">{notice}</span>
    </main>
  );
}
