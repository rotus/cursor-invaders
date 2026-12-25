# 🛡️ Cyber Defenders

A modern, cybersecurity-themed Space Invaders game built with HTML5 Canvas and JavaScript. Defend the network against realistic cyber threats with an arsenal of advanced power-ups and tactical gameplay.

![Game Preview](https://img.shields.io/badge/Status-Live-brightgreen) ![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow) ![HTML5](https://img.shields.io/badge/HTML5-Canvas-orange)

## 🎮 **Game Features**

### 🦾 **Realistic Cybersecurity Enemies**
- **🤖 Bots** - Automated attack scripts with circuit patterns
- **🐛 Worms** - Self-replicating malware with digital trails  
- **🦠 Viruses** - Infectious code with pulsing auras
- **💀 Malware** - Destructive software with glitch effects
- **🐴 Trojans** - Deceptive threats disguised as gifts
- **🔒 Ransomware** - Data encryption threats with lock symbols
- **👁️ Spyware** - Surveillance software with scanning effects
- **⚙️ Rootkits** - Deep system infiltrators with matrix backgrounds

### ⚔️ **Strategic Power-Up System**
Pulse uses one fire mode at a time. Rapid Fire, Triple Shot and Star Burst replace one another and stay inactive while a special weapon is equipped.

- **⚡ Rapid Fire** - Double Pulse firing rate
- **🔺 Triple Shot** - Three-way Pulse spread
- **✨ Star Burst** - Five-way shooting pattern
- **🔥 Power Laser** - Piercing beam with 3–10 shots per pickup. Hold Space to charge for up to one second, then release to fire. The cockpit shows shots left.
- **🏹 Piercing Shot** - Bullets pass through enemies
- **💥 Explosive Rounds** - Area damage explosions
- **🛡️ Energy Shield** - Absorbs enemy attacks
- **💨 Speed Boost** - Enhanced movement speed
- **👥 Wingman** - AI ally companion (5 seconds)

### 🎯 **Advanced Gameplay Mechanics**
- **Rare Drop System** - 12% drop chance, max 3 per wave
- **Weapon Exclusivity** - Strategic weapon selection
- **Dynamic Explosions** - Particle-based visual effects
- **Chain Reactions** - Explosive bullets trigger area damage
- **Shield Visualization** - Real-time protection indicators
- **Ally AI System** - Autonomous companion with timer

### 🎵 **Professional Audio System**
- **Web Audio API** - High-quality synthesized sounds
- **Dynamic Sound Effects** - Shooting, explosions, power-ups
- **Contextual Audio** - Different sounds for each action
- **Auto-activation** - Seamless audio context management

## 🚀 **How to Play**

### 🎮 **Controls**
- **Movement:** `←→` Arrow Keys or `A/D`
- **Shoot:** `Space`
- **Pause:** `P`. Switching tabs or leaving the browser window pauses play and mutes audio. Press `P` to resume when you return.
- **Restart:** `R`

### 🏆 **Objectives**
1. **Defend the Network** - Stop all cyber threats from reaching your system
2. **Collect Power-Ups** - Strategically gather rare enhancements
3. **Survive Waves** - Each wave brings more advanced threats
4. **Maximize Score** - Different enemies award varying points

### 💡 **Strategy Tips**
- **Power-ups are rare** - Only 3 maximum per wave, choose wisely
- **Weapon types are exclusive** - Plan your loadout strategy
- **Use allies effectively** - Coordinate movement for maximum coverage
- **Shield management** - 3-hit protection, use strategically
- **Explosive chains** - Position explosive rounds for maximum damage

## 🛠️ **Technical Features**

### 🏗️ **Architecture**
- **Modular Design** - Separate systems for enemies, power-ups, and effects
- **Entity Component System** - Flexible game object management
- **State Management** - Comprehensive game state tracking
- **Performance Optimized** - 60fps smooth gameplay

### 🎨 **Visual Systems**
- **Particle Effects** - Dynamic explosion animations
- **Glow Effects** - Shader-like visual enhancements
- **Emoji Graphics** - Modern, recognizable enemy representations
- **Smooth Animations** - Interpolated movement and effects

### 🔊 **Audio Engine**
- **Procedural Generation** - Real-time sound synthesis
- **Multi-layered Effects** - Complex explosion sounds
- **Dynamic Mixing** - Automatic volume management
- **Cross-browser Support** - WebKit and standard Web Audio API

## 🚀 **Quick Start**

### 📦 **Installation**
```bash
# Clone the repository
git clone https://github.com/rotus/cursor-invaders.git
cd cursor-invaders

# Start local server (Python 3)
python3 -m http.server 8001

# Or use any static file server
# Open http://localhost:8001 in your browser
```

### 🌐 **Browser Requirements**
- **Modern Browser** - Chrome, Firefox, Safari, Edge
- **JavaScript Enabled** - ES6+ support required
- **Audio Support** - Web Audio API compatible
- **Canvas Support** - HTML5 Canvas required

## 🎯 **Game Statistics**

| Feature | Count | Description |
|---------|-------|-------------|
| **Enemy Types** | 8 | Unique cybersecurity threats |
| **Power-Ups** | 9 | Strategic enhancement options |
| **Sound Effects** | 5+ | Dynamic audio feedback |
| **Visual Effects** | 10+ | Particles, glows, animations |
| **Lines of Code** | 1,384 | Professional game engine |

## 🏆 **Scoring System**

| Enemy Type | Base Points | Special Features |
|------------|-------------|------------------|
| 🤖 **Bot** | 15 pts | Circuit overlay effects |
| 🐛 **Worm** | 20 pts | Digital trail particles |
| 🦠 **Virus** | 30 pts | Pulsing infection aura |
| 💀 **Malware** | 35 pts | Glitch corruption visual |
| 🐴 **Trojan** | 40 pts | Deceptive appearance |
| 🔒 **Ransomware** | 50 pts | Lock symbol with threats |
| 👁️ **Spyware** | 45 pts | Surveillance scanning lines |
| ⚙️ **Rootkit** | 60 pts | Matrix background pattern |

## 🔧 **Development**

### 📝 **File Structure**
```
cursor-invaders/
├── index.html          # Game container and UI
├── game.js             # Game simulation and drawing
├── audio.js            # Sound effects and music
├── input.js            # Keyboard and focus handling
├── game.test.cjs       # Run with node --test game.test.cjs
├── styles.css          # Visual styling and themes
└── README.md           # This documentation
```

### 🎨 **Code Highlights**
- **Power-Up System** - Weighted rarity distribution
- **Ally AI** - Smooth following and autonomous shooting
- **Collision Detection** - Precise rectangular overlap detection
- **Visual Effects** - Canvas-based particle system
- **Sound Synthesis** - Procedural Web Audio generation

## 🎮 **Play Now**

**🌐 Live Demo:** [http://localhost:8001](http://localhost:8001) *(after starting local server)*

**📋 Experience the ultimate cybersecurity defense simulation with:**
- ✅ Realistic cyber threat representations
- ✅ Strategic power-up collection mechanics  
- ✅ Advanced AI ally companion system
- ✅ Professional visual and audio effects
- ✅ Engaging progressive difficulty scaling

---

**🛡️ Defend the Network. Secure the Future. Play Cyber Defenders!**

*Built with ❤️ using vanilla JavaScript and HTML5 Canvas*
