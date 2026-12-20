// Heads-up display and instrument panel: heading ribbon, speed and altitude tapes,
// artificial horizon, throttle/fuel/hull bars, course minimap with ring pips, guidance
// arrow to the active gate, warnings and the mission/score banner. Everything a pilot
// needs is on screen at once, lit amber like a real panel at golden hour.
import { clamp, headingDegrees, wrapAngle, COURSE } from './config.js';
import { canyonCentreX } from './terrain.js';

const panel = (ctx, x, y, w, h, alpha = 0.62) => {
  ctx.fillStyle = `rgba(16,14,18,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,130,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
};
const text = (ctx, str, x, y, size, colour = '#ffe9c0', align = 'center', bold = true) => {
  ctx.fillStyle = colour; ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
};
/** Top mission banner: leg name, rings threaded, score, clock and par. */
export function drawMissionBanner(ctx, w, state) {
  panel(ctx, 14, 12, 330, 58);
  text(ctx, state.course.leg.name, 28, 30, 17, '#ffd94e', 'left');
  text(ctx, `RINGS ${state.course.next}/${state.course.rings.length}   SCORE ${state.score}`, 28, 53, 14.5, '#ffe9c0', 'left');
  panel(ctx, w - 262, 12, 248, 58);
  const mm = String(Math.floor(state.elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.elapsed % 60)).padStart(2, '0');
  text(ctx, `${mm}:${ss}  / par ${state.course.leg.par}s`, w - 138, 30, 16, '#7ee2ff');
  text(ctx, state.message || 'Thread the gold ring', w - 138, 53, 11.5, '#ffe9c0');
}
/** Heading ribbon across the top centre with cardinal letters and a lubber line. */
export function drawHeadingRibbon(ctx, w, plane) {
  const cx = w / 2, y = 34, half = 190;
  panel(ctx, cx - half, 12, half * 2, 44, 0.55);
  const deg = headingDegrees(plane.heading);
  for (let v = Math.floor((deg - 60) / 10) * 10; v <= deg + 60; v += 10) {
    const value = ((v % 360) + 360) % 360;
    const x = cx + (v - deg) * 3.1;
    ctx.strokeStyle = 'rgba(255,233,192,0.75)'; ctx.lineWidth = value % 30 ? 1.2 : 2.4;
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + (value % 30 ? 15 : 19)); ctx.stroke();
    if (value % 30 === 0) {
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[value] || String(value / 10).padStart(2, '0');
      text(ctx, label, x, y - 6, 13, value % 90 === 0 ? '#ffd94e' : '#ffe9c0');
    }
  }
  ctx.fillStyle = '#ffd94e';
  ctx.beginPath(); ctx.moveTo(cx - 7, 14); ctx.lineTo(cx + 7, 14); ctx.lineTo(cx, 24); ctx.closePath(); ctx.fill();
  text(ctx, `${String(deg).padStart(3, '0')}°`, cx, y + 12, 13, '#ffd94e');
}
/** Vertical tape (speed left, altitude right) with a boxed current value. */
function drawTape(ctx, x, y, hgt, value, step, label, colour) {
  panel(ctx, x - 34, y, 68, hgt, 0.55);
  const mid = y + hgt / 2;
  for (let i = -4; i <= 4; i++) {
    const v = Math.round((value + i * step) / step) * step;
    const ty = mid - (v - value) / step * (hgt / 9);
    if (ty < y + 12 || ty > y + hgt - 12) continue;
    ctx.strokeStyle = 'rgba(255,233,192,0.6)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 30, ty); ctx.lineTo(x - 18, ty); ctx.stroke();
    text(ctx, String(v), x + 8, ty, 12, 'rgba(255,233,192,0.9)');
  }
  ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(x - 32, mid - 15, 64, 30, 6); ctx.fill();
  text(ctx, String(Math.round(value)), x, mid + 1, 19, '#241408');
  text(ctx, label, x, y + hgt + 13, 11.5, colour);
}
export function drawTapes(ctx, w, h, readings) {
  drawTape(ctx, 52, h * 0.27, h * 0.32, readings.knots, 20, 'KNOTS', '#ffd94e');
  drawTape(ctx, w - 52, h * 0.27, h * 0.32, readings.feet, 200, 'ALT FT', '#7ee2ff');
}
/** Artificial horizon with pitch ladder, bank pointer and flight-path marker. */
export function drawAttitude(ctx, x, y, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-plane.roll);
  const pitchPx = plane.pitch * r * 1.5;
  ctx.fillStyle = '#3d6ea8'; ctx.fillRect(-r * 1.6, -r * 1.6 + pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.6);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, pitchPx); ctx.lineTo(r * 1.6, pitchPx); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4;
  for (const p of [-0.35, -0.18, 0.18, 0.35]) {
    const ly = pitchPx - p * r * 1.5, len = Math.abs(p) > 0.3 ? r * 0.34 : r * 0.52;
    ctx.beginPath(); ctx.moveTo(-len, ly); ctx.lineTo(len, ly); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#c8a86a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#ffd94e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - r * 0.62, y); ctx.lineTo(x - r * 0.2, y); ctx.lineTo(x - r * 0.2, y + r * 0.16);
  ctx.moveTo(x + r * 0.62, y); ctx.lineTo(x + r * 0.2, y); ctx.lineTo(x + r * 0.2, y + r * 0.16); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#ffd94e'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 6.283); ctx.fill();
}
/** Throttle, fuel and hull bars with labels, bottom-left instrument cluster. */
export function drawBars(ctx, x, y, plane) {
  const rows = [['THR', plane.throttle, '#ff9a5c'], ['FUEL', plane.fuel / 100, '#9fe8a8'], ['HULL', plane.hull / 100, '#ff8a7a']];
  panel(ctx, x - 8, y - 10, 196, rows.length * 24 + 14, 0.55);
  rows.forEach(([label, frac, colour], i) => {
    const ry = y + i * 24;
    text(ctx, label, x + 24, ry + 6, 11.5, '#ffe9c0', 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(x + 32, ry, 128, 12, 6); ctx.fill();
    ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(x + 32, ry, 128 * clamp(frac, 0, 1), 12, 6); ctx.fill();
    if (label === 'THR' && plane.boosting) text(ctx, 'BOOST', x + 96, ry + 6, 10.5, '#241408');
  });
}
/** Course minimap: canyon centreline, ring pips (next pulsing), runway, aircraft arrow. */
export function drawMinimap(ctx, w, h, state, time) {
  const mw = 140, mh = 158, x = w - mw - 16, y = h - mh - 16;
  panel(ctx, x, y, mw, mh, 0.6);
  text(ctx, 'COURSE', x + mw / 2, y + 15, 11.5, '#ffd94e');
  const mapX = (wx) => x + mw / 2 + clamp(wx, -950, 950) / 950 * (mw / 2 - 12);
  const mapY = (wz) => y + mh - 14 - clamp((wz + 300) / 5200, 0, 1) * (mh - 44);
  ctx.strokeStyle = 'rgba(126,226,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let z = -200; z <= 4700; z += 150) {
    const px = mapX(canyonCentreX(z)), py = mapY(z);
    if (z === -200) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(mapX(canyonCentreX(COURSE.runwayZ)) - 4, mapY(COURSE.runwayZ) - 12, 8, 24);
  state.course.rings.forEach((ring, i) => {
    const px = mapX(ring.x), py = mapY(ring.z);
    ctx.fillStyle = ring.taken ? '#7dffb0' : i === state.course.next ? '#ffd94e' : 'rgba(255,190,90,0.8)';
    ctx.beginPath(); ctx.arc(px, py, i === state.course.next ? 5 + Math.sin(time * 5) * 1.4 : 3.6, 0, 6.283); ctx.fill();
  });
  const px = mapX(state.plane.x), py = mapY(state.plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.plane.heading);
  ctx.fillStyle = '#ff5a3c'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
}
/** Guidance: bearing arrow + range to the active ring (or the runway when gates are done). */
export function drawGuidance(ctx, w, h, state) {
  const target = state.course.rings[state.course.next] || state.course.runway;
  const dx = target.x - state.plane.x, dz = target.z - state.plane.z;
  const dist = Math.hypot(dx, dz, (target.y ?? 18) - state.plane.y);
  const bearing = Math.atan2(dx, dz);
  const rel = wrapAngle(bearing - state.plane.heading);
  const cx = w / 2, cy = h * 0.24;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rel);
  ctx.fillStyle = '#ffd94e'; ctx.strokeStyle = 'rgba(60,36,0,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(11, 10); ctx.lineTo(0, 3); ctx.lineTo(-11, 10); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  const label = state.course.next < state.course.rings.length
    ? `RING ${state.course.next + 1} · ${Math.round(dist)} m` : `RUNWAY · ${Math.round(dist)} m`;
  panel(ctx, cx - 86, cy + 16, 172, 26, 0.55);
  text(ctx, label, cx, cy + 29, 13.5, '#ffd94e');
}
/** Flashing warnings: stall, terrain proximity, low fuel, hull critical. */
export function drawWarnings(ctx, w, h, state, readings, time) {
  const warnings = [];
  if (state.plane.stalled) warnings.push(['STALL — NOSE DOWN', '#ff5a3c']);
  else if (readings.clearanceFt < 260 && !state.plane.onGround) warnings.push(['TERRAIN', '#ffb36b']);
  if (state.plane.fuel < 18) warnings.push(['LOW FUEL', '#ffb36b']);
  if (state.plane.hull < 35) warnings.push(['HULL CRITICAL', '#ff5a3c']);
  if (!warnings.length || Math.sin(time * 7) < -0.35) return;
  warnings.forEach(([label, colour], i) => {
    const y = h * 0.36 + i * 36;
    panel(ctx, w / 2 - 150, y - 15, 300, 30, 0.72);
    text(ctx, label, w / 2, y, 16, colour);
  });
}
/** Centre-screen callouts: ring results, leg complete, crash and victory summaries. */
export function drawCallout(ctx, w, h, title, lines, colour = '#ffd94e') {
  panel(ctx, w / 2 - 300, h * 0.3, 600, 64 + lines.length * 26, 0.78);
  text(ctx, title, w / 2, h * 0.3 + 34, 30, colour);
  lines.forEach((line, i) => text(ctx, line, w / 2, h * 0.3 + 72 + i * 26, 16, '#ffe9c0'));
}
export { panel, text };
