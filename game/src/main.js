// Crimson Canyon — Golden Hour Ring Run. Game shell: three mission legs down a crimson
// river canyon in a little red biplane — thread the gold rings, mind the stall and the
// mesa walls, then grease the landing on the home strip. Chase and cockpit cameras,
// full instrument HUD, procedural engine/wind/chime audio, seeded deterministic world.
import { LEGS, KEYS_HELP, COURSE, clamp } from './config.js';
import { makeRng } from './rng.js';
import { scatterProps } from './terrain.js';
import { buildCourse, checkRingCrossing, judgeTouchdown, legScoreSummary } from './course.js';
import { createAircraft, stepAircraft, instrumentReadings } from './aircraft.js';
import { SKIES, legWind, buildSkyFurniture, dustMotes, drawSky } from './weather.js';
import { chaseCamera, drawTerrain, drawRing, drawPropsAndBirds } from './render-world.js';
import { drawBiplane, drawCockpitFrame, drawGroundShadow } from './render-plane.js';
import { drawMissionBanner, drawHeadingRibbon, drawTapes, drawAttitude, drawBars,
  drawMinimap, drawGuidance, drawWarnings, drawCallout, panel, text } from './hud.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = createAudio();
const furniture = buildSkyFurniture();
const props = scatterProps(340, makeRng(4242));
const motes = dustMotes(90);

const state = {
  screen: 'title', legIndex: 0, plane: createAircraft(), course: buildCourse(0),
  score: 0, totalScore: 0, elapsed: 0, time: 0, message: '', messageUntil: 0,
  camera: 'chase', callout: null, shake: 0, best: 0, centreCount: 0,
};
try { state.best = Number(localStorage.getItem('crimson-canyon-best') || 0); } catch { state.best = 0; }

function startLeg(index, keepTotal = true) {
  state.legIndex = index;
  state.plane = createAircraft();
  state.course = buildCourse(index);
  state.score = 0; state.elapsed = 0; state.centreCount = 0;
  state.screen = 'play'; state.callout = null;
  if (!keepTotal) state.totalScore = 0;
  say(LEGS[index].brief, 5);
  announce(`${LEGS[index].name}. ${LEGS[index].brief}`);
}
function say(message, seconds = 3) { state.message = message; state.messageUntil = state.time + seconds; }
function announce(message) { status.textContent = message; }

const input = createInput(canvas, {
  onAnyInput: () => audio.unlock(),
  onCamera: () => { state.camera = state.camera === 'chase' ? 'cockpit' : 'chase'; },
  onPause: () => {
    if (state.screen === 'play') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'play';
  },
  onRestart: () => { if (state.screen !== 'title') startLeg(state.legIndex); },
  onMute: () => say(audio.toggleMute() ? 'Sound off' : 'Sound on', 2),
  onConfirm: () => {
    if (state.screen === 'title') startLeg(0, false);
    else if (state.screen === 'legDone') startLeg(Math.min(2, state.legIndex + 1));
    else if (state.screen === 'crashed' || state.screen === 'victory') startLeg(0, false);
  },
});

function finishLeg(landing) {
  const withTime = legScoreSummary(state.score + landing.bonus, state.elapsed, state.course.leg);
  state.score = withTime;
  state.totalScore += withTime;
  audio.victory();
  if (state.legIndex >= 2) {
    state.screen = 'victory';
    if (state.totalScore > state.best) {
      state.best = state.totalScore;
      try { localStorage.setItem('crimson-canyon-best', String(state.best)); } catch { /* private mode */ }
    }
    state.callout = { title: 'HOME BEFORE DARK', lines: [
      `Touchdown: ${landing.grade} (+${landing.bonus}) · centres ${state.centreCount}`,
      `Total score ${state.totalScore} · best ${state.best}`,
      'Enter — fly the canyon again'] };
  } else {
    state.screen = 'legDone';
    state.callout = { title: `${state.course.leg.name.split('·')[1].trim().toUpperCase()} COMPLETE`, lines: [
      `Touchdown: ${landing.grade} (+${landing.bonus}) · leg score ${withTime}`,
      `Next: ${LEGS[state.legIndex + 1].name} — ${LEGS[state.legIndex + 1].brief}`,
      'Enter — next leg'] };
  }
  announce(state.callout.title);
}
function crash(reason) {
  state.screen = 'crashed'; state.shake = 1;
  audio.crash();
  state.callout = { title: 'DOWN IN THE CANYON', lines: [
    reason, `Rings ${state.course.next}/${state.course.rings.length} · score ${state.score}`,
    'Enter — try the leg again'] };
  announce(`Crashed. ${reason}`);
}

const STEP = 1 / 60;
function update(dt) {
  state.time += dt;
  if (state.screen === 'title') { // gentle scenic drift behind the title
    state.plane.z += 42 * dt; state.plane.x = Math.sin(state.time * 0.24) * 120;
    state.plane.y = 265 + Math.sin(state.time * 0.5) * 22;
    state.plane.roll = Math.sin(state.time * 0.24 + 1.2) * 0.32;
    state.plane.heading = Math.sin(state.time * 0.24) * 0.14;
    state.plane.propPhase = (state.plane.propPhase + dt * 22) % 6.283;
    if (state.plane.z > 2600) state.plane.z = -160;
    return;
  }
  if (state.screen !== 'play') return;
  state.elapsed += dt;
  const prev = { x: state.plane.x, y: state.plane.y, z: state.plane.z };
  const controls = input.sample(dt);
  const events = stepAircraft(state.plane, controls, dt, legWind(state.legIndex));
  if (events.stallStart) { audio.stallHorn(); say('Stall! Ease the nose down', 2.5); }
  if (events.scrape) { audio.scrape(); state.shake = Math.max(state.shake, 0.55); say('Hull scraping the rock!', 2.5); }
  if (events.crashed) { crash('The airframe gave up against the canyon wall.'); return; }

  const ring = state.course.rings[state.course.next];
  const crossing = checkRingCrossing(prev, state.plane, ring);
  if (crossing?.result === 'centre' || crossing?.result === 'through') {
    ring.taken = true; ring.centre = crossing.result === 'centre';
    state.course.next += 1;
    const gained = COURSE.ringScore + (ring.centre ? COURSE.centreBonus : 0);
    state.score += gained;
    if (ring.centre) state.centreCount += 1;
    audio.ring(ring.centre);
    say(ring.centre ? `Dead centre! +${gained}` : `Ring ${ring.index + 1} threaded +${gained}`, 3);
    announce(`Ring ${ring.index + 1} ${ring.centre ? 'dead centre' : 'threaded'}.`);
    if (state.course.next >= state.course.rings.length) say('All rings! Bring her home to the strip', 5);
  } else if (crossing?.result === 'near') {
    audio.nearMiss(); say('Near miss — circle back for that ring', 3);
  } else if (crossing?.result === 'missed') {
    say('Missed the gate — turn back', 3);
  }

  if (events.touchedDown && state.plane.speed < 100) {
    const landing = judgeTouchdown(state.plane);
    audio.thump();
    if (state.course.next >= state.course.rings.length && landing.landed) { finishLeg(landing); return; }
    if (landing.landed) say('Nice strip — but rings remain. Throttle up!', 4);
    else if (landing.grade === 'hard') { state.plane.hull -= 18; say('Hard arrival! Hull damaged', 3); }
  }
  if (state.plane.fuel <= 0 && state.plane.onGround && state.plane.speed < 4) {
    crash('Out of fuel on the canyon floor.');
  }
  state.shake = Math.max(0, state.shake - dt * 1.6);
  audio.update(state.plane);
}

function drawDust(w, h) {
  const speed = state.plane.speed;
  ctx.fillStyle = 'rgba(255,225,190,0.5)';
  for (const m of motes) {
    m.z -= (speed / 9000) * (0.4 + m.z);
    if (m.z < 0.02) { m.z = 1; m.x = Math.sin(m.y * 40 + state.time) * 0.95; }
    const x = w / 2 + m.x * w * 0.62 / (m.z + 0.25) * 0.42;
    const y = h / 2 + m.y * h * 0.5 / (m.z + 0.25) * 0.42;
    if (x < 0 || x > w || y < 0 || y > h) continue;
    ctx.beginPath(); ctx.arc(x, y, m.s * (1.2 - m.z), 0, 6.283); ctx.fill();
  }
}
function drawTitle(w, h) {
  panel(ctx, w / 2 - 360, h * 0.13, 720, 196, 0.72);
  text(ctx, 'CRIMSON CANYON', w / 2, h * 0.13 + 44, 46, '#ffd94e');
  text(ctx, 'Golden Hour Ring Run', w / 2, h * 0.13 + 84, 21, '#ffb36b');
  text(ctx, 'Thread the gold rings down the river gorge, then grease the landing.', w / 2, h * 0.13 + 116, 15.5, '#ffe9c0', 'center', false);
  text(ctx, KEYS_HELP.slice(0, 4).join('   ·   '), w / 2, h * 0.13 + 144, 13.5, '#7ee2ff', 'center', false);
  text(ctx, KEYS_HELP.slice(4).join('   ·   '), w / 2, h * 0.13 + 166, 13.5, '#7ee2ff', 'center', false);
  const pulse = 0.72 + 0.28 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR CLICK TO FLY', w / 2, h * 0.13 + 196 + 26, 18, '#ffd94e');
  ctx.globalAlpha = 1;
  if (state.best) text(ctx, `Best total ${state.best}`, w / 2, h - 24, 14, '#ffe9c0');
}
function render() {
  const w = canvas.width, h = canvas.height;
  const skyId = state.course.leg.sky;
  const cam = chaseCamera(state.plane, state.camera);
  ctx.save();
  if (state.shake > 0) ctx.translate(Math.sin(state.time * 61) * 7 * state.shake, Math.cos(state.time * 53) * 5 * state.shake);
  drawSky(ctx, w, h, SKIES[skyId], furniture, state.time, cam.heading, cam.pitch);
  drawTerrain(ctx, w, h, cam, skyId);
  drawPropsAndBirds(ctx, w, h, cam, props, furniture.birds, state.time, skyId);
  const ringsByDepth = [...state.course.rings].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const ring of ringsByDepth) {
    drawRing(ctx, w, h, cam, ring,
      ring.taken ? 'taken' : ring.index === state.course.next ? 'next' : 'upcoming', state.time);
  }
  drawGroundShadow(ctx, w, h, cam, state.plane);
  drawDust(w, h);
  const readings = instrumentReadings(state.plane);
  if (state.camera === 'cockpit' && state.screen !== 'title') {
    drawCockpitFrame(ctx, w, h, state.plane, readings, state.time);
  } else {
    drawBiplane(ctx, w, h, state.plane, state.time, state.plane.stalled ? 1 : 0);
  }
  ctx.restore();
  if (state.screen === 'title') { drawTitle(w, h); return; }
  if (state.time > state.messageUntil && state.message) state.message = '';
  drawMissionBanner(ctx, w, state);
  drawHeadingRibbon(ctx, w, state.plane);
  drawTapes(ctx, w, h, readings);
  drawGuidance(ctx, w, h, state);
  if (state.camera !== 'cockpit') { drawAttitude(ctx, 118, h - 86, 52, state.plane); drawBars(ctx, 196, h - 112, state.plane); }
  drawMinimap(ctx, w, h, state, state.time);
  drawWarnings(ctx, w, h, state, readings, state.time);
  if (state.camera !== 'cockpit') text(ctx, `VS ${readings.fpm > 0 ? '+' : ''}${readings.fpm} fpm · G ${state.plane.gForce.toFixed(1)} · AGL ${readings.clearanceFt} ft`,
    w / 2, h - 20, 13.5, 'rgba(255,233,192,0.92)');
  if (state.screen === 'paused') drawCallout(ctx, w, h, 'PAUSED', ['P — resume · R — restart leg']);
  if (state.callout && state.screen !== 'play') {
    drawCallout(ctx, w, h, state.callout.title, state.callout.lines,
      state.screen === 'crashed' ? '#ff8a7a' : '#ffd94e');
  }
}
let shotMode = false;
function resize() {
  if (shotMode) return;
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 480);
  canvas.width = Math.max(640, Math.round(window.innerWidth));
  canvas.height = Math.max(360, Math.round(window.innerHeight));
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  void scale;
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  shotMode = true;
  canvas.width = 1280; canvas.height = 480;
  canvas.style.width = '1280px'; canvas.style.height = '480px';
  stageShot(shot, state, { startLeg, say });
  render();
  document.title = `shot:${shot}:ready`;
} else {
  let last = performance.now(), acc = 0;
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
export { state, startLeg };
