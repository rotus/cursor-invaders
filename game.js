/*
  Cyber Defenders — a Space-Invaders style HTML5 Canvas game
  Theme: Cybersecurity
  Enemies: Hackers, Worms, Viruses, Trojans
  Player: Cybersecurity Defender
*/

(function () {
  const canvas = document.getElementById('game');
  /** @type {CanvasRenderingContext2D} */
  const ctx = canvas.getContext('2d');

  // Core configuration
  const WORLD = {
    width: canvas.width,
    height: canvas.height,
    backgroundTop: '#071125',
    backgroundBottom: '#040914',
  };

  const GAME_RULES = {
    initialLives: 3,
    playerSpeed: 280,
    playerShotCooldownMs: 260,
    playerBulletSpeed: 520,
    enemyBulletSpeed: 280,
    enemyFireIntervalMs: 1100,
    enemyHorizontalPadding: 24,
    enemyVerticalPadding: 22,
    enemyStartYOffset: 80,
    formationMoveSpeed: 60,
    formationStepDown: 16,
    maxPlayerBullets: 2,
    maxEnemyBullets: 6,
    framesForFlash: 6,
  };

  const ENEMY_TYPES = [
    { key: 'worm',    color: '#7CFFB2', score: 20, size: 20 },
    { key: 'virus',   color: '#C05CFF', score: 30, size: 22 },
    { key: 'hacker',  color: '#FF6B6B', score: 40, size: 24 },
    { key: 'trojan',  color: '#FFA34D', score: 50, size: 24 },
  ];

  /** Input handling */
  const pressedKeys = new Set();
  window.addEventListener('keydown', (e) => {
    pressedKeys.add(e.key.toLowerCase());
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    pressedKeys.delete(e.key.toLowerCase());
  });

  /** Rectangle collision */
  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  /** Draw a rounded rectangle. */
  function drawRoundedRect(x, y, w, h, r, fill, stroke, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Starfield background */
  const stars = Array.from({ length: 120 }, () => ({
    x: Math.random() * WORLD.width,
    y: Math.random() * WORLD.height,
    r: Math.random() * 1.5 + 0.2,
    s: Math.random() * 0.5 + 0.1,
  }));

  function drawBackground(deltaMs) {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    g.addColorStop(0, WORLD.backgroundTop);
    g.addColorStop(1, WORLD.backgroundBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    for (const star of stars) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
      star.y += star.s * (deltaMs / 16.6667);
      if (star.y > WORLD.height) {
        star.y = -2;
        star.x = Math.random() * WORLD.width;
      }
    }
  }

  /** Player */
  function createPlayer() {
    const width = 50;
    const height = 20;
    return {
      x: (WORLD.width - width) / 2,
      y: WORLD.height - 60,
      w: width,
      h: height,
      speed: GAME_RULES.playerSpeed,
      cooldownMs: 0,
      flashFrames: 0,
    };
  }

  /** Bullet factory */
  function createBullet(x, y, vy, isPlayer) {
    return {
      x,
      y,
      w: 4,
      h: 10,
      vy,
      isPlayer,
      color: isPlayer ? '#62E9A6' : '#FF6B6B',
    };
  }

  /** Enemy factory */
  function createEnemy(x, y, typeIndex) {
    const t = ENEMY_TYPES[typeIndex % ENEMY_TYPES.length];
    return {
      x,
      y,
      w: t.size,
      h: t.size,
      type: t,
      alive: true,
      flashFrames: 0,
    };
  }

  /** Enemy formation */
  function createFormation(wave) {
    const cols = Math.min(11, 7 + Math.floor(wave / 2));
    const rows = Math.min(6, 3 + Math.floor((wave + 1) / 2));
    const paddingX = GAME_RULES.enemyHorizontalPadding;
    const paddingY = GAME_RULES.enemyVerticalPadding;
    const startX = 60;
    const startY = GAME_RULES.enemyStartYOffset;

    const enemies = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const typeIndex = (r % ENEMY_TYPES.length);
        const t = ENEMY_TYPES[typeIndex];
        const x = startX + c * (t.size + paddingX);
        const y = startY + r * (t.size + paddingY);
        enemies.push(createEnemy(x, y, typeIndex));
      }
    }
    return {
      enemies,
      direction: 1,
      speed: GAME_RULES.formationMoveSpeed + wave * 6,
      stepDownPending: false,
    };
  }

  /** Game state */
  const game = {
    player: createPlayer(),
    playerBullets: [],
    enemyBullets: [],
    formation: createFormation(1),
    score: 0,
    lives: GAME_RULES.initialLives,
    wave: 1,
    lastEnemyFireMs: 0,
    paused: false,
    gameOver: false,
  };

  /** UI drawing */
  function drawHUD() {
    ctx.fillStyle = 'rgba(10,20,40,0.7)';
    drawRoundedRect(12, 10, WORLD.width - 24, 34, 8, 'rgba(10,20,40,0.55)', '#1a2a44');
    ctx.fillStyle = '#DDE7FF';
    ctx.font = '14px ui-monospace, Menlo, Monaco, Consolas, monospace';
    ctx.textBaseline = 'middle';

    const left = `Score: ${game.score}`;
    const center = `Wave: ${game.wave}`;
    const right = `Lives: ${game.lives}`;

    ctx.fillText(left, 24, 27);
    const centerX = WORLD.width / 2 - ctx.measureText(center).width / 2;
    ctx.fillText(center, centerX, 27);
    const rightX = WORLD.width - 24 - ctx.measureText(right).width;
    ctx.fillText(right, rightX, 27);
  }

  function drawBanner(text, subtext) {
    ctx.fillStyle = 'rgba(5,10,20,0.8)';
    drawRoundedRect(WORLD.width * 0.1, WORLD.height * 0.3, WORLD.width * 0.8, 140, 12, 'rgba(5,10,20,0.92)', '#1a2a44');
    ctx.fillStyle = '#62E9A6';
    ctx.font = '26px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto';
    ctx.textAlign = 'center';
    ctx.fillText(text, WORLD.width / 2, WORLD.height * 0.3 + 48);
    ctx.fillStyle = '#DDE7FF';
    ctx.font = '14px ui-monospace, Menlo, Monaco, Consolas, monospace';
    ctx.fillText(subtext, WORLD.width / 2, WORLD.height * 0.3 + 88);
    ctx.textAlign = 'left';
  }

  /** Rendering helpers */
  function drawPlayer() {
    const p = game.player;
    const bodyColor = p.flashFrames > 0 ? '#fff' : '#62E9A6';
    drawRoundedRect(p.x, p.y, p.w, p.h, 6, bodyColor, '#1a2a44');
    ctx.fillStyle = '#1a2a44';
    ctx.fillRect(p.x + p.w / 2 - 6, p.y - 6, 12, 6);
  }

  function drawBullet(b) {
    drawRoundedRect(b.x, b.y, b.w, b.h, 2, b.color, '#1a2a44');
  }

  function drawEnemy(e) {
    const stroke = '#1a2036';
    const main = e.flashFrames > 0 ? '#ffffff' : e.type.color;
    drawRoundedRect(e.x, e.y, e.w, e.h, 5, main, stroke);

    // Symbol inside enemy to reflect type (cyber-themed)
    ctx.save();
    ctx.fillStyle = '#0b1220';
    ctx.font = 'bold 12px ui-monospace, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2 + 1;
    let symbol = '?';
    if (e.type.key === 'worm') symbol = '~';
    if (e.type.key === 'virus') symbol = 'V';
    if (e.type.key === 'hacker') symbol = 'H';
    if (e.type.key === 'trojan') symbol = 'T';
    ctx.fillText(symbol, cx, cy);
    ctx.restore();
  }

  /** Input -> Player updates */
  function updatePlayer(delta) {
    const p = game.player;
    let move = 0;
    if (pressedKeys.has('arrowleft') || pressedKeys.has('a')) move -= 1;
    if (pressedKeys.has('arrowright') || pressedKeys.has('d')) move += 1;
    p.x += move * p.speed * delta;
    p.x = Math.max(10, Math.min(WORLD.width - p.w - 10, p.x));

    if (p.cooldownMs > 0) p.cooldownMs -= delta * 1000;

    const canShoot = game.playerBullets.length < GAME_RULES.maxPlayerBullets;
    if ((pressedKeys.has(' ') || pressedKeys.has('space')) && p.cooldownMs <= 0 && canShoot) {
      const bulletX = p.x + p.w / 2 - 2;
      const bulletY = p.y - 10;
      game.playerBullets.push(createBullet(bulletX, bulletY, -GAME_RULES.playerBulletSpeed, true));
      p.cooldownMs = GAME_RULES.playerShotCooldownMs;
    }

    if (p.flashFrames > 0) p.flashFrames -= 1;
  }

  /** Formation movement and enemy fire */
  function updateFormation(delta, nowMs) {
    const f = game.formation;
    const alive = f.enemies.filter((e) => e.alive);
    if (alive.length === 0) return;

    const minX = Math.min(...alive.map((e) => e.x));
    const maxX = Math.max(...alive.map((e) => e.x + e.w));
    const leftBound = 10;
       const rightBound = WORLD.width - 10;

    const speedBoost = Math.max(1, 1 + (1 - alive.length / f.enemies.length) * 0.9 + (game.wave - 1) * 0.12);
    const dx = f.direction * f.speed * speedBoost * delta;

    if (!f.stepDownPending) {
      for (const e of alive) e.x += dx;
    }

    if (minX + dx <= leftBound || maxX + dx >= rightBound) {
      f.stepDownPending = true;
    }

    if (f.stepDownPending) {
      for (const e of alive) e.y += GAME_RULES.formationStepDown;
      f.direction *= -1;
      f.stepDownPending = false;
    }

    // Enemy fire logic
    if (nowMs - game.lastEnemyFireMs > GAME_RULES.enemyFireIntervalMs) {
      const columns = new Map();
      for (const e of alive) {
        const col = Math.round(e.x / 40);
        const current = columns.get(col);
        if (!current || e.y > current.y) columns.set(col, e);
      }
      const shooters = Array.from(columns.values());
      if (shooters.length > 0 && game.enemyBullets.length < GAME_RULES.maxEnemyBullets) {
        const shooter = shooters[Math.floor(Math.random() * shooters.length)];
        const bX = shooter.x + shooter.w / 2 - 2;
        const bY = shooter.y + shooter.h + 2;
        game.enemyBullets.push(createBullet(bX, bY, GAME_RULES.enemyBulletSpeed, false));
        game.lastEnemyFireMs = nowMs;
      }
    }
  }

  /** Bullets update */
  function updateBullets(delta) {
    for (const b of game.playerBullets) b.y += b.vy * delta;
    for (const b of game.enemyBullets) b.y += b.vy * delta;

    game.playerBullets = game.playerBullets.filter((b) => b.y + b.h > 0);
    game.enemyBullets = game.enemyBullets.filter((b) => b.y < WORLD.height + 10);
  }

  /** Collisions */
  function handleCollisions() {
    // Player bullets vs enemies
    for (const b of game.playerBullets) {
      for (const e of game.formation.enemies) {
        if (!e.alive) continue;
        if (rectsOverlap({ x: b.x, y: b.y, w: b.w, h: b.h }, { x: e.x, y: e.y, w: e.w, h: e.h })) {
          e.alive = false;
          e.flashFrames = GAME_RULES.framesForFlash;
          b.y = -9999;
          game.score += e.type.score;
          break;
        }
      }
    }

    // Enemy bullets vs player
    const p = game.player;
    for (const b of game.enemyBullets) {
      if (rectsOverlap({ x: b.x, y: b.y, w: b.w, h: b.h }, { x: p.x, y: p.y, w: p.w, h: p.h })) {
        b.y = WORLD.height + 9999;
        if (game.lives > 0) game.lives -= 1;
        p.flashFrames = GAME_RULES.framesForFlash;
        if (game.lives <= 0) {
          game.gameOver = true;
        }
      }
    }
  }

  /** Win/Lose and next wave */
  function checkWaveProgression() {
    const remaining = game.formation.enemies.filter((e) => e.alive);
    if (remaining.length === 0) {
      game.wave += 1;
      game.formation = createFormation(game.wave);
      game.playerBullets = [];
      game.enemyBullets = [];
      game.lastEnemyFireMs = 0;
    }

    for (const e of remaining) {
      if (e.y + e.h >= game.player.y) {
        game.gameOver = true;
        break;
      }
    }
  }

  /** Pause/Restart handling */
  function handleMetaKeys() {
    if (pressedKeys.has('p')) {
      game.paused = !game.paused;
      pressedKeys.delete('p');
    }
    if (pressedKeys.has('r')) {
      restartGame();
      pressedKeys.delete('r');
    }
  }

  function restartGame() {
    game.player = createPlayer();
    game.playerBullets = [];
    game.enemyBullets = [];
    game.formation = createFormation(1);
    game.score = 0;
    game.lives = GAME_RULES.initialLives;
    game.wave = 1;
    game.lastEnemyFireMs = 0;
    game.paused = false;
    game.gameOver = false;
  }

  /** Main loop */
  let lastTs = performance.now();
  function frame(now) {
    const deltaMs = now - lastTs;
    const delta = Math.min(50, deltaMs) / 1000;
    lastTs = now;

    handleMetaKeys();
    drawBackground(deltaMs);

    if (!game.paused && !game.gameOver) {
      updatePlayer(delta);
      updateFormation(delta, now);
      updateBullets(delta);
      handleCollisions();
      checkWaveProgression();
    }

    // Draw everything
    drawHUD();
    for (const e of game.formation.enemies) if (e.alive) drawEnemy(e);
    for (const b of game.playerBullets) drawBullet(b);
    for (const b of game.enemyBullets) drawBullet(b);
    drawPlayer();

    if (game.paused) {
      drawBanner('Paused', 'Press P to resume');
    } else if (game.gameOver) {
      drawBanner('System Breach!', 'Press R to restart');
    } else if (game.wave === 1 && game.score === 0) {
      drawBanner('Defend the Network', 'Move: ← → or A D  |  Shoot: Space  |  Pause: P');
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
