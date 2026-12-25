// Two moves and a hold, from any device. Touch and mouse: a finger on the left or right side hops at once, and hugs the wall for as long as it stays down. In the middle, or while the wind blows, it only hugs. Keys, gamepad and USB joystick too.
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('raccoon-' + k)) ?? d; } catch { return d; } };
export const store = { get: read, set: (k, v) => { try { localStorage.setItem('raccoon-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], HOLD = ['Space', 'ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight'], LONG = .22, { abs } = Math;
export function makeInput(el, ui) {
  const I = { mode: matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys', playing: false, hold: false, onPause: () => {} }, was = {}, down = new Map(), keys = new Set(); let pad = false;
  const use = (m) => { if (I.mode !== m) { I.mode = m; ui.mode(m); } }, hop = (d, m) => { use(m); ui.press(d); };
  addEventListener('keydown', (e) => { const mine = [...LEFT, ...RIGHT, ...HOLD, 'ArrowUp'].includes(e.code); if (I.playing && mine) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape' || e.code === 'KeyP') return I.onPause(); if (!I.playing) return; if (LEFT.includes(e.code)) hop(-1, 'keys'); else if (RIGHT.includes(e.code)) hop(1, 'keys'); else if (HOLD.includes(e.code)) { use('keys'); keys.add(e.code); } });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); down.clear(); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => { if (!I.playing) return; e.preventDefault(); const m = e.pointerType === 'mouse' ? 'mouse' : 'touch', x = e.clientX / innerWidth, hug = ui.windy() || abs(x - .5) < .14; down.set(e.pointerId, { t: performance.now(), done: hug }); if (hug) use(m); else hop(x < .5 ? -1 : 1, m); });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => down.delete(e.pointerId));
  I.rumble = (a, ms) => { const p = [...(navigator.getGamepads?.() || [])].find((q) => q); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: a }).catch(() => {}); if (I.mode === 'touch') navigator.vibrate?.(Math.min(60, ms * .3)); };
  I.clear = () => { keys.clear(); down.clear(); pad = false; };
  I.read = () => { // gamepads are asked once a frame: a press counts when it starts
    const n = {}; for (const p of navigator.getGamepads?.() || []) { if (!p) continue; const B = (i) => p.buttons[i]?.pressed, x = p.axes[0] || 0, std = p.mapping === 'standard'; n.l ||= x < -.55 || std && (B(14) || B(4)); n.r ||= x > .55 || std && (B(15) || B(5)); n.a ||= B(0); n.h ||= B(0) || B(1) || B(2) || std && (B(6) || B(7)); n.start ||= std ? B(9) : B(9) || B(7); }
    if (I.playing) { if (n.l && !was.l) hop(-1, 'pad'); if (n.r && !was.r) hop(1, 'pad'); if (n.h && !was.h) use('pad'); pad = !!n.h; } else pad = false; if (!I.playing && n.a && !was.a) { use('pad'); ui.padA(); } else if (n.start && !was.start) I.onPause(); Object.assign(was, { l: n.l, r: n.r, a: n.a, h: n.h, start: n.start });
    let finger = false; for (const p of down.values()) { if (performance.now() - p.t > LONG * 1000) p.done = true; finger ||= p.done; } I.hold = I.playing && (keys.size > 0 || pad || finger); return I.hold;
  };
  return I;
}
