function createGameAudio(game) {
  let audioContext;
  let output;

  function syncOutput() {
    if (!output) return;
    output.gain.value = game.paused || game.backgrounded || !game.soundEnabled ? 0 : 1;
  }

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audioContext) {
      audioContext = new Audio();
      output = audioContext.createGain();
      output.connect(audioContext.destination);
      syncOutput();
    }
    if (audioContext.state === 'suspended') audioContext.resume();
  }

  function createSound(frequency, duration, type = 'sine', volume = 0.1) {
    if (!audioContext || game.paused || game.backgrounded || !game.soundEnabled) return;

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(output);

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
  const currentBackgroundMusic = {
    intervalId: null,
    trackNumber: 0, // 0 = no music, 1-5 = different tracks
    pendingNotes: new Set(),
    oscillators: []
  };

  function stopBackgroundMusic(keepSelection = false) {
    console.log('🎵 Stopping background music...');

    // Clear the interval timer
    if (currentBackgroundMusic.intervalId) {
      clearInterval(currentBackgroundMusic.intervalId);
      currentBackgroundMusic.intervalId = null;
    }

    currentBackgroundMusic.pendingNotes.forEach(clearTimeout);
    currentBackgroundMusic.pendingNotes.clear();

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
    if (!keepSelection) currentBackgroundMusic.trackNumber = 0;

    console.log('🎵 Background music stopped');
  }

  function createBgNote(freq, duration, type = 'square', volume = 0.03, startDelay = 0) {
    if (!audioContext || !game.soundEnabled || game.musicDisabled) return null;

    const timer = setTimeout(() => {
      currentBackgroundMusic.pendingNotes.delete(timer);
      if (!game.soundEnabled || game.musicDisabled) return;
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(output);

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
    currentBackgroundMusic.pendingNotes.add(timer);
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

  return {
    unlock,
    syncOutput,
    muteMusic() {
      stopBackgroundMusic(true);
    },
    resumeMusic() {
      const tracks = [playBackgroundTrack1, playBackgroundTrack2, playBackgroundTrack3,
                      playBackgroundTrack4, playBackgroundTrack5];
      const selected = tracks[currentBackgroundMusic.trackNumber - 1];
      if (!selected || game.musicDisabled) return;
      currentBackgroundMusic.trackNumber = 0;
      selected();
    },
    startMusic() {
      if (!currentBackgroundMusic.trackNumber) playBackgroundTrack2();
    },
    createSound,
    playShootSound,
    playWildcardWarning() {
      createSound(370, 0.19, 'triangle', 0.12);
      createSound(554, 0.11, 'square', 0.035);
    },
    playEnemyDestroySound,
    playPlayerHitSound,
    playWaveCompleteSound,
    playPowerUpSound,
    playRowClearSound,
    playExtraLifeSound,
    playGameOverSound,
    playBossAppearSound,
    playDragonRoarSound,
    playFireBombSound,
    playBossDefeatedSound,
    stopBackgroundMusic,
    playBackgroundTrack1,
    playBackgroundTrack2,
    playBackgroundTrack3,
    playBackgroundTrack4,
    playBackgroundTrack5,
  };
}
