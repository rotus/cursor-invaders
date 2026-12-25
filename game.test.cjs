const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function start(storage = new Map()) {
  let now = 0;
  let nextFrame;
  let intervalMs;
  const listeners = {};
  const noop = () => {};
  const gradient = { addColorStop: noop };
  const ctx = new Proxy({
    measureText: text => ({ width: text.length * 10 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
  }, { get: (target, key) => target[key] ?? noop });
  const context = vm.createContext({
    document: { getElementById: () => ({ width: 800, height: 600, getContext: () => ctx }) },
    window: { addEventListener: (event, fn) => { listeners[event] = fn; } },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    performance: { now: () => now },
    requestAnimationFrame: fn => { nextFrame = fn; },
    setTimeout: noop, clearTimeout: noop,
    setInterval(fn, ms) { intervalMs = ms; return 1; },
    clearInterval() { intervalMs = null; },
  });
  for (const file of ['audio.js', 'input.js', 'game.js']) {
    // Expose state only in the isolated test context.
    const source = readFileSync(file, 'utf8').replace('const game = {', 'const game = globalThis.game = {');
    vm.runInContext(source, context, { filename: file });
  }
  return {
    game: context.game,
    musicInterval: () => intervalMs,
    key: (key, repeat = false) => listeners.keydown({ key, repeat, preventDefault: noop }),
    blur: listeners.blur,
    frame(ms = 16) {
      now += ms;
      nextFrame(now);
    },
  };
}

test('wait for input, ignore pause repeats, clear held keys on blur and restart', () => {
  const { game, frame, key, blur } = start();
  const x = game.player.x;
  key('s');
  frame(30000);
  assert.equal(game.elapsedMs, 0);
  assert.equal(game.enemyBullets.length, 0);
  key('ArrowRight');
  frame();
  assert.ok(game.player.x > x);
  const moved = game.player.x;
  key('p');
  key('p', true);
  frame();
  assert.equal(game.paused, true);
  blur();
  key('p');
  frame();
  assert.equal(game.player.x, moved);
  key(' ');
  frame();
  assert.equal(game.playerBullets.length, 1);
  key('r');
  frame();
  assert.equal(game.gameplayStarted, false);
  assert.equal(game.playerBullets.length, 0);
});

test('a loss persists the record before restart and survives blocked storage', () => {
  const storage = new Map();
  for (const store of [storage, null]) {
    const { game, key, frame } = start(store);
    key(' ');
    key('l');
    game.score = 250.5;
    game.formation.enemies[0].y = game.player.y;
    frame();
    assert.equal(game.gameOver, true);
    assert.equal(game.laserBeam, null);
    assert.equal(game.highScore, 250.5);
  }
  assert.equal(start(storage).game.highScore, 250.5);
});

test('boss bonus persists through victory and automatic reset', () => {
  const storage = new Map();
  const { game, key, frame } = start(storage);
  key('l');
  key('\\');
  assert.ok(game.player.powerUps.has('powerlaser'));
  game.boss.health = 0;
  frame();
  assert.equal(game.highScore, 5000);
  assert.equal(start(storage).game.highScore, 5000);
  frame(4100);
  assert.ok(game.victoryScreen);
  frame(6000);
  frame(2100);
  assert.equal(game.wave, 1);
  assert.equal(game.score, 0);
  assert.equal(game.highScore, 5000);
});

test('notifications have the same lifetime at 60 and 120 Hz', () => {
  for (const hz of [60, 120]) {
    const { game, key, frame } = start();
    key('1');
    key('5');
    key('6');
    assert.equal(game.notifications.length, 1);
    assert.equal(game.notifications[0].text, 'MUSIC OFF');
    for (let i = 0; i < hz * 3 - 1; i++) frame(1000 / hz);
    assert.equal(game.notifications.length, 1);
    frame(1000 / hz);
    frame(1000 / hz);
    assert.equal(game.notifications.length, 0);
  }
});

test('a full laser hit deals consistent boss damage across refresh rates', () => {
  for (const hz of [30, 60, 120]) {
    const { game, key, frame } = start();
    key('l');
    key('\\');
    key(' ');
    const health = game.boss.health;
    for (let i = 0; i < hz * 0.2; i++) frame(1000 / hz);
    assert.equal(health - game.boss.health, 72);
  }
});

test('a lethal laser wins even with an incoming final hit in the same frame', () => {
  const { game, key, frame } = start();
  key('l');
  key('\\');
  game.lives = 1;
  game.boss.health = 1;
  game.enemyBullets.push({ x: game.player.x, y: game.player.y, w: 4, h: 8, vy: 0 });
  key(' ');
  frame();
  assert.equal(game.gameOver, false);
  assert.equal(game.bossDefeated, true);
  assert.equal(game.highScore, 5000);
});

test('unmute restores tracks chosen before and during mute', () => {
  const { key, frame, musicInterval } = start();
  key(' ');
  frame();
  key('1');
  const first = musicInterval();
  key('s');
  assert.equal(musicInterval(), null);
  key('s');
  assert.equal(musicInterval(), first);
  key('s');
  key('5');
  const fifth = musicInterval();
  assert.notEqual(first, fifth);
  key('s');
  assert.equal(musicInterval(), fifth);
});
