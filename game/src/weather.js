// Sky and weather per leg: a low crimson sun with dust haze at golden hour, banded dusk
// cloud and a crosswind for the slalom, then stars, a moon and runway-light bloom at night.
// Birds ride the canyon thermals and dust motes stream past the wings for speed sensation.
import { makeRng } from './rng.js';

export const SKIES = {
  golden: { top: '#3d5a8a', mid: '#c96f4a', horizon: '#ffb36b', sun: '#fff3c4', sunY: 0.34,
    haze: 'rgba(255,170,100,0.20)', cloud: 'rgba(255,214,170,0.5)', stars: 0, ambient: 1 },
  dusk: { top: '#2c2a55', mid: '#8a4460', horizon: '#f08a4e', sun: '#ffd9a0', sunY: 0.46,
    haze: 'rgba(240,130,80,0.16)', cloud: 'rgba(190,120,130,0.45)', stars: 0.35, ambient: 0.82 },
  night: { top: '#060b1e', mid: '#101c3a', horizon: '#27405e', sun: '#e8eefc', sunY: 0.2,
    haze: 'rgba(40,70,110,0.14)', cloud: 'rgba(30,45,75,0.7)', stars: 1, ambient: 0.55 },
};
export const legWind = (legIndex) => (legIndex === 1 ? 7.5 : legIndex === 2 ? -3.5 : 2);
/** Fixed star field and cloud bands, seeded once so night shots are identical every run. */
export function buildSkyFurniture(seed = 20261220) {
  const rng = makeRng(seed);
  const stars = Array.from({ length: 260 }, () => ({ x: rng(), y: rng() * 0.62, r: 0.6 + rng() * 1.5, tw: rng() * 6.28 }));
  const clouds = Array.from({ length: 13 }, () => ({ x: rng(), y: 0.06 + rng() * 0.4, w: 90 + rng() * 260, drift: 2 + rng() * 6 }));
  const birds = Array.from({ length: 14 }, (_, i) => ({ phase: rng() * 6.28, radius: 90 + rng() * 220,
    height: 240 + rng() * 160, zBase: 500 + i * 300 + rng() * 160, speed: 0.25 + rng() * 0.3 }));
  return { stars, clouds, birds };
}
/** Dust motes streaming past the cockpit; density rises when low over the canyon floor. */
export function dustMotes(count, seed = 99) {
  const rng = makeRng(seed);
  return Array.from({ length: count }, () => ({ x: rng() * 2 - 1, y: rng() * 2 - 1, z: rng(), s: 0.6 + rng() * 1.8 }));
}
export function drawSky(ctx, w, h, sky, furniture, time, heading, pitch) {
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
  grad.addColorStop(0, sky.top); grad.addColorStop(0.55, sky.mid); grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  const horizonY = h * 0.52 + pitch * 300;
  if (sky.stars > 0) {
    for (const s of furniture.stars) {
      const a = sky.stars * (0.45 + 0.55 * Math.abs(Math.sin(time * 1.4 + s.tw)));
      ctx.fillStyle = `rgba(235,242,255,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, 6.283); ctx.fill();
    }
  }
  // Sun (or moon) low over the gorge, with a wide warm glow at golden hour.
  const sunX = w * (0.68 - Math.sin(heading) * 0.22), sunY = h * sky.sunY + pitch * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 260);
  glow.addColorStop(0, sky.sun); glow.addColorStop(0.12, sky.haze); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 270, sunY - 270, 540, 540);
  ctx.fillStyle = sky.sun; ctx.beginPath(); ctx.arc(sunX, sunY, sky.stars > 0.9 ? 17 : 26, 0, 6.283); ctx.fill();
  if (sky.stars > 0.9) { // moon shadow bite
    ctx.fillStyle = sky.top; ctx.beginPath(); ctx.arc(sunX + 9, sunY - 5, 15, 0, 6.283); ctx.fill();
  }
  ctx.fillStyle = sky.cloud;
  for (const c of furniture.clouds) {
    const cx = ((c.x * w + time * c.drift - heading * 140) % (w + 320) + w + 320) % (w + 320) - 160;
    const cy = c.y * h + pitch * 300;
    for (let p = 0; p < 4; p++) {
      ctx.beginPath();
      ctx.ellipse(cx + (p - 1.5) * c.w * 0.22, cy + Math.sin(p * 2.1) * 5, c.w * (0.32 - p * 0.04), 6 + p * 1.8, 0, 0, 6.283);
      ctx.fill();
    }
  }
  return horizonY;
}
