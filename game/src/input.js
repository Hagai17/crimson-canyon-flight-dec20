// Keyboard and mouse controls: arrows/WASD for pitch and roll, Shift/Ctrl throttle,
// Space boost, mouse position as a gentle stick, plus camera/pause/restart/mute keys.
// Axes are smoothed so the biplane feels weighty rather than twitchy.
import { clamp } from './config.js';

export function createInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false };
  const axes = { pitch: 0, roll: 0, throttle: 0, boost: false };
  const down = (codes) => codes.some((c) => keys.has(c));
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'KeyC') hooks.onCamera();
      if (e.code === 'KeyP' || e.code === 'Escape') hooks.onPause();
      if (e.code === 'KeyR') hooks.onRestart();
      if (e.code === 'KeyM') hooks.onMute();
      if (e.code === 'Enter' || e.code === 'Space') hooks.onConfirm();
    }
    keys.add(e.code); hooks.onAnyInput();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    mouse.y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => { hooks.onAnyInput(); hooks.onConfirm(); });
  /** Sample smoothed control axes for this frame. */
  function sample(dt) {
    let pitch = (down(['ArrowUp', 'KeyW']) ? 1 : 0) - (down(['ArrowDown', 'KeyS']) ? 1 : 0);
    let roll = (down(['ArrowRight', 'KeyD']) ? 1 : 0) - (down(['ArrowLeft', 'KeyA']) ? 1 : 0);
    if (mouse.active && pitch === 0 && roll === 0) {
      roll = clamp(mouse.x * 1.4, -1, 1);
      pitch = clamp(-mouse.y * 1.1, -1, 1);
      if (Math.abs(roll) < 0.08) roll = 0;
      if (Math.abs(pitch) < 0.08) pitch = 0;
    }
    const k = Math.min(1, dt * 7);
    axes.pitch += (pitch - axes.pitch) * k;
    axes.roll += (roll - axes.roll) * k;
    axes.throttle = (down(['ShiftLeft', 'ShiftRight']) ? 1 : 0)
      - (down(['ControlLeft', 'ControlRight']) ? 1 : 0);
    axes.boost = down(['Space']);
    return axes;
  }
  return { sample, keys };
}
