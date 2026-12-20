// The aircraft in frame: a crimson-and-cream biplane drawn as layered vector shapes from
// the chase camera — twin wings with struts and rigging, spinning prop disc, scarf-trailing
// pilot, tail feathers and a soft ground shadow. Banking, pitching and stall buffet all
// show in the airframe so screenshots read as flight, not a sprite pasted on scenery.
import { clamp } from './config.js';
import { project } from './render-world.js';
import { terrainHeight } from './terrain.js';

export function drawGroundShadow(ctx, w, h, cam, plane) {
  const ground = terrainHeight(plane.x, plane.z);
  const p = project(cam, w, h, plane.x, ground + 1, plane.z);
  if (!p) return;
  const height = clamp(plane.y - ground, 0, 420);
  const s = clamp(p.scale * 26 * (1 - height / 900), 4, 90);
  ctx.fillStyle = `rgba(40,16,8,${(0.34 * (1 - height / 520)).toFixed(3)})`;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, s, s * 0.26, 0, 0, 6.283); ctx.fill();
}
/** Draw the biplane centred low in frame; `buffet` adds stall shake, `boost` flame trails. */
export function drawBiplane(ctx, w, h, plane, time, buffet = 0) {
  const shake = buffet ? Math.sin(time * 47) * 3.2 : 0;
  const cx = w / 2 - plane.roll * 46 + shake;
  const cy = h * 0.70 + plane.pitch * 58 + Math.sin(time * 2.2) * 2.4;
  const s = Math.min(w, 1280) / 1280 * 0.76;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll * 0.58);
  ctx.scale(s, s * (1 - Math.abs(plane.pitch) * 0.16));
  if (plane.boosting) { // exhaust flames + speed streaks
    for (const side of [-1, 1]) {
      const grad = ctx.createLinearGradient(side * 30, 26, side * 30, 96);
      grad.addColorStop(0, 'rgba(255,220,140,0.95)'); grad.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(side * 22, 24); ctx.lineTo(side * 38, 24); ctx.lineTo(side * 30, 92 + Math.sin(time * 31 + side) * 14);
      ctx.closePath(); ctx.fill();
    }
  }
  const wing = (y, span, chord, colour, tip) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-span, y + chord * 0.3); ctx.quadraticCurveTo(-span, y - chord * 0.5, -span + 26, y - chord * 0.42);
    ctx.lineTo(span - 26, y - chord * 0.42); ctx.quadraticCurveTo(span, y - chord * 0.5, span, y + chord * 0.3);
    ctx.quadraticCurveTo(span * 0.5, y + chord * 0.72, 0, y + chord * 0.62);
    ctx.quadraticCurveTo(-span * 0.5, y + chord * 0.72, -span, y + chord * 0.3);
    ctx.fill();
    ctx.fillStyle = tip;
    ctx.fillRect(-span, y - chord * 0.34, 30, chord * 0.72);
    ctx.fillRect(span - 30, y - chord * 0.34, 30, chord * 0.72);
    ctx.strokeStyle = 'rgba(90,30,18,0.55)'; ctx.lineWidth = 1.6;
    for (let i = -5; i <= 5; i++) { // rib stitching
      ctx.beginPath(); ctx.moveTo(i * span / 5.4, y - chord * 0.4); ctx.lineTo(i * span / 5.4, y + chord * 0.55); ctx.stroke();
    }
  };
  // Tail feathers behind the fuselage.
  ctx.fillStyle = '#a52a1e';
  ctx.beginPath(); ctx.moveTo(-58, 44); ctx.lineTo(58, 44); ctx.lineTo(42, 60); ctx.lineTo(-42, 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3e3c2'; ctx.fillRect(-58, 44, 16, 15); ctx.fillRect(42, 44, 16, 15);
  ctx.fillStyle = '#c23324';
  ctx.beginPath(); ctx.moveTo(0, 18); ctx.quadraticCurveTo(20, 30, 15, 56); ctx.lineTo(-15, 56);
  ctx.quadraticCurveTo(-20, 30, 0, 18); ctx.fill();
  ctx.fillStyle = '#ffd94e'; ctx.beginPath(); ctx.arc(0, 42, 7, 0, 6.283); ctx.fill();
  // Lower wing, fuselage, upper wing: the classic biplane stack.
  wing(26, 196, 34, '#b02c1e', '#f3e3c2');
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#7e1d12'); body.addColorStop(0.5, '#d8432c'); body.addColorStop(1, '#7e1d12');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30, 58); ctx.quadraticCurveTo(-38, 6, -24, -34); ctx.quadraticCurveTo(-12, -58, 0, -60);
  ctx.quadraticCurveTo(12, -58, 24, -34); ctx.quadraticCurveTo(38, 6, 30, 58);
  ctx.quadraticCurveTo(0, 68, -30, 58); ctx.fill();
  ctx.fillStyle = '#f3e3c2'; ctx.fillRect(-31, 8, 62, 9); // cream cheatline
  // Cockpit, pilot and streaming scarf.
  ctx.fillStyle = '#2c1c14'; ctx.beginPath(); ctx.ellipse(0, 2, 19, 25, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#e8b08a'; ctx.beginPath(); ctx.arc(0, -4, 11, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#5a3a20'; ctx.beginPath(); ctx.arc(0, -8, 11.5, Math.PI, 6.283); ctx.fill();
  ctx.fillStyle = '#20303c'; ctx.fillRect(-11, -9, 22, 5); // goggles strap
  ctx.strokeStyle = '#ffd94e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, 4);
  ctx.quadraticCurveTo(26 + Math.sin(time * 9) * 7, 20, 18 + Math.sin(time * 9 + 1.4) * 11, 44);
  ctx.stroke(); ctx.lineCap = 'butt';
  wing(-40, 228, 38, '#c23324', '#f3e3c2');
  // Struts and rigging wires between the wings.
  ctx.strokeStyle = '#4a2c18'; ctx.lineWidth = 4;
  for (const side of [-1, 1]) for (const at of [64, 132, 188]) {
    ctx.beginPath(); ctx.moveTo(side * at, -24); ctx.lineTo(side * (at - 14), 30); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(40,24,16,0.65)'; ctx.lineWidth = 1.3;
  for (const side of [-1, 1]) for (const at of [64, 132]) {
    ctx.beginPath(); ctx.moveTo(side * at, -24); ctx.lineTo(side * (at + 54), 30);
    ctx.moveTo(side * (at + 68), -24); ctx.lineTo(side * (at - 14), 30); ctx.stroke();
  }
  // Engine cowling, prop disc and spinner ahead of the nose.
  ctx.fillStyle = '#3a3f46'; ctx.beginPath(); ctx.ellipse(0, -52, 27, 15, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(220,230,240,0.16)';
  ctx.beginPath(); ctx.ellipse(0, -58, 96, 17, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(240,246,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -58, 96, 17, 0, 0, 6.283); ctx.stroke();
  const pa = plane.propPhase;
  ctx.strokeStyle = 'rgba(60,36,20,0.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * -88, -58 + Math.sin(pa) * -14);
  ctx.lineTo(Math.cos(pa) * 88, -58 + Math.sin(pa) * 14); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = '#ffd94e'; ctx.beginPath(); ctx.arc(0, -58, 8, 0, 6.283); ctx.fill();
  // Fixed landing gear with spats.
  ctx.strokeStyle = '#33383f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-24, 52); ctx.lineTo(-52, 86); ctx.moveTo(24, 52); ctx.lineTo(52, 86);
  ctx.moveTo(-52, 86); ctx.lineTo(52, 86); ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#22262c'; ctx.beginPath(); ctx.ellipse(side * 56, 92, 13, 17, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#c23324'; ctx.beginPath(); ctx.ellipse(side * 56, 86, 14, 10, 0, Math.PI, 6.283); ctx.fill();
    ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(side * 56, 92, 5, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}
/** Cockpit frame for camera mode C and the night shot: glareshield, lit dials, gunsight ring. */
export function drawCockpitFrame(ctx, w, h, plane, readings, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,18,16,0.96)';
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, h * 0.8); ctx.quadraticCurveTo(w * 0.5, h * 0.66, w, h * 0.8);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, h * 0.8); ctx.quadraticCurveTo(w * 0.5, h * 0.66, w, h * 0.8); ctx.stroke();
  const dial = (x, y, r, frac, label, value, colour) => {
    ctx.fillStyle = '#14181e'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#c8a86a'; ctx.lineWidth = 2.4; ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
      ctx.strokeStyle = 'rgba(255,240,210,0.8)'; ctx.lineWidth = i % 5 ? 1.2 : 2.4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
      ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); ctx.stroke();
    }
    const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
    ctx.strokeStyle = colour; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * r * 0.8, y + Math.sin(na) * r * 0.8); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#ffe9c0'; ctx.font = `bold ${Math.round(r * 0.34)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText(value, x, y + r * 0.52);
    ctx.fillStyle = 'rgba(255,233,192,0.75)'; ctx.font = `${Math.round(r * 0.26)}px system-ui, sans-serif`;
    ctx.fillText(label, x, y - r * 0.42);
  };
  const cy = h * 0.9, r = h * 0.085;
  dial(w * 0.34, cy, r, readings.knots / 320, 'KNOTS', String(readings.knots), '#ffd94e');
  dial(w * 0.5, cy - h * 0.012, r * 1.12, (readings.feet % 1000) / 1000, 'ALT FT', String(readings.feet), '#7ee2ff');
  dial(w * 0.66, cy, r, plane.throttle, 'THROTTLE', `${readings.throttlePct}%`, '#ff9a5c');
  dial(w * 0.2, cy, r * 0.82, plane.fuel / 100, 'FUEL', `${Math.round(plane.fuel)}`, '#9fe8a8');
  dial(w * 0.8, cy, r * 0.82, plane.hull / 100, 'HULL', `${Math.round(plane.hull)}`, '#ff8a7a');
  // Windscreen posts + centre sight ring.
  ctx.strokeStyle = 'rgba(24,18,16,0.9)'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(w * 0.06, h * 0.82); ctx.lineTo(w * 0.2, 0);
  ctx.moveTo(w * 0.94, h * 0.82); ctx.lineTo(w * 0.8, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,78,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.44, 26, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w / 2 - 40, h * 0.44); ctx.lineTo(w / 2 + 40, h * 0.44);
  ctx.moveTo(w / 2, h * 0.44 - 40); ctx.lineTo(w / 2, h * 0.44 + 40); ctx.stroke();
  if (Math.sin(time * 2) > 0.6) { ctx.fillStyle = '#ffb36b'; ctx.beginPath(); ctx.arc(w * 0.9, h * 0.86, 4, 0, 6.283); ctx.fill(); }
  ctx.restore();
}
