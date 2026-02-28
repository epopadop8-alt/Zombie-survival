# Zombie Survival Game

A fast-paced browser-based survival game where you must defend yourself against waves of increasingly challenging zombies. Choose your difficulty, upgrade your arsenal, and survive as long as possible!

## Features

- **3 Difficulty Levels**: Easy, Medium, and Hard with different zombie speeds and health
- **4 Weapons**: Pistol (quick), Uzi (fast), Shotgun (spread), RPG (area damage)
- **Ammo System**: Manage ammunition with reload mechanics and visual reload bar
- **Powered-Up Zombies**: Multiple types appear after wave 7 with color indicators
  - 🔵 Blue: Speed Zombies (fast and deadly)
  - 🔴 Red: Damage Zombies (hit twice as hard)
  - 🟠 Orange: Tank Zombies (extra health)
- **Boss Fights**: Epic battles every 5 waves!
- **Shop System**: Earn money by defeating zombies and spend it on upgrades:
  - Damage upgrades
  - Weapon purchases (Uzi $150, Shotgun $200, RPG $300)
  - Health upgrades
  - Ammo capacity upgrades
  - Reload speed improvements
  - Turrets $150 (auto-shooting defensive towers)
  - Mines $100 (explosive traps)
  - Dog $250 (fights alongside you)
- **Progressive Difficulty**: Zombies increase in quantity and strength with each wave

## How to Play

### Controls
- **WASD** or **Arrow Keys**: Move your character
- **Mouse**: Aim your weapon
- **Left Click**: Shoot
- **1/2/3/4**: Switch weapons (Pistol/Uzi/Shotgun/RPG)
- **R**: Reload ammo (watch the green bar above your character!)

### Gameplay
1. Select your difficulty from the menu
2. Survive waves of zombies
3. Earn $10-20 per kill depending on zombie health
4. Use Shop to upgrade your character between waves
5. Survive as many waves as possible!

### Kill Rewards
- Single-hit zombies: $10
- Two-hit zombies: $15
- Three+ hit zombies: $20

### Difficulty Settings
- **Easy**: Slower zombies, less health
- **Medium**: Standard speed and health
- **Hard**: Fast zombies, more health

## Game States

- **Menu**: Select difficulty and start game
- **How To Play**: Tutorial and controls guide
- **Game**: Active gameplay, kill zombies and survive
- **Shop**: Between-wave upgrades and purchases
- **Game Over**: Final stats and restart option

## Weapons

### Pistol
- Fire Rate: 400ms
- Damage: 1 per bullet
- Good starting weapon

### Uzi
- Fire Rate: 150ms
- Damage: 1 per bullet
- Cost: $150
- High rate of fire, useful for groups

### Shotgun
- Fire Rate: 600ms
- Damage: 1 per bullet (fires 3 bullets in spread)
- Cost: $200
- Great for close encounters

### RPG
- Fire Rate: 1000ms
- Damage: 3x per shot
- Cost: $300
- **Area damage** - explodes and hits all zombies in radius!
- Perfect for handling crowds and bosses

## Upgrades

Each upgrade can be purchased multiple times (except weapons):
- **Damage**: Increase bullet damage (+$75)
- **Uzi**: Buy the Uzi weapon ($150)
- **Shotgun**: Buy the Shotgun weapon ($200)
- **RPG**: Buy the RPG weapon ($300)
- **Health**: Add an extra life (+$50)
- **Ammo**: Increase max ammo capacity by 5 (+$60)
- **Reload Speed**: Reduce reload time by 100ms (+$80)
- **Turret**: Place an auto-turret ($150 each)
- **Mine**: Place an explosive mine ($100 each)
- **Dog**: Recruit a combat dog companion ($250)

## Installation

### Play Online
1. Open `index.html` in a modern web browser (Chrome, Firefox, Safari, Edge)
2. Enjoy!

### Local Development
```bash
# Clone the repository
git clone https://github.com/yourusername/zombie-survival.git
cd zombie-survival

# Open in your browser
# Option 1: Double-click index.html
# Option 2: Use a local server (recommended for best results)
python -m http.server 8000
# Then visit http://localhost:8000
```

## Files

- `index.html`: Main game page with canvas and controls
- `style.css`: Game styling and dark theme
- `game.js`: Complete game logic and implementation
- `highscore.txt`: Track your best performance (local)
- `record.txt`: Alternative score tracking

## Browser Support

Works best in:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Game Tips

1. **Manage Ammo**: Don't waste bullets; reload between rounds
2. **Use Turrets Strategically**: Place them in high-traffic areas
3. **Save for Upgrades**: Survivability upgrades are more valuable early game
4. **Weapon Selection**: Use Uzi for groups, Shotgun for close combat, Pistol for accuracy
5. **Dog Synergy**: The dog excels at dealing with flanking zombies
6. **Mine Placement**: Lay mines in choke points where zombies cluster

## Future Enhancements

- Sound effects and background music
- Leaderboard system
- Additional weapon types
- Special zombie variants
- Persistence and profile system
- Mobile touch controls
- Co-op multiplayer

## Credits

Developed with vanilla JavaScript and HTML5 Canvas.

## License

MIT License - Feel free to modify and distribute!

---

**Survive. Thrive. Dominate.**
