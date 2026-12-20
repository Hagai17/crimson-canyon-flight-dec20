// Screenshot scenes (?shot=cover|slalom|night|landing). Each stages a real moment of the
// game — same world, course, physics state and renderer as live play — at a fixed seed
// and sim time, so the four dossier screenshots are honest renders and byte-stable.
// Cover: golden-hour chase view banking toward the next gold ring over the river.
// Slalom: dusk, low between mesas, boost lit. Night: cockpit instrument approach to the
// lit strip. Landing: final flare over the threshold, all rings threaded.
import { COURSE } from './config.js';
import { canyonCentreX } from './terrain.js';

function aimAt(plane, target, back, lift, side = 0) {
  plane.x = target.x - Math.sin(0) * back + side;
  plane.z = target.z - back;
  plane.y = target.y + lift;
  plane.heading = Math.atan2(target.x - plane.x, target.z - plane.z);
}
function markTaken(state, count, centres) {
  state.course.rings.forEach((ring, i) => {
    ring.taken = i < count;
    ring.centre = centres.includes(i);
  });
  state.course.next = count;
}
export function stageShot(name, state, hooks) {
  state.time = 37.5;
  if (name === 'slalom') {
    hooks.startLeg(1);
    const ring = state.course.rings[4];
    markTaken(state, 4, [1, 3]);
    aimAt(state.plane, ring, 250, -14, -88);
    state.plane.heading -= 0.27;
    Object.assign(state.plane, { speed: 124, throttle: 0.94, roll: -0.62, pitch: 0.1,
      fuel: 71, hull: 88, boosting: true, propPhase: 2.1, vy: 6, gForce: 1.9 });
    state.score = 1250; state.elapsed = 47; state.centreCount = 2;
    hooks.say('Low gate — crosswind!', 99);
  } else if (name === 'night') {
    hooks.startLeg(2);
    markTaken(state, 6, [0, 2, 5]);
    const cx = canyonCentreX(COURSE.runwayZ);
    Object.assign(state.plane, { x: cx - 26, y: 128, z: COURSE.runwayZ - 780, heading: 0.03,
      speed: 74, throttle: 0.42, roll: 0.14, pitch: -0.12, fuel: 38, hull: 82,
      propPhase: 4.2, vy: -7, gForce: 1.1 });
    state.camera = 'cockpit';
    state.score = 1900; state.elapsed = 68; state.centreCount = 3;
    hooks.say('Strip lights ahead — instruments home', 99);
  } else if (name === 'landing') {
    hooks.startLeg(0);
    markTaken(state, 8, [0, 2, 4, 6]);
    const cx = canyonCentreX(COURSE.runwayZ);
    Object.assign(state.plane, { x: cx + 8, y: 52, z: COURSE.runwayZ - 300, heading: -0.02,
      speed: 68, throttle: 0.3, roll: 0.08, pitch: 0.14, fuel: 44, hull: 93,
      propPhase: 1.2, vy: -5, gForce: 1.05 });
    state.score = 2450; state.elapsed = 82; state.centreCount = 4;
    hooks.say('Final flare over the threshold', 99);
  } else { // cover
    hooks.startLeg(0);
    const ring = state.course.rings[2];
    markTaken(state, 2, [0]);
    aimAt(state.plane, ring, 230, -16, -92);
    state.plane.heading -= 0.21;
    Object.assign(state.plane, { speed: 108, throttle: 0.82, roll: 0.36, pitch: 0.06,
      fuel: 84, hull: 100, propPhase: 0.7, vy: 4, gForce: 1.6 });
    state.score = 650; state.elapsed = 24; state.centreCount = 1;
    hooks.say('Dead centre! Ring 3 ahead', 99);
  }
  state.screen = 'play';
  state.messageUntil = state.time + 99;
}
