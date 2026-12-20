// World renderer: a painter's-algorithm mesh of the canyon projected from the chase
// camera, with distance haze, the river catching the light, gold ring gates with glow
// and streamers, scattered cacti/boulders/tents, birds on thermals and the lit home strip.
import { VIEW, COURSE, clamp } from './config.js';
import { terrainHeight, terrainSurface, SURFACE_COLOURS, canyonCentreX } from './terrain.js';
import { SKIES } from './weather.js';

/** Camera basis from the aircraft: position pulled back and up for the chase view. */
export function chaseCamera(plane, mode) {
  const back = mode === 'cockpit' ? 0 : 46, up = mode === 'cockpit' ? 2 : 13;
  return { x: plane.x - Math.sin(plane.heading) * back,
    y: plane.y + up, z: plane.z - Math.cos(plane.heading) * back,
    heading: plane.heading, pitch: plane.pitch, roll: plane.roll };
}
/** Project a world point; returns screen x/y, depth and scale, or null behind the camera. */
export function project(cam, w, h, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const sh = Math.sin(cam.heading), ch = Math.cos(cam.heading);
  const fwd = dx * sh + dz * ch;
  const side = dx * ch - dz * sh;
  if (fwd < 6) return null;
  const f = VIEW.focal * (w / VIEW.width);
  let sx = w / 2 + (side / fwd) * f;
  let sy = h * 0.52 + cam.pitch * 300 - ((dy - Math.tan(cam.pitch) * fwd * 0.35) / fwd) * f;
  const roll = -cam.roll * 0.55, cx = w / 2, cy = h * 0.52;
  const rx = sx - cx, ry = sy - cy;
  sx = cx + rx * Math.cos(roll) - ry * Math.sin(roll);
  sy = cy + rx * Math.sin(roll) + ry * Math.cos(roll);
  return { x: sx, y: sy, depth: fwd, scale: f / fwd };
}
const ROWS = [26, 44, 70, 105, 150, 205, 275, 360, 465, 590, 740, 920, 1140, 1400, 1720, 2100, 2550];
const COLS = 41, HALF_SPAN = 1500;
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}
/** Draw the canyon mesh far-to-near, each quad coloured by surface, slope and haze. */
export function drawTerrain(ctx, w, h, cam, skyId) {
  const palette = SURFACE_COLOURS[skyId];
  const sky = SKIES[skyId];
  const sh = Math.sin(cam.heading), ch = Math.cos(cam.heading);
  const grid = ROWS.map((d) => {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      const lat = -HALF_SPAN + (2 * HALF_SPAN * c) / (COLS - 1);
      const wx = cam.x + sh * d + ch * lat;
      const wz = cam.z + ch * d - sh * lat;
      const wy = terrainHeight(wx, wz);
      row.push({ wx, wy, wz, p: project(cam, w, h, wx, wy, wz) });
    }
    return row;
  });
  for (let r = ROWS.length - 2; r >= 0; r--) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d2 = grid[r + 1][c + 1], e = grid[r + 1][c];
      if (!a.p || !b.p || !d2.p || !e.p) continue;
      const mx = (a.wx + d2.wx) / 2, mz = (a.wz + d2.wz) / 2, my = (a.wy + d2.wy) / 2;
      const surface = terrainSurface(mx, mz, my);
      const slope = clamp(1 - Math.abs(b.wy - a.wy) / 90 - Math.abs(e.wy - a.wy) / 140, 0.55, 1.12);
      const haze = clamp(ROWS[r] / 2550, 0, 1) * 0.55;
      ctx.fillStyle = shade(palette[surface], slope * sky.ambient * (1 - haze) + haze * 0.9);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y); ctx.lineTo(d2.p.x, d2.p.y); ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath(); ctx.fill();
      if (surface === 'river') { // sun glitter on the water
        ctx.fillStyle = `rgba(255,220,160,${(0.16 * (1 - haze)).toFixed(3)})`;
        ctx.fill();
      }
    }
  }
  drawRunwayMarkings(ctx, w, h, cam, skyId);
}
/** Threshold bars, centreline dashes and edge lights (blazing at night) on the home strip. */
function drawRunwayMarkings(ctx, w, h, cam, skyId) {
  const cx = canyonCentreX(COURSE.runwayZ);
  for (let i = -6; i <= 6; i++) {
    const z = COURSE.runwayZ + i * 48;
    const p = project(cam, w, h, cx, 19, z);
    if (!p || p.depth > 2400) continue;
    const s = Math.max(1.5, p.scale * 7);
    ctx.fillStyle = skyId === 'night' ? '#ffe9b0' : 'rgba(255,246,220,0.9)';
    ctx.fillRect(p.x - s * 0.22, p.y - s * 0.5, s * 0.44, s);
    for (const side of [-1, 1]) {
      const lp = project(cam, w, h, cx + side * (COURSE.runwayHalfWidth + 4), 20, z);
      if (!lp) continue;
      const r = Math.max(1.2, lp.scale * (skyId === 'night' ? 5 : 2.4));
      if (skyId === 'night') {
        const glow = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, Math.min(30, r * 4));
        glow.addColorStop(0, 'rgba(255,210,120,0.5)'); glow.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lp.x, lp.y, Math.min(30, r * 4), 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(lp.x, lp.y, r, 0, 6.283); ctx.fill();
    }
  }
}
/** One ring gate: glowing torus, inner guide chevrons, ribbon streamers, number pennant. */
export function drawRing(ctx, w, h, cam, ring, state, time) {
  const c = project(cam, w, h, ring.x, ring.y, ring.z);
  if (!c || c.depth > 2600 || c.depth < 70) return;
  if (state === 'taken' && c.depth < 320) return;
  const r = ring.radius * c.scale;
  if (r < 2) return;
  const colours = { next: '#ffd94e', upcoming: 'rgba(255,190,90,0.75)', taken: 'rgba(120,255,170,0.5)' };
  const colour = colours[state];
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.shadowColor = colour; ctx.shadowBlur = state === 'next' ? 22 : 8;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.94, 0, 0, 6.283); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1, r * 0.028);
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r * 0.9, r * 0.85, 0, 0, 6.283); ctx.stroke();
  if (state === 'next') { // pulsing guide chevrons + centre diamond
    const pulse = 0.72 + 0.28 * Math.sin(time * 5);
    ctx.fillStyle = `rgba(255,217,78,${(0.85 * pulse).toFixed(3)})`;
    for (const a of [0, 1.571, 3.142, 4.712]) {
      const px = c.x + Math.cos(a) * r * 0.78, py = c.y + Math.sin(a) * r * 0.74;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a + 2.6) * r * 0.16, py + Math.sin(a + 2.6) * r * 0.16);
      ctx.lineTo(px + Math.cos(a - 2.6) * r * 0.16, py + Math.sin(a - 2.6) * r * 0.16);
      ctx.closePath(); ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - r * 0.14); ctx.lineTo(c.x + r * 0.1, c.y);
    ctx.lineTo(c.x, c.y + r * 0.14); ctx.lineTo(c.x - r * 0.1, c.y);
    ctx.closePath(); ctx.fill();
  }
  // Ribbon streamers fluttering off the rim.
  ctx.strokeStyle = state === 'taken' ? 'rgba(120,255,170,0.6)' : 'rgba(255,120,80,0.9)';
  ctx.lineWidth = Math.max(1.4, r * 0.045);
  for (const a of [0.6, 2.4, 3.8, 5.5]) {
    const px = c.x + Math.cos(a) * r, py = c.y + Math.sin(a) * r * 0.94;
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + Math.sin(time * 6 + a) * r * 0.16, py + r * 0.22, px + Math.sin(time * 6 + a + 1) * r * 0.24, py + r * 0.42);
    ctx.stroke();
  }
  // Number pennant above the gate.
  const pw = Math.max(14, r * 0.42);
  ctx.fillStyle = state === 'next' ? '#ffd94e' : 'rgba(60,40,30,0.85)';
  ctx.beginPath();
  ctx.moveTo(c.x - pw / 2, c.y - r - pw * 0.62); ctx.lineTo(c.x + pw / 2, c.y - r - pw * 0.62);
  ctx.lineTo(c.x, c.y - r - pw * 0.1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = state === 'next' ? '#4a2c00' : '#ffd9a0';
  ctx.font = `bold ${Math.max(9, pw * 0.5)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(ring.index + 1), c.x, c.y - r - pw * 0.44);
  ctx.restore();
}
/** Set dressing + birds, drawn far-to-near with simple silhouettes that read at speed. */
export function drawPropsAndBirds(ctx, w, h, cam, props, birds, time, skyId) {
  const items = [];
  for (const p of props) {
    const pr = project(cam, w, h, p.x, p.y, p.z);
    if (pr && pr.depth < 1500) items.push({ p, pr });
  }
  items.sort((a, b) => b.pr.depth - a.pr.depth);
  for (const { p, pr } of items) {
    const s = pr.scale * 9 * p.scale;
    if (s < 1.6) continue;
    ctx.save(); ctx.translate(pr.x, pr.y);
    if (p.kind === 'cactus') {
      ctx.fillStyle = skyId === 'night' ? '#1e4034' : '#2e7d4f';
      ctx.fillRect(-s * 0.14, -s * 1.5, s * 0.28, s * 1.5);
      ctx.fillRect(-s * 0.55, -s * 1.05, s * 0.42, s * 0.2); ctx.fillRect(-s * 0.55, -s * 1.35, s * 0.2, s * 0.5);
      ctx.fillRect(s * 0.14, -s * 0.8, s * 0.4, s * 0.2); ctx.fillRect(s * 0.34, -s * 1.12, s * 0.2, s * 0.5);
    } else if (p.kind === 'boulder') {
      ctx.fillStyle = skyId === 'night' ? '#3a2c28' : '#8a5a40';
      ctx.beginPath(); ctx.moveTo(-s * 0.7, 0); ctx.lineTo(-s * 0.35, -s * 0.62); ctx.lineTo(s * 0.3, -s * 0.8);
      ctx.lineTo(s * 0.72, -s * 0.2); ctx.lineTo(s * 0.55, 0); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'tree') {
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = Math.max(1.4, s * 0.14);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.08, -s * 1.1);
      ctx.moveTo(s * 0.05, -s * 0.7); ctx.lineTo(-s * 0.55, -s * 1.25);
      ctx.moveTo(s * 0.07, -s * 0.9); ctx.lineTo(s * 0.6, -s * 1.4); ctx.stroke();
    } else {
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath(); ctx.moveTo(-s * 0.85, 0); ctx.lineTo(0, -s * 0.95); ctx.lineTo(s * 0.85, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b0402e'; ctx.fillRect(-s * 0.16, -s * 0.42, s * 0.32, s * 0.42);
    }
    ctx.restore();
  }
  ctx.strokeStyle = skyId === 'night' ? 'rgba(200,215,255,0.7)' : 'rgba(50,30,30,0.8)';
  ctx.lineWidth = 2;
  for (const b of birds) {
    const bx = canyonCentreX(b.zBase) + Math.cos(time * b.speed + b.phase) * b.radius;
    const bz = b.zBase + Math.sin(time * b.speed + b.phase) * b.radius;
    const pr = project(cam, w, h, bx, b.height + Math.sin(time * 0.9 + b.phase) * 14, bz);
    if (!pr || pr.depth > 1600) continue;
    const s = clamp(pr.scale * 7, 2, 15), flap = Math.sin(time * 7 + b.phase) * s * 0.55;
    ctx.beginPath();
    ctx.moveTo(pr.x - s, pr.y - flap); ctx.quadraticCurveTo(pr.x, pr.y + s * 0.3, pr.x + s, pr.y - flap);
    ctx.stroke();
  }
}
