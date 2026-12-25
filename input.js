function bindGameInput(onCommand, unlockAudio) {
  const held = new Set();
  const pending = new Set();
  let fireReleased = false;
  function clear() {
    fireReleased = false;
    held.clear();
    pending.clear();
  }

  const controls = new Set(['arrowleft', 'arrowright', 'a', 'd', ' ']);

  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === ' ' && event.target?.tagName === 'BUTTON') return;
    if (controls.has(key)) event.preventDefault();
    if (event.repeat) return;
    unlockAudio();
    if (controls.has(key)) {
      held.add(key);
      pending.add(key);
    } else {
      onCommand(key);
    }
  });
  window.addEventListener('keyup', event => {
    const key = event.key.toLowerCase();
    if (held.delete(key) && key === ' ') fireReleased = true;
  });
  window.addEventListener('blur', clear);
  window.addEventListener('pointerdown', unlockAudio);
  return {
    clear,
    fireHeld() { return held.has(' '); },
    discardTaps() { pending.clear(); fireReleased = false; },
    readFrame() {
      // A key may have been released before the next animation frame.
      const keys = pending.size ? new Set([...held, ...pending]) : held;
      const frame = { keys, fireReleased };
      fireReleased = false;
      pending.clear();
      return frame;
    },
  };
}
