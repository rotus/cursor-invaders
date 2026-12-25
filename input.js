function bindGameInput(onCommand, unlockAudio) {
  const held = new Set();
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
    } else {
      onCommand(key);
    }
  });
  window.addEventListener('keyup', event => held.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => held.clear());
  window.addEventListener('pointerdown', unlockAudio);
  return held;
}
