// Aurora Courier — tuning constants and the three delivery routes.
// You fly the mail plane "Puffin" over the Lumen Isles at dawn, threading
// glowing courier rings in order and finishing with a landing on the strip.

export const VIEW = { width: 1280, height: 720, horizon: 318 };

export const PLANE = {
  cruiseSpeed: 62,        // metres per second at full throttle
  stallSpeed: 24,
  maxPitch: 0.62,         // radians of climb / dive authority
  maxRoll: 1.05,          // radians of bank
  turnRate: 0.85,         // heading radians per second at full bank
  climbRate: 26,          // metres per second at full pitch
  ceiling: 420,
  floor: 14,
};

export const COURSES = [
  {
    name: 'Route 1 · Dawn Post',
    blurb: 'Twelve easy rings over the harbour and the pine shore.',
    rings: 12, timeLimit: 150, wind: 0.0, palette: 'dawn',
    ringRadius: 26, spacing: 340,
  },
  {
    name: 'Route 2 · Canyon Express',
    blurb: 'Lower, tighter rings between the red mesas. Mind the gusts.',
    rings: 14, timeLimit: 165, wind: 0.55, palette: 'noon',
    ringRadius: 22, spacing: 320,
  },
  {
    name: 'Route 3 · Aurora Run',
    blurb: 'The night mail: sixteen rings under the aurora, then land.',
    rings: 16, timeLimit: 190, wind: 0.8, palette: 'aurora',
    ringRadius: 20, spacing: 310,
  },
];

export const PALETTES = {
  dawn: {
    skyTop: '#2e5f8a', skyMid: '#7fb2d9', skyLow: '#ffd9a0',
    sun: '#fff3c4', sunGlow: 'rgba(255,205,120,.55)',
    far: '#5d7fa6', mid: '#3f6b5e', near: '#2c5747',
    sea: '#2f7ea6', seaLight: '#57b6cf', land: '#4a8a5c', landDark: '#356b45',
    sand: '#e8d29a', cloud: 'rgba(255,246,230,.92)',
  },
  noon: {
    skyTop: '#1f6fb8', skyMid: '#5fb2e8', skyLow: '#cfeef7',
    sun: '#ffffff', sunGlow: 'rgba(255,255,220,.5)',
    far: '#8a6a72', mid: '#a05a44', near: '#7c4232',
    sea: '#1e7fa8', seaLight: '#4fc3d9', land: '#b5764a', landDark: '#8f5a38',
    sand: '#eed9a8', cloud: 'rgba(255,255,255,.95)',
  },
  aurora: {
    skyTop: '#0a1230', skyMid: '#1b2f5e', skyLow: '#3d6a8a',
    sun: '#e8f4ff', sunGlow: 'rgba(140,255,200,.35)',
    far: '#2c4470', mid: '#1e3a4a', near: '#16303a',
    sea: '#14425e', seaLight: '#2a7a9a', land: '#1f4a44', landDark: '#163832',
    sand: '#9ab8a8', cloud: 'rgba(200,230,255,.5)',
  },
};

export const SCORE = {
  ring: 500, centreBonus: 250, star: 120, secondLeft: 10,
  landing: 1000, smoothLanding: 500,
};
