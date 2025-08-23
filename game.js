/*
  Cyber Defenders — Realistic Cybersecurity Defense Game
  Theme: Real-world cybersecurity threats with emoji graphics
  Enemies: 🤖 Bots, 🐛 Worms, 🦠 Viruses, 💀 Malware, 🐴 Trojans, 🔒 Ransomware, 👁️ Spyware, ⚙️ Rootkits
  Player: Cybersecurity Defender protecting the network
  Features: Realistic threat visualization with dynamic effects
*/

// Arcade-style font configuration
const ARCADE_FONT = '"Press Start 2P", "Courier New", monospace';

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
    { key: 'bot',        color: '#7CFFB2', secondaryColor: '#4DFFAA', score: 15, size: 18 },
    { key: 'worm',       color: '#00FF88', secondaryColor: '#00CC66', score: 20, size: 20 },
    { key: 'virus',      color: '#C05CFF', secondaryColor: '#9933CC', score: 30, size: 22 },
    { key: 'malware',    color: '#FF3366', secondaryColor: '#CC1144', score: 35, size: 22 },
    { key: 'trojan',     color: '#FFA34D', secondaryColor: '#FF8800', score: 40, size: 24 },
    { key: 'ransomware', color: '#FF1133', secondaryColor: '#CC0022', score: 50, size: 26 },
    { key: 'spyware',    color: '#6699FF', secondaryColor: '#3366CC', score: 45, size: 24 },
    { key: 'rootkit',    color: '#9900FF', secondaryColor: '#6600CC', score: 60, size: 28 },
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

  function createPowerUpDrop(x, y) {
    const type = getRandomPowerUp();
    return {
      x: x,
      y: y,
      w: 24,
      h: 24,
      type: type,
      vy: GAME_RULES.powerUpFallSpeed,
      collected: false,
      pulseTime: 0,
    };
  }

  /** Sound System */
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  
  // Initialize audio context on first user interaction
  document.addEventListener('click', () => {
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
  }, { once: true });
  
  function createSound(frequency, duration, type = 'sine', volume = 0.1) {
    if (!audioContext || !game.soundEnabled) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
  }

  function playShootSound() {
    createSound(800, 0.1, 'square', 0.05);
  }

  function playEnemyDestroySound() {
    // Multi-frequency explosion sound
    createSound(200, 0.3, 'sawtooth', 0.08);
    setTimeout(() => createSound(150, 0.2, 'square', 0.06), 50);
    setTimeout(() => createSound(100, 0.1, 'triangle', 0.04), 100);
  }

  function playPlayerHitSound() {
    // Funny "ouch" sound - descending tone with wobble
    createSound(300, 0.2, 'sawtooth', 0.12);
    setTimeout(() => createSound(250, 0.15, 'square', 0.1), 100);
    setTimeout(() => createSound(180, 0.25, 'triangle', 0.08), 200);
    setTimeout(() => createSound(120, 0.3, 'sine', 0.06), 350);
  }

  function playWaveCompleteSound() {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => createSound(400 + i * 200, 0.2, 'sine', 0.06), i * 100);
    }
  }

  function playPowerUpSound() {
    // Ascending magical sound
    createSound(400, 0.1, 'sine', 0.08);
    setTimeout(() => createSound(600, 0.1, 'sine', 0.06), 50);
    setTimeout(() => createSound(800, 0.2, 'sine', 0.04), 100);
  }

  function playRowClearSound() {
    // Epic row clear sound - triumphant fanfare
    createSound(440, 0.3, 'sine', 0.1); // A note
    setTimeout(() => createSound(554, 0.3, 'sine', 0.08), 100); // C# note
    setTimeout(() => createSound(659, 0.4, 'sine', 0.06), 200); // E note
    setTimeout(() => createSound(880, 0.5, 'triangle', 0.04), 300); // High A note
  }

  function playExtraLifeSound() {
    // Magical ascending life sound - very special
    createSound(523, 0.2, 'sine', 0.1); // C note
    setTimeout(() => createSound(659, 0.2, 'sine', 0.08), 150); // E note
    setTimeout(() => createSound(784, 0.3, 'sine', 0.06), 300); // G note
    setTimeout(() => createSound(1047, 0.4, 'triangle', 0.04), 450); // High C note
    setTimeout(() => createSound(1319, 0.3, 'sine', 0.03), 600); // High E note
  }

  function playGameOverSound() {
    // Dramatic descending game over sound
    createSound(220, 0.4, 'square', 0.15); // Low A
    setTimeout(() => createSound(196, 0.4, 'square', 0.12), 200); // G
    setTimeout(() => createSound(174, 0.4, 'square', 0.10), 400); // F
    setTimeout(() => createSound(146, 0.6, 'sawtooth', 0.08), 600); // D
    setTimeout(() => createSound(110, 0.8, 'triangle', 0.06), 800); // Very low A
  }

  // Boss-specific sound effects
  function playBossAppearSound() {
    // Deep, ominous boss entrance sound
    createSound(80, 1, 'sawtooth', 0.2);
    setTimeout(() => createSound(120, 0.8, 'sawtooth', 0.18), 300);
    setTimeout(() => createSound(200, 0.6, 'triangle', 0.15), 800);
  }

  function playDragonRoarSound() {
    // Fierce dragon roar
    createSound(150, 0.3, 'sawtooth', 0.25);
    setTimeout(() => createSound(100, 0.4, 'square', 0.20), 100);
    setTimeout(() => createSound(60, 0.5, 'triangle', 0.15), 300);
  }

  function playFireBombSound() {
    // Explosive whoosh and boom
    createSound(400, 0.2, 'square', 0.18);
    setTimeout(() => createSound(200, 0.4, 'sawtooth', 0.15), 100);
    setTimeout(() => createSound(80, 0.3, 'triangle', 0.12), 300);
  }

  function playBossDefeatedSound() {
    // Triumphant victory fanfare
    const melody = [
      {freq: 261.63, delay: 0},    // C
      {freq: 329.63, delay: 150},  // E
      {freq: 392.00, delay: 300},  // G
      {freq: 523.25, delay: 450},  // High C
      {freq: 659.25, delay: 600},  // High E
    ];
    melody.forEach(({freq, delay}) => {
      setTimeout(() => createSound(freq, 0.5, 'triangle', 0.15), delay);
    });
  }

  /** Background Music System - Atari 8-bit Style Soundtracks */
  let currentBackgroundMusic = {
    intervalId: null,
    trackNumber: 0, // 0 = no music, 1-5 = different tracks
    gainNode: null,
    oscillators: []
  };

  function stopBackgroundMusic() {
    console.log('🎵 Stopping background music...');
    
    // Clear the interval timer
    if (currentBackgroundMusic.intervalId) {
      clearInterval(currentBackgroundMusic.intervalId);
      currentBackgroundMusic.intervalId = null;
    }
    
    // Stop all playing oscillators immediately
    currentBackgroundMusic.oscillators.forEach(osc => {
      try {
        if (osc && osc.stop) {
          osc.stop(audioContext.currentTime);
        }
        if (osc && osc.disconnect) {
          osc.disconnect();
        }
      } catch (e) {
        // Ignore errors from already stopped oscillators
      }
    });
    
    // Clear the oscillators array
    currentBackgroundMusic.oscillators = [];
    currentBackgroundMusic.trackNumber = 0;
    
    console.log('🎵 Background music stopped');
  }

  function createBgNote(freq, duration, type = 'square', volume = 0.03, startDelay = 0) {
    if (!audioContext || !game.soundEnabled || game.musicDisabled) return null;
    
    setTimeout(() => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
      oscillator.type = type;
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration - 0.05);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration);
      
      currentBackgroundMusic.oscillators.push(oscillator);
      
      // Clean up oscillator reference after it stops
      setTimeout(() => {
        const index = currentBackgroundMusic.oscillators.indexOf(oscillator);
        if (index > -1) currentBackgroundMusic.oscillators.splice(index, 1);
      }, duration * 1000);
    }, startDelay);
  }

  // Track 1: Classic Space Invaders - Iconic descending tension
  function playBackgroundTrack1() {
    if (currentBackgroundMusic.trackNumber === 1) return;
    if (game.musicDisabled) return;
    stopBackgroundMusic();
    currentBackgroundMusic.trackNumber = 1;
    
    const playMelody = () => {
      if (!game.soundEnabled || game.musicDisabled || currentBackgroundMusic.trackNumber !== 1) return;
      
      // Classic Space Invaders descending chromatic progression
      const melody = [
        {freq: 220.00, time: 0, dur: 0.5},     // A
        {freq: 207.65, time: 0.6, dur: 0.5},   // G#
        {freq: 196.00, time: 1.2, dur: 0.5},   // G
        {freq: 185.00, time: 1.8, dur: 0.5},   // F#
        {freq: 174.61, time: 2.4, dur: 0.8},   // F (longer)
      ];
      
      // Simple bass pulse
      const bass = [
        {freq: 55.00, time: 0, dur: 0.3},      // Low A pulse
        {freq: 55.00, time: 1.2, dur: 0.3},    
        {freq: 55.00, time: 2.4, dur: 0.3},
      ];
      
      melody.forEach(note => {
        createBgNote(note.freq, note.dur, 'square', 0.035, note.time * 1000);
      });
      
      bass.forEach(note => {
        createBgNote(note.freq, note.dur, 'square', 0.02, note.time * 1000);
      });
    };
    
    playMelody();
    currentBackgroundMusic.intervalId = setInterval(playMelody, 3200);
  }

  // Track 2: Cosmic Drift - Floating in space ambience
  function playBackgroundTrack2() {
    if (currentBackgroundMusic.trackNumber === 2) return;
    if (game.musicDisabled) return;
    stopBackgroundMusic();
    currentBackgroundMusic.trackNumber = 2;
    
    const playMelody = () => {
      if (!game.soundEnabled || game.musicDisabled || currentBackgroundMusic.trackNumber !== 2) return;
      
      // Floating space melody - pentatonic scale for otherworldly feel
      const melody = [
        {freq: 130.81, time: 0, dur: 1.2},     // Low C
        {freq: 146.83, time: 1.5, dur: 1.0},   // D
        {freq: 196.00, time: 2.8, dur: 1.5},   // G
        {freq: 220.00, time: 4.5, dur: 1.0},   // A
        {freq: 261.63, time: 6.0, dur: 2.0},   // High C (longer)
      ];
      
      // Deep space pulse
      const pulse = [
        {freq: 65.41, time: 0, dur: 0.2},      // Low pulse
        {freq: 65.41, time: 2, dur: 0.2},      
        {freq: 65.41, time: 4, dur: 0.2},
        {freq: 65.41, time: 6, dur: 0.2},
      ];
      
      // Ethereal space tones
      const ambient = [
        {freq: 523.25, time: 1, dur: 3.0},     // High C pad
        {freq: 587.33, time: 4, dur: 3.0},     // D pad
      ];
      
      melody.forEach(note => {
        createBgNote(note.freq, note.dur, 'sine', 0.025, note.time * 1000);
      });
      
      pulse.forEach(note => {
        createBgNote(note.freq, note.dur, 'square', 0.015, note.time * 1000);
      });
      
      ambient.forEach(note => {
        createBgNote(note.freq, note.dur, 'triangle', 0.012, note.time * 1000);
      });
    };
    
    playMelody();
    currentBackgroundMusic.intervalId = setInterval(playMelody, 8000);
  }

  // Track 3: Battle Stations - Military space combat theme
  function playBackgroundTrack3() {
    if (currentBackgroundMusic.trackNumber === 3) return;
    if (game.musicDisabled) return;
    stopBackgroundMusic();
    currentBackgroundMusic.trackNumber = 3;
    
    const playMelody = () => {
      if (!game.soundEnabled || game.musicDisabled || currentBackgroundMusic.trackNumber !== 3) return;
      
      // Military space battle melody - fifths for power
      const melody = [
        {freq: 146.83, time: 0, dur: 0.3},     // D
        {freq: 220.00, time: 0.4, dur: 0.3},   // A (perfect fifth)
        {freq: 146.83, time: 0.8, dur: 0.3},   // D
        {freq: 220.00, time: 1.2, dur: 0.3},   // A
        {freq: 174.61, time: 1.6, dur: 0.4},   // F
        {freq: 261.63, time: 2.2, dur: 0.4},   // C (fifth)
        {freq: 293.66, time: 2.8, dur: 0.6},   // D (resolve)
      ];
      
      // Driving bass line - like a space engine
      const bass = [
        {freq: 73.42, time: 0, dur: 0.2},      // Low D
        {freq: 73.42, time: 0.3, dur: 0.2},    
        {freq: 73.42, time: 0.6, dur: 0.2},
        {freq: 73.42, time: 0.9, dur: 0.2},
        {freq: 87.31, time: 1.4, dur: 0.4},    // Low F
        {freq: 73.42, time: 2.0, dur: 0.8},    // Back to D
      ];
      
      // Staccato accent notes
      const accents = [
        {freq: 440.00, time: 0.5, dur: 0.1},   // Sharp accent
        {freq: 440.00, time: 1.3, dur: 0.1},
        {freq: 523.25, time: 2.5, dur: 0.15},  // Higher accent
      ];
      
      melody.forEach(note => {
        createBgNote(note.freq, note.dur, 'square', 0.04, note.time * 1000);
      });
      
      bass.forEach(note => {
        createBgNote(note.freq, note.dur, 'sawtooth', 0.03, note.time * 1000);
      });
      
      accents.forEach(note => {
        createBgNote(note.freq, note.dur, 'square', 0.02, note.time * 1000);
      });
    };
    
    playMelody();
    currentBackgroundMusic.intervalId = setInterval(playMelody, 3600);
  }

  // Track 4: Nebula Explorer - Deep space exploration
  function playBackgroundTrack4() {
    if (currentBackgroundMusic.trackNumber === 4) return;
    if (game.musicDisabled) return;
    stopBackgroundMusic();
    currentBackgroundMusic.trackNumber = 4;
    
    const playMelody = () => {
      if (!game.soundEnabled || game.musicDisabled || currentBackgroundMusic.trackNumber !== 4) return;
      
      // Mysterious exploration melody - whole tone scale for alien feel
      const melody = [
        {freq: 261.63, time: 0, dur: 1.8},     // C
        {freq: 293.66, time: 2.2, dur: 1.8},   // D (whole step)
        {freq: 329.63, time: 4.4, dur: 1.8},   // E (whole step)
        {freq: 369.99, time: 6.6, dur: 1.8},   // F# (whole step)
        {freq: 415.30, time: 8.8, dur: 2.4},   // G# (whole step, longer)
      ];
      
      // Deep space drone
      const drone = [
        {freq: 32.70, time: 0, dur: 6.0},      // Very low C drone
        {freq: 36.71, time: 6.0, dur: 5.0},    // Low D drone
      ];
      
      // Twinkling space sounds - like distant stars
      const twinkles = [
        {freq: 1046.5, time: 1.5, dur: 0.3},   // High C twinkle
        {freq: 1174.7, time: 3.8, dur: 0.3},   // High D twinkle
        {freq: 1318.5, time: 7.2, dur: 0.3},   // High E twinkle
        {freq: 1480.0, time: 9.5, dur: 0.4},   // High F# twinkle
      ];
      
      melody.forEach(note => {
        createBgNote(note.freq, note.dur, 'sine', 0.03, note.time * 1000);
      });
      
      drone.forEach(note => {
        createBgNote(note.freq, note.dur, 'triangle', 0.01, note.time * 1000);
      });
      
      twinkles.forEach(note => {
        createBgNote(note.freq, note.dur, 'triangle', 0.015, note.time * 1000);
      });
    };
    
    playMelody();
    currentBackgroundMusic.intervalId = setInterval(playMelody, 11000);
  }

  // Track 5: Red Alert - Urgent space battle emergency
  function playBackgroundTrack5() {
    if (currentBackgroundMusic.trackNumber === 5) return;
    if (game.musicDisabled) return;
    stopBackgroundMusic();
    currentBackgroundMusic.trackNumber = 5;
    
    const playMelody = () => {
      if (!game.soundEnabled || game.musicDisabled || currentBackgroundMusic.trackNumber !== 5) return;
      
      // Urgent alarm-like melody - minor seconds for tension
      const melody = [
        {freq: 220.00, time: 0, dur: 0.2},     // A
        {freq: 233.08, time: 0.25, dur: 0.2}, // A# (minor second - tense)
        {freq: 220.00, time: 0.5, dur: 0.2},  // A
        {freq: 207.65, time: 0.75, dur: 0.2}, // G# (descending)
        {freq: 196.00, time: 1.0, dur: 0.3},  // G (longer)
        {freq: 185.00, time: 1.4, dur: 0.3},  // F#
        {freq: 174.61, time: 1.8, dur: 0.4},  // F (resolve lower)
      ];
      
      // Fast, driving bass - like emergency engines
      const bass = [
        {freq: 55.00, time: 0, dur: 0.15},     // Low A staccato
        {freq: 55.00, time: 0.2, dur: 0.15},
        {freq: 55.00, time: 0.4, dur: 0.15},
        {freq: 55.00, time: 0.6, dur: 0.15},
        {freq: 49.00, time: 0.8, dur: 0.2},    // Low G
        {freq: 43.65, time: 1.1, dur: 0.2},    // Low F#
        {freq: 41.20, time: 1.4, dur: 0.8},    // Low E (sustain)
      ];
      
      // Alarm blips - high frequency alerts
      const alerts = [
        {freq: 880.00, time: 0.1, dur: 0.05},  // Sharp blip
        {freq: 880.00, time: 0.3, dur: 0.05},
        {freq: 880.00, time: 0.7, dur: 0.05},
        {freq: 932.33, time: 1.2, dur: 0.08},  // Higher blip
        {freq: 987.77, time: 1.6, dur: 0.1},   // Highest blip
      ];
      
      melody.forEach(note => {
        createBgNote(note.freq, note.dur, 'square', 0.04, note.time * 1000);
      });
      
      bass.forEach(note => {
        createBgNote(note.freq, note.dur, 'sawtooth', 0.035, note.time * 1000);
      });
      
      alerts.forEach(note => {
        createBgNote(note.freq, note.dur, 'square', 0.02, note.time * 1000);
      });
    };
    
    playMelody();
    currentBackgroundMusic.intervalId = setInterval(playMelody, 2200);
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
    for (let i = explosions.length - 1; i >= 0; i--) {
      const explosion = explosions[i];
      for (let j = explosion.length - 1; j >= 0; j--) {
        const particle = explosion[j];
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life -= 1;
        particle.vy += 0.1; // gravity
        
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

  /** Dragon Boss System 🐉 */
  function createDragonBoss() {
    playBossAppearSound();
    return {
      x: WORLD.width / 2 - 40,
      y: 80,
      w: 80,
      h: 60,
      health: GAME_RULES.bossHealth,
      maxHealth: GAME_RULES.bossHealth,
      lastFireBombMs: 0,
      lastBulletAttackMs: 0,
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
      playDragonRoarSound();
    }

    // Movement pattern - serpentine/sinusoidal movement
    boss.movePhase += delta * 2;
    boss.x += boss.moveDirection * GAME_RULES.bossMovementSpeed * delta;
    boss.y = 80 + Math.sin(boss.movePhase) * 30;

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
      createBossBulletPattern(boss, rageMultiplier);
      boss.lastBulletAttackMs = nowMs;
    }
  }

  function createFireBomb(x, y) {
    playFireBombSound();
    game.enemyBullets.push({
      x: x - 8,
      y: y,
      w: 16,
      h: 16,
      vy: GAME_RULES.enemyBulletSpeed * 0.6, // Slower than normal bullets
      type: 'firebomb',
      life: 0,
      maxLife: 100, // For pulsing animation
    });
  }

  function createBossBulletPattern(boss, rageMultiplier) {
    const centerX = boss.x + boss.w / 2;
    const centerY = boss.y + boss.h;
    
    if (boss.isRageMode) {
      // Rage mode: spray pattern (5 bullets)
      for (let i = -2; i <= 2; i++) {
        game.enemyBullets.push({
          x: centerX + i * 15 - 2,
          y: centerY,
          w: 4,
          h: 8,
          vy: GAME_RULES.enemyBulletSpeed * 1.2,
          type: 'dragon',
        });
      }
    } else {
      // Normal mode: triple shot
      for (let i = -1; i <= 1; i++) {
        game.enemyBullets.push({
          x: centerX + i * 20 - 2,
          y: centerY,
          w: 4,
          h: 8,
          vy: GAME_RULES.enemyBulletSpeed,
          type: 'dragon',
        });
      }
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

    // Dragon body (main emoji)
    ctx.font = `${boss.h}px serif`;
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
    const barWidth = 300;
    const barHeight = 12;
    const barX = (WORLD.width - barWidth) / 2;
    const barY = 60;

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(barX - 4, barY - 4, barWidth + 8, barHeight + 8);

    // Health bar background
    ctx.fillStyle = '#333';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // Health bar fill
    const healthRatio = boss.health / boss.maxHealth;
    const fillWidth = barWidth * healthRatio;
    
    if (boss.isRageMode) {
      ctx.fillStyle = '#FF0000'; // Red in rage mode
    } else if (healthRatio > 0.6) {
      ctx.fillStyle = '#00FF00'; // Green
    } else if (healthRatio > 0.3) {
      ctx.fillStyle = '#FFFF00'; // Yellow
    } else {
      ctx.fillStyle = '#FF4500'; // Orange
    }
    
    ctx.fillRect(barX, barY, fillWidth, barHeight);

    // Boss name
    ctx.fillStyle = '#FFF';
    ctx.font = `12px ${ARCADE_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const bossName = boss.isRageMode ? '🔥 ENRAGED CYBER DRAGON 🔥' : '🐉 CYBER DRAGON BOSS';
    ctx.fillText(bossName, WORLD.width / 2, barY - 20);

    // Health text
    ctx.font = `8px ${ARCADE_FONT}`;
    ctx.fillText(`${boss.health}/${boss.maxHealth}`, WORLD.width / 2, barY + barHeight + 16);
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

  function updateBossDeathAnimation(nowMs) {
    if (!game.bossDefeated) return;
    
    const elapsed = nowMs - game.deathAnimationStartTime;
    
    // Phase 1: Continuous explosions (0-3 seconds)
    if (elapsed < 3000 && game.boss) {
      // Create random explosions on the dragon
      if (Math.random() < 0.3) { // 30% chance each frame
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
      if (elapsed > 3000 && elapsed < 3100) { // Only first 100ms of this phase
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
        
        // Remove boss after explosion
        setTimeout(() => {
          game.boss = null;
        }, 500);
      }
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
      
      ctx.font = `${fontSize}px serif`;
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
    const gameTime = Math.floor((nowMs - game.gameStartTime) / 1000);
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
      createSound(440, 0.3, 'sine', 0.1); // Gentle transition sound
    }
    game.fadeOut = true;
    game.fadeStartTime = performance.now();
    game.fadeComplete = false;
  }

  function updateFadeTransition(nowMs) {
    if (!game.fadeOut) return;
    
    const elapsed = nowMs - game.fadeStartTime;
    const fadeDuration = 2000; // 2 seconds fade
    
    if (elapsed >= fadeDuration && !game.fadeComplete) {
      console.log("🔄 Fade complete, initializing fresh game...");
      // Fade is complete, initialize fresh game
      game.fadeComplete = true;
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
    game.lastEnemyFireMs = 0;
    game.paused = false;
    game.gameOver = false;
    game.musicDisabled = false; // Reset music toggle on new game
    game.gameplayStarted = false; // Reset gameplay tracking
    
    // Reset all victory and transition states
    game.bossDefeated = false;
    game.deathAnimationStartTime = 0;
    game.victoryScreen = false;
    game.victoryStartTime = 0;
    game.fadeOut = false;
    game.fadeStartTime = 0;
    game.fadeComplete = false;
    game.gameStartTime = performance.now();
    
    // Show fresh start notification and start default music
    setTimeout(() => {
      if (game.wave === 1 && game.score === 0) {
        game.notifications.push(createNotification('🌟 DEFENSE SYSTEM ONLINE!', '#00FFFF'));
        // Start default background music (Cosmic Drift)
        if (!game.musicDisabled) {
          playBackgroundTrack2();
        }
      }
    }, 500); // Half second delay to let everything settle
    
    console.log("✅ Fresh game initialization complete!");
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
      powerUps: new Set(), // Active power-ups
      shieldHits: 0, // Shield strength
      maxShieldHits: 3,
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
    
    const shotCooldown = GAME_RULES.playerShotCooldownMs * 1.5; // Slightly slower than player
    const maxBullets = GAME_RULES.maxPlayerBullets;
    const canShoot = game.playerBullets.length < maxBullets * 2; // Allow more bullets when ally is active
    
    if (ally.cooldownMs <= 0 && canShoot) {
      const bulletX = ally.x + ally.w / 2 - 2;
      const bulletY = ally.y - 10;
      game.playerBullets.push(createBullet(bulletX, bulletY, -GAME_RULES.playerBulletSpeed, true));
      ally.cooldownMs = shotCooldown;
    }
    
    if (ally.flashFrames > 0) ally.flashFrames -= 1;
  }

  function drawAlly(ally) {
    if (!ally.active) return;
    
    const bodyColor = ally.flashFrames > 0 ? '#fff' : '#00CCFF';
    const alpha = Math.min(1, ally.timeRemaining / 1000); // Fade out in last second
    
    ctx.save();
    ctx.globalAlpha = alpha;
    
    // Draw ally body (slightly smaller than player)
    drawRoundedRect(ally.x, ally.y, ally.w, ally.h, 5, bodyColor, '#1a2a44');
    
    // Draw ally weapon
    ctx.fillStyle = '#1a2a44';
    ctx.fillRect(ally.x + ally.w / 2 - 4, ally.y - 4, 8, 4);
    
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

  /** Bullet factory */
  function createBullet(x, y, vy, isPlayer, bulletType = 'normal') {
    const bullet = {
      x,
      y,
      w: 4,
      h: 10,
      vy,
      isPlayer,
      type: bulletType,
      piercing: false,
      explosive: false,
      damage: 1, // Base damage
      color: isPlayer ? '#62E9A6' : '#FF6B6B',
    };

    // Modify bullet based on type
    if (bulletType === 'piercing') {
      bullet.color = '#FF69B4';
      bullet.w = 5;
      bullet.h = 15;
      bullet.piercing = true;
    } else if (bulletType === 'explosive') {
      bullet.color = '#FF4500';
      bullet.w = 6;
      bullet.h = 8;
      bullet.explosive = true;
    }
    // Normal bullets keep default size and green color

    return bullet;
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
      speed: GAME_RULES.formationMoveSpeed + wave * 3,
      stepDownPending: false,
    };
  }

  /** Game state */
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
    highScore: parseInt(localStorage.getItem('cyberDefendersHighScore')) || 0,
    lives: GAME_RULES.initialLives,
    wave: 1,
    lastEnemyFireMs: 0,
    paused: false,
    gameOver: false,
    soundEnabled: true, // Sound toggle state
    musicDisabled: false, // Background music toggle (separate from sound effects)
    gameplayStarted: false, // Track if player has begun playing (for banner fade)
    // Victory sequence states
    bossDefeated: false,
    deathAnimationStartTime: 0,
    victoryScreen: false,
    victoryStartTime: 0,
    gameStartTime: performance.now(), // Track game duration
    // Fade transition states
    fadeOut: false,
    fadeStartTime: 0,
    fadeComplete: false
  };

  /** UI drawing */
  function drawHUD() {
    ctx.fillStyle = 'rgba(10,20,40,0.7)';
    drawRoundedRect(12, 10, WORLD.width - 24, 50, 8, 'rgba(10,20,40,0.55)', '#1a2a44');
    ctx.fillStyle = '#DDE7FF';
    ctx.font = `10px ${ARCADE_FONT}`;
    ctx.textBaseline = 'middle';

    // Simplified score display to prevent wrapping
    const left = `${game.score.toLocaleString()}`;
    const center = `WAVE ${game.wave}`;
    const soundIcon = game.soundEnabled ? '🔊' : '🔇';
    const right = `LIVES: ${game.lives} | ${soundIcon}`;

    // Score label and value
    ctx.fillStyle = '#FFFF00'; // Arcade yellow for score
    ctx.fillText('SCORE', 32, 17);
    ctx.fillStyle = '#FFFFFF'; // White for score value  
    ctx.fillText(left, 32, 32);
    
    // High score in top right corner
    ctx.fillStyle = '#FFFF00'; // Arcade yellow
    ctx.fillText('HI-SCORE', WORLD.width - 120, 17);
    ctx.fillStyle = '#FFFFFF'; // White for value
    const hiScoreText = game.highScore.toLocaleString();
    const hiScoreX = WORLD.width - 32 - ctx.measureText(hiScoreText).width;
    ctx.fillText(hiScoreText, hiScoreX, 32);
    
    // Wave in center
    ctx.fillStyle = '#00FFFF'; // Cyan for wave
    const centerX = WORLD.width / 2 - ctx.measureText(center).width / 2;
    ctx.fillText(center, centerX, 27);
    
    // Lives in bottom left area
    ctx.fillStyle = '#FF6600'; // Orange for lives
    ctx.fillText(right, 32, 47);
  }

  function drawBanner(text, subtext) {
    // Split subtext into lines for multi-line display
    const lines = subtext.split('\n');
    const lineHeight = 24;
    const bannerHeight = 140 + (lines.length - 1) * lineHeight; // Adjust height for multiple lines
    
    ctx.fillStyle = 'rgba(5,10,20,0.8)';
    drawRoundedRect(WORLD.width * 0.1, WORLD.height * 0.3, WORLD.width * 0.8, bannerHeight, 12, 'rgba(5,10,20,0.92)', '#1a2a44');
    
    // Draw title
    ctx.fillStyle = '#62E9A6';
    ctx.font = `18px ${ARCADE_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(text, WORLD.width / 2, WORLD.height * 0.3 + 48);
    
    // Draw each line of subtext
    ctx.fillStyle = '#DDE7FF';
    ctx.font = `12px ${ARCADE_FONT}`;
    let startY = WORLD.height * 0.3 + 88;
    
    lines.forEach((line, index) => {
      ctx.fillText(line.trim(), WORLD.width / 2, startY + (index * lineHeight));
    });
    
    ctx.textAlign = 'left';
  }

  /** Rendering helpers */
  function drawPlayer() {
    const p = game.player;
    let bodyColor = p.flashFrames > 0 ? '#fff' : '#62E9A6';
    
    // Add visual effect for rapid fire
    if (p.powerUps.has('rapidfire')) {
      // Pulsing yellow glow for rapid fire
      const pulse = 0.8 + Math.sin(performance.now() * 0.02) * 0.2;
      ctx.save();
      ctx.shadowColor = '#FFFF00';
      ctx.shadowBlur = 15 * pulse;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      bodyColor = p.flashFrames > 0 ? '#fff' : '#AAFF62'; // Slightly yellow-green tint
    }
    
    drawRoundedRect(p.x, p.y, p.w, p.h, 6, bodyColor, '#1a2a44');
    ctx.fillStyle = '#1a2a44';
    ctx.fillRect(p.x + p.w / 2 - 6, p.y - 6, 12, 6);
    
    if (p.powerUps.has('rapidfire')) {
      ctx.restore();
      
      // Add lightning bolts around the player for rapid fire
      ctx.save();
      ctx.strokeStyle = '#FFFF00';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.7;
      
      const time = performance.now() * 0.01;
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + time;
        const x1 = p.x + p.w/2 + Math.cos(angle) * 35;
        const y1 = p.y + p.h/2 + Math.sin(angle) * 35;
        const x2 = p.x + p.w/2 + Math.cos(angle) * 45;
        const y2 = p.y + p.h/2 + Math.sin(angle) * 45;
        
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawBullet(b) {
    if (b.explosive) {
      // Draw explosive bullet with special pulsing effect and spark trail
      ctx.save();
      
      const time = performance.now() * 0.01;
      const pulse = 1 + Math.sin(time * 2) * 0.3;
      
      // Glowing orange/red gradient background
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 15 * pulse;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // Draw pulsing explosive core
      const coreSize = Math.max(b.w, b.h) * pulse;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      
      // Core explosive charge
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(cx, cy, coreSize / 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Inner bright core
      ctx.fillStyle = '#FFFF88';
      ctx.beginPath();
      ctx.arc(cx, cy, coreSize / 4, 0, Math.PI * 2);
      ctx.fill();
      
      // Spark effects around the bullet
      for (let i = 0; i < 4; i++) {
        const angle = time + (i * Math.PI / 2);
        const sparkX = cx + Math.cos(angle) * (coreSize * 0.8);
        const sparkY = cy + Math.sin(angle) * (coreSize * 0.8);
        const sparkSize = 2 + Math.sin(time * 3 + i) * 1;
        
        ctx.fillStyle = '#FFAA00';
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, sparkSize, 0, Math.PI * 2);
        ctx.fill();
      }
      
      ctx.restore();
    } else if (b.type === 'piercing') {
      // Draw piercing bullet as a sharp arrow-like projectile
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // Draw arrow shape
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(b.x + b.w/2, b.y); // Top point
      ctx.lineTo(b.x + b.w, b.y + b.h * 0.3); // Right side
      ctx.lineTo(b.x + b.w * 0.8, b.y + b.h * 0.4); // Right notch
      ctx.lineTo(b.x + b.w * 0.8, b.y + b.h); // Right bottom
      ctx.lineTo(b.x + b.w * 0.2, b.y + b.h); // Left bottom
      ctx.lineTo(b.x + b.w * 0.2, b.y + b.h * 0.4); // Left notch
      ctx.lineTo(b.x, b.y + b.h * 0.3); // Left side
      ctx.closePath();
      ctx.fill();
      
      // Bright center line
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(b.x + b.w/2 - 1, b.y, 2, b.h);
      
      ctx.restore();
    } else if (b.type === 'firebomb') {
      // Draw fire bomb with explosive fiery effect
      ctx.save();
      
      b.life = (b.life || 0) + 1;
      const pulse = 1 + Math.sin(b.life * 0.2) * 0.4;
      
      // Outer fire glow
      ctx.shadowColor = '#FF4500';
      ctx.shadowBlur = 20 * pulse;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // Fire bomb core
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      
      // Outer flame ring
      ctx.fillStyle = '#FF6600';
      ctx.beginPath();
      ctx.arc(cx, cy, (b.w / 2) * pulse, 0, Math.PI * 2);
      ctx.fill();
      
      // Inner hot core
      ctx.fillStyle = '#FFAA00';
      ctx.beginPath();
      ctx.arc(cx, cy, (b.w / 3) * pulse, 0, Math.PI * 2);
      ctx.fill();
      
      // Center explosive core
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, cy, (b.w / 6), 0, Math.PI * 2);
      ctx.fill();
      
      // Fire particles
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + b.life * 0.1;
        const radius = (b.w / 2) * (1 + pulse * 0.3);
        const px = cx + Math.cos(angle) * radius;
        const py = cy + Math.sin(angle) * radius;
        
        ctx.fillStyle = Math.random() > 0.5 ? '#FF4500' : '#FFAA00';
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      
      ctx.restore();
    } else if (b.type === 'dragon') {
      // Dragon bullets - menacing dark projectiles with red energy
      ctx.save();
      
      ctx.shadowColor = '#FF0000';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // Dark bullet body
      ctx.fillStyle = '#660000';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      
      // Red energy core
      ctx.fillStyle = '#FF0000';
      ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      
      // Bright center line
      ctx.fillStyle = '#FFAA00';
      ctx.fillRect(b.x + b.w/2 - 0.5, b.y, 1, b.h);
      
      ctx.restore();
    } else {
      // Normal bullet - clean rounded rectangle
    drawRoundedRect(b.x, b.y, b.w, b.h, 2, b.color, '#1a2a44');
    }
  }

  function drawPowerUp(p) {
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
    ctx.font = `${size * 0.7}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(p.type.emoji, p.x + p.w/2, p.y + p.h/2);
    
    ctx.restore();
  }

  /** Notification System */
  function createNotification(text, color = '#62E9A6') {
    return {
      text: text,
      x: WORLD.width / 2,
      y: WORLD.height / 2 - 80, // Moved up more to avoid banner overlap
      color: color,
      alpha: 1.0,
      scale: 1.3, // Slightly larger for better visibility
      life: 180, // frames (about 3 seconds at 60fps) - longer duration
      maxLife: 180,
    };
  }

  function updateNotifications(notifications, delta) {
    for (let i = notifications.length - 1; i >= 0; i--) {
      const notification = notifications[i];
      notification.life -= 1;
      
      // Fade out and scale down over time
      const lifePercent = notification.life / notification.maxLife;
      notification.alpha = Math.max(0, lifePercent);
      notification.scale = 1.2 + (1 - lifePercent) * 0.3; // Grow slightly as it fades
      notification.y -= 0.5; // Float upward
      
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
      ctx.font = `${16 * notification.scale}px ${ARCADE_FONT}`;
      
      // Draw background box for better readability
      const textMetrics = ctx.measureText(notification.text);
      const boxWidth = textMetrics.width + 40;
      const boxHeight = 45;
      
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
      
      ctx.fillText(notification.text, notification.x, notification.y);
      ctx.restore();
    }
  }

  function drawPowerUpIndicators() {
    if (game.player.powerUps.size === 0 && !game.player.powerUps.has('shield')) return;
    
    const startX = 20;
    const startY = 60;
    let index = 0;
    
    // Calculate total width including shield counter
    let totalWidth = game.player.powerUps.size * 35;
    if (game.player.powerUps.has('shield')) {
      totalWidth += 80; // Extra space for shield counter
    }
    
    // Background for power-up indicators
    if (totalWidth > 0) {
      drawRoundedRect(startX - 5, startY - 5, totalWidth + 10, 35, 6, 'rgba(10,20,40,0.8)', '#1a2a44');
    }
    
    for (const powerUpKey of game.player.powerUps) {
      const powerUpType = POWERUP_TYPES.find(p => p.key === powerUpKey);
      if (powerUpType) {
        const x = startX + index * 35;
        const y = startY;
        
        // Draw mini power-up icon
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = powerUpType.color;
        ctx.fillText(powerUpType.emoji, x + 12, y + 12);
        
        index++;
      }
    }
    
    // Shield counter and visual indicator
    if (game.player.powerUps.has('shield')) {
      const shieldX = startX + index * 35;
      const shieldY = startY;
      const shieldStrength = (game.player.maxShieldHits - game.player.shieldHits) / game.player.maxShieldHits;
      const hitsRemaining = game.player.maxShieldHits - game.player.shieldHits;
      
      // Shield icon with counter
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#4169E1';
      ctx.fillText('🛡️', shieldX + 12, shieldY + 8);
      
      // Shield counter text
      ctx.font = `8px ${ARCADE_FONT}`;
      ctx.fillStyle = hitsRemaining > 1 ? '#4169E1' : '#FF6B6B'; // Red when only 1 hit left
      ctx.fillText(`${hitsRemaining}`, shieldX + 12, shieldY + 20);
      
      // Shield aura around player
      if (game.player.shieldHits < game.player.maxShieldHits) {
        ctx.save();
        ctx.fillStyle = `rgba(65, 105, 225, ${shieldStrength * 0.3})`;
        ctx.strokeStyle = '#4169E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(game.player.x + game.player.w/2, game.player.y + game.player.h/2, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawEnemy(e) {
    const stroke = '#1a2036';
    const main = e.flashFrames > 0 ? '#ffffff' : e.type.color;
    const secondary = e.flashFrames > 0 ? '#cccccc' : e.type.secondaryColor;
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;

    ctx.save();
    
    // Background glow effect for realism
    if (e.flashFrames === 0) {
      ctx.shadowColor = main;
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    }
    
    // Draw different graphics based on enemy type
    switch (e.type.key) {
      case 'bot':
        drawRealisticBot(e.x, e.y, e.w, e.h, main, secondary, stroke);
        break;
      case 'worm':
        drawRealisticWorm(e.x, e.y, e.w, e.h, main, secondary, stroke);
        break;
      case 'virus':
        drawRealisticVirus(e.x, e.y, e.w, e.h, main, secondary, stroke);
        break;
      case 'malware':
        drawRealisticMalware(e.x, e.y, e.w, e.h, main, secondary, stroke);
        break;
      case 'trojan':
        drawRealisticTrojan(e.x, e.y, e.w, e.h, main, secondary, stroke);
        break;
      case 'ransomware':
        drawRealisticRansomware(e.x, e.y, e.w, e.h, main, secondary, stroke);
        break;
      case 'spyware':
        drawRealisticSpyware(e.x, e.y, e.w, e.h, main, secondary, stroke);
        break;
      case 'rootkit':
        drawRealisticRootkit(e.x, e.y, e.w, e.h, main, secondary, stroke);
        break;
      default:
        drawRoundedRect(e.x, e.y, e.w, e.h, 5, main, stroke);
    }
    
    ctx.restore();
  }

  // Realistic Bot - Robot emoji with circuit details
  function drawRealisticBot(x, y, w, h, main, secondary, stroke) {
    // Background with metallic gradient
    const gradient = ctx.createRadialGradient(x + w/2, y + h/2, 0, x + w/2, y + h/2, w/2);
    gradient.addColorStop(0, main);
    gradient.addColorStop(1, secondary);
    drawRoundedRect(x, y, w, h, 6, gradient, stroke);
    
    // Robot emoji as base
    ctx.font = `${Math.min(w, h) * 0.7}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFD700';
    ctx.fillText('🤖', x + w/2, y + h/2);
    
    // Circuit overlay
    ctx.strokeStyle = '#00FFFF';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h/3);
    ctx.lineTo(x + w - 2, y + h/3);
    ctx.moveTo(x + 2, y + 2*h/3);
    ctx.lineTo(x + w - 2, y + 2*h/3);
    ctx.stroke();
  }

  // Realistic Worm - Bug emoji with digital trail
  function drawRealisticWorm(x, y, w, h, main, secondary, stroke) {
    // Digital trail effect
    for (let i = 0; i < 3; i++) {
      const alpha = 0.6 - i * 0.2;
      const offsetX = i * 2;
      ctx.globalAlpha = alpha;
      drawRoundedRect(x - offsetX, y, w, h, 4, main, stroke);
    }
    ctx.globalAlpha = 1;
    
    // Main body
    drawRoundedRect(x, y, w, h, 4, secondary, stroke);
    
    // Bug emoji
    ctx.font = `${Math.min(w, h) * 0.8}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🐛', x + w/2, y + h/2);
    
    // Digital particles
    ctx.fillStyle = main;
    for (let i = 0; i < 3; i++) {
      const px = x + w + 2 + i * 3;
      const py = y + h/2 + (Math.sin(performance.now() * 0.01 + i) * 3);
      ctx.fillRect(px, py, 1, 1);
    }
  }

  // Realistic Virus - Microbe emoji with infection aura
  function drawRealisticVirus(x, y, w, h, main, secondary, stroke) {
    const centerX = x + w/2;
    const centerY = y + h/2;
    
    // Infection aura (pulsing effect)
    const pulseScale = 1 + Math.sin(performance.now() * 0.005) * 0.1;
    const auraRadius = Math.min(w, h) / 2 * pulseScale;
    const auraGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, auraRadius);
    auraGradient.addColorStop(0, main + '80');
    auraGradient.addColorStop(1, main + '00');
    ctx.fillStyle = auraGradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, auraRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // Main body
    drawRoundedRect(x, y, w, h, 8, secondary, stroke);
    
    // Microbe emoji
    ctx.font = `${Math.min(w, h) * 0.9}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🦠', centerX, centerY);
  }

  // Realistic Malware - Skull emoji with corruption effect
  function drawRealisticMalware(x, y, w, h, main, secondary, stroke) {
    // Corrupted background with glitch effect
    ctx.fillStyle = main;
    for (let i = 0; i < 5; i++) {
      const glitchX = x + Math.random() * 4 - 2;
      const glitchY = y + Math.random() * 4 - 2;
      const glitchW = w + Math.random() * 4 - 2;
      const glitchH = h + Math.random() * 4 - 2;
      drawRoundedRect(glitchX, glitchY, glitchW, glitchH, 4, main + '40', stroke);
    }
    
    // Main body
    drawRoundedRect(x, y, w, h, 5, secondary, stroke);
    
    // Skull emoji
    ctx.font = `${Math.min(w, h) * 0.8}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💀', x + w/2, y + h/2);
    
    // Warning symbols around
    ctx.font = `${Math.min(w, h) * 0.3}px Arial`;
    ctx.fillText('⚠️', x + w - 4, y + 4);
  }

  // Realistic Trojan - Horse emoji with deceptive appearance
  function drawRealisticTrojan(x, y, w, h, main, secondary, stroke) {
    // Gift box background (deceptive appearance)
    const gradient = ctx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, '#FFD700');
    gradient.addColorStop(1, main);
    drawRoundedRect(x, y, w, h, 6, gradient, stroke);
    
    // Horse emoji
    ctx.font = `${Math.min(w, h) * 0.7}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🐴', x + w/2, y + h/2);
    
    // Hidden danger indicator
    ctx.font = `${Math.min(w, h) * 0.3}px Arial`;
    ctx.fillText('🎁', x + 2, y + h - 8);
    
    // Suspicious glow
    ctx.strokeStyle = '#FF0000';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.setLineDash([]);
  }

  // Realistic Ransomware - Lock emoji with money demand
  function drawRealisticRansomware(x, y, w, h, main, secondary, stroke) {
    // Dark threatening background
    const gradient = ctx.createRadialGradient(x + w/2, y + h/2, 0, x + w/2, y + h/2, w/2);
    gradient.addColorStop(0, '#330000');
    gradient.addColorStop(1, main);
    drawRoundedRect(x, y, w, h, 4, gradient, stroke);
    
    // Lock emoji
    ctx.font = `${Math.min(w, h) * 0.6}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔒', x + w/2, y + h/2 - 2);
    
    // Money demand indicator
    ctx.font = `${Math.min(w, h) * 0.25}px Arial`;
    ctx.fillText('💰', x + w - 6, y + h - 6);
    
    // Warning border
    ctx.strokeStyle = '#FF0000';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
  }

  // Realistic Spyware - Eye emoji with surveillance effect
  function drawRealisticSpyware(x, y, w, h, main, secondary, stroke) {
    // Surveillance gradient background
    const gradient = ctx.createRadialGradient(x + w/2, y + h/2, 0, x + w/2, y + h/2, w/2);
    gradient.addColorStop(0, secondary);
    gradient.addColorStop(1, main);
    drawRoundedRect(x, y, w, h, 8, gradient, stroke);
    
    // Eye emoji
    ctx.font = `${Math.min(w, h) * 0.8}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👁️', x + w/2, y + h/2);
    
    // Scanning lines effect
    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.7;
    for (let i = 0; i < 3; i++) {
      const lineY = y + (i + 1) * h / 4;
      ctx.beginPath();
      ctx.moveTo(x, lineY);
      ctx.lineTo(x + w, lineY);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    
    // Privacy breach indicator
    ctx.font = `${Math.min(w, h) * 0.25}px Arial`;
    ctx.fillText('📡', x + 2, y + 6);
  }

  // Realistic Rootkit - Gear emoji with system infiltration
  function drawRealisticRootkit(x, y, w, h, main, secondary, stroke) {
    // System-level background with matrix effect
    drawRoundedRect(x, y, w, h, 3, main, stroke);
    
    // Matrix-like background pattern
    ctx.fillStyle = secondary + '30';
    for (let i = 0; i < w; i += 3) {
      for (let j = 0; j < h; j += 4) {
        if (Math.random() > 0.7) {
          ctx.fillRect(x + i, y + j, 1, 2);
        }
      }
    }
    
    // Gear emoji (system component)
    ctx.font = `${Math.min(w, h) * 0.7}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚙️', x + w/2, y + h/2);
    
    // Root access indicator
    ctx.font = `${Math.min(w, h) * 0.3}px Arial`;
    ctx.fillText('🔓', x + w - 8, y + 4);
    
    // System infiltration lines
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 2]);
    ctx.beginPath();
    ctx.moveTo(x, y + h/2);
    ctx.lineTo(x + w, y + h/2);
    ctx.moveTo(x + w/2, y);
    ctx.lineTo(x + w/2, y + h);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** Input -> Player updates */
  function updatePlayer(delta) {
    const p = game.player;
    let move = 0;
    if (pressedKeys.has('arrowleft') || pressedKeys.has('a')) move -= 1;
    if (pressedKeys.has('arrowright') || pressedKeys.has('d')) move += 1;
    
    // Mark gameplay as started when player first moves
    if (move !== 0 && !game.gameplayStarted) {
      game.gameplayStarted = true;
    }
    
    // Apply speed boost
    const currentSpeed = p.powerUps.has('speed') ? p.speed * 1.5 : p.speed;
    p.x += move * currentSpeed * delta;
    p.x = Math.max(10, Math.min(WORLD.width - p.w - 10, p.x));

    if (p.cooldownMs > 0) p.cooldownMs -= delta * 1000;

    // Adjust shooting cooldown based on power-ups
    let shotCooldown = GAME_RULES.playerShotCooldownMs;
    if (p.powerUps.has('rapidfire')) shotCooldown *= 0.5;

    const maxBullets = p.powerUps.has('tripleshot') || p.powerUps.has('multishot') ? 
                     GAME_RULES.maxPlayerBullets * 2 : GAME_RULES.maxPlayerBullets;
    const canShoot = game.playerBullets.length < maxBullets;
    
    if ((pressedKeys.has(' ') || pressedKeys.has('space')) && p.cooldownMs <= 0 && canShoot) {
      // Mark gameplay as started when player first shoots
      if (!game.gameplayStarted) {
        game.gameplayStarted = true;
      }
      
      shootPlayerBullets();
      p.cooldownMs = shotCooldown;
      playShootSound();
    }

    if (p.flashFrames > 0) p.flashFrames -= 1;
  }

  function shootPlayerBullets() {
    const p = game.player;
    const bulletSpeed = -GAME_RULES.playerBulletSpeed;
    
    // Handle laser weapon separately - creates beam instead of bullets
    if (p.powerUps.has('powerlaser')) {
      const laserX = p.x + p.w / 2;
      const laserY = p.y;
      game.laserBeam = createLaserBeam(laserX, laserY);
      return; // Don't create bullets for laser
    }
    
    // Determine bullet type for non-laser weapons
    let bulletType = 'normal';
    if (p.powerUps.has('piercing')) bulletType = 'piercing';
    else if (p.powerUps.has('explosive')) bulletType = 'explosive';

    if (p.powerUps.has('multishot')) {
      // Star burst pattern - 5 directions
      const angles = [-0.8, -0.4, 0, 0.4, 0.8];
      for (const angle of angles) {
        const bulletX = p.x + p.w / 2 - 2;
        const bulletY = p.y - 10;
        const bullet = createBullet(bulletX, bulletY, bulletSpeed, true, bulletType);
        bullet.vx = Math.sin(angle) * Math.abs(bulletSpeed) * 0.5;
        bullet.vy = Math.cos(angle) * bulletSpeed;
        game.playerBullets.push(bullet);
      }
    } else if (p.powerUps.has('tripleshot')) {
      // Three bullets spread
      const spread = 0.3;
      for (let i = -1; i <= 1; i++) {
        const bulletX = p.x + p.w / 2 - 2 + i * 8;
        const bulletY = p.y - 10;
        const bullet = createBullet(bulletX, bulletY, bulletSpeed, true, bulletType);
        bullet.vx = i * spread * Math.abs(bulletSpeed) * 0.3;
        game.playerBullets.push(bullet);
      }
    } else {
      // Single bullet
      const bulletX = p.x + p.w / 2 - 2;
      const bulletY = p.y - 10;
      game.playerBullets.push(createBullet(bulletX, bulletY, bulletSpeed, true, bulletType));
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
    for (const b of game.playerBullets) {
      b.y += b.vy * delta;
      if (b.vx) b.x += b.vx * delta; // Handle horizontal movement for spread shots
    }
    for (const b of game.enemyBullets) b.y += b.vy * delta;

    game.playerBullets = game.playerBullets.filter((b) => 
      b.y + b.h > 0 && b.x + b.w > 0 && b.x < WORLD.width);
    game.enemyBullets = game.enemyBullets.filter((b) => b.y < WORLD.height + 10);
  }

  /** Laser Beam System */
  function createLaserBeam(x, y) {
    return {
      x: x,
      y: y,
      width: 45, // Much wider beam for hitting multiple enemies
      endY: 0, // Top of screen
      duration: 150, // milliseconds
      timeRemaining: 150,
      damage: 3, // High damage
      color: '#FF0000',
      glowColor: '#FFAA00',
      intensity: 1.0, // For pulsing effect
      hitEnemies: new Set(), // Track which enemies were hit to prevent multiple hits
      hitBoss: false, // Track if boss was hit this frame
    };
  }

  function updateLaserBeam(laser, delta) {
    if (!laser) return null;
    
    laser.timeRemaining -= delta * 1000;
    laser.intensity = Math.max(0.3, laser.timeRemaining / laser.duration);
    
    // Reset hit flags each frame so laser can continue damaging
    laser.hitBoss = false;
    
    if (laser.timeRemaining <= 0) {
      return null; // Laser expired
    }
    
    return laser;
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

  function handleLaserCollisions(laser) {
    if (!laser) return;
    
    // Check collision with boss first
    if (game.boss && !laser.hitBoss) {
      const bossCenterX = game.boss.x + game.boss.w / 2;
      const beamLeft = laser.x - laser.width / 2;
      const beamRight = laser.x + laser.width / 2;
      
      // Check if boss is in the laser beam path
      if (bossCenterX >= beamLeft && bossCenterX <= beamRight &&
          game.boss.y + game.boss.h >= laser.endY && game.boss.y <= laser.y) {
        
        // Boss hit by laser! Apply massive damage
        const laserDamage = 8; // Laser does significant damage to boss per frame
        game.boss.health -= laserDamage;
        game.boss.health = Math.max(0, game.boss.health);
        laser.hitBoss = true; // Prevent multiple hits per frame
        
        // Create explosion effects on boss
        const explosionX = laser.x + Math.random() * laser.width - laser.width / 2;
        const explosionY = game.boss.y + Math.random() * game.boss.h;
        game.explosions.push(createExplosion(explosionX, explosionY, '#FF6600', 20));
        
        if (game.boss.health > 0) {
          playEnemyDestroySound();
        }
      }
    }
    
    // Check collision with regular enemies
    if (!game.formation || !game.formation.enemies) return;
    
    for (const enemy of game.formation.enemies) {
      if (!enemy.alive || laser.hitEnemies.has(enemy)) continue;
      
      // Check if enemy is in the laser beam path
      const enemyCenterX = enemy.x + enemy.w / 2;
      const beamLeft = laser.x - laser.width / 2;
      const beamRight = laser.x + laser.width / 2;
      
      if (enemyCenterX >= beamLeft && enemyCenterX <= beamRight &&
          enemy.y + enemy.h >= laser.endY && enemy.y <= laser.y) {
        
        // Enemy hit by laser!
        enemy.alive = false;
        enemy.flashFrames = GAME_RULES.framesForFlash;
        game.score += enemy.type.score;
        laser.hitEnemies.add(enemy); // Prevent multiple hits
        
        // Create explosion
        const explosionX = enemy.x + enemy.w / 2;
        const explosionY = enemy.y + enemy.h / 2;
        game.explosions.push(createExplosion(explosionX, explosionY, enemy.type.color));
        
        playEnemyDestroySound();
        checkRowClear(enemy);
        
        // Random power-up drop
        if (Math.random() < GAME_RULES.powerUpDropChance) {
          game.powerUps.push(createPowerUpDrop(enemy.x + enemy.w/2 - 12, enemy.y + enemy.h/2 - 12));
        }
      }
    }
  }

  /** Power-Up Management */
  function updatePowerUps(delta) {
    for (const p of game.powerUps) {
      p.y += p.vy * delta;
      p.pulseTime += 1;
    }
    
    // Remove power-ups that have fallen off screen
    game.powerUps = game.powerUps.filter(p => p.y < WORLD.height + 50);
  }

  function collectPowerUp(powerUp) {
    const p = game.player;
    
    switch (powerUp.type.key) {
      case 'shield':
        p.powerUps.add('shield');
        p.shieldHits = 0; // Reset shield to full strength
        game.notifications.push(createNotification('🛡️ SHIELD: Absorbs 3 hits', '#4169E1'));
        break;
      case 'speed':
        p.powerUps.add('speed');
        game.notifications.push(createNotification('💨 SPEED: 50% faster movement', '#32CD32'));
        break;
      case 'rapidfire':
        p.powerUps.add('rapidfire');
        game.notifications.push(createNotification('⚡ RAPID FIRE: Shoots 2x faster', '#FFFF00'));
        break;
      case 'tripleshot':
        // Replace multishot if active
        p.powerUps.delete('multishot');
        p.powerUps.add('tripleshot');
        game.notifications.push(createNotification('🔺 TRIPLE SHOT: 3 bullets spread', '#00FFFF'));
        break;
      case 'multishot':
        // Replace tripleshot if active
        p.powerUps.delete('tripleshot');
        p.powerUps.add('multishot');
        game.notifications.push(createNotification('✨ STAR BURST: 5-way shooting', '#FFD700'));
        break;
      case 'powerlaser':
        // Replace other weapon types
        p.powerUps.delete('piercing');
        p.powerUps.delete('explosive');
        p.powerUps.add('powerlaser');
        game.notifications.push(createNotification('🔥 POWER LASER: Double damage beam', '#FF0000'));
        break;
      case 'piercing':
        // Replace other weapon types
        p.powerUps.delete('powerlaser');
        p.powerUps.delete('explosive');
        p.powerUps.add('piercing');
        game.notifications.push(createNotification('🏹 PIERCING: Pass through enemies', '#FF69B4'));
        break;
      case 'explosive':
        // Replace other weapon types
        p.powerUps.delete('powerlaser');
        p.powerUps.delete('piercing');
        p.powerUps.add('explosive');
        game.notifications.push(createNotification('💥 EXPLOSIVE: Area damage blast', '#FF4500'));
        break;
      case 'ally':
        // Activate ally wingman
        game.ally = createAlly();
        game.notifications.push(createNotification('👥 WINGMAN: 5-second ally fighter', '#9370DB'));
        break;
      case 'extralife':
        // Add extra life
        game.lives += 1;
        game.notifications.push(createNotification('❤️ EXTRA LIFE: +1 Life gained!', '#FF1493'));
        playExtraLifeSound();
        return; // Don't play normal power-up sound
    }
    
    playPowerUpSound();
  }

  /** Collisions */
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
      let bulletHit = false;
      
      if (!game.formation || !game.formation.enemies) continue;
      for (const e of game.formation.enemies) {
        if (!e.alive) continue;
        if (rectsOverlap({ x: b.x, y: b.y, w: b.w, h: b.h }, { x: e.x, y: e.y, w: e.w, h: e.h })) {
          e.alive = false;
          e.flashFrames = GAME_RULES.framesForFlash;
          game.score += e.type.score;
          
          // Create explosion and play sound
          const explosionX = e.x + e.w / 2;
          const explosionY = e.y + e.h / 2;
          game.explosions.push(createExplosion(explosionX, explosionY, e.type.color));
          
          // Explosive bullets create larger explosions
          if (b.explosive) {
            // Damage nearby enemies
            if (game.formation && game.formation.enemies) {
              for (const nearbyEnemy of game.formation.enemies) {
                if (!nearbyEnemy.alive) continue;
              const distance = Math.sqrt(
                Math.pow(nearbyEnemy.x + nearbyEnemy.w/2 - explosionX, 2) + 
                Math.pow(nearbyEnemy.y + nearbyEnemy.h/2 - explosionY, 2)
              );
              if (distance < 50) { // Explosion radius
                nearbyEnemy.alive = false;
                game.score += nearbyEnemy.type.score * 0.5; // Half points for explosion kills
                game.explosions.push(createExplosion(
                  nearbyEnemy.x + nearbyEnemy.w/2, 
                  nearbyEnemy.y + nearbyEnemy.h/2, 
                  nearbyEnemy.type.color
                ));
              }
            }
            }
          }
          
          playEnemyDestroySound();
          
          // Check for row clear after destroying enemy
          checkRowClear(e);
          
          // Random power-up drop
          if (Math.random() < GAME_RULES.powerUpDropChance) {
            game.powerUps.push(createPowerUpDrop(e.x + e.w/2 - 12, e.y + e.h/2 - 12));
          }
          
          // Piercing bullets don't get destroyed
          if (!b.piercing) {
            bulletHit = true;
          break;
        }
      }
    }

      if (bulletHit) {
        game.playerBullets.splice(i, 1);
      }
    }

    // Player bullets vs boss
    if (game.boss) {
      for (let i = game.playerBullets.length - 1; i >= 0; i--) {
        const b = game.playerBullets[i];
        if (rectsOverlap({ x: b.x, y: b.y, w: b.w, h: b.h }, 
                         { x: game.boss.x, y: game.boss.y, w: game.boss.w, h: game.boss.h })) {
          
          // Calculate damage based on bullet type
          let damage = 1;
          if (b.type === 'piercing') damage = 2;
          else if (b.explosive) damage = 3;
          else if (b.type === 'powerlaser') damage = 5;
          
          game.boss.health -= damage;
          game.boss.health = Math.max(0, game.boss.health); // Don't go below 0
          
          // Create explosion at hit point
          const explosionX = b.x + b.w / 2;
          const explosionY = b.y + b.h / 2;
          game.explosions.push(createExplosion(explosionX, explosionY, '#FF6600', 15));
          
          // Boss hit effects
          if (game.boss.health > 0) {
            playEnemyDestroySound();
            // Boss flash effect could be added here
          }
          
          // Remove bullet (even piercing bullets are stopped by boss)
          game.playerBullets.splice(i, 1);
        }
      }
    }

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
            p.shieldHits = 0;
            game.ally = null; // Remove ally when player dies
            game.laserBeam = null; // Remove laser beam when player dies
          game.gameOver = true;
            playGameOverSound();
          }
          
          // Create explosion and play sound when player is hit
          const explosionX = p.x + p.w / 2;
          const explosionY = p.y + p.h / 2;
          game.explosions.push(createExplosion(explosionX, explosionY, '#FF4444'));
          playPlayerHitSound();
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
        playRowClearSound();
        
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
        playBossDefeatedSound();
        startBossDeathSequence();
        // Return to Cosmic Drift music after boss defeat
        if (!game.musicDisabled) {
          setTimeout(() => {
            playBackgroundTrack2();
          }, 2000); // Wait 2 seconds into death animation before music change
        }
      }
      
      // Check if boss reached player
      if (game.boss && game.boss.y + game.boss.h >= game.player.y) {
        game.gameOver = true;
        playGameOverSound();
      }
      
      return; // Exit early for boss waves
    }
    
    // Regular wave logic
    if (!game.formation || !game.formation.enemies) return;
    
    const remaining = game.formation.enemies.filter((e) => e.alive);
    if (remaining.length === 0) {
      game.wave += 1;
      
      // Check if next wave is a boss wave
      if (game.wave === GAME_RULES.bossWave) {
        // Spawn dragon boss instead of regular formation
        game.boss = createDragonBoss();
        game.formation = null; // No regular enemies during boss fight
        game.notifications.push(createNotification('🐉 BOSS BATTLE: Cyber Dragon Awakened!', '#FF0000'));
        // Switch to Red Alert music for boss battle
        if (!game.musicDisabled) {
          playBackgroundTrack5();
        }
      } else {
        // Regular wave
      game.formation = createFormation(game.wave);
      }
      
      game.playerBullets = [];
      game.enemyBullets = [];
      game.lastEnemyFireMs = 0;
      
      // Give bonus life every 5 waves (but not on boss wave)
      if (game.wave > 1 && (game.wave - 1) % 5 === 0 && game.wave !== GAME_RULES.bossWave) {
        game.lives += 1;
        game.notifications.push(createNotification('🏆 MILESTONE: +1 Life for wave ' + (game.wave - 1) + '!', '#FFD700'));
        playExtraLifeSound();
      }
      
      if (game.wave !== GAME_RULES.bossWave) {
        playWaveCompleteSound();
      }
    }

    // Check if regular enemies reached player
    for (const e of remaining) {
      if (e.y + e.h >= game.player.y) {
        game.gameOver = true;
        playGameOverSound();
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
    if (pressedKeys.has('s')) {
      game.soundEnabled = !game.soundEnabled;
      pressedKeys.delete('s');
      // Play a quick beep to confirm toggle (only if sound is being enabled)
      if (game.soundEnabled) {
        createSound(800, 0.1, 'sine', 0.1);
      }
    }
    if (pressedKeys.has('l')) {
      // Secret laser cheat - give player the power laser weapon
      const p = game.player;
      p.powerUps.delete('piercing');
      p.powerUps.delete('explosive');
      p.powerUps.add('powerlaser');
      // Subtle confirmation beep (higher pitched than normal sounds)
      if (game.soundEnabled) {
        createSound(1200, 0.08, 'sine', 0.04);
      }
      pressedKeys.delete('l');
    }
    
    // Background Music Track Selection (Keys 1-5)
    if (pressedKeys.has('1')) {
      playBackgroundTrack1();
      game.notifications.push(createNotification('🎵 SPACE INVADERS CLASSIC!', '#00FF00'));
      pressedKeys.delete('1');
    }
    if (pressedKeys.has('2')) {
      playBackgroundTrack2();
      game.notifications.push(createNotification('🎵 COSMIC DRIFT!', '#9966FF'));
      pressedKeys.delete('2');
    }
    if (pressedKeys.has('3')) {
      playBackgroundTrack3();
      game.notifications.push(createNotification('🎵 BATTLE STATIONS!', '#FFD700'));
      pressedKeys.delete('3');
    }
    if (pressedKeys.has('4')) {
      playBackgroundTrack4();
      game.notifications.push(createNotification('🎵 NEBULA EXPLORER!', '#00FFFF'));
      pressedKeys.delete('4');
    }
    if (pressedKeys.has('5')) {
      playBackgroundTrack5();
      game.notifications.push(createNotification('🎵 RED ALERT!', '#FF4500'));
      pressedKeys.delete('5');
    }
    if (pressedKeys.has('6')) {
      // Toggle background music on/off (keeps sound effects)
      if (currentBackgroundMusic.trackNumber > 0) {
        stopBackgroundMusic();
        game.musicDisabled = true;
        game.notifications.push(createNotification('🎵🔇 BACKGROUND MUSIC OFF', '#808080'));
      } else {
        game.musicDisabled = false;
        game.notifications.push(createNotification('🎵🔊 BACKGROUND MUSIC ON', '#00FF00'));
      }
      pressedKeys.delete('6');
    }
    if (pressedKeys.has('0')) {
      stopBackgroundMusic();
      game.notifications.push(createNotification('🔇 MUSIC STOPPED', '#808080'));
      pressedKeys.delete('0');
    }
    
    if (pressedKeys.has('\\')) {
      // Secret boss testing shortcut - jump to wave 20 (dragon boss)
      if (game.wave !== GAME_RULES.bossWave) {
        game.wave = GAME_RULES.bossWave;
                game.boss = createDragonBoss();
        game.formation = null; // Clear regular enemies
        game.playerBullets = [];
        game.enemyBullets = [];
        game.powerUps = [];
        game.explosions = [];
        game.notifications.push(createNotification('🐉 BOSS TESTING MODE ACTIVATED!', '#FF0000'));
        // Switch to Red Alert music for boss testing
        if (!game.musicDisabled) {
          playBackgroundTrack5();
        }
        if (game.soundEnabled) {
          createSound(666, 0.2, 'sawtooth', 0.08); // Ominous testing sound
        }
      }
      pressedKeys.delete('\\');
    }
  }

  function restartGame() {
    // Update high score if current score is higher (before resetting score)
    if (game.score > game.highScore) {
      game.highScore = game.score;
      localStorage.setItem('cyberDefendersHighScore', game.highScore.toString());
    }
    
    // Use the comprehensive initialization function
    initializeGameFromScratch();
  }

  /** Main loop */
  let lastTs = performance.now();
  function frame(now) {
    const deltaMs = now - lastTs;
    const delta = Math.min(50, deltaMs) / 1000;
    lastTs = now;

    handleMetaKeys();
    drawBackground(deltaMs);

    // Always update fade transition
    if (game.fadeOut) {
      updateFadeTransition(now);
    }
    
    // Always update boss death animation (even during victory screen)
    if (game.bossDefeated) {
      updateBossDeathAnimation(now);
    }
    
    if (!game.paused && !game.gameOver && !game.victoryScreen && !game.fadeOut) {
      // Normal game updates (skip during boss death animation)
      if (!game.bossDefeated) {
        // Normal game updates
      updatePlayer(delta);
      updateFormation(delta, now);
      updateBullets(delta);
        updatePowerUps(delta);
        if (game.ally && game.ally.active) {
          updateAlly(game.ally, delta);
        }
        if (game.laserBeam) {
          game.laserBeam = updateLaserBeam(game.laserBeam, delta);
          handleLaserCollisions(game.laserBeam);
        }
        if (game.boss) {
          updateDragonBoss(game.boss, delta, now);
        }
      handleCollisions();
      checkWaveProgression();
      }
    }
    
    // Always update explosions and notifications, even when paused
    updateExplosions(game.explosions, delta);
    updateNotifications(game.notifications, delta);

    // Draw everything (unless we're fading out)
    if (!game.victoryScreen && !game.fadeOut) {
    drawHUD();
      if (game.formation && game.formation.enemies) {
    for (const e of game.formation.enemies) if (e.alive) drawEnemy(e);
      }
      if (game.boss && !game.bossDefeated) {
        drawDragonBoss(game.boss);
      }
      // Draw boss death animation if in progress
      if (game.bossDefeated) {
        drawBossDeathAnimation(now);
      }
    for (const b of game.playerBullets) drawBullet(b);
    for (const b of game.enemyBullets) drawBullet(b);
      if (game.laserBeam) {
        drawLaserBeam(game.laserBeam);
      }
      for (const p of game.powerUps) drawPowerUp(p);
    drawPlayer();
      if (game.ally && game.ally.active) {
        drawAlly(game.ally);
      }
      drawPowerUpIndicators();
    }
    
    // Draw fresh game elements if fade completed
    if (game.fadeComplete) {
      drawHUD();
      if (game.formation && game.formation.enemies) {
        for (const e of game.formation.enemies) if (e.alive) drawEnemy(e);
      }
      drawPlayer();
    }
    
    drawExplosions(game.explosions);
    
    // Draw victory screen if active
    if (game.victoryScreen) {
      drawVictoryScreen(now);
    }

    // Draw banners and UI (unless fading)
    if (!game.fadeOut) {
    if (game.paused) {
        drawBanner('⏸️ GAME PAUSED ⏸️', 'PRESS P TO RESUME DEFENSE');
    } else if (game.gameOver) {
        drawBanner('💀 GAME OVER 💀', 'EARTH INVADED! PRESS R TO DEFEND AGAIN');
      } else if (game.wave === 1 && game.score === 0 && !game.gameplayStarted && !game.bossDefeated && !game.victoryScreen && !game.fadeOut && !game.fadeComplete) {
        drawBanner('🚨 CYBER THREAT DETECTED! 🚨', 'MOVE: ◀ ▶ or A D\nSHOOT: SPACE\nPAUSE: P | SOUND: S\nNEUTRALIZE ALL THREATS!');
      }
    }
    
    // Draw fresh start banner after fade completes
    if (game.fadeComplete && game.wave === 1 && game.score === 0 && !game.gameplayStarted) {
      drawBanner('🚨 CYBER THREAT DETECTED! 🚨', 'MOVE: ◀ ▶ or A D\nSHOOT: SPACE\nPAUSE: P | SOUND: S\nNEUTRALIZE ALL THREATS!');
    }

    // Draw notifications (unless fading)
    if (!game.fadeOut) {
      drawNotifications(game.notifications);
    }

    // Draw fade overlay last (on top of everything)
    if (game.fadeOut) {
      drawFadeOverlay(now);
    }

    requestAnimationFrame(frame);
  }
  
  // Start default background music on page load
  setTimeout(() => {
    if (!game.musicDisabled && currentBackgroundMusic.trackNumber === 0) {
      playBackgroundTrack2();
      console.log('🎵 Started default background music: Cosmic Drift');
    }
  }, 1000); // Wait 1 second for audio context to be ready
  
  requestAnimationFrame(frame);
})();
