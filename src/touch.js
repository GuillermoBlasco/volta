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
