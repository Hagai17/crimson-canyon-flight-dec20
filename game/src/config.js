// Crimson Canyon — Golden Hour Ring Run: shared tuning constants for the flight model,
// the canyon course, the three mission legs and the instrument panel. One place to balance
// how the little red biplane flies, stalls, scores and lands.
export const VIEW = { width: 1280, height: 480, focal: 620, horizonDrop: 26 };
export const PLANE = {
  cruiseSpeed: 118,          // metres per second at full throttle, level
  stallSpeed: 46,            // below this the wing stops flying and the nose drops
  maxPitch: 0.62, maxRoll: 1.15,
  pitchRate: 1.15, rollRate: 2.6, turnRate: 0.62,
  climbPerPitch: 52, gravitySink: 9.5,
  hullMax: 100, fuelMax: 100,
};
export const COURSE = {
  ringRadius: 34,            // generous gate a biplane can thread at speed
  ringScore: 250, centreBonus: 150, nearMissBonus: 60,
  legTimeBonusPerSecond: 4,
  runwayZ: 4300, runwayHalfWidth: 42, runwayHalfLength: 330,
  touchdownMaxSink: 14, touchdownMaxSpeed: 96,
};
export const LEGS = [
  { id: 'golden', name: 'Leg 1 · Golden Canyon', sky: 'golden', rings: 8, par: 95,
    brief: 'Thread the gold rings down the river canyon before the light goes.' },
  { id: 'slalom', name: 'Leg 2 · Mesa Slalom', sky: 'dusk', rings: 10, par: 110,
    brief: 'Low gates between the mesas. Watch the crosswind off the plateau.' },
  { id: 'night', name: 'Leg 3 · Night Approach', sky: 'night', rings: 6, par: 90,
    brief: 'Instruments only: follow the lit gates home and land on the strip.' },
];
export const KEYS_HELP = [
  'Arrows / WASD — pitch & roll', 'Shift / Ctrl — throttle', 'Space — boost',
  'Mouse — gentle steer', 'C — camera', 'P — pause', 'R — restart leg', 'M — mute',
];
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingDegrees = (rad) => ((Math.round(rad * 180 / Math.PI) % 360) + 360) % 360;
