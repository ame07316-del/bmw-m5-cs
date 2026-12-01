// The "lighting" controls are pure CSS: each preset only sets custom
// properties, so switching them costs nothing on a phone. Keep the names and
// values together so the controls and the room cannot drift apart.

export const LIGHT_PRESETS = [
  {
    id: 'studio',
    label: 'Studio',
    // rgb triplet used by every glow in the room
    glow: '226, 233, 248',
    room: '12, 14, 20',
    accent: '#f3efe9',
  },
  {
    id: 'dramatic',
    label: 'Dramatic',
    glow: '255, 92, 64',
    room: '30, 10, 8',
    accent: '#ff8b6b',
  },
  {
    id: 'warm',
    label: 'Warm',
    glow: '255, 198, 146',
    room: '30, 21, 12',
    accent: '#ffcfa0',
  },
];

export const DEFAULT_LIGHT_PRESET = 'studio';
export const DEFAULT_INTENSITY = 72;

/** Keep the slider honest: whole percentages inside 0–100. */
export function clampIntensity(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return DEFAULT_INTENSITY;
  return Math.max(0, Math.min(100, Math.round(numeric)));
}

/**
 * Resolve a preset + intensity into the custom properties the page renders.
 * A little light always remains at 0 so the page never goes fully black.
 */
export function getLighting(presetId, intensity) {
  const preset = LIGHT_PRESETS.find((option) => option.id === presetId) || LIGHT_PRESETS[0];
  const level = clampIntensity(intensity);
  return {
    ...preset,
    level,
    strength: 0.16 + (level / 100) * 0.84,
    roomOpacity: 0.45 + (level / 100) * 0.55,
  };
}

/** Next preset in the ring — used by the compact mobile control. */
export function nextPresetId(presetId) {
  const index = LIGHT_PRESETS.findIndex((option) => option.id === presetId);
  return LIGHT_PRESETS[(index + 1) % LIGHT_PRESETS.length].id;
}
