/*
  Cyber Defenders — Realistic Cybersecurity Defense Game
  Original pixel sprites and procedural audio.
*/

// Arcade-style font configuration
const ICON_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const ARCADE_FONT = `"Press Start 2P", "Courier New", ${ICON_FONT}`;

(function () {
  const canvas = document.getElementById('game');
  /** @type {CanvasRenderingContext2D} */
  const ctx = canvas.getContext('2d');

  // Core configuration
  const WORLD = {
    width: canvas.width,
    height: canvas.height,
  };

  const GAME_RULES = {
    initialLives: 3,
    playerSpeed: 280,
    allyShotCooldownMs: 390,
    enemyFireIntervalMs: 1100,
    enemyHorizontalPadding: 24,
    enemyVerticalPadding: 22,
    enemyStartYOffset: 80,
    formationMoveSpeed: 60,
    formationStepDown: 16,
    maxEnemyBullets: 6,
    framesForFlash: 6,
    explosionDuration: 30,
    explosionParticles: 8,
    powerUpDropChance: 0.045, // 4.5% chance for power-up drop (1-3 per level average)
    powerUpFallSpeed: 120,
    powerUpDuration: -1, // -1 means permanent until death
    allyDuration: 5000, // 5 seconds in milliseconds
    // Boss configuration
    bossWave: 20, // Dragon boss appears on wave 20
    bossHealth: 500, // Boss health points
    bossFireBombCooldown: 2000, // 2 seconds between fire bomb attacks
    bossBulletCooldown: 800, // 0.8 seconds between bullet attacks
    bossMovementSpeed: 120, // Boss movement speed
    rageThreshold: 0.25, // Enter rage mode at 25% health
    rageModeMultiplier: 2.5, // Attack frequency multiplier in rage mode
  };

  const ENEMY_TYPES = [
    { key: 'bot',        color: '#7CFFB2', secondaryColor: '#4DFFAA', maxHealth: 1, score: 15, size: 18 },
    { key: 'worm',       color: '#00FF88', secondaryColor: '#00CC66', maxHealth: 1, score: 20, size: 20 },
    { key: 'virus',      color: '#C05CFF', secondaryColor: '#9933CC', maxHealth: 2, score: 30, size: 22 },
    { key: 'malware',    color: '#FF3366', secondaryColor: '#CC1144', maxHealth: 3, score: 35, size: 22 },
    { key: 'trojan',     color: '#FFA34D', secondaryColor: '#FF8800', maxHealth: 4, score: 40, size: 24 },
    { key: 'ransomware', color: '#FF1133', secondaryColor: '#CC0022', maxHealth: 6, score: 50, size: 26 },
    { key: 'spyware',    color: '#6699FF', secondaryColor: '#3366CC', maxHealth: 4, score: 45, size: 24 },
    { key: 'rootkit',    color: '#9900FF', secondaryColor: '#6600CC', maxHealth: 6, score: 60, size: 28 },
  ];

  /** Power-Up System */
  const POWERUP_TYPES = [
    { 
      key: 'rapidfire', 
      emoji: '⚡', 
      color: '#FFFF00', 
      name: 'Rapid Fire', 
      rarity: 0.25,
      description: 'Faster shooting speed'
    },
    { 
      key: 'tripleshot', 
      emoji: '🔺', 
      color: '#00FFFF', 
      name: 'Triple Shot', 
      rarity: 0.2,
      description: 'Shoots 3 bullets in spread'
    },
    { 
      key: 'powerlaser', 
      emoji: '🔥', 
      color: '#FF0000', 
      name: 'Power Laser', 
      rarity: 0.1,
      description: 'Devastating laser beam'
    },
    { 
      key: 'shield', 
      emoji: '🛡️', 
      color: '#4169E1', 
      name: 'Energy Shield', 
      rarity: 0.2,
      description: 'Absorbs enemy fire'
    },
    { 
      key: 'speed', 
      emoji: '💨', 
      color: '#32CD32', 
      name: 'Speed Boost', 
      rarity: 0.25,
      description: 'Faster movement'
    },
    { 
      key: 'piercing', 
      emoji: '🏹', 
      color: '#FF69B4', 
      name: 'Piercing Shot', 
      rarity: 0.15,
      description: 'Bullets pass through enemies'
    },
    { 
      key: 'explosive', 
      emoji: '💥', 
      color: '#FF4500', 
      name: 'Explosive Rounds', 
      rarity: 0.12,
      description: 'Bullets create explosions'
    },
    { 
      key: 'multishot', 
      emoji: '✨', 
      color: '#FFD700', 
      name: 'Star Burst', 
      rarity: 0.08,
      description: 'Shoots in 5 directions'
    },
    { 
      key: 'ally', 
      emoji: '👥', 
      color: '#9370DB', 
      name: 'Wingman', 
      rarity: 0.05,
      description: 'Ally defender for 5 seconds'
    },
    { 
      key: 'extralife', 
      emoji: '❤️', 
      color: '#FF1493', 
      name: 'Extra Life', 
      rarity: 0.015,
      description: 'Gain an additional life'
    }
  ];

  function getRandomPowerUp() {
    // Create weighted selection based on rarity
    const totalWeight = POWERUP_TYPES.reduce((sum, p) => sum + p.rarity, 0);
    let random = Math.random() * totalWeight;
    
    for (const powerUp of POWERUP_TYPES) {
      random -= powerUp.rarity;
      if (random <= 0) {
        return powerUp;
      }
    }
    return POWERUP_TYPES[0]; // fallback
  }

  const wildcardDrops = [
    { key: 'emp', label: 'EMP', color: '#52edff' },
    { key: 'mystery', label: '?', color: '#ed96ff' },
    { key: 'overdrive', label: 'OD', color: '#ffca52' },
  ];

  function createPowerUpDrop(x, y, type = getRandomPowerUp(), width = 24) {
    return {
      x: x,
      y: y,
      w: width,
      h: 24,
      type: type,
      vy: GAME_RULES.powerUpFallSpeed,
      collected: false,
      pulseTime: 0,
    };
  }

  /** Explosion System */
  function createExplosion(x, y, color = '#FF6B6B', size = 20) {
    const particles = [];
    for (let i = 0; i < GAME_RULES.explosionParticles; i++) {
      const angle = (i / GAME_RULES.explosionParticles) * Math.PI * 2;
      const speed = 2 + Math.random() * 3;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: GAME_RULES.explosionDuration,
        maxLife: GAME_RULES.explosionDuration,
        color: color,
        size: 2 + Math.random() * 3,
      });
    }
    return particles;
  }

  function updateExplosions(explosions, delta) {
    const frames = delta * 60;
    for (let i = explosions.length - 1; i >= 0; i--) {
      const explosion = explosions[i];
      for (let j = explosion.length - 1; j >= 0; j--) {
        const particle = explosion[j];
        particle.x += particle.vx * frames;
        particle.y += particle.vy * frames;
        particle.life -= frames;
        particle.vy += 0.1 * frames; // gravity
        
        if (particle.life <= 0) {
          explosion.splice(j, 1);
        }
      }
      
      if (explosion.length === 0) {
        explosions.splice(i, 1);
      }
    }
  }

  function drawExplosions(explosions) {
    for (const explosion of explosions) {
      for (const particle of explosion) {
        const alpha = particle.life / particle.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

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
    ctx.globalAlpha *= alpha;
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

  function createWildcardSchedule() {
    return {
      passesLeft: 2,
      delay: 3 + Math.random() * 4,
      ship: null,
    };
  }

  function transitionWave() {
    // An ongoing pass counts toward both waves. Keep its flight and firing clocks.
    if (game.wildcard.ship) {
      game.wildcard.passesLeft = 1;
    } else {
      game.wildcard = createWildcardSchedule();
    }
    game.playerBullets = [];
    game.enemyBullets = game.enemyBullets.filter(shot => shot.type === 'missile');
  }

  function updateWildcard(delta) {
    const schedule = game.wildcard;
    if (!schedule.ship) {
      if (!schedule.passesLeft) return;
      schedule.delay -= delta;
      if (schedule.delay > 0) return;

      const direction = Math.random() < 0.5 ? 1 : -1;
      const width = 48;
      schedule.ship = {
        x: direction > 0 ? -width : WORLD.width,
        y: game.boss ? 222 : 102,
        w: width, h: 18,
        vx: direction * 165,
        warningIn: 0,
        fireIn: 1.45,
      };
      schedule.passesLeft--;
      schedule.delay = 5 + Math.random() * 6;
    }

    const ship = schedule.ship;
    ship.x += ship.vx * delta;
    if (game.boss && ship.y < 222) ship.y = Math.min(222, ship.y + 150 * delta);
    if (ship.x + ship.w <= 0 || ship.x >= WORLD.width) {
      schedule.ship = null;
      return;
    }

    // The warning follows the active pass, including across wave boundaries.
    ship.warningIn -= delta;
    if (ship.warningIn <= 0) {
      audio.playWildcardWarning();
      ship.warningIn += 0.75;
    }

    ship.fireIn -= delta;
    if (ship.fireIn <= 0) {
      game.enemyBullets.push(createShot('missile', ship.x + ship.w / 2, ship.y + ship.h, ship.vx * 0.2));
      ship.fireIn += 2.15;
    }
  }

  function steerMissile(missile, delta) {
    const player = game.player;
    // Commit to the current heading for the final half-second of flight.
    if (player.y - missile.y > 95) {
      const offset = player.x + player.w / 2 - (missile.x + missile.w / 2);
      const targetSpeed = Math.max(-85, Math.min(85, offset * 0.7));
      const maxChange = 95 * delta;
      missile.vx += Math.max(-maxChange, Math.min(maxChange, targetSpeed - missile.vx));
    }

  }

  function hitWildcard(bounds, points = 100) {
    const ship = game.wildcard.ship;
    if (!ship || !rectsOverlap(bounds, ship)) return false;
    game.wildcard.ship = null;
    game.score += points;
    const drop = wildcardDrops[Math.floor(Math.random() * wildcardDrops.length)];
    const width = 34;
    const x = Math.max(7, Math.min(WORLD.width - width - 7, ship.x + (ship.w - width) / 2));
    game.powerUps.push(createPowerUpDrop(x, ship.y, drop, width));
    game.explosions.push(createExplosion(ship.x + ship.w / 2, ship.y + ship.h / 2, '#ffae36'));
    audio.playEnemyDestroySound();
    return true;
  }

  function drawWildcard(ship) {
    ctx.save();
    ctx.translate(Math.round(ship.x + ship.w / 2), ship.y);
    ctx.scale(Math.sign(ship.vx), 1);
    ctx.shadowColor = '#ff7326';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ff7326';
    ctx.fillRect(-31, 9, 12, 4);
    ctx.fillStyle = '#ffce55';
    ctx.fillRect(-24, 7, 42, 8);
    ctx.fillRect(18, 9, 6, 4);
    ctx.fillRect(-21, 3, 8, 5);
    ctx.fillRect(-15, 15, 24, 3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#28153e';
    ctx.fillRect(-18, 9, 30, 4);
    ctx.fillRect(-8, 2, 18, 7);
    ctx.fillStyle = '#76ffff';
    ctx.fillRect(-5, 0, 11, 6);
    ctx.fillRect(6, 3, 4, 3);
    ctx.fillStyle = ship.warningIn > 0.52 ? '#ffffff' : '#ff514b';
    for (let x = -16; x <= 8; x += 8) ctx.fillRect(x, 10, 4, 2);
    ctx.restore();
  }

  function drawMissile(missile) {
    ctx.save();
    ctx.translate(missile.x + missile.w / 2, missile.y + missile.h / 2);
    ctx.rotate(-Math.atan2(missile.vx, missile.vy));
    ctx.fillStyle = '#ffb52e';
    ctx.fillRect(-2, -16, 4, 10);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-5, -8, 10, 5);
    ctx.fillRect(-2, 4, 4, 4);
    ctx.fillStyle = '#fff5dc';
    ctx.fillRect(-3, -6, 6, 10);
    ctx.restore();
  }

  /** Dragon Boss System 🐉 */
  function createDragonBoss() {
    audio.playBossAppearSound();
    return {
      x: WORLD.width / 2 - 40,
      y: 126,
      w: 80,
      h: 60,
      health: GAME_RULES.bossHealth,
      maxHealth: GAME_RULES.bossHealth,
      lastFireBombMs: game.elapsedMs,
      lastBulletAttackMs: game.elapsedMs,
      moveDirection: 1,
      movePhase: 0, // For sinusoidal movement
      isRageMode: false,
      rageStartTime: 0,
      attackPattern: 0, // 0=bullets, 1=fire bombs, 2=both
      patternTimer: 0,
    };
  }

  function updateDragonBoss(boss, delta, nowMs) {
    if (!boss) return;

    // Check for rage mode transition
    const healthRatio = boss.health / boss.maxHealth;
    if (healthRatio <= GAME_RULES.rageThreshold && !boss.isRageMode) {
      boss.isRageMode = true;
      boss.rageStartTime = nowMs;
      audio.playDragonRoarSound();
    }

    // Movement pattern - serpentine/sinusoidal movement
    boss.movePhase += delta * 2;
    boss.x += boss.moveDirection * GAME_RULES.bossMovementSpeed * delta;
    boss.y = 126 + Math.sin(boss.movePhase) * 30;

    // Boundary bouncing
    if (boss.x <= 20 || boss.x >= WORLD.width - boss.w - 20) {
      boss.moveDirection *= -1;
    }

    // Attack pattern cycling
    boss.patternTimer += delta;
    if (boss.patternTimer > 3) { // Change attack pattern every 3 seconds
      boss.attackPattern = (boss.attackPattern + 1) % 3;
      boss.patternTimer = 0;
    }

    // Attack frequency (faster in rage mode)
    const rageMultiplier = boss.isRageMode ? GAME_RULES.rageModeMultiplier : 1;
    
    // Fire bomb attacks
    const fireBombCooldown = GAME_RULES.bossFireBombCooldown / rageMultiplier;
    if (nowMs - boss.lastFireBombMs > fireBombCooldown && 
        (boss.attackPattern === 1 || boss.attackPattern === 2)) {
      createFireBomb(boss.x + boss.w / 2, boss.y + boss.h);
      boss.lastFireBombMs = nowMs;
    }

    // Bullet attacks
    const bulletCooldown = GAME_RULES.bossBulletCooldown / rageMultiplier;
    if (nowMs - boss.lastBulletAttackMs > bulletCooldown && 
        (boss.attackPattern === 0 || boss.attackPattern === 2)) {
      createBossBulletPattern(boss);
      boss.lastBulletAttackMs = nowMs;
    }
  }

  function createFireBomb(x, y) {
    audio.playFireBombSound();
    game.enemyBullets.push(createShot('firebomb', x, y));
  }

  function createBossBulletPattern(boss) {
    const countPerSide = boss.isRageMode ? 2 : 1;
    const center = boss.x + boss.w / 2;
    for (let i = -countPerSide; i <= countPerSide; i++) {
      game.enemyBullets.push(createShot('dragon', center + i * 10, boss.y + boss.h,
        i * 68, boss.isRageMode ? 1.15 : 1));
    }
  }

  function drawDragonBoss(boss) {
    if (!boss) return;

    ctx.save();
    
    // Rage mode effects
    if (boss.isRageMode) {
      // Red tint and pulsing effect
      const pulseIntensity = 0.3 + 0.2 * Math.sin(performance.now() * 0.01);
      ctx.filter = `hue-rotate(0deg) saturate(150%) brightness(${1 + pulseIntensity})`;
    }

    ctx.shadowColor = boss.isRageMode ? '#ff3548' : '#ffb844';
    ctx.shadowBlur = 12;
    // Dragon body
    ctx.font = `${boss.h}px ${ICON_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Shadow effect
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillText('🐉', boss.x + boss.w/2 + 2, boss.y + boss.h/2 + 2);
    
    // Main dragon
    if (boss.isRageMode) {
      ctx.fillStyle = '#FF0000'; // Red in rage mode
    } else {
      ctx.fillStyle = '#FF4500'; // Orange-red normally
    }
    ctx.fillText('🐉', boss.x + boss.w/2, boss.y + boss.h/2);

    ctx.restore();

    // Boss health bar
    drawBossHealthBar(boss);
  }

  function drawBossHealthBar(boss) {
    const ratio = boss.health / boss.maxHealth;
    const color = ratio <= GAME_RULES.rageThreshold ? '#ff5269'
      : ratio <= 0.5 ? '#ffcb53' : display.accent;
    ctx.save();
    ctx.fillStyle = display.panel;
    ctx.fillRect(120, 59, 560, 31);
    ctx.font = `10px ${ARCADE_FONT}`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(boss.isRageMode ? 'DRAGON / RAGE' : 'CYBER DRAGON', 130, 75);
    ctx.textAlign = 'right';
    ctx.fillText(`${boss.health}/${boss.maxHealth}`, 670, 75);
    const segments = 25;
    for (let i = 0; i < segments; i++) {
      const x = 272 + i * 12;
      ctx.fillStyle = color + '30';
      ctx.fillRect(x, 69, 10, 11);
      ctx.fillStyle = color;
      ctx.fillRect(x, 69, 10 * Math.max(0, Math.min(1, ratio * segments - i)), 11);
    }
    ctx.restore();
  }

  /** Dragon Death Animation & Victory System 🎉 */
  function startBossDeathSequence() {
    console.log("💀 Starting boss death sequence...");
    game.bossDefeated = true;
    game.deathAnimationStartTime = performance.now();
    
    // Stop all movement and attacks
    game.playerBullets = [];
    game.enemyBullets = [];
    game.powerUps = [];
    
    // Create initial massive explosion at boss center
    const centerX = game.boss.x + game.boss.w / 2;
    const centerY = game.boss.y + game.boss.h / 2;
    for (let i = 0; i < 15; i++) {
      const angle = (i / 15) * Math.PI * 2;
      const distance = 20 + Math.random() * 30;
      const expX = centerX + Math.cos(angle) * distance;
      const expY = centerY + Math.sin(angle) * distance;
      game.explosions.push(createExplosion(expX, expY, '#FF6600', 25 + Math.random() * 15));
    }
  }

  function updateBossDeathAnimation(nowMs, delta) {
    if (!game.bossDefeated) return;
    
    const elapsed = nowMs - game.deathAnimationStartTime;
    
    // Phase 1: Continuous explosions (0-3 seconds)
    if (elapsed < 3000 && game.boss) {
      // Create random explosions on the dragon
      if (Math.random() < 1 - 0.7 ** (delta * 60)) {
        const expX = game.boss.x + Math.random() * game.boss.w;
        const expY = game.boss.y + Math.random() * game.boss.h;
        const colors = ['#FF6600', '#FF0000', '#FFAA00', '#FF4500'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        game.explosions.push(createExplosion(expX, expY, color, 15 + Math.random() * 10));
      }
      
      // Dragon shaking effect
      game.boss.x += (Math.random() - 0.5) * 4;
      game.boss.y += (Math.random() - 0.5) * 2;
    }
    
    // Phase 2: Final mega explosion and disappear (3-4 seconds)
    else if (elapsed >= 3000 && elapsed < 4000 && game.boss) {
      if (!game.boss.finalExplosion) {
        game.boss.finalExplosion = true;
        // Create massive final explosion
        const centerX = game.boss.x + game.boss.w / 2;
        const centerY = game.boss.y + game.boss.h / 2;
        
        for (let ring = 0; ring < 3; ring++) {
          const radius = (ring + 1) * 40;
          const count = (ring + 1) * 8;
          for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const expX = centerX + Math.cos(angle) * radius;
            const expY = centerY + Math.sin(angle) * radius;
            setTimeout(() => {
              game.explosions.push(createExplosion(expX, expY, '#FFAA00', 30));
            }, ring * 100);
          }
        }
        
      }
      if (elapsed >= 3500) game.boss = null;
    }

    // Phase 3: Start victory screen (4-10 seconds) 
    else if (elapsed >= 4000 && elapsed < 10000) {
      if (!game.victoryScreen) {
        console.log("🎉 Victory screen activated at", elapsed, "ms");
        game.victoryScreen = true;
        game.victoryStartTime = nowMs;
      }
    }
    
    // Phase 4: Start fade transition after celebrating victory (10+ seconds)
    else if (elapsed >= 10000 && !game.fadeOut) {
      console.log("🌅 Starting fade transition at", elapsed, "ms");
      startFadeTransition();
    }
  }

  function drawBossDeathAnimation(nowMs) {
    if (!game.bossDefeated) return;
    
    const elapsed = nowMs - game.deathAnimationStartTime;
    
    // Draw the dying dragon with effects (if boss still exists)
    if (elapsed < 3500 && game.boss) { // Dragon visible during death throes
      ctx.save();
      
      // Flickering and color effects
      const flicker = Math.sin(elapsed * 0.01) * 0.5 + 0.5;
      ctx.globalAlpha = 0.3 + flicker * 0.7;
      
      // Red death tint
      ctx.filter = 'hue-rotate(0deg) saturate(200%) brightness(150%) contrast(150%)';
      
      // Dragon death emoji with scaling effect
      const scale = 1 + Math.sin(elapsed * 0.005) * 0.3;
      const fontSize = game.boss.h * scale;
      
      ctx.font = `${fontSize}px ${ICON_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillText('💀', game.boss.x + game.boss.w/2 + 3, game.boss.y + game.boss.h/2 + 3);
      
      // Dying dragon
      ctx.fillStyle = '#FF0000';
      ctx.fillText('💀', game.boss.x + game.boss.w/2, game.boss.y + game.boss.h/2);
      
      ctx.restore();
    }
  }

  function drawVictoryScreen(nowMs) {
    if (!game.victoryScreen) return;
    
    const elapsed = nowMs - game.victoryStartTime;
    
    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    
    // Victory title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Animated title
    const titlePulse = 1 + Math.sin(elapsed * 0.003) * 0.1;
    ctx.font = `${32 * titlePulse}px ${ARCADE_FONT}`;
    ctx.fillStyle = '#FFD700';
    ctx.strokeStyle = '#FF6600';
    ctx.lineWidth = 3;
    
    const title = '🎉 VICTORY! 🎉';
    ctx.strokeText(title, WORLD.width / 2, 120);
    ctx.fillText(title, WORLD.width / 2, 120);
    
    // Subtitle
    ctx.font = `16px ${ARCADE_FONT}`;
    ctx.fillStyle = '#00FF88';
    ctx.fillText('🐉 CYBER DRAGON DEFEATED! 🐉', WORLD.width / 2, 170);
    
    // Game statistics
    const gameTime = Math.floor(game.elapsedMs / 1000);
    const minutes = Math.floor(gameTime / 60);
    const seconds = gameTime % 60;
    const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    // Calculate auto-restart countdown (6 seconds total for victory screen)
    const victoryDuration = 6000; // 6 seconds
    const timeUntilRestart = Math.max(0, victoryDuration - elapsed);
    const secondsLeft = Math.ceil(timeUntilRestart / 1000);
    
    const restartMessage = timeUntilRestart > 0 
      ? `Restarting in ${secondsLeft} seconds...`
      : 'Restarting now...';
      
    const skipMessage = timeUntilRestart > 1000 ? 'Press R to restart immediately' : '';
      
    const stats = [
      '🏆 MISSION ACCOMPLISHED! 🏆',
      '',
      `Final Score: ${game.score.toLocaleString()}`,
      `High Score: ${game.highScore.toLocaleString()}`,
      `Waves Completed: ${game.wave}`,
      `Time Played: ${timeStr}`,
      `Lives Remaining: ${game.lives}`,
      '',
      '🛡️ The network is secure! 🛡️',
      'All cyber threats neutralized!',
      '',
      restartMessage,
      skipMessage
    ].filter(line => line !== ''); // Remove empty skip message when not needed
    
    ctx.font = `12px ${ARCADE_FONT}`;
    let yPos = 220;
    
    for (const line of stats) {
      if (line === '🏆 MISSION ACCOMPLISHED! 🏆') {
        ctx.fillStyle = '#FFD700';
        ctx.font = `16px ${ARCADE_FONT}`;
      } else if (line.startsWith('Final Score') || line.startsWith('High Score')) {
        ctx.fillStyle = '#00FFFF';
        ctx.font = `14px ${ARCADE_FONT}`;
      } else if (line === '' || line.includes('secure') || line.includes('neutralized')) {
        ctx.fillStyle = '#00FF88';
        ctx.font = `12px ${ARCADE_FONT}`;
      } else if (line.includes('Restarting')) {
        ctx.fillStyle = timeUntilRestart > 3000 ? '#00FF88' : '#FF6600';
        ctx.font = `14px ${ARCADE_FONT}`;
        // Pulsing effect for countdown - faster pulse when almost done
        const pulseSpeed = timeUntilRestart < 3000 ? 0.01 : 0.005;
        const pulse = 0.7 + Math.sin(elapsed * pulseSpeed) * 0.3;
        ctx.globalAlpha = pulse;
      } else if (line.includes('Press R to restart')) {
        ctx.fillStyle = '#AAAAAA';
        ctx.font = `10px ${ARCADE_FONT}`;
        // Subtle pulse for restart instruction
        const restartPulse = 0.6 + Math.sin(elapsed * 0.003) * 0.2;
        ctx.globalAlpha = restartPulse;
      } else {
        ctx.fillStyle = '#CCCCCC';
        ctx.font = `12px ${ARCADE_FONT}`;
      }
      
      ctx.fillText(line, WORLD.width / 2, yPos);
      ctx.globalAlpha = 1; // Reset alpha
      yPos += line === '' ? 10 : 28;
    }
    
    // Particle effects
    if (elapsed < 10000) { // Show particles for first 10 seconds
      for (let i = 0; i < 5; i++) {
        const x = Math.random() * WORLD.width;
        const y = Math.random() * WORLD.height;
        const alpha = Math.random() * 0.5 + 0.3;
        
        ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    ctx.restore();
  }

  /** Fade Transition System 🌅 */
  function startFadeTransition() {
    console.log("🎬 Starting fade transition...");
    if (game.soundEnabled) {
      audio.createSound(440, 0.3, 'sine', 0.1); // Gentle transition sound
    }
    game.fadeOut = true;
    game.fadeStartTime = performance.now();
  }

  function updateFadeTransition(nowMs) {
    if (!game.fadeOut) return;
    
    const elapsed = nowMs - game.fadeStartTime;
    const fadeDuration = 2000; // 2 seconds fade
    
    if (elapsed >= fadeDuration) {
      console.log("🔄 Fade complete, initializing fresh game...");
      // Fade is complete, initialize fresh game
      initializeGameFromScratch();
    }
  }

  function drawFadeOverlay(nowMs) {
    if (!game.fadeOut) return;
    
    const elapsed = nowMs - game.fadeStartTime;
    const fadeDuration = 2000; // 2 seconds
    
    // Calculate fade alpha (0 to 1)
    let fadeAlpha = Math.min(1, elapsed / fadeDuration);
    
    // Draw fade overlay
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.restore();
  }

  function initializeGameFromScratch() {
    // Complete game reset as if first time starting
    console.log("🚀 Initializing fresh game...");
    
    // Clear all canvas effects and filters
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    
    // Reset all game state to initial values
    game.player = createPlayer();
    game.playerBullets = [];
    game.enemyBullets = [];
    game.formation = createFormation(1);
    game.explosions = [];
    game.powerUps = [];
    game.notifications = [];
    game.ally = null;
    game.laserBeam = null;
    game.boss = null;
    
    // Reset core game values
    game.score = 0;
    game.lives = GAME_RULES.initialLives;
    game.wave = 1;
    game.wildcard = createWildcardSchedule();
    game.lastEnemyFireMs = 0;
    game.paused = false;
    audio.syncOutput();
    game.gameOver = false;
    game.gameplayStarted = false; // Reset gameplay tracking
    
    // Reset all victory and transition states
    game.bossDefeated = false;
    game.deathAnimationStartTime = 0;
    game.victoryScreen = false;
    game.victoryStartTime = 0;
    game.fadeOut = false;
    game.fadeStartTime = 0;
    game.elapsedMs = 0;
    
    input.clear();
    audio.stopBackgroundMusic();
    console.log("✅ Fresh game initialization complete!");
  }

  const displays = {
    arcade: {
      sky: '#091936', floor: '#040914', haze: '#41368655', panel: '#0c1c32',
      accent: '#64ffc4', secondary: '#63dcff', record: '#ffda70', life: '#ff7184',
    },
    radar: {
      sky: '#031611', floor: '#03110d', haze: '#0f663735', panel: '#062218',
      accent: '#acff82', secondary: '#69efbd', record: '#dcffab', life: '#bdff60',
    },
    sunset: {
      sky: '#120e30', floor: '#391636', haze: '#912c774a', panel: '#291438',
      accent: '#ffb968', secondary: '#ff82cc', record: '#ffe599', life: '#ff7096',
    },
  };
  let display = displays.arcade;
  const styleButtons = document.querySelectorAll('[data-style]');
  function selectDisplay(name) {
    display = displays[name];
    document.body.dataset.display = name;
    for (const button of styleButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.style === name));
    }
  }

  for (const button of styleButtons) {
    button.addEventListener('click', event => {
      selectDisplay(button.dataset.style);
      if (event.detail > 0) button.blur();
      try {
        localStorage.setItem('cyberDefendersDisplay', button.dataset.style);
      } catch {
        // The display can still be changed with browser storage disabled.
      }
    });
  }
  try {
    const saved = localStorage.getItem('cyberDefendersDisplay');
    if (Object.hasOwn(displays, saved)) selectDisplay(saved);
  } catch {
    // Default to Arcade when storage is unavailable.
  }

  function drawRadar() {
    ctx.save();
    ctx.translate(400, 320);
    ctx.strokeStyle = '#61ffb41c';
    ctx.beginPath();
    for (let r = 80; r <= 400; r += 80) {
      ctx.moveTo(r, 0);
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
    ctx.moveTo(-400, 0);
    ctx.lineTo(400, 0);
    ctx.moveTo(0, -320);
    ctx.lineTo(0, 280);
    ctx.stroke();
    ctx.rotate(game.elapsedMs * 0.0006);
    const sweep = ctx.createLinearGradient(0, -100, 0, 0);
    sweep.addColorStop(0, '#62ffa000');
    sweep.addColorStop(1, '#62ffa018');
    ctx.fillStyle = sweep;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(480, -160);
    ctx.lineTo(480, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawSunset() {
    const horizon = 446;
    const sun = ctx.createLinearGradient(0, 350, 0, horizon);
    sun.addColorStop(0, '#ff984c55');
    sun.addColorStop(1, '#ff357a22');
    ctx.fillStyle = sun;
    for (let y = -80; y < 16; y += 8) {
      const half = Math.round(Math.sqrt(80 ** 2 - y ** 2));
      ctx.fillRect(400 - half, horizon - 16 + y, half * 2, y < -32 ? 7 : 4);
    }
    ctx.fillStyle = '#180f2d';
    ctx.fillRect(0, horizon, WORLD.width, WORLD.height - horizon);
    ctx.strokeStyle = '#ff63be35';
    ctx.beginPath();
    for (let x = -800; x <= 800; x += 80) {
      ctx.moveTo(400 + x / 3, horizon);
      ctx.lineTo(400 + x, WORLD.height);
    }
    for (const y of [0, 8, 20, 38, 65, 104, 153]) {
      ctx.moveTo(0, horizon + y);
      ctx.lineTo(WORLD.width, horizon + y);
    }
    ctx.stroke();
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
    g.addColorStop(0, display.sky);
    g.addColorStop(1, display.floor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    const haze = ctx.createRadialGradient(580, 300, 10, 580, 300, 420);
    haze.addColorStop(0, display.haze);
    haze.addColorStop(1, '#17203b00');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    if (display === displays.radar) drawRadar();
    if (display === displays.sunset) drawSunset();
    for (const star of stars) {
      ctx.fillStyle = star.s > 0.45 ? display.secondary : display.secondary + '60';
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
      powerUps: new Set(), // Active power-ups
      shieldHits: 0, // Shield strength
      maxShieldHits: 3,
      laserShots: 0,
      laserChargeMs: 0,
      mysteryShots: [],
      blast: null,
      overdriveMs: 0,
      twinCooldownMs: 0,
    };
  }

  /** Ally System */
  function createAlly() {
    return {
      x: game.player.x - 60,
      y: game.player.y,
      w: 40,
      h: 16,
      speed: GAME_RULES.playerSpeed * 1.2,
      cooldownMs: 0,
      active: true,
      timeRemaining: GAME_RULES.allyDuration,
      flashFrames: 0,
    };
  }

  function updateAlly(ally, delta) {
    if (!ally.active) return;
    
    // Count down ally duration
    ally.timeRemaining -= delta * 1000;
    if (ally.timeRemaining <= 0) {
      ally.active = false;
      return;
    }
    
    // Follow player with offset
    const targetX = game.player.x - 60;
    const targetY = game.player.y;
    const dx = targetX - ally.x;
    const dy = targetY - ally.y;
    
    // Smooth movement towards target
    ally.x += dx * delta * 3;
    ally.y += dy * delta * 3;
    
    // Keep ally on screen
    ally.x = Math.max(10, Math.min(WORLD.width - ally.w - 10, ally.x));
    ally.y = Math.max(50, Math.min(WORLD.height - ally.h - 10, ally.y));
    
    // Ally shooting
    if (ally.cooldownMs > 0) ally.cooldownMs -= delta * 1000;
    
    const shotCooldown = GAME_RULES.allyShotCooldownMs;
    if (ally.cooldownMs <= 0) {
      game.playerBullets.push(createShot('ally', ally.x + ally.w / 2, ally.y));
      ally.cooldownMs = shotCooldown;
    }
    
    if (ally.flashFrames > 0) ally.flashFrames -= delta * 60;
  }

  function drawAlly(ally) {
    if (!ally.active) return;
    
    ctx.save();
    ctx.globalAlpha = Math.min(1, ally.timeRemaining / 1000);
    drawFighter(ally, '#54cfff');

    // Draw time remaining indicator
    const timeBarWidth = ally.w;
    const timeBarHeight = 2;
    const timePercentage = ally.timeRemaining / GAME_RULES.allyDuration;
    
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(ally.x, ally.y - 8, timeBarWidth, timeBarHeight);
    ctx.fillStyle = '#00CCFF';
    ctx.fillRect(ally.x, ally.y - 8, timeBarWidth * timePercentage, timeBarHeight);
    
    ctx.restore();
  }

  // Speeds are pixels per second. Positive vertical speeds travel toward the player.
  const shotTypes = {
    normal:    { w: 4, h: 12, vy: -580, color: '#59ffbf', damage: 2, cooldownMs: 180 },
    ally:      { w: 4, h: 9,  vy: -480, color: '#54cfff', damage: 1 },
    plasma:    { w: 6, h: 12, vy: -550, color: '#ffcb53', damage: 1 },
    piercing:  { w: 5, h: 16, vy: -480, color: '#ff71f5', damage: 5, cooldownMs: 320, piercing: true },
    explosive: { w: 9, h: 9,  vy: -340, color: '#ff993b', damage: 10, cooldownMs: 520, explosive: true },
    dart:      { w: 6, h: 12, vy: 280, color: '#ff5269' },
    wave:      { w: 9, h: 9,  vy: 225, color: '#d38aff' },
    dragon:    { w: 7, h: 12, vy: 300, color: '#ff682f' },
    firebomb:  { w: 16, h: 16, vy: 168, color: '#ff5200' },
    missile:   { w: 8, h: 16, vy: 175, color: '#ff4757' },
  };

  const laserSpec = { width: 20, duration: 150, damage: 12, cooldownMs: 600, chargeMs: 1000 };

  function createShot(type, centerX, muzzleY, vx = 0, speedScale = 1) {
    const spec = shotTypes[type];
    return {
      ...spec, type, vx, vy: spec.vy * speedScale, life: 0,
      hitEnemies: spec.piercing ? new Set() : null,
      x: centerX - spec.w / 2,
      y: muzzleY - (spec.vy < 0 ? spec.h : 0),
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
      health: t.maxHealth,
      alive: true,
      flashFrames: 0,
    };
  }

  /** Enemy formation */
  function createFormation(wave) {
    const progress = Math.min(1, (wave - 1) / (GAME_RULES.bossWave - 2));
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
      speed: GAME_RULES.formationMoveSpeed + 3 + progress * 72,
      fireIntervalMs: GAME_RULES.enemyFireIntervalMs - progress * 600,
      shotSpeedScale: 1 + progress * 0.28,
      shotsFired: 0,
    };
  }

  const scoreKey = 'cyberDefendersHighScore';

  function loadHighScore() {
    try {
      const score = Number(localStorage.getItem(scoreKey));
      return Number.isFinite(score) && score > 0 ? score : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore() {
    game.highScore = Math.max(game.highScore, loadHighScore());
    if (game.score <= game.highScore) return;
    game.highScore = game.score;
    try {
      localStorage.setItem(scoreKey, String(game.highScore));
    } catch {
      // Keep the session record when browser storage is unavailable.
    }
  }

  const game = {
    player: createPlayer(),
    playerBullets: [],
    enemyBullets: [],
    formation: createFormation(1),
    explosions: [],
    powerUps: [], // Falling power-ups
    notifications: [], // Power-up pickup notifications
    ally: null, // Current ally (if any)
    laserBeam: null, // Active laser beam
    boss: null, // Current boss (if any)
    score: 0,
    highScore: loadHighScore(),
    lives: GAME_RULES.initialLives,
    wave: 1,
    wildcard: createWildcardSchedule(),
    lastEnemyFireMs: 0,
    paused: false,
    backgrounded: false,
    gameOver: false,
    soundEnabled: true, // Sound toggle state
    musicDisabled: false, // Background music toggle (separate from sound effects)
    gameplayStarted: false, // Track if player has begun playing (for banner fade)
    // Victory sequence states
    bossDefeated: false,
    deathAnimationStartTime: 0,
    victoryScreen: false,
    victoryStartTime: 0,
    elapsedMs: 0,
    // Fade transition states
    fadeOut: false,
    fadeStartTime: 0,
  };

  const audio = createGameAudio(game);
  const input = bindGameInput(handleCommand, audio.unlock, active => {
    game.backgrounded = !active;
    if (!active && game.gameplayStarted && !game.gameOver && !game.bossDefeated) {
      game.paused = true;
      game.player.laserChargeMs = 0;
    }
    audio.syncOutput();
  });

  /** UI drawing */
  const heart = [0b0110110, 0b1111111, 0b1111111, 0b0111110, 0b0011100, 0b0001000];

  function drawHUD() {
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = display.panel;
    ctx.fillRect(0, 0, WORLD.width, 58);
    ctx.fillStyle = display.secondary + '55';
    ctx.fillRect(0, 57, WORLD.width, 1);
    for (const x of [152, 246, 554, 648]) ctx.fillRect(x, 12, 1, 34);

    function label(x, title, align = 'center') {
      ctx.textAlign = align;
      ctx.font = `9px ${ARCADE_FONT}`;
      ctx.fillStyle = display.secondary;
      ctx.fillText(title, x, 15);
    }

    function score(x, title, value, color, align) {
      label(x, title, align);
      ctx.font = `16px ${ARCADE_FONT}`;
      ctx.fillStyle = color;
      ctx.shadowBlur = 7;
      ctx.shadowColor = color + '66';
      ctx.fillText(String(value).padStart(6, '0'), x, 37, 124);
      ctx.shadowBlur = 0;
    }
    score(16, 'SCORE', game.score, display.accent, 'left');
    score(784, 'HI-SCORE', game.highScore, display.record, 'right');

    label(199, 'LIVES');
    ctx.fillStyle = display.life;
    const count = game.lives > 4 ? 1 : game.lives;
    const start = game.lives > 4 ? 173 : 199 - count * 9;
    for (let i = 0; i < count; i++) {
      for (let row = 0; row < heart.length; row++) {
        for (let col = 0; col < 7; col++) {
          if (heart[row] & (1 << col)) ctx.fillRect(start + i * 18 + col * 2, 31 + row * 2, 2, 2);
        }
      }
    }
    if (game.lives > 4 || !game.lives) {
      ctx.font = `12px ${ARCADE_FONT}`;
      ctx.fillText(game.lives ? 'x' + game.lives : '0', game.lives ? 209 : 199, 38);
    }

    label(601, 'SOUND');
    const audible = game.soundEnabled && !game.paused && !game.backgrounded;
    ctx.fillStyle = audible ? display.accent : '#97a0aa';
    ctx.font = `11px ${ARCADE_FONT}`;
    ctx.fillText(audible ? 'ON' : 'OFF', 613, 38);
    for (let i = 0; i < 4; i++) {
      const height = audible ? 4 + 3 * i : 2;
      ctx.fillRect(571 + i * 5, 44 - height, 3, height);
    }

    if (game.paused || !game.notifications.length) {
      ctx.font = `14px ${ARCADE_FONT}`;
      ctx.fillStyle = display.secondary;
      ctx.fillText('WAVE ' + String(game.wave).padStart(2, '0'), 400, 21);
      for (let i = 0; i < GAME_RULES.bossWave; i++) {
        ctx.fillStyle = i < game.wave ? display.accent : display.secondary + '35';
        ctx.fillRect(291 + i * 11, 36, 8, 5);
      }
    }
    ctx.restore();
  }

  function drawBanner(text, subtext) {
    ctx.save();
    ctx.fillStyle = display.panel + 'f5';
    ctx.fillRect(138, 246, 524, 108);
    ctx.fillStyle = display.secondary;
    for (const x of [138, 662]) {
      for (const y of [246, 354]) {
        ctx.fillRect(x, y, x < 400 ? 24 : -24, 3);
        ctx.fillRect(x, y, 3, y < 300 ? 16 : -16);
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = display.accent;
    ctx.font = `21px ${ARCADE_FONT}`;
    ctx.fillText(text, 400, 285);
    ctx.fillStyle = '#e3edff';
    ctx.font = `11px ${ARCADE_FONT}`;
    ctx.fillText(subtext, 400, 322);
    ctx.restore();
  }

  /** Rendering helpers */
  function drawFighter(ship, color) {
    const x = Math.round(ship.x + ship.w / 2);
    const y = Math.round(ship.y);
    const flame = 4 + Math.round(3 * Math.sin(game.elapsedMs * 0.028));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(ship.w / 50, ship.h / 20);
    ctx.fillStyle = ship.flashFrames > 0 ? '#fff' : color;
    ctx.fillRect(-3, -5, 6, 24);
    ctx.fillRect(-7, 3, 14, 14);
    ctx.fillRect(-16, 9, 32, 8);
    ctx.fillRect(-24, 13, 48, 5);
    for (const side of [-1, 1]) {
      ctx.fillStyle = color;
      ctx.fillRect(side * 21 - 3, 5, 6, 15);
      ctx.fillStyle = '#173450';
      ctx.fillRect(side * 12 - 4, 13, 8, 6);
      ctx.fillStyle = '#55dfff';
      ctx.fillRect(side * 12 - 3, 19, 6, flame);
      ctx.fillStyle = '#f4ffea';
      ctx.fillRect(side * 12 - 2, 19, 4, 3);
      if (ship.overdriveMs > 0) {
        ctx.fillStyle = '#ffce56';
        ctx.fillRect(side * 21 - 2, -3, 4, 13);
      }
    }
    ctx.fillStyle = '#123056';
    ctx.fillRect(-4, 5, 8, 9);
    ctx.fillStyle = '#e2ffff';
    ctx.fillRect(-2, 4, 4, 6);
    ctx.restore();
  }

  function drawPlayer() {
    const p = game.player;
    if (p.laserChargeMs > 0 && !game.gameOver && !game.bossDefeated) {
      const charge = p.laserChargeMs / laserSpec.chargeMs;
      ctx.save();
      ctx.fillStyle = '#14213b';
      ctx.fillRect(p.x - 2, p.y - 30, p.w + 4, 8);
      ctx.fillStyle = p.cooldownMs > 0 ? '#9aa7ba' : charge === 1 ? '#fff891' : '#ff734d';
      ctx.fillRect(p.x, p.y - 28, p.w * charge, 4);
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y - 6, 2 + 5 * charge, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawFighter(p, pulseMode(p) === 'rapidfire' ? '#ceff67' : '#50f7bb');
  }

  function drawBullet(b) {
    if (b.type === 'missile') return drawMissile(b);
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate(Math.atan2(b.vx || 0, -b.vy));
    ctx.fillStyle = b.color;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 7;
    const radius = b.w / 2;
    const half = b.h / 2;
    if (b.type === 'wave' || b.type === 'explosive' || b.type === 'firebomb') {
      ctx.rotate(game.elapsedMs * 0.005);
      ctx.fillRect(-radius, -radius, b.w, b.w);
      ctx.fillStyle = '#fff2cd';
      ctx.fillRect(-radius / 2, -radius / 2, radius, radius);
      if (b.type === 'wave') {
        ctx.strokeStyle = b.color;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillRect(-1, radius + 1, 2, 3);
        }
      }
    } else {
      ctx.globalAlpha = 0.36;
      ctx.fillRect(-radius / 2, 0, radius, b.h * 1.45);
      ctx.globalAlpha = 1;
      ctx.fillRect(-radius, -half + 2, b.w, b.h - 2);
      if (b.vy > 0 || b.type === 'piercing') {
        ctx.beginPath();
        ctx.moveTo(0, -half - 2);
        ctx.lineTo(-radius - 2, 1);
        ctx.lineTo(radius + 2, 1);
        ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(-1, -half, 2, b.h - 3);
    }
    ctx.restore();
  }

  function drawPowerUp(p) {
    if (p.type.label) {
      ctx.save();
      ctx.shadowColor = p.type.color;
      ctx.shadowBlur = 9 + 4 * Math.sin(p.pulseTime * 0.15);
      drawRoundedRect(p.x, p.y, p.w, p.h, 4, '#10142a', p.type.color);
      ctx.fillStyle = p.type.color;
      ctx.font = `9px ${ARCADE_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.type.label, p.x + p.w / 2, p.y + 13);
      ctx.restore();
      return;
    }
    // Pulsing effect
    const pulseScale = 1 + Math.sin(p.pulseTime * 0.1) * 0.2;
    const size = Math.min(p.w, p.h) * pulseScale;
    
    // Special effects for extra life (ultra rare)
    if (p.type.key === 'extralife') {
      // Extra bright glow and sparkles for extra life
      ctx.save();
      ctx.shadowColor = p.type.color;
      ctx.shadowBlur = 25;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // Rainbow sparkle effect around extra life
      const time = performance.now() * 0.005;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + time;
        const sparkleX = p.x + p.w/2 + Math.cos(angle) * (size * 0.7);
        const sparkleY = p.y + p.h/2 + Math.sin(angle) * (size * 0.7);
        const sparkleSize = 2 + Math.sin(time * 3 + i) * 1;
        
        ctx.fillStyle = `hsl(${(time * 100 + i * 60) % 360}, 100%, 70%)`;
        ctx.beginPath();
        ctx.arc(sparkleX, sparkleY, sparkleSize, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    
    // Background glow
    ctx.save();
    ctx.shadowColor = p.type.color;
    ctx.shadowBlur = p.type.key === 'extralife' ? 25 : 15;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Draw power-up background
    const gradient = ctx.createRadialGradient(p.x + p.w/2, p.y + p.h/2, 0, p.x + p.w/2, p.y + p.h/2, size/2);
    gradient.addColorStop(0, p.type.color + '80');
    gradient.addColorStop(1, p.type.color + '20');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x + p.w/2, p.y + p.h/2, size/2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw emoji
    ctx.font = `${size * 0.7}px ${ICON_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(p.type.emoji, p.x + p.w/2, p.y + p.h/2);
    
    ctx.restore();
  }

  /** Notification System */
  function showNotification(text, color = '#62E9A6') {
    game.notifications = [{
      text,
      x: WORLD.width / 2,
      y: 27,
      color: color,
      alpha: 1.0,
      life: 180, // frames (about 3 seconds at 60fps) - longer duration
      maxLife: 180,
    }];
  }

  function updateNotifications(notifications, delta) {
    for (let i = notifications.length - 1; i >= 0; i--) {
      const notification = notifications[i];
      notification.life -= delta * 60;
      
      // Fade in place inside the HUD
      const lifePercent = notification.life / notification.maxLife;
      notification.alpha = Math.max(0, lifePercent);
      
      if (notification.life <= 0) {
        notifications.splice(i, 1);
      }
    }
  }

  function drawNotifications(notifications) {
    for (const notification of notifications) {
      ctx.save();
      ctx.globalAlpha = notification.alpha;
      
      // Set font first to measure text correctly
      ctx.font = `10px ${ARCADE_FONT}`;
      
      // Draw background box for better readability
      const textMetrics = ctx.measureText(notification.text);
      const boxWidth = Math.min(300, textMetrics.width + 40);
      const boxHeight = 38;
      
      drawRoundedRect(
        notification.x - boxWidth/2, 
        notification.y - boxHeight/2, 
        boxWidth, 
        boxHeight, 
        8, 
        'rgba(0,0,0,0.85)', 
        notification.color
      );
      
      // Draw the text
      ctx.fillStyle = notification.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Add dark text shadow for contrast
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;
      
      ctx.fillText(notification.text, notification.x, notification.y, boxWidth - 40);
      ctx.restore();
    }
  }

  const lights = document.querySelectorAll('[data-system]');
  const fireHint = document.getElementById('fireHint');

  function updateCockpit() {
    const p = game.player;
    const weapon = currentWeapon(p);
    const offline = game.gameOver || game.bossDefeated;
    const label = weapon === 'powerlaser' ? 'HOLD / RELEASE:' : 'SHOOT:';
    if (fireHint.textContent !== label) fireHint.textContent = label;
    for (const light of lights) {
      const key = light.dataset.system;
      let active = key === weapon || p.powerUps.has(key);
      let value = '';
      if (key === 'overdrive' || key === 'ally') {
        const ms = key === 'overdrive' ? p.overdriveMs : game.ally?.timeRemaining;
        active = ms > 0;
        if (active) value = (Math.ceil(ms / 100) / 10).toFixed(1) + 's';
      } else if (key === 'powerlaser' && active) {
        value = String(p.laserShots);
      } else if (key === 'shield' && active) {
        value = (p.maxShieldHits - p.shieldHits) + '/' + p.maxShieldHits;
      } else if (fireModes.includes(key)) {
        active = pulseMode(p) === key;
      }

      const status = active && !offline ? value || 'ON' : 'OFF';
      if (light.lastElementChild.textContent !== status) {
        light.lastElementChild.textContent = status;
        light.classList.toggle('lit', status !== 'OFF');
      }
    }
  }

  function drawExpiryAlerts() {
    if (game.paused || game.gameOver || game.bossDefeated) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `32px ${ARCADE_FONT}`;
    let y = 340;
    function countdown(label, ms, color) {
      if (!(ms > 0 && ms <= 2000)) return;
      ctx.globalAlpha = 0.22 + 0.14 * ((ms % 1000) / 1000);
      ctx.fillStyle = color;
      ctx.fillText(`${label}  ${Math.ceil(ms / 1000)}s`, WORLD.width / 2, y);
      y += 48;
    }
    countdown('OVERDRIVE', game.player.overdriveMs, '#ffce56');
    countdown('WINGMAN', game.ally?.timeRemaining, '#60dbff');
    ctx.restore();
  }

  function drawShield() {
    const p = game.player;
    if (!p.powerUps.has('shield')) return;
    ctx.save();
    ctx.strokeStyle = '#65cdff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Each row is a 9-bit silhouette. The lower row alternates with the engine pulse.
  const sprites = {
    bot:        [0x044, 0x0fe, 0x1ff, 0x155, 0x1ff, 0x0ba, 0x082],
    worm:       [0x180, 0x0c3, 0x067, 0x03d, 0x01f, 0x067, 0x0c0],
    virus:      [0x092, 0x054, 0x0fe, 0x1bb, 0x0fe, 0x054, 0x092],
    malware:    [0x07c, 0x0fe, 0x1ff, 0x111, 0x0ee, 0x07c, 0x054],
    trojan:     [0x066, 0x07e, 0x0ee, 0x1fe, 0x184, 0x03e, 0x07f],
    ransomware: [0x038, 0x044, 0x044, 0x0fe, 0x0ee, 0x0ee, 0x0fe],
    spyware:    [0x010, 0x07c, 0x0c6, 0x193, 0x0c6, 0x07c, 0x010],
    rootkit:    [0x010, 0x0d6, 0x07c, 0x1c7, 0x07c, 0x0d6, 0x010],
  };

  function drawEnemy(e) {
    const rows = sprites[e.type.key];
    const pixel = Math.floor(e.w / 9);
    const x = Math.round(e.x + (e.w - 9 * pixel) / 2);
    const y = Math.round(e.y + (e.h - 7 * pixel) / 2);
    const pulse = Math.sin(game.elapsedMs * 0.007 + e.x * 0.02);
    const ratio = e.health / e.type.maxHealth;
    const damageColor = ratio <= 1 / 3 ? '#ff6845' : '#ffda5c';
    const color = ratio < 1 ? damageColor : e.type.color;
    ctx.fillStyle = color + '18';
    ctx.fillRect(e.x, e.y, e.w, e.h);
    for (let row = 0; row < rows.length; row++) {
      ctx.fillStyle = row >= 5 && ratio === 1 ? e.type.secondaryColor : color;
      if (row === 0 || e.flashFrames > 0) ctx.fillStyle = '#ecffff';
      for (let col = 0; col < 9; col++) {
        if (rows[row] & (1 << (8 - col))) {
          ctx.fillRect(x + col * pixel, y + row * pixel, pixel, pixel);
        }
      }
    }
    if (ratio < 1) {
      ctx.fillStyle = '#394655';
      ctx.fillRect(x, y - 4, 9 * pixel, 2);
      ctx.fillStyle = color;
      ctx.fillRect(x, y - 4, Math.ceil(9 * pixel * ratio), 2);
    }
    ctx.fillStyle = color;
    ctx.fillRect(x + 3 * pixel, y + 7 * pixel + 1, 3 * pixel, 1.5 + pulse);
  }

  /** Input -> Player updates */
  function updatePlayer(delta, pressedKeys, fireReleased) {
    const p = game.player;
    let move = 0;
    if (pressedKeys.has('arrowleft') || pressedKeys.has('a')) move -= 1;
    if (pressedKeys.has('arrowright') || pressedKeys.has('d')) move += 1;
    
    // Apply speed boost
    const currentSpeed = p.powerUps.has('speed') ? p.speed * 1.5 : p.speed;
    p.x += move * currentSpeed * delta;
    p.x = Math.max(10, Math.min(WORLD.width - p.w - 10, p.x));

    if (p.overdriveMs > 0) {
      p.twinCooldownMs -= delta * 1000;
      if (p.twinCooldownMs <= 0) {
        for (const side of [-1, 1]) {
          game.playerBullets.push(createShot('plasma', p.x + p.w / 2 + side * 20, p.y, side * 35));
        }
        p.twinCooldownMs += 320;
      }
      p.overdriveMs = Math.max(0, p.overdriveMs - delta * 1000);
    }

    if (p.cooldownMs > 0) p.cooldownMs -= delta * 1000;
    if (!pressedKeys.has(' ')) p.cooldownMs = Math.max(0, p.cooldownMs);

    const weapon = currentWeapon(p);
    let fire = pressedKeys.has(' ');
    if (weapon === 'powerlaser') {
      if (fire && !fireReleased) {
        p.laserChargeMs = Math.min(laserSpec.chargeMs, p.laserChargeMs + delta * 1000);
      }
      fire = fireReleased;
    }
    if (fire && p.cooldownMs <= 0) {
      const spec = weapon === 'powerlaser' ? laserSpec : shotTypes[weapon];
      shootPlayerBullets(weapon);
      p.cooldownMs += spec.cooldownMs * (pulseMode(p) === 'rapidfire' ? 0.5 : 1);
      audio.playShootSound();
    }

    if (fireReleased || !pressedKeys.has(' ')) p.laserChargeMs = 0;
    if (p.flashFrames > 0) p.flashFrames -= delta * 60;
  }

  const primaryWeapons = ['powerlaser', 'piercing', 'explosive'];

  const fireModes = ['rapidfire', 'tripleshot', 'multishot'];

  function pulseMode(player) {
    if (currentWeapon(player) !== 'normal') return null;
    return fireModes.find(mode => player.powerUps.has(mode));
  }

  function currentWeapon(player) {
    return primaryWeapons.find(key => player.powerUps.has(key)) ?? 'normal';
  }

  function equipWeapon(player, key) {
    for (const weapon of primaryWeapons) player.powerUps.delete(weapon);
    if (key !== 'powerlaser') player.laserChargeMs = 0;
    player.laserShots = key === 'powerlaser' ? 3 + Math.floor(Math.random() * 8) : 0;
    player.powerUps.add(key);
  }

  function shootPlayerBullets(weapon) {
    const p = game.player;
    const center = p.x + p.w / 2;
    if (weapon === 'powerlaser') {
      game.laserBeam = createLaserBeam(center, p.y, p.laserChargeMs / laserSpec.chargeMs);
      p.laserShots--;
      if (p.laserShots === 0) p.powerUps.delete('powerlaser');
      return;
    }

    const mode = pulseMode(p);
    const spread = mode === 'multishot' ? 2 : mode === 'tripleshot' ? 1 : 0;
    const angleStep = spread === 2 ? 0.21 : 0.12;
    for (let i = -spread; i <= spread; i++) {
      const angle = i * angleStep;
      const vx = Math.sin(angle) * Math.abs(shotTypes[weapon].vy);
      game.playerBullets.push(createShot(weapon, center + i * 5, p.y, vx, Math.cos(angle)));
    }
  }

  /** Formation movement and enemy fire */
  function updateFormation(delta, nowMs) {
    const f = game.formation;
    if (!f || !f.enemies || f.enemies.length === 0) return; // Safety check
    
    const alive = f.enemies.filter((e) => e.alive);
    if (alive.length === 0) return;

    const minX = Math.min(...alive.map((e) => e.x));
    const maxX = Math.max(...alive.map((e) => e.x + e.w));
    const leftBound = 10;
    const rightBound = WORLD.width - 10;

    const speedBoost = Math.max(1, 1 + (1 - alive.length / f.enemies.length) * 0.9);
    const travel = f.speed * speedBoost * delta;
    const gap = f.direction > 0 ? rightBound - maxX : minX - leftBound;
    const atWall = travel >= gap;
    const dx = f.direction * Math.min(travel, gap);
    for (const e of alive) {
      e.x += dx;
      if (atWall) e.y += GAME_RULES.formationStepDown;
      if (e.flashFrames > 0) e.flashFrames -= delta * 60;
    }
    if (atWall) f.direction *= -1;

    // Enemy fire logic
    if (nowMs - game.lastEnemyFireMs >= f.fireIntervalMs) {
      const columns = new Map();
      for (const e of alive) {
        const col = Math.round(e.x / 40);
        const current = columns.get(col);
        if (!current || e.y > current.y) columns.set(col, e);
      }
      const shooters = Array.from(columns.values());
      if (shooters.length > 0 && game.enemyBullets.length < GAME_RULES.maxEnemyBullets) {
        const shooter = shooters[Math.floor(Math.random() * shooters.length)];
        const x = shooter.x + shooter.w / 2;
        const y = shooter.y + shooter.h + 2;
        // Darts lead toward the current position once. Orbs weave across the lane.
        const offset = game.player.x + game.player.w / 2 - x;
        const drift = Math.max(-90, Math.min(90, offset * 0.35));
        const type = f.shotsFired % 3 === 2 ? 'wave' : 'dart';
        game.enemyBullets.push(createShot(type, x, y, drift, f.shotSpeedScale));
        f.shotsFired++;
        game.lastEnemyFireMs = nowMs;
      }
    }
  }

  /** Bullets update */
  function updateBullets(delta) {
    for (const b of game.playerBullets) {
      b.y += b.vy * delta;
      if (b.vx) b.x += b.vx * delta; // Handle horizontal movement for spread shots
    }
    for (const b of game.enemyBullets) {
      if (b.type === 'missile') steerMissile(b, delta);
      b.y += b.vy * delta;
      if (b.type === 'wave') {
        b.x += 23 * (Math.sin((b.life + delta) * 7) - Math.sin(b.life * 7));
      }
      if (b.vx) b.x += b.vx * delta;
      b.life += delta;
    }

    game.playerBullets = game.playerBullets.filter((b) => 
      b.y + b.h > 0 && b.x + b.w > 0 && b.x < WORLD.width);
    game.enemyBullets = game.enemyBullets.filter(b => b.y < WORLD.height && b.x + b.w > 0 && b.x < WORLD.width);
  }

  /** Laser Beam System */
  function createLaserBeam(x, y, charge) {
    return {
      x: x,
      y: y,
      width: 6 + (laserSpec.width - 6) * charge,
      damage: Math.round(2 + (laserSpec.damage - 2) * charge),
      endY: 0, // Top of screen
      duration: laserSpec.duration,
      timeRemaining: laserSpec.duration,
      bossDamageRemainder: 0,
      color: '#FF0000',
      glowColor: '#FFAA00',
      intensity: 1.0, // For pulsing effect
      hitEnemies: new Set(), // Track which enemies were hit to prevent multiple hits
    };
  }

  function updateLaserBeam(laser, delta) {
    if (!laser) return null;
    
    const activeMs = Math.min(laser.timeRemaining, delta * 1000);
    handleLaserCollisions(laser, activeMs);
    laser.timeRemaining -= activeMs;
    laser.intensity = Math.max(0.3, laser.timeRemaining / laser.duration);
    return laser.timeRemaining > 0 ? laser : null;
  }

  function drawLaserBeam(laser) {
    if (!laser) return;
    
    const beamWidth = laser.width * laser.intensity;
    const glowWidth = beamWidth * 2;
    
    ctx.save();
    
    // Draw outer glow
    const glowGradient = ctx.createLinearGradient(laser.x - glowWidth/2, 0, laser.x + glowWidth/2, 0);
    glowGradient.addColorStop(0, 'rgba(255, 170, 0, 0)');
    glowGradient.addColorStop(0.3, `rgba(255, 170, 0, ${0.3 * laser.intensity})`);
    glowGradient.addColorStop(0.5, `rgba(255, 0, 0, ${0.6 * laser.intensity})`);
    glowGradient.addColorStop(0.7, `rgba(255, 170, 0, ${0.3 * laser.intensity})`);
    glowGradient.addColorStop(1, 'rgba(255, 170, 0, 0)');
    
    ctx.fillStyle = glowGradient;
    ctx.fillRect(laser.x - glowWidth/2, laser.endY, glowWidth, laser.y - laser.endY);
    
    // Draw core beam
    const coreGradient = ctx.createLinearGradient(laser.x - beamWidth/2, 0, laser.x + beamWidth/2, 0);
    coreGradient.addColorStop(0, 'rgba(255, 0, 0, 0)');
    coreGradient.addColorStop(0.2, `rgba(255, 100, 100, ${0.8 * laser.intensity})`);
    coreGradient.addColorStop(0.5, `rgba(255, 255, 255, ${laser.intensity})`);
    coreGradient.addColorStop(0.8, `rgba(255, 100, 100, ${0.8 * laser.intensity})`);
    coreGradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
    
    ctx.fillStyle = coreGradient;
    ctx.fillRect(laser.x - beamWidth/2, laser.endY, beamWidth, laser.y - laser.endY);
    
    // Add sparks along the beam for extra effect
    const sparkCount = Math.floor(5 * laser.intensity);
    for (let i = 0; i < sparkCount; i++) {
      const sparkY = laser.endY + (laser.y - laser.endY) * Math.random();
      const sparkX = laser.x + (Math.random() - 0.5) * beamWidth;
      const sparkSize = 2 + Math.random() * 3;
      
      ctx.fillStyle = `rgba(255, 255, 200, ${laser.intensity})`;
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, sparkSize, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }

  function handleLaserCollisions(laser, activeMs) {
    const beam = {
      x: laser.x - laser.width / 2, y: laser.endY,
      w: laser.width, h: laser.y - laser.endY,
    };
    hitWildcard(beam);
    if (game.boss && rectsOverlap(beam, game.boss)) {
      // Carry fractional damage across frames for partial beam contact.
      laser.bossDamageRemainder += activeMs * laser.damage / laser.duration;
      const damage = Math.round(laser.bossDamageRemainder);
      laser.bossDamageRemainder -= damage;
      game.boss.health = Math.max(0, game.boss.health - damage);

      // Create explosion effects on boss
      const explosionX = laser.x + Math.random() * laser.width - laser.width / 2;
      const explosionY = game.boss.y + Math.random() * game.boss.h;
      game.explosions.push(createExplosion(explosionX, explosionY, '#FF6600', 20));
      
      if (game.boss.health > 0) {
        audio.playEnemyDestroySound();
      }
    }
    
    // Check collision with regular enemies
    if (!game.formation || !game.formation.enemies) return;
    
    for (const enemy of game.formation.enemies) {
      if (!enemy.alive || laser.hitEnemies.has(enemy)) continue;
      
      if (rectsOverlap(beam, enemy)) {
        laser.hitEnemies.add(enemy);
        damageEnemy(enemy, laser.damage);
      }
    }
  }

  /** Power-Up Management */
  function updatePowerUps(delta) {
    for (const p of game.powerUps) {
      p.y += p.vy * delta;
      p.pulseTime += delta * 60;
    }
    
    // Remove power-ups that have fallen off screen
    game.powerUps = game.powerUps.filter(p => p.y < WORLD.height + 50);
  }

  const mysteryFlightSeconds = 0.5;

  function mysteryTarget(x, y) {
    if (game.boss) return game.boss;
    let nearest = null;
    let distance = Infinity;
    for (const enemy of game.formation.enemies) {
      if (!enemy.alive) continue;
      const gap = Math.hypot(enemy.x + enemy.w / 2 - x, enemy.y + enemy.h / 2 - y);
      if (gap < distance) {
        nearest = enemy;
        distance = gap;
      }
    }
    return nearest;
  }

  function launchMysteryWeapon() {
    const supernova = Math.random() < 0.25;
    const p = game.player;
    const x = p.x + p.w / 2;
    const y = p.y - 6;
    p.mysteryShots.push({
      x, y, supernova, age: 0, target: mysteryTarget(x, y),
      trail: [], color: supernova ? '#ed96ff' : '#ffbb55',
    });
    audio.playShootSound();
  }

  function updateMysteryShots(delta) {
    const shots = game.player.mysteryShots;
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i];
      if (!shot.target?.alive || game.boss) shot.target = mysteryTarget(shot.x, shot.y);
      if (!shot.target) continue;
      const remaining = mysteryFlightSeconds - shot.age;
      const step = Math.min(1, delta / remaining);
      shot.trail.push({ x: shot.x, y: shot.y });
      if (shot.trail.length > 10) shot.trail.shift();
      shot.age += delta;
      shot.x += (shot.target.x + shot.target.w / 2 - shot.x) * step;
      shot.y += (shot.target.y + shot.target.h / 2 - shot.y) * step;
      if (shot.age >= mysteryFlightSeconds) {
        detonateMysteryWeapon(shot);
        shots.splice(i, 1);
      }
    }
  }

  function drawMysteryShot(shot) {
    ctx.save();
    ctx.fillStyle = shot.color;
    for (let i = 0; i < shot.trail.length; i++) {
      const point = shot.trail[i];
      const size = 2 + i;
      ctx.globalAlpha = size / 14;
      ctx.fillRect(point.x - size / 2, point.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.translate(shot.x, shot.y);
    ctx.rotate(shot.age * 10);
    ctx.shadowColor = shot.color;
    ctx.shadowBlur = 12;
    if (shot.supernova) {
      ctx.fillRect(-15, -2, 30, 4);
      ctx.fillRect(-2, -15, 4, 30);
    } else {
      ctx.fillRect(-4, -12, 8, 6);
    }
    ctx.fillRect(-8, -6, 16, 12);
    ctx.fillRect(-6, -8, 12, 16);
    ctx.fillStyle = '#fffbe9';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }

  function detonateMysteryWeapon({ x, y, supernova, color }) {
    const radius = supernova ? Math.hypot(WORLD.width, WORLD.height) : 120;
    const blast = {
      x, y, radius, color, age: 0,
      label: supernova ? 'SUPERNOVA' : 'CLUSTER GRENADE',
    };
    if (supernova) game.enemyBullets.length = 0;
    if (game.boss) {
      const damage = Math.min(game.boss.health, supernova ? 100 : 30);
      game.boss.health -= damage;
      blast.result = `DRAGON -${damage} HP`;
    } else {
      let destroyed = 0;
      for (const enemy of game.formation.enemies) {
        if (!enemy.alive) continue;
        if (Math.hypot(enemy.x + enemy.w / 2 - x, enemy.y + enemy.h / 2 - y) <= radius) {
          damageEnemy(enemy, enemy.health, true);
          destroyed++;
        }
      }
      blast.result = `${destroyed} DESTROYED`;
    }
    game.player.blast = blast;
    game.explosions.push(createExplosion(x, y, color));
    audio.playEnemyDestroySound();
  }

  function drawMysteryBlast(blast) {
    ctx.save();
    ctx.strokeStyle = blast.color;
    const progress = Math.min(1, blast.age / 0.6);
    ctx.globalAlpha = 0.85 * (1 - progress);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(blast.x, blast.y, blast.radius * progress, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = Math.min(0.78, 1.8 - blast.age);
    ctx.fillStyle = blast.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `40px ${ARCADE_FONT}`;
    ctx.shadowColor = '#040914';
    ctx.shadowBlur = 8;
    ctx.fillText(blast.label, WORLD.width / 2, 282);
    ctx.font = `16px ${ARCADE_FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(blast.result, WORLD.width / 2, 315);
    ctx.restore();
  }

  function collectPowerUp(powerUp) {
    const p = game.player;
    
    switch (powerUp.type.key) {
      case 'mystery':
        launchMysteryWeapon();
        break;
      case 'emp':
        for (const shot of game.enemyBullets) {
          game.explosions.push(createExplosion(shot.x, shot.y, powerUp.type.color));
        }
        game.enemyBullets.length = 0;
        p.powerUps.add('shield');
        p.shieldHits = 0;
        showNotification('EMP / SHIELD RESTORED', powerUp.type.color);
        break;
      case 'overdrive':
        p.overdriveMs = 8000;
        p.twinCooldownMs = 0;
        showNotification('OVERDRIVE / TWIN CANNONS', powerUp.type.color);
        break;
      case 'shield':
        p.powerUps.add('shield');
        p.shieldHits = 0; // Reset shield to full strength
        showNotification('🛡️ SHIELD: Absorbs 3 hits', '#4169E1');
        break;
      case 'speed':
        p.powerUps.add('speed');
        showNotification('💨 SPEED: 50% faster movement', '#32CD32');
        break;
      case 'rapidfire':
      case 'tripleshot':
      case 'multishot':
        for (const mode of fireModes) p.powerUps.delete(mode);
        p.powerUps.add(powerUp.type.key);
        break;
      case 'powerlaser':
        equipWeapon(p, 'powerlaser');
        showNotification(`POWER LASER / ${p.laserShots} SHOTS`, powerUp.type.color);
        break;
      case 'piercing':
      case 'explosive':
        equipWeapon(p, powerUp.type.key);
        showNotification(powerUp.type.name.toUpperCase() + ' / ' + powerUp.type.description, powerUp.type.color);
        break;
      case 'ally':
        // Activate ally wingman
        game.ally = createAlly();
        showNotification('👥 WINGMAN: 5-second ally fighter', '#9370DB');
        break;
      case 'extralife':
        // Add extra life
        game.lives += 1;
        showNotification('❤️ EXTRA LIFE: +1 Life gained!', '#FF1493');
        audio.playExtraLifeSound();
        return; // Don't play normal power-up sound
    }
    
    audio.playPowerUpSound();
  }

  /** Collisions */
  function damageEnemy(enemy, damage, splash = false) {
    enemy.health = Math.max(0, enemy.health - damage);
    if (enemy.health > 0) {
      enemy.flashFrames = GAME_RULES.framesForFlash;
      return;
    }

    enemy.alive = false;
    game.score += enemy.type.score * (splash ? 0.5 : 1);
    const x = enemy.x + enemy.w / 2;
    const y = enemy.y + enemy.h / 2;
    game.explosions.push(createExplosion(x, y, enemy.type.color));
    checkRowClear(enemy);
    if (splash) return;
    audio.playEnemyDestroySound();
    if (Math.random() < GAME_RULES.powerUpDropChance) {
      game.powerUps.push(createPowerUpDrop(x - 12, y - 12));
    }
  }

  function applySplashDamage(x, y) {
    const ship = game.wildcard.ship;
    if (ship && Math.hypot(ship.x + ship.w / 2 - x, ship.y + ship.h / 2 - y) < 50) {
      hitWildcard(ship, 50);
    }
    for (const enemy of game.formation?.enemies ?? []) {
      if (!enemy.alive) continue;
      const cx = enemy.x + enemy.w / 2;
      const cy = enemy.y + enemy.h / 2;
      if (Math.hypot(cx - x, cy - y) >= 50) continue;
      damageEnemy(enemy, shotTypes.explosive.damage / 2, true);
    }
  }

  function handleCollisions() {
    // Player vs power-ups
    const p = game.player;
    for (let i = game.powerUps.length - 1; i >= 0; i--) {
      const powerUp = game.powerUps[i];
      if (rectsOverlap({ x: p.x, y: p.y, w: p.w, h: p.h }, 
                       { x: powerUp.x, y: powerUp.y, w: powerUp.w, h: powerUp.h })) {
        collectPowerUp(powerUp);
        game.powerUps.splice(i, 1);
      }
    }

    // Player bullets vs enemies
    for (let i = game.playerBullets.length - 1; i >= 0; i--) {
      const b = game.playerBullets[i];
      const hits = (game.formation?.enemies ?? []).filter(e => e.alive && rectsOverlap(b, e));
      const ship = game.wildcard.ship;
      if (ship && rectsOverlap(b, ship)) hits.push(ship);

      if (game.boss && rectsOverlap(b, game.boss)) hits.push(game.boss);

      // Upward shots reach the lowest edge first.
      hits.sort((a, b) => (b.y + b.h) - (a.y + a.h));
      for (const e of hits) {
        if (e === game.boss) {
          e.health = Math.max(0, e.health - b.damage);
          game.explosions.push(createExplosion(b.x + b.w / 2, b.y + b.h / 2, '#FF6600', 15));
          if (e.health > 0) audio.playEnemyDestroySound();
        } else if (e === ship) {
          hitWildcard(b);
          if (b.explosive) applySplashDamage(ship.x + ship.w / 2, ship.y + ship.h / 2);
        } else {
          if (b.hitEnemies?.has(e)) continue;
          b.hitEnemies?.add(e);
          damageEnemy(e, b.damage);
          if (b.explosive) applySplashDamage(e.x + e.w / 2, e.y + e.h / 2);
        }
        if (!b.piercing || e === game.boss) {
          game.playerBullets.splice(i, 1);
          break;
        }
      }
    }

    // Resolve a lethal boss hit before incoming fire in the same update.
    if (game.boss?.health === 0) return;

    // Enemy bullets vs player and ally
    for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
      const b = game.enemyBullets[i];
      let bulletHit = false;
      
      // Check collision with player
      if (rectsOverlap({ x: b.x, y: b.y, w: b.w, h: b.h }, { x: p.x, y: p.y, w: p.w, h: p.h })) {
        bulletHit = true;
        
        // Check if player has shield
        if (p.powerUps.has('shield') && p.shieldHits < p.maxShieldHits) {
          p.shieldHits++;
          if (p.shieldHits >= p.maxShieldHits) {
            p.powerUps.delete('shield');
          }
          // Shield absorbed the hit, create shield spark effect
          const sparkX = b.x + b.w/2;
          const sparkY = b.y + b.h/2;
          game.explosions.push(createExplosion(sparkX, sparkY, '#4169E1', 10));
        } else {
          // Player takes damage
          if (game.lives > 0) game.lives -= 1;
          p.flashFrames = GAME_RULES.framesForFlash;
          
          // Clear all power-ups when player dies
          if (game.lives <= 0) {
            p.powerUps.clear();
            p.laserShots = 0;
            p.shieldHits = 0;
            game.ally = null; // Remove ally when player dies
            game.gameOver = true;
            audio.playGameOverSound();
          }
          
          // Create explosion and play sound when player is hit
          const explosionX = p.x + p.w / 2;
          const explosionY = p.y + p.h / 2;
          game.explosions.push(createExplosion(explosionX, explosionY, '#FF4444'));
          audio.playPlayerHitSound();
        }
      }
      
      // Check collision with ally
      if (!bulletHit && game.ally && game.ally.active) {
        if (rectsOverlap({ x: b.x, y: b.y, w: b.w, h: b.h }, 
                         { x: game.ally.x, y: game.ally.y, w: game.ally.w, h: game.ally.h })) {
          bulletHit = true;
          game.ally.flashFrames = GAME_RULES.framesForFlash;
          
          // Create explosion at ally position
          const explosionX = game.ally.x + game.ally.w / 2;
          const explosionY = game.ally.y + game.ally.h / 2;
          game.explosions.push(createExplosion(explosionX, explosionY, '#00CCFF'));
        }
      }
      
      if (bulletHit) {
        game.enemyBullets.splice(i, 1);
      }
    }
  }

  /** Row Clear Detection */
  function checkRowClear(destroyedEnemy) {
    if (!game.formation || !game.formation.enemies) return;
    
    // Find all enemies in the same row as the destroyed enemy
    const destroyedRow = destroyedEnemy.y;
    const tolerance = 5; // Allow small Y position differences
    
    const enemiesInRow = game.formation.enemies.filter(enemy => 
      Math.abs(enemy.y - destroyedRow) <= tolerance
    );
    
    // Check if all enemies in this row are dead
    const aliveInRow = enemiesInRow.filter(enemy => enemy.alive);
    
    if (aliveInRow.length === 0 && enemiesInRow.length > 0) {
      // Row is completely cleared!
      
      // Check if this is the final row (no other alive enemies remaining)
      const allAliveEnemies = game.formation && game.formation.enemies ? 
        game.formation.enemies.filter(enemy => enemy.alive) : [];
      const isFinalRow = allAliveEnemies.length === 0;
      
      // Skip animation for final row to improve performance during wave transition
      if (!isFinalRow) {
        audio.playRowClearSound();
        
        // Create special visual effect - sparkle line across the row
        for (let i = 0; i < 10; i++) {
          const sparkleX = 50 + i * (WORLD.width - 100) / 9;
          const sparkleY = destroyedRow + destroyedEnemy.h / 2;
          
          // Create golden sparkle explosions
          setTimeout(() => {
            game.explosions.push(createExplosion(sparkleX, sparkleY, '#FFD700', 15));
          }, i * 50);
        }
      }
      
      // Row cleared! (visual effect only for non-final rows)
    }
  }

  /** Win/Lose and next wave */
  function checkWaveProgression() {
    // Check if we're in a boss wave
    if (game.wave === GAME_RULES.bossWave && game.boss) {
      // Boss wave logic - check if boss is defeated
      if (game.boss.health <= 0 && !game.bossDefeated) {
        // Boss defeated! Start epic death sequence
        game.score += 5000; // Huge boss bonus
        audio.playBossDefeatedSound();
        startBossDeathSequence();
        // Return to Cosmic Drift music after boss defeat
        if (!game.musicDisabled) {
          setTimeout(() => {
            if (game.bossDefeated) audio.playBackgroundTrack2();
          }, 2000); // Wait 2 seconds into death animation before music change
        }
        return;
      }
      
      // Check if boss reached player
      if (game.boss && game.boss.y + game.boss.h >= game.player.y) {
        game.gameOver = true;
        audio.playGameOverSound();
      }
      
      return; // Exit early for boss waves
    }
    
    // Regular wave logic
    if (!game.formation || !game.formation.enemies) return;
    
    const remaining = game.formation.enemies.filter((e) => e.alive);
    if (remaining.length === 0) {
      game.wave += 1;
      transitionWave();
      
      // Check if next wave is a boss wave
      if (game.wave === GAME_RULES.bossWave) {
        // Spawn dragon boss instead of regular formation
        game.boss = createDragonBoss();
        game.formation = null; // No regular enemies during boss fight
        showNotification('🐉 BOSS BATTLE: Cyber Dragon Awakened!', '#FF0000');
        // Switch to Red Alert music for boss battle
        if (!game.musicDisabled) {
          audio.playBackgroundTrack5();
        }
      } else {
        // Regular wave
        game.formation = createFormation(game.wave);
      }
      
      game.lastEnemyFireMs = game.elapsedMs;
      
      // Give bonus life every 5 waves (but not on boss wave)
      if (game.wave > 1 && (game.wave - 1) % 5 === 0 && game.wave !== GAME_RULES.bossWave) {
        game.lives += 1;
        showNotification('🏆 MILESTONE: +1 Life for wave ' + (game.wave - 1) + '!', '#FFD700');
        audio.playExtraLifeSound();
      }
      
      if (game.wave !== GAME_RULES.bossWave) {
        audio.playWaveCompleteSound();
      }
    }

    // Check if regular enemies reached player
    for (const e of remaining) {
      if (e.y + e.h >= game.player.y) {
        game.gameOver = true;
        audio.playGameOverSound();
        break;
      }
    }
  }

  function playDefaultMusic() {
    if (game.boss && !game.bossDefeated) audio.playBackgroundTrack5();
    else audio.playBackgroundTrack2();
  }

  function handleCommand(key) {
    if (key === 'p' && !game.gameOver && !game.bossDefeated) {
      game.paused = !game.paused;
      input.discardTaps();
      if (!input.fireHeld()) game.player.laserChargeMs = 0;
      audio.syncOutput();
    }
    if (key === 'r') restartGame();
    if (key === 's') {
      game.soundEnabled = !game.soundEnabled;
      audio.syncOutput();
      if (game.soundEnabled) {
        audio.createSound(800, 0.1, 'sine', 0.1);
        audio.resumeMusic();
      } else {
        audio.muteMusic();
      }
    }
    if (key === 'l') {
      equipWeapon(game.player, 'powerlaser');
      // Subtle confirmation beep (higher pitched than normal sounds)
      if (game.soundEnabled) {
        audio.createSound(1200, 0.08, 'sine', 0.04);
      }
    }
    
    // Background Music Track Selection (Keys 1-5)
    if (key === '1') {
      game.musicDisabled = false;
      audio.playBackgroundTrack1();
      showNotification('🎵 SPACE INVADERS CLASSIC!', '#00FF00');
    }
    if (key === '2') {
      game.musicDisabled = false;
      audio.playBackgroundTrack2();
      showNotification('🎵 COSMIC DRIFT!', '#9966FF');
    }
    if (key === '3') {
      game.musicDisabled = false;
      audio.playBackgroundTrack3();
      showNotification('🎵 BATTLE STATIONS!', '#FFD700');
    }
    if (key === '4') {
      game.musicDisabled = false;
      audio.playBackgroundTrack4();
      showNotification('🎵 NEBULA EXPLORER!', '#00FFFF');
    }
    if (key === '5') {
      game.musicDisabled = false;
      audio.playBackgroundTrack5();
      showNotification('🎵 RED ALERT!', '#FF4500');
    }
    if (key === '6') {
      game.musicDisabled = !game.musicDisabled;
      if (game.musicDisabled) audio.stopBackgroundMusic();
      else playDefaultMusic();
      showNotification(game.musicDisabled ? 'MUSIC OFF' : 'MUSIC ON', '#808080');
    }
    if (key === '0') {
      game.musicDisabled = true;
      audio.stopBackgroundMusic();
      showNotification('🔇 MUSIC STOPPED', '#808080');
    }

    if (key === '\\') {
      // Secret boss testing shortcut - jump to wave 20 (dragon boss)
      if (game.wave !== GAME_RULES.bossWave && !game.gameOver) {
        game.gameplayStarted = true;
        game.wave = GAME_RULES.bossWave;
        transitionWave();
        game.boss = createDragonBoss();
        game.formation = null; // Clear regular enemies
        game.powerUps = [];
        game.explosions = [];
        showNotification('🐉 BOSS TESTING MODE ACTIVATED!', '#FF0000');
        // Switch to Red Alert music for boss testing
        if (!game.musicDisabled) {
          audio.playBackgroundTrack5();
        }
        if (game.soundEnabled) {
          audio.createSound(666, 0.2, 'sawtooth', 0.08); // Ominous testing sound
        }
      }
    }
  }

  function restartGame() {
    saveHighScore();
    initializeGameFromScratch();
  }

  /** Main loop */
  let lastTs = performance.now();
  function frame(now) {
    const deltaMs = now - lastTs;
    const delta = Math.min(50, deltaMs) / 1000;
    lastTs = now;
    const { keys: pressedKeys, fireReleased } = input.readFrame();

    if (!game.gameplayStarted && !game.paused && pressedKeys.size) {
      game.gameplayStarted = true;
      if (!game.musicDisabled) audio.startMusic();
    }
    drawBackground(game.paused ? 0 : deltaMs);

    // Always update fade transition
    if (game.fadeOut) {
      updateFadeTransition(now);
    }
    
    // Always update boss death animation (even during victory screen)
    if (game.bossDefeated) {
      updateBossDeathAnimation(now, delta);
    }
    
    if (game.gameplayStarted && !game.paused && !game.gameOver && !game.bossDefeated) {
      game.elapsedMs += delta * 1000;
      updatePlayer(delta, pressedKeys, fireReleased);
      updateFormation(delta, game.elapsedMs);
      updateWildcard(delta);
      updateBullets(delta);
      updatePowerUps(delta);
      if (game.ally?.active) updateAlly(game.ally, delta);
      if (game.laserBeam) {
        game.laserBeam = updateLaserBeam(game.laserBeam, delta);
      }
      if (game.boss) updateDragonBoss(game.boss, delta, game.elapsedMs);
      updateMysteryShots(delta);
      handleCollisions();
      if (!game.gameOver) checkWaveProgression();
      if (game.gameOver || game.bossDefeated) {
        game.laserBeam = null;
        game.wildcard.ship = null;
        game.notifications.length = 0;
        saveHighScore();
      }
    }

    if (!game.paused) {
      if (game.player.blast) {
        game.player.blast.age += delta;
        if (game.player.blast.age >= 1.8) game.player.blast = null;
      }
      updateExplosions(game.explosions, delta);
      updateNotifications(game.notifications, delta);
    }

    updateCockpit();

    // Draw everything (unless we're fading out)
    if (!game.victoryScreen && !game.fadeOut) {
      drawExpiryAlerts();
      if (game.player.blast && !game.paused && !game.gameOver) drawMysteryBlast(game.player.blast);
      if (game.formation) {
        for (const e of game.formation.enemies) if (e.alive) drawEnemy(e);
      }
      if (game.boss && !game.bossDefeated) {
        drawDragonBoss(game.boss);
      }
      // Draw boss death animation if in progress
      if (game.bossDefeated) {
        drawBossDeathAnimation(now);
      }
      if (game.wildcard.ship) drawWildcard(game.wildcard.ship);
      for (const b of game.playerBullets) drawBullet(b);
      for (const b of game.enemyBullets) drawBullet(b);
      if (game.laserBeam) {
        drawLaserBeam(game.laserBeam);
      }
      for (const p of game.powerUps) drawPowerUp(p);
      if (!game.gameOver && !game.bossDefeated) {
        for (const shot of game.player.mysteryShots) drawMysteryShot(shot);
      }
      drawPlayer();
      if (game.ally && game.ally.active) {
        drawAlly(game.ally);
      }
      drawHUD();
      drawShield();
    }
    
    drawExplosions(game.explosions);
    
    // Draw victory screen if active
    if (game.victoryScreen) {
      drawVictoryScreen(now);
    }

    // Draw banners and UI (unless fading)
    if (!game.fadeOut) {
      if (game.paused) {
        drawBanner('PAUSED', 'PRESS P TO RESUME');
      } else if (game.gameOver) {
        drawBanner('GAME OVER', 'PRESS R TO RESTART');
      } else if (!game.gameplayStarted) {
        drawBanner('PLAYER READY', 'MOVE OR SHOOT TO START');
      }
      if (!game.paused) drawNotifications(game.notifications);
    }

    // Draw fade overlay last (on top of everything)
    if (game.fadeOut) {
      drawFadeOverlay(now);
    }

    requestAnimationFrame(frame);
  }
  
  requestAnimationFrame(frame);
})();
