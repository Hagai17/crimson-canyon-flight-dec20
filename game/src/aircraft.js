// Flight model for the little red biplane: throttle, pitch, roll-into-turn, energy bleed
// in climbs, a proper stall with nose-drop and buffet, crosswind drift on the slalom leg,
// hull damage from hard contacts and fuel that rewards smooth flying.
import { PLANE, clamp, wrapAngle } from './config.js';
import { terrainHeight } from './terrain.js';

export function createAircraft() {
  return { x: 0, y: 230, z: -160, heading: 0, pitch: 0, roll: 0, speed: 92,
    throttle: 0.72, vy: 0, hull: PLANE.hullMax, fuel: PLANE.fuelMax,
    stalled: false, boosting: false, onGround: false, gForce: 1, propPhase: 0 };
}
/**
 * Advance the aircraft one fixed step. `controls` carries pitch/roll/throttle axes in
 * [-1, 1] plus boost; `wind` is the leg's crosswind in m/s. Returns event flags the
 * game shell turns into sound, shake and score.
 */
export function stepAircraft(plane, controls, dt, wind = 0) {
  const events = { stallStart: false, scrape: false, crashed: false, touchedDown: false };
  plane.throttle = clamp(plane.throttle + controls.throttle * dt * 0.55, 0, 1);
  plane.boosting = controls.boost && plane.fuel > 1;
  const authority = clamp(plane.speed / 70, 0.35, 1.15);
  plane.pitch = clamp(plane.pitch + controls.pitch * PLANE.pitchRate * authority * dt,
    -PLANE.maxPitch, PLANE.maxPitch);
  plane.roll += (controls.roll * PLANE.maxRoll - plane.roll) * Math.min(1, dt * PLANE.rollRate);
  plane.heading = wrapAngle(plane.heading + Math.sin(plane.roll) * PLANE.turnRate * authority * dt);

  const targetSpeed = 34 + plane.throttle * (PLANE.cruiseSpeed - 34) + (plane.boosting ? 26 : 0)
    - Math.sin(plane.pitch) * 38;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * 0.55);
  plane.speed = clamp(plane.speed, 18, 165);

  const wasStalled = plane.stalled;
  plane.stalled = plane.speed < PLANE.stallSpeed && !plane.onGround;
  if (plane.stalled && !wasStalled) events.stallStart = true;
  if (plane.stalled) plane.pitch = Math.max(-0.5, plane.pitch - dt * 0.85);

  const lift = plane.stalled ? 0.25 : 1;
  plane.vy = Math.sin(plane.pitch) * plane.speed * 0.62 * lift
    - (plane.stalled ? 17 : PLANE.gravitySink * (1 - clamp(plane.speed / 95, 0, 1)));
  plane.gForce = 1 + Math.abs(Math.sin(plane.roll)) * 1.6 + Math.max(0, controls.pitch) * 0.7;

  const fx = Math.sin(plane.heading), fz = Math.cos(plane.heading);
  plane.x += (fx * plane.speed + wind) * dt;
  plane.z += fz * plane.speed * dt;
  plane.y += plane.vy * dt;
  plane.propPhase = (plane.propPhase + dt * (6 + plane.throttle * 30)) % (Math.PI * 2);
  plane.fuel = Math.max(0, plane.fuel - dt * (0.16 + plane.throttle * 0.5 + (plane.boosting ? 1.4 : 0)));
  if (plane.fuel <= 0) plane.throttle = Math.min(plane.throttle, 0.18);

  const ground = terrainHeight(plane.x, plane.z);
  if (plane.y <= ground + 3) {
    const hard = plane.vy < -16 || Math.abs(plane.roll) > 0.55;
    plane.y = ground + 3;
    if (!plane.onGround) events.touchedDown = true;
    plane.onGround = true;
    if (hard && plane.speed > 40) {
      plane.hull -= Math.min(46, 12 + Math.abs(plane.vy) * 1.4);
      events.scrape = true;
      if (plane.hull <= 0) events.crashed = true;
    }
    plane.vy = 0;
    plane.speed = Math.max(0, plane.speed - dt * 26);
    if (plane.speed > 58 && plane.pitch > 0.16) { plane.onGround = false; plane.y = ground + 6; }
  } else if (plane.y > ground + 9) {
    plane.onGround = false;
  }
  plane.y = Math.min(plane.y, 950);
  return events;
}
/** Instrument readings derived for the panel: knots, feet, feet-per-minute, heading. */
export function instrumentReadings(plane) {
  return {
    knots: Math.round(plane.speed * 1.94),
    feet: Math.round(plane.y * 3.28),
    fpm: Math.round(plane.vy * 196.85 / 10) * 10,
    throttlePct: Math.round(plane.throttle * 100),
    clearanceFt: Math.round(Math.max(0, plane.y - terrainHeight(plane.x, plane.z)) * 3.28),
  };
}
