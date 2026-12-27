export function holdButton(button, change) {
  let finger;
  button.onpointerdown = e => {
    if (finger != null) return;
    finger = e.pointerId; button.setPointerCapture(finger); change(true);
  };
  const release = e => {
    if (finger == null || e.pointerId != null && e.pointerId !== finger) return;
    finger = null; change(false);
  };
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = release;
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', e => { if (document.hidden) release(e); });
}

const REACH = 56, EDGE = 64, STILL = .12;

/**
 * The left thumb's stick. `place(x, y)` puts it under a thumb that lands, in page pixels, kept a little away from the edges; `pull(x, y)` follows that thumb; `free()` sends it back to where it rests.
 * It writes into `state`: `steer` from -1 (left) to 1 (right), `go` while pushed out of the middle and not pulled back, `back` while pulled back, which brakes or walks backwards, and `fast` at the top of its reach.
 */
export function thumbstick(el, state) {
  const knob = el.firstElementChild;
  return {
    place(x, y) {
      state.on = true; state.x = Math.max(EDGE, x); state.y = Math.min(innerHeight - EDGE, Math.max(EDGE, y));
      el.style.left = state.x + 'px'; el.style.top = state.y + 'px'; el.classList.add('held'); this.pull(x, y);
    },
    pull(x, y) {
      let dx = x - state.x, dy = y - state.y; const d = Math.hypot(dx, dy); if (d > REACH) { dx *= REACH / d; dy *= REACH / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const sx = dx / REACH, sy = -dy / REACH, side = Math.max(0, Math.abs(sx) - STILL) / (1 - STILL);
      state.steer = Math.sign(sx) * side; state.back = sy < -.5; state.go = Math.hypot(sx, sy) > .25 && !state.back; state.fast = sy > .88;
    },
    free() {
      Object.assign(state, { on: false, go: false, back: false, fast: false, steer: 0 });
      el.classList.remove('held'); el.style.left = el.style.top = knob.style.transform = '';
    },
  };
}

const actions = { E: 'use', X: 'drop', B: 'bell', T: 'time', R: 'recover', Enter: 'enter' };

/** Each key in a hint starts a separate action. A bus passenger can sit down or request a stop from the same hint. */
export function touchActions(hint, act) {
  for (const key of hint.querySelectorAll('kbd.tap')) {
    const action = actions[key.textContent]; if (!action) continue;
    const button = document.createElement('button'); button.className = 'tap';
    key.replaceWith(button);
    while (button.nextSibling && !button.nextSibling.matches?.('kbd.tap')) button.append(button.nextSibling);
    button.onclick = () => act(action);
  }
}
