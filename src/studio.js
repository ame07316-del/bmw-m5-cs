// The lighting presets affect the actual Three.js lights as well as the room.
// Keep the public names and settings together so the controls cannot drift from
// what is rendered.
export const LIGHT_PRESETS = [
  {
    id: 'studio', label: 'Studio', room: '180, 185, 194',
    keyColor: 0xfff7ee, fillColor: 0xe6edff, rimColor: 0xfff5ef,
    key: 3.1, fill: 1.25, rim: 0.85, hemisphere: 0.95, environment: 0.75, softbox: 3.5,
  },
  {
    id: 'dramatic', label: 'Dramatic', room: '147, 156, 180',
    keyColor: 0xfff2e9, fillColor: 0xb8c8ee, rimColor: 0xff6655,
    key: 2.9, fill: 0.48, rim: 1.55, hemisphere: 0.50, environment: 0.48, softbox: 4.5,
  },
  {
    id: 'warm', label: 'Warm', room: '194, 151, 117',
    keyColor: 0xffd7b3, fillColor: 0xffe3cf, rimColor: 0xffa17c,
    key: 3.2, fill: 0.95, rim: 0.85, hemisphere: 0.85, environment: 0.65, softbox: 3,
  },
];

export const DEFAULT_LIGHT_PRESET = 'studio';
export const DEFAULT_BRIGHTNESS = 75;
export const TURN_SPEED = 0.19; // radians per second; one slow turn in ~33 seconds
export const RESUME_AFTER_DRAG_MS = 3500;

// A 4 GB phone cannot hold the desktop studio in memory. Three quality tiers
// change only what costs RAM — texture budget, render resolution, the polished
// floor mirror and multisampling — so the experience stays the same.
export const QUALITY_TIERS = {
  high: {
    fps: 30, pixelRatio: 1.5, antialias: true, reflective: true, areaLight: true,
    multisample: 4, mirrorSize: 1024, tileSize: 1024, clothCells: 150, model: 'full',
  },
  mid: {
    fps: 30, pixelRatio: 1, antialias: true, reflective: true, areaLight: true,
    multisample: 0, mirrorSize: 512, tileSize: 512, clothCells: 130, model: 'mobile',
  },
  low: {
    fps: 24, pixelRatio: 0.9, antialias: false, reflective: false, areaLight: false,
    multisample: 0, mirrorSize: 0, tileSize: 512, clothCells: 96, model: 'mini',
  },
};

// Software rasterisers, and the phone GPUs that shipped with 2–4 GB devices.
export const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver|mesa offscreen/i;
const WEAK_RENDERER = /powervr|videocore|mali-(?:g3\d|g5[0-2]|t\d{3}|[4-7]\d\d)|adreno\s*(?:\(tm\)\s*)?[1-5]\d\d|intel\(r\)?\s*(?:hd|uhd) graphics (?:[3-6]\d\d)/i;

/** Pick a tier from what the browser and the GPU will admit to. */
export function performanceTier(rendererName, width, { deviceMemory = 8, cores = 8 } = {}) {
  const name = String(rendererName || '');
  if (SOFTWARE_RENDERER.test(name)) return 'low';
  if (WEAK_RENDERER.test(name) || deviceMemory <= 2 || cores <= 2) return 'low';
  if (deviceMemory <= 4 || cores <= 4 || width < 700) return 'mid';
  return 'high';
}

/** Software WebGL can queue frames much faster than it can actually draw them. */
export function performanceProfile(rendererName, width, devicePixelRatio, environment = {}) {
  const name = String(rendererName || '');
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const tier = performanceTier(name, width, environment);
  const quality = QUALITY_TIERS[tier];
  return {
    ...quality,
    tier,
    software: SOFTWARE_RENDERER.test(name),
    weak: WEAK_RENDERER.test(name),
    pixelRatio: Math.min(ratio, quality.pixelRatio),
  };
}

export function clampBrightness(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.min(100, Math.round(numeric))) : DEFAULT_BRIGHTNESS;
}

export function getLighting(presetId, brightness) {
  const preset = LIGHT_PRESETS.find((option) => option.id === presetId) || LIGHT_PRESETS[0];
  const level = clampBrightness(brightness);
  // A tiny amount of fill at zero keeps the object and the controls legible.
  const scale = 0.06 + (level / 100) * 0.94;
  return {
    ...preset,
    level,
    key: preset.key * scale,
    fill: preset.fill * scale,
    rim: preset.rim * scale,
    hemisphere: preset.hemisphere * scale,
    environment: preset.environment * scale,
    softbox: preset.softbox * scale,
    exposure: 0.76 + (level / 100) * 0.44,
  };
}

export function advanceRotation(angle, elapsedSeconds) {
  const safeAngle = Number.isFinite(angle) ? angle : 0;
  // Avoid a visible jump after a background tab or a stalled frame resumes.
  const elapsed = Number.isFinite(elapsedSeconds) ? Math.max(0, Math.min(elapsedSeconds, 0.1)) : 0;
  return safeAngle + elapsed * TURN_SPEED;
}

export function rotationForDrag(deltaX, width) {
  if (!Number.isFinite(deltaX) || !Number.isFinite(width) || width <= 0) return 0;
  // One full horizontal sweep across the interactive area equals one turn.
  return (deltaX / width) * Math.PI * 2;
}
