const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function start(storage = new Map(), AudioContext) {
  let now = 0;
  let focused = true;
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
  const lights = {};
  for (const [, system] of readFileSync('index.html', 'utf8').matchAll(/data-system="(.*?)"/g)) {
    lights[system] = {
      dataset: { system },
      lastElementChild: { textContent: '' },
      classList: { toggle: (_, lit) => { lights[system].lit = lit; } },
    };
  }
  const styles = ['arcade', 'radar', 'sunset'].map(style => ({
    dataset: { style },
    addEventListener(event, handler) { this[event] = handler; },
    setAttribute(name, value) { this[name] = value; },
    blur() { this.blurred = true; },
  }));
  const context = vm.createContext({
    document: {
      hidden: false,
      hasFocus: () => focused,
      addEventListener: (event, fn) => { listeners[event] = fn; },
      body: { dataset: {} },
      querySelectorAll: selector => selector === '[data-system]' ? Object.values(lights) : styles,
      getElementById: () => ({ width: 800, height: 600, getContext: () => ctx }),
    },
    window: { AudioContext, addEventListener: (event, fn) => { listeners[event] = fn; } },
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
    setRandom(value) { context.Math = Object.assign(Object.create(Math), { random: () => value }); },
    ctx,
    lights,
    styles,
    musicInterval: () => intervalMs,
    key: (key, repeat = false) => listeners.keydown({ key, repeat, preventDefault: noop }),
    release: key => listeners.keyup({ key }),
    blur() { focused = false; listeners.blur(); },
    focus() { focused = true; listeners.focus(); },
    hide(hidden) {
      context.document.hidden = hidden;
      listeners.visibilitychange();
    },
    frame(ms = 16) {
      now += ms;
      nextFrame(now);
    },
  };
}

test('wait for input, ignore pause repeats, clear held keys on blur and restart', () => {
  const { game, frame, key, blur, focus } = start();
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
  focus();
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
    assert.ok(game.notice);
    assert.equal(game.notice.text, 'MUSIC OFF');
    for (let i = 0; i < hz * 1.2 - 1; i++) frame(1000 / hz);
    assert.ok(game.notice);
    frame(1000 / hz);
    frame(1000 / hz);
    assert.equal(game.notice, null);
  }
});

test('a full laser hit deals consistent boss damage across refresh rates', () => {
  for (const hz of [30, 60, 120]) {
    const { game, release, key, frame } = start();
    key('l');
    key('\\');
    key(' ');
    for (let i = 0; i < hz; i++) frame(1000 / hz);
    assert.equal(game.laserBeam, null);
    game.boss.x = 360;
    release(' ');
    const health = game.boss.health;
    for (let i = 0; i < hz * 0.2; i++) frame(1000 / hz);
    assert.equal(health - game.boss.health, 12);
  }
});

test('a lethal laser wins even with an incoming final hit in the same frame', () => {
  const { game, release, key, frame } = start();
  key('l');
  key('\\');
  game.lives = 1;
  game.boss.health = 1;
  game.enemyBullets.push({ x: game.player.x, y: game.player.y, w: 4, h: 8, vy: 0 });
  key(' ');
  release(' ');
  frame(50);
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

test('wildcard crosses twice at most, pauses, and resets with each wave', () => {
  const { game, key, frame, release } = start();
  key('d');
  frame();
  release('d');
  const passes = game.wildcard;
  game.formation.fireIntervalMs = Infinity;
  for (let i = 0; i < 150 && !passes.ship; i++) frame(50);
  const ship = passes.ship;
  assert.ok(ship);
  const entry = ship.x;
  key('p');
  frame(50);
  assert.equal(ship.x, entry);
  key('p');
  for (let i = 0; i < 110; i++) {
    game.enemyBullets = [];
    frame(50);
  }
  assert.ok(Math.abs(ship.x - entry) > 800);
  assert.equal(passes.ship, null);
  assert.equal(passes.passesLeft, 1);
  for (let i = 0; i < 600; i++) {
    game.enemyBullets = [];
    frame(50);
  }
  assert.equal(game.gameOver, false);
  assert.equal(passes.passesLeft, 0);
  assert.equal(passes.ship, null);
  for (const enemy of game.formation.enemies) enemy.alive = false;
  frame();
  assert.equal(game.wave, 2);
  assert.equal(game.wildcard.passesLeft, 2);
  key('r');
  assert.equal(game.wildcard.ship, null);
});

test('missiles steer gradually and commit near the player', () => {
  const { game, frame, key, release } = start();
  game.wildcard.delay = 0;
  key('d');
  frame(50);
  release('d');
  for (let i = 0; i < 29; i++) frame(50);
  const missile = game.enemyBullets.find(b => b.type === 'missile');
  assert.ok(missile);
  const velocity = missile.vx;
  game.player.x = 10;
  frame(50);
  assert.ok(missile.vx < velocity);
  assert.ok(velocity - missile.vx <= 4.75);
  for (let i = 0; i < 30; i++) frame(50);
  assert.equal(missile.vx, -85);
  missile.y = game.player.y - 80;
  game.player.x = 720;
  frame(50);
  assert.equal(missile.vx, -85);
});

test('shooting down a wildcard awards points once and spends the pass', () => {
  const { game, release, key, frame } = start();
  game.wildcard.delay = 0;
  key('l');
  key('d');
  frame();
  game.wildcard.ship.x = game.player.x;
  key(' ');
  release(' ');
  frame();
  assert.equal(game.wildcard.ship, null);
  assert.equal(game.wildcard.passesLeft, 1);
  assert.ok(game.score >= 100);
  const score = game.score;
  frame();
  assert.equal(game.score, score);
});

test('an explosive wildcard hit awards half points for nearby enemies', () => {
  const { game, key, frame } = start();
  game.wildcard.delay = 0;
  key('d');
  frame();
  const ship = game.wildcard.ship;
  ship.x = 48;
  game.playerBullets.push({ x: 72, y: 110, w: 4, h: 4, vy: 0, explosive: true });
  frame();
  assert.equal(game.wildcard.ship, null);
  assert.equal(game.formation.enemies[0].alive, false);
  assert.ok(game.score > 100);
});

test('an upward shot hits the closer formation enemy before a wildcard', () => {
  const { game, key, frame } = start();
  game.wildcard.delay = 0;
  key('d');
  frame();
  const ship = game.wildcard.ship;
  ship.x = 48;
  game.playerBullets.push({ x: 72, y: 117, w: 4, h: 12, vy: 0, damage: 2 });
  frame();
  assert.equal(game.wildcard.ship, ship);
  assert.equal(game.formation.enemies.find(e => e.y > ship.y).alive, false);
  assert.equal(game.playerBullets.length, 0);
});

test('pause silences the master output and respects sound toggles', () => {
  const master = {};
  class AudioContext {
    createGain() {
      return { gain: master, connect() {} };
    }
  }
  const { key } = start(undefined, AudioContext);
  key('p');
  assert.equal(master.value, 0);
  key('p');
  assert.equal(master.value, 1);
  key('p');
  key('s');
  key('p');
  assert.equal(master.value, 0);
});

test('each regular wave increases movement, firing rate and shot speed', () => {
  const { game, frame, key } = start();
  key('d');
  for (let wave = 2; wave <= 19; wave++) {
    const previous = game.formation;
    for (const enemy of previous.enemies) enemy.alive = false;
    frame();
    assert.equal(game.wave, wave);
    assert.equal(game.formation.speed - previous.speed, 4);
    assert.ok(game.formation.fireIntervalMs < previous.fireIntervalMs);
    assert.ok(game.formation.shotSpeedScale > previous.shotSpeedScale);
  }
  assert.equal(game.formation.fireIntervalMs, 500);
});

test('wildcard drops restore shields or fire twins alongside primary weapons', () => {
  for (const pickup of ['emp', 'overdrive']) {
    const { game, frame, key, release } = start();
    game.wildcard.delay = 0;
    key('d');
    frame();
    release('d');
    game.wildcard.ship.x = 450;
    game.playerBullets.push({ x: 474, y: 110, w: 4, h: 4, vy: 0 });
    frame();
    assert.equal(game.powerUps.length, 1);
    const drop = game.powerUps[0];
    assert.ok(['emp', 'mystery', 'overdrive'].includes(drop.type.key));
    drop.type = { ...drop.type, key: pickup };
    assert.equal(drop.w, 34);
    // Catch just three pixels on opposite sides of the visible badge.
    game.player.x = pickup === 'emp' ? drop.x + 3 - game.player.w : drop.x + 31;
    drop.y = game.player.y;
    game.player.shieldHits = 2;
    game.enemyBullets.push({ x: 40, y: 300, vy: 100, w: 4, h: 8 });
    frame();
    assert.equal(game.powerUps.length, 0);
    if (pickup === 'emp') {
      assert.equal(game.enemyBullets.length, 0);
      assert.ok(game.player.powerUps.has('shield'));
      assert.equal(game.player.shieldHits, 0);
    } else {
      game.player.powerUps.add('piercing');
      game.player.powerUps.add('multishot');
      key(' ');
      frame();
      assert.equal(game.playerBullets.filter(b => b.type === 'plasma').length, 2);
      const spread = game.playerBullets.filter(b => b.piercing);
      assert.equal(spread.length, 1);
      for (const b of spread) assert.ok(Math.abs(Math.hypot(b.vx, b.vy) - 480) < 0.001);
      key('p');
      frame();
      assert.equal(game.player.overdriveMs, 7984);
      key('p');
      release(' ');
      game.lives = 20;
      for (let i = 0; i < 160; i++) frame(50);
      assert.equal(game.player.overdriveMs, 0);
    }
  }
});

test('cockpit reflects effective weapons, shield strength and active play time', () => {
  const { lights, game, key, frame } = start();
  const status = key => lights[key].lastElementChild.textContent;
  frame();
  assert.ok(lights.normal.lit);
  assert.equal(Object.values(lights).filter(light => light.lit).length, 1);
  // Isolate the timers from random drops during the countdown.
  game.wildcard.passesLeft = 0;
  game.formation.enemies = [game.formation.enemies[0]];
  game.formation.speed = 0;
  game.formation.fireIntervalMs = Infinity;
  game.player.powerUps.add('multishot');
  game.player.powerUps.add('shield');
  game.player.shieldHits = 1;
  for (const key of ['overdrive', 'ally']) {
    game.powerUps.push({ ...game.player, type: { key }, vy: 0, pulseTime: 0 });
  }
  key(' ');
  frame();
  assert.ok(lights.multishot.lit);
  assert.equal(status('shield'), '2/3');
  assert.equal(status('overdrive'), '8.0s');
  assert.equal(status('ally'), '5.0s');
  key('l');
  for (let i = 0; i < 20; i++) frame(50);
  assert.ok(lights.powerlaser.lit);
  assert.ok(!lights.normal.lit && !lights.multishot.lit);
  key('p');
  for (let i = 0; i < 20; i++) frame(50);
  assert.equal(status('overdrive'), '7.0s');
  assert.equal(status('ally'), '4.0s');
  key('p');
  game.lives = 30;
  for (let i = 0; i < 80; i++) frame(50);
  assert.equal(status('ally'), 'OFF');
  assert.equal(status('overdrive'), '3.0s');
  key('r');
  frame();
  assert.equal(status('overdrive'), 'OFF');
  assert.ok(lights.normal.lit);
});

test('heavy shots trade speed and rate for damage, including rapid fire', () => {
  for (const [weapon, speed, damage, cooldown] of [
    ['normal', 580, 2, 180],
    ['piercing', 480, 5, 320],
    ['explosive', 340, 10, 520],
    ['powerlaser', 0, 12, 600],
  ]) {
    for (const rapid of [true, false]) {
      const { game, release, frame, key } = start();
      if (weapon === 'powerlaser') key('l');
      else if (weapon !== 'normal') game.player.powerUps.add(weapon);
      if (rapid) game.player.powerUps.add('rapidfire');
      key(' ');
      if (weapon === 'powerlaser') {
        for (let i = 0; i < 20; i++) frame(50);
        release(' ');
      }
      frame(10);
      assert.equal(game.player.cooldownMs, rapid && weapon === 'normal' ? cooldown / 2 : cooldown);
      if (weapon === 'powerlaser') {
        assert.equal(game.laserBeam.width, 20);
        assert.equal(game.playerBullets.length, 0);
      } else {
        assert.equal(game.playerBullets[0].vy, -speed);
        assert.equal(game.playerBullets[0].damage, damage);
      }
    }
  }
});

test('style choices persist across reload and work during play with storage blocked', () => {
  for (const store of [new Map(), null]) {
    const { game, styles, frame, key } = start(store);
    key('d');
    frame();
    game.score = 42.5;
    for (const button of styles) {
      button.click({ detail: 0 });
      assert.ok(!button.blurred);
      frame();
      assert.equal(game.score, 42.5);
      assert.equal(button['aria-pressed'], 'true');
      assert.equal(styles.filter(style => style['aria-pressed'] === 'true').length, 1);
    }
    if (store) assert.equal(start(store).styles[2]['aria-pressed'], 'true');
  }
});

test('laser clips formation wings on both sides but misses outside the beam', () => {
  const { game, release, key, frame } = start();
  const [left, right, outside] = game.formation.enemies;
  game.formation.speed = 0;
  left.x = 391 - left.w;
  right.x = 409;
  outside.x = 410;
  key('l');
  key(' ');
  for (let i = 0; i < 20; i++) frame(50);
  release(' ');
  frame();
  assert.equal(left.alive, false);
  assert.equal(right.alive, false);
  assert.equal(outside.alive, true);
});

test('between-frame taps last one frame and clear on pause, blur and restart', () => {
  const { game, frame, key, release, blur, focus } = start();
  function tap(control) {
    key(control);
    release(control);
  }
  tap(' ');
  blur();
  focus();
  frame();
  assert.equal(game.gameplayStarted, false);
  key('p');
  tap(' ');
  key('p');
  frame();
  assert.equal(game.gameplayStarted, false);
  tap(' ');
  key('r');
  frame();
  assert.equal(game.gameplayStarted, false);
  const x = game.player.x;
  tap('d');
  tap(' ');
  frame();
  assert.ok(game.player.x > x);
  const moved = game.player.x;
  for (let i = 0; i < 15; i++) frame();
  assert.equal(game.player.x, moved);
  assert.equal(game.playerBullets.length, 1);
});

test('an active wildcard and its missiles carry through regular and boss transitions', () => {
  for (const wave of [1, 19]) {
    const { game, frame, key, release } = start();
    game.wave = wave;
    game.wildcard.delay = 0;
    key('d');
    frame();
    release('d');
    const ship = game.wildcard.ship;
    ship.x = 300;
    ship.fireIn = 0;
    for (const enemy of game.formation.enemies) enemy.alive = false;
    frame();
    assert.equal(game.wave, wave + 1);
    assert.equal(game.wildcard.ship, ship);
    assert.equal(game.wildcard.passesLeft, 1);
    const missile = game.enemyBullets.find(shot => shot.type === 'missile');
    assert.ok(missile);
    const { x, fireIn, warningIn } = ship;
    frame(50);
    assert.ok(Math.abs(ship.x - x - ship.vx * 0.05) < 0.001);
    assert.ok(ship.fireIn < fireIn && ship.warningIn < warningIn);
    assert.ok(game.enemyBullets.includes(missile));
    key('r');
    assert.equal(game.wildcard.ship, null);
    assert.equal(game.wildcard.passesLeft, 2);
  }
});

test('Pulse chips armor and only a kill awards points', () => {
  const { game, key, frame, release } = start();
  const target = game.formation.enemies.find(e => e.type.key === 'malware');
  game.formation.speed = 0;
  game.player.x = target.x + target.w / 2 - game.player.w / 2;
  key(' ');
  frame();
  release(' ');
  for (let i = 0; i < 12; i++) frame(50);
  assert.equal(target.health, 1);
  assert.ok(target.alive);
  assert.equal(game.score, 0);
  key(' ');
  frame();
  release(' ');
  for (let i = 0; i < 12; i++) frame(50);
  assert.equal(target.alive, false);
  assert.equal(game.score, target.type.score);
});

test('one piercing shot damages each armored target only once across frames', () => {
  const { game, key, frame, release } = start();
  game.wave = 4;
  for (const enemy of game.formation.enemies) enemy.alive = false;
  key('d');
  frame();
  release('d');
  game.formation.speed = 0;
  const target = game.formation.enemies.find(e => e.type.key === 'ransomware');
  game.player.x = target.x + target.w / 2 - game.player.w / 2;
  game.player.powerUps.add('piercing');
  key(' ');
  frame();
  release(' ');
  for (let i = 0; i < 35; i++) frame(16);
  assert.equal(target.health, 1);
  assert.ok(target.alive);
});

test('timed alerts stack in the last two seconds and disappear at expiry', () => {
  const { game, frame, key, ctx } = start();
  const alerts = [];
  ctx.fillText = (label, x, y) => {
    if (/^(OVERDRIVE|WINGMAN)  /.test(label)) alerts.push([label, y]);
  };
  game.player.overdriveMs = 2050;
  game.powerUps.push({ ...game.player, type: { key: 'ally' }, vy: 0, pulseTime: 0 });
  key('d');
  frame(25);
  assert.deepEqual(alerts, []);
  game.ally.timeRemaining = 1025;
  frame(25);
  assert.deepEqual(alerts, [['OVERDRIVE  2s', 340], ['WINGMAN  1s', 388]]);
  alerts.length = 0;
  key('p');
  frame();
  assert.deepEqual(alerts, []);
  key('p');
  game.player.overdriveMs = 10;
  game.ally.timeRemaining = 10;
  frame();
  assert.deepEqual(alerts, []);
});

test('an overlapping dragon blocks shots aimed at a wildcard behind it', () => {
  for (const piercing of [false, true]) {
    const { game, key, frame } = start();
    game.wildcard.delay = 0;
    key('d');
    frame();
    key('\\');
    const ship = game.wildcard.ship;
    const boss = game.boss;
    ship.x = boss.x + 20;
    ship.y = boss.y + 10;
    const health = boss.health;
    game.playerBullets.push({
      x: ship.x + 15, y: ship.y + 5, w: 4, h: 12, vy: 0, damage: 2, piercing,
    });
    frame();
    assert.equal(boss.health, health - 2);
    assert.equal(game.wildcard.ship, ship);
    assert.equal(game.playerBullets.length, 0);
  }
});

test('Laser rerolls without stacking, spends one charge per beam and returns to Pulse', () => {
  const { game, release, key, frame, lights, setRandom } = start();
  setRandom(0.999);
  key('l');
  key('d');
  frame();
  release('d');
  assert.equal(lights.powerlaser.lastElementChild.textContent, '10');
  setRandom(0);
  game.powerUps.push({ ...game.player, type: { key: 'powerlaser' }, vy: 0, pulseTime: 0 });
  frame();
  assert.equal(lights.powerlaser.lastElementChild.textContent, '3');
  game.formation.fireIntervalMs = Infinity;
  game.formation.speed = 0;
  game.player.x = 10;
  for (let remaining = 2; remaining >= 0; remaining--) {
    key(' ');
    release(' ');
    frame(50);
    assert.ok(game.laserBeam);
    assert.equal(game.player.laserShots, remaining);
    for (let i = 0; i < 11; i++) frame(50);
    assert.equal(game.laserBeam, null);
  }
  assert.equal(lights.powerlaser.lit, false);
  assert.ok(lights.normal.lit);
  key(' ');
  frame(50);
  assert.equal(game.playerBullets[0].type, 'normal');
});

test('a wildcard mystery badge reveals its blast only on collection and keeps Laser ammo', () => {
  for (const supernova of [false, true]) {
    const { game, key, frame, ctx, setRandom, release, lights } = start();
    const text = [];
    ctx.fillText = label => text.push(label);
    setRandom(0.5);
    game.wildcard.delay = 0;
    key('l');
    key('d');
    frame();
    release('d');
    const ship = game.wildcard.ship;
    ship.x = 450;
    game.playerBullets.push({ x: 474, y: 110, w: 4, h: 4, vy: 0 });
    frame();
    const drop = game.powerUps[0];
    assert.equal(drop.type.key, 'mystery');
    assert.ok(text.includes('?'));
    assert.equal(game.player.blast, null);
    const enemies = game.formation.enemies;
    game.enemyBullets.push({ x: 40, y: 300, vy: 100, w: 4, h: 8 });
    drop.x = game.player.x;
    drop.y = game.player.y;
    setRandom(supernova ? 0.1 : 0.9);
    frame();
    const [shot] = game.player.mysteryShots;
    assert.equal(shot.x, game.player.x + game.player.w / 2);
    assert.equal(shot.y, game.player.y - 6);
    frame(50);
    assert.ok(shot.y < game.player.y - 6);
    key('p');
    frame(50);
    assert.equal(shot.age, 0.05);
    key('p');
    for (let i = 0; i < 8; i++) frame(50);
    assert.ok(enemies.every(enemy => enemy.alive));
    assert.equal(game.player.blast, null);
    frame(50);
    frame();
    assert.equal(game.player.mysteryShots.length, 0);
    assert.ok(text.includes(supernova ? 'SUPERNOVA' : 'CLUSTER GRENADE'));
    assert.equal(lights.powerlaser.lastElementChild.textContent, '7');
    assert.equal(Object.values(lights).filter(light => light.lit).length, 1);
    assert.ok(enemies.filter(enemy => !enemy.alive).length > 1);
    assert.equal(enemies.every(enemy => !enemy.alive), supernova);
    assert.equal(game.wave, supernova ? 2 : 1);
    assert.equal(game.enemyBullets.length, supernova ? 0 : 1);
    const age = game.player.blast.age;
    key('p');
    frame(50);
    assert.equal(game.player.blast.age, age);
    key('p');
    for (let i = 0; i < 37; i++) frame(50);
    assert.equal(game.player.blast, null);
  }
});

test('mystery drops deal capped dragon damage and award a lethal hit once', () => {
  for (const [roll, damage] of [[0.5, 30], [0.1, 100]]) {
    const { game, key, frame, setRandom } = start();
    key('\\');
    setRandom(roll);
    const collect = () => {
      game.powerUps.push({ ...game.player, type: { key: 'mystery' }, vy: 0, pulseTime: 0 });
      frame();
      for (let i = 0; i < 11; i++) frame(50);
    };
    collect();
    assert.equal(game.boss.health, 500 - damage);
    game.boss.health = 1;
    collect();
    frame();
    assert.ok(game.bossDefeated);
    assert.equal(game.score, 5000);
  }
});

test('Wave 3 turns once after a long frame reaches the wall', () => {
  const { game, key, frame } = start();
  key('d');
  for (let wave = 1; wave < 3; wave++) {
    for (const enemy of game.formation.enemies) enemy.alive = false;
    frame();
  }
  const { enemies } = game.formation;
  const right = Math.max(...enemies.map(e => e.x + e.w));
  for (const enemy of enemies) enemy.x += 789 - right;
  const y = enemies[0].y;
  frame(50);
  for (let i = 0; i < 20; i++) frame(16);
  assert.equal(game.gameOver, false);
  assert.equal(enemies[0].y, y + 16);
  assert.equal(game.formation.direction, -1);
  assert.ok(enemies.every(e => e.x + e.w <= 790));
});

test('grenade auto-targets the nearest of two enemies and reports kills across waves', () => {
  for (const separation of [80, 300]) {
    const { game, setRandom, key, frame, ctx } = start();
    setRandom(0.5);
    const labels = [];
    ctx.fillText = label => labels.push(label);
    const [far, near] = game.formation.enemies;
    game.formation.enemies = [far, near];
    near.x = game.player.x;
    far.x = near.x - separation;
    game.powerUps.push({ ...game.player, type: { key: 'mystery' }, vy: 0, pulseTime: 0 });
    key('d');
    frame();
    for (let i = 0; i < 11; i++) frame(50);
    assert.equal(near.alive, false);
    assert.equal(far.alive, separation > 120);
    assert.equal(game.wave, separation > 120 ? 1 : 2);
    assert.ok(labels.includes(separation > 120 ? '1 DESTROYED' : '2 DESTROYED'));
    assert.equal(game.playerBullets.length, 0);
  }
});

test('Laser holds at full charge until release, scales damage and cancels on blur', () => {
  for (const [frames, damage, width] of [[0, 2, 6], [10, 7, 13], [30, 12, 20]]) {
    const { game, frame, key, release, blur, focus } = start();
    key('l');
    const ammo = game.player.laserShots;
    key(' ');
    frame(50);
    key('p');
    frame(50);
    assert.equal(game.player.laserChargeMs, 50);
    key('p');
    blur();
    focus();
    key('p');
    frame();
    assert.equal(game.player.laserChargeMs, 0);
    key(' ');
    for (let i = 0; i < frames; i++) frame(50);
    assert.equal(game.laserBeam, null);
    assert.equal(game.player.laserShots, ammo);
    release(' ');
    frame();
    assert.equal(game.laserBeam.damage, damage);
    assert.equal(game.laserBeam.width, width);
    assert.equal(game.player.laserShots, ammo - 1);
    assert.equal(game.player.laserChargeMs, 0);
  }
});

test('tab hiding and window blur immediately mute and pause until explicit resume', () => {
  for (const event of ['hide', 'blur']) {
    const master = {};
    class AudioContext {
      createGain() { return { gain: master, connect() {} }; }
    }
    const { game, key, frame, hide, blur, focus } = start(undefined, AudioContext);
    key('d');
    frame();
    const elapsed = game.elapsedMs;
    const x = game.player.x;
    assert.equal(master.value, 1);
    if (event === 'hide') hide(true);
    else blur();
    assert.ok(game.paused);
    assert.equal(master.value, 0);
    blur();
    hide(true);
    frame(10000);
    hide(false);
    focus();
    frame();
    assert.equal(master.value, 0);
    assert.equal(game.elapsedMs, elapsed);
    key('p');
    frame();
    assert.equal(master.value, 1);
    assert.ok(game.elapsedMs > elapsed);
    assert.equal(game.player.x, x);
  }
});

test('background mute preserves ready state and manual sound settings', () => {
  const master = {};
  class AudioContext {
    createGain() { return { gain: master, connect() {} }; }
  }
  const { game, key, frame, hide } = start(undefined, AudioContext);
  key('a');
  hide(true);
  assert.equal(master.value, 0);
  hide(false);
  frame();
  assert.equal(game.gameplayStarted, false);
  assert.equal(game.paused, false);
  key('s');
  key('d');
  frame();
  hide(true);
  hide(false);
  key('p');
  assert.equal(master.value, 0);
});

test('Pulse modes replace each other and stay inactive with heavy weapons', () => {
  for (const weapon of ['normal', 'piercing', 'explosive']) {
    const { game, key, frame, lights } = start();
    if (weapon !== 'normal') game.player.powerUps.add(weapon);
    key('d');
    for (const mode of ['rapidfire', 'tripleshot', 'multishot']) {
      game.powerUps.push({ ...game.player, type: { key: mode }, vy: 0, pulseTime: 0 });
      frame();
      assert.equal(lights[mode].lit, weapon === 'normal');
    }
    assert.equal(lights.rapidfire.lit, false);
    assert.equal(lights.tripleshot.lit, false);
    key(' ');
    frame();
    assert.equal(game.playerBullets.length, weapon === 'normal' ? 5 : 1);
    assert.equal(game.player.cooldownMs, { normal: 180, piercing: 320, explosive: 520 }[weapon]);
  }
});

test('wave stays visible and countdowns take priority over short field notices', () => {
  const { game, key, ctx, frame } = start();
  const labels = new Map();
  ctx.fillText = (label, x, y) => labels.set(label, y);
  key('d');
  const collect = key => {
    labels.clear();
    game.powerUps.push({ ...game.player, type: { key }, vy: 0, pulseTime: 0 });
    frame();
    assert.equal(labels.get('WAVE 01'), 21);
  };
  collect('shield');
  assert.equal(game.notice, null);
  collect('piercing');
  assert.equal(labels.get('PIERCING'), 395);
  game.player.overdriveMs = 1800;
  collect('explosive');
  assert.ok(labels.has('OVERDRIVE  2s'));
  assert.ok(!labels.has('EXPLOSIVE'));
  for (let i = 0; i < 26; i++) frame(50);
  collect('explosive');
  assert.equal(game.notice, null);
});

test('a grenade follows a surviving target when the original dies in flight', () => {
  const { game, key, setRandom, frame } = start();
  setRandom(0.9);
  key('d');
  game.powerUps.push({ ...game.player, type: { key: 'mystery' }, vy: 0, pulseTime: 0 });
  frame();
  const [shot] = game.player.mysteryShots;
  const first = shot.target;
  first.alive = false;
  frame(50);
  const next = shot.target;
  assert.notEqual(next, first);
  for (let i = 0; i < 10; i++) frame(50);
  assert.equal(next.alive, false);
  assert.ok(Math.abs(game.player.blast.x - next.x - next.w / 2) < 0.01);
});

test('last Laser shot keeps its full cooldown before Rapid Fire resumes on Pulse', () => {
  const { game, key, release, frame } = start();
  game.player.powerUps.add('rapidfire');
  key('l');
  game.player.laserShots = 1;
  key(' ');
  release(' ');
  frame();
  assert.equal(game.player.cooldownMs, 600);
  key(' ');
  for (let i = 0; i < 11; i++) frame(50);
  assert.equal(game.playerBullets.length, 0);
  frame(50);
  assert.equal(game.playerBullets[0].type, 'normal');
  assert.equal(game.player.cooldownMs, 90);
});
