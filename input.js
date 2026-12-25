function bindGameInput(onCommand, unlockAudio) {
  const held = new Set();
  const pending = new Set();
  function clear() {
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
  window.addEventListener('keyup', event => held.delete(event.key.toLowerCase()));
  window.addEventListener('blur', clear);
  window.addEventListener('pointerdown', unlockAudio);
  return {
    clear,
    discardTaps() { pending.clear(); },
    readFrame() {
      // A key may have been released before the next animation frame.
      if (!pending.size) return held;
      const keys = new Set([...held, ...pending]);
      pending.clear();
      return keys;
    },
  };
}
