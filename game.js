const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

// Load images
const images = {
    background: new Image(),
    player: new Image(),
    zombie: new Image()
};

images.background.src = 'assets/background.png';
images.player.src = 'assets/player.png';
images.zombie.src = 'assets/zombie.png';

// Fallback if images fail to load after 3 seconds
let imagesLoaded = false;
setTimeout(() => { imagesLoaded = true; }, 3000);

// Game state
let state = {
    player: null,
    bullets: [],
    zombies: [],
    turrets: [],
    mines: [],
    dog: null,
    wave: 1,
    difficulty: "Medium",
    z_speed: 1.5,
    z_health: 1,
    game_state: "menu",
    weapons_owned: []
};

// Utility functions
function getKillReward(maxHp) {
    if (maxHp <= 1) return 10;
    if (maxHp === 2) return 15;
    if (maxHp >= 3) return 20;
    return 10;
}

function drawButton(text, x, y, w, h, hover, disabled) {
    const color = disabled ? '#141414' : (hover ? '#3c3c3c' : '#232323');
    const borderColor = disabled ? '#3c3c3c' : '#b4b4b4';
    const textColor = disabled ? '#646464' : '#ffffff';

    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = textColor;
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2);

    return { x, y, w, h };
}

function isPointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

// Classes
class Player {
    constructor() {
        this.pos = { x: WIDTH / 2 - 30, y: HEIGHT / 2 - 30 };
        this.lives = 3;
        this.money = 0;
        this.damage = 1;
        this.weapon = "pistol";
        this.ammo = 20;
        this.max_ammo = 20;
        this.reload_delay = 1200;
        this.last_reload = 0;
        this.fire_delays = { pistol: 400, uzi: 150, shotgun: 600, rpg: 1000 };
        this.fire_delay = this.fire_delays.pistol;
        this.last_shot = 0;
        this.SIZE = 60;
        this.SPEED = 5;
    }

    center() {
        return { x: this.pos.x + this.SIZE / 2, y: this.pos.y + this.SIZE / 2 };
    }

    handleInput(keys) {
        if (keys['w'] || keys['ArrowUp']) this.pos.y -= this.SPEED;
        if (keys['s'] || keys['ArrowDown']) this.pos.y += this.SPEED;
        if (keys['a'] || keys['ArrowLeft']) this.pos.x -= this.SPEED;
        if (keys['d'] || keys['ArrowRight']) this.pos.x += this.SPEED;
        this.pos.x = Math.max(0, Math.min(WIDTH - this.SIZE, this.pos.x));
        this.pos.y = Math.max(0, Math.min(HEIGHT - this.SIZE, this.pos.y));
    }

    tryShoot(target) {
        const now = Date.now();
        if (this.ammo <= 0) return [];
        if (now - this.last_shot > this.fire_delay) {
            const center = this.center();
            const dir = { x: target.x - center.x, y: target.y - center.y };
            const len = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
            if (len > 0) {
                const normalized = { x: dir.x / len, y: dir.y / len };
                this.last_shot = now;
                this.ammo--;
                const bullets = [];
                if (this.weapon === "shotgun") {
                    for (let offset of [-15, 0, 15]) {
                        const angle = Math.atan2(normalized.y, normalized.x) + (offset * Math.PI / 180);
                        const spreadDir = { x: Math.cos(angle), y: Math.sin(angle) };
                        bullets.push(new Bullet(center, spreadDir, this.damage));
                    }
                } else if (this.weapon === "rpg") {
                    bullets.push(new RPGBullet(center, normalized, this.damage));
                } else {
                    bullets.push(new Bullet(center, normalized, this.damage));
                }
                return bullets;
            }
        }
        return [];
    }

    reload() {
        const now = Date.now();
        if (now - this.last_reload > this.reload_delay && this.ammo < this.max_ammo) {
            this.ammo = this.max_ammo;
            this.last_reload = now;
        }
    }

    draw(context) {
        // Draw player image if loaded, otherwise fallback
        if (images.player.complete && images.player.naturalHeight !== 0) {
            context.drawImage(images.player, this.pos.x, this.pos.y, this.SIZE, this.SIZE);
        } else {
            // Fallback to blue square if image not loaded
            context.fillStyle = '#4080ff';
            context.fillRect(this.pos.x + 5, this.pos.y + 5, this.SIZE - 10, this.SIZE - 10);
            context.strokeStyle = '#c8e6ff';
            context.lineWidth = 3;
            context.strokeRect(this.pos.x + 5, this.pos.y + 5, this.SIZE - 10, this.SIZE - 10);
        }
        
        // Draw reload bar above player
        const now = Date.now();
        const reloadProgress = Math.min(1, (now - this.last_reload) / this.reload_delay);
        
        if (reloadProgress < 1) {
            const barWidth = this.SIZE;
            const barHeight = 6;
            // Background
            context.fillStyle = '#333333';
            context.fillRect(this.pos.x, this.pos.y - 18, barWidth, barHeight);
            // Progress
            context.fillStyle = '#00ff00';
            context.fillRect(this.pos.x, this.pos.y - 18, barWidth * reloadProgress, barHeight);
            // Border
            context.strokeStyle = '#00cc00';
            context.lineWidth = 1;
            context.strokeRect(this.pos.x, this.pos.y - 18, barWidth, barHeight);
        }
    }
}

class Bullet {
    constructor(pos, direction, damage = 1) {
        this.pos = { ...pos };
        this.direction = { ...direction };
        this.damage = damage;
        this.alive = true;
        this.SPEED = 12;
        this.RADIUS = 5;
    }

    update() {
        this.pos.x += this.direction.x * this.SPEED;
        this.pos.y += this.direction.y * this.SPEED;
        if (this.pos.x < 0 || this.pos.x > WIDTH || this.pos.y < 0 || this.pos.y > HEIGHT) {
            this.alive = false;
        }
    }

    draw(context) {
        context.fillStyle = '#fff050';
        context.beginPath();
        context.arc(this.pos.x, this.pos.y, this.RADIUS, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#ffffff';
        context.beginPath();
        context.arc(this.pos.x, this.pos.y, 2, 0, Math.PI * 2);
        context.fill();
    }
}

class RPGBullet {
    constructor(pos, direction, damage = 1) {
        this.pos = { ...pos };
        this.direction = { ...direction };
        this.damage = damage * 3; // RPG does 3x damage
        this.alive = true;
        this.SPEED = 10;
        this.RADIUS = 8;
        this.EXPLOSION_RADIUS = 100;
    }

    update() {
        this.pos.x += this.direction.x * this.SPEED;
        this.pos.y += this.direction.y * this.SPEED;
        if (this.pos.x < 0 || this.pos.x > WIDTH || this.pos.y < 0 || this.pos.y > HEIGHT) {
            this.alive = false;
        }
    }

    explode(zombies, player) {
        // Deal damage to all zombies in explosion radius
        for (let z of zombies) {
            const d = Math.hypot(z.center().x - this.pos.x, z.center().y - this.pos.y);
            if (d < this.EXPLOSION_RADIUS) {
                z.health -= this.damage;
                if (z.health <= 0) {
                    z.alive = false;
                    player.money += getKillReward(z.max_hp);
                }
            }
        }
    }

    draw(context) {
        context.fillStyle = '#ff6600';
        context.beginPath();
        context.arc(this.pos.x, this.pos.y, this.RADIUS, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#ffaa00';
        context.beginPath();
        context.arc(this.pos.x, this.pos.y, 4, 0, Math.PI * 2);
        context.fill();
    }
}

class Zombie {
    constructor(x, y, health, speed, powered_type = 'normal') {
        this.pos = { x, y };
        this.health = health;
        this.max_hp = health;
        this.speed = speed;
        this.alive = true;
        this.powered_type = powered_type; // 'normal', 'speed', 'damage', 'tank'
        this.SIZE = 55;
        this.damage_multiplier = 1;
        
        // Apply power-up effects
        if (powered_type === 'speed') {
            this.speed *= 1.8;
            this.damage_multiplier = 1;
        } else if (powered_type === 'damage') {
            this.damage_multiplier = 2;
        } else if (powered_type === 'tank') {
            this.health *= 1.5;
            this.max_hp = this.health;
            this.speed *= 0.8;
        }
    }

    center() {
        return { x: this.pos.x + this.SIZE / 2, y: this.pos.y + this.SIZE / 2 };
    }

    moveToward(target) {
        const diff = { x: target.x - this.center().x, y: target.y - this.center().y };
        const len = Math.sqrt(diff.x * diff.x + diff.y * diff.y);
        if (len > 0) {
            this.pos.x += (diff.x / len) * this.speed;
            this.pos.y += (diff.y / len) * this.speed;
        }
    }

    getRect() {
        return { x: this.pos.x, y: this.pos.y, w: this.SIZE, h: this.SIZE };
    }

    draw(context) {
        // Draw zombie image if loaded, otherwise fallback
        if (images.zombie.complete && images.zombie.naturalHeight !== 0) {
            context.drawImage(images.zombie, this.pos.x, this.pos.y, this.SIZE, this.SIZE);
        } else {
            // Fallback to green square if image not loaded
            context.fillStyle = '#2d8c2d';
            context.fillRect(this.pos.x + 3, this.pos.y + 3, this.SIZE - 6, this.SIZE - 6);
            context.strokeStyle = '#50ff50';
            context.lineWidth = 2;
            context.strokeRect(this.pos.x + 3, this.pos.y + 3, this.SIZE - 6, this.SIZE - 6);
        }

        // Health bar
        const barW = this.SIZE;
        const ratio = this.health / this.max_hp;
        context.fillStyle = '#b40000';
        context.fillRect(this.pos.x, this.pos.y - 10, barW, 6);
        context.fillStyle = '#00dc50';
        context.fillRect(this.pos.x, this.pos.y - 10, barW * ratio, 6);

        // Powered-up indicator with color coding
        if (this.powered_type !== 'normal') {
            let color, outlineColor;
            if (this.powered_type === 'speed') {
                color = '#0099ff'; // Blue for speed
                outlineColor = '#00ccff';
            } else if (this.powered_type === 'damage') {
                color = '#ff3333'; // Red for damage
                outlineColor = '#ff6666';
            } else if (this.powered_type === 'tank') {
                color = '#ffb300'; // Orange for tank
                outlineColor = '#ffcc66';
            }
            
            context.fillStyle = color;
            context.beginPath();
            context.arc(this.pos.x + this.SIZE / 2, this.pos.y - 20, 8, 0, Math.PI * 2);
            context.fill();
            context.strokeStyle = outlineColor;
            context.lineWidth = 2;
            context.beginPath();
            context.arc(this.pos.x + this.SIZE / 2, this.pos.y - 20, 8, 0, Math.PI * 2);
            context.stroke();
        }
    }
}

class Boss {
    constructor(x, y) {
        this.pos = { x, y };
        this.health = 30;
        this.max_hp = 30;
        this.speed = 1.8;
        this.alive = true;
        this.SIZE = 80;
        this.damage_per_hit = 2;
    }

    center() {
        return { x: this.pos.x + this.SIZE / 2, y: this.pos.y + this.SIZE / 2 };
    }

    moveToward(target) {
        const diff = { x: target.x - this.center().x, y: target.y - this.center().y };
        const len = Math.sqrt(diff.x * diff.x + diff.y * diff.y);
        if (len > 0) {
            this.pos.x += (diff.x / len) * this.speed;
            this.pos.y += (diff.y / len) * this.speed;
        }
    }

    getRect() {
        return { x: this.pos.x, y: this.pos.y, w: this.SIZE, h: this.SIZE };
    }

    draw(context) {
        // Draw boss with distinctive styling
        context.fillStyle = '#8b0000';
        context.fillRect(this.pos.x, this.pos.y, this.SIZE, this.SIZE);
        context.strokeStyle = '#ff0000';
        context.lineWidth = 4;
        context.strokeRect(this.pos.x, this.pos.y, this.SIZE, this.SIZE);
        
        // Evil eyes
        context.fillStyle = '#ffff00';
        context.fillRect(this.pos.x + 15, this.pos.y + 20, 12, 12);
        context.fillRect(this.pos.x + 53, this.pos.y + 20, 12, 12);
        context.fillStyle = '#000000';
        context.fillRect(this.pos.x + 17, this.pos.y + 22, 8, 8);
        context.fillRect(this.pos.x + 55, this.pos.y + 22, 8, 8);

        // Health bar (larger than regular zombies)
        const barW = this.SIZE;
        const ratio = this.health / this.max_hp;
        context.fillStyle = '#330000';
        context.fillRect(this.pos.x, this.pos.y - 12, barW, 8);
        context.fillStyle = '#ff3333';
        context.fillRect(this.pos.x, this.pos.y - 12, barW * ratio, 8);
        
        // Boss indicator - purple crown
        context.fillStyle = '#ff00ff';
        context.beginPath();
        context.arc(this.pos.x + this.SIZE / 2, this.pos.y - 25, 12, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#ff66ff';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(this.pos.x + this.SIZE / 2, this.pos.y - 25, 12, 0, Math.PI * 2);
        context.stroke();
    }
}

class Turret {
    constructor(pos) {
        this.pos = { ...pos };
        this.last_shot = 0;
        this.RANGE = 220;
        this.FIRE_DELAY = 800;
        this.BULLET_DMG = 1;
    }

    update(zombies, bullets) {
        const now = Date.now();
        if (now - this.last_shot < this.FIRE_DELAY) return;

        let target = null;
        let best = this.RANGE;
        for (let z of zombies) {
            const d = Math.hypot(z.center().x - this.pos.x, z.center().y - this.pos.y);
            if (d < best) {
                best = d;
                target = z;
            }
        }

        if (target) {
            const diff = { x: target.center().x - this.pos.x, y: target.center().y - this.pos.y };
            const len = Math.sqrt(diff.x * diff.x + diff.y * diff.y);
            const direction = { x: diff.x / len, y: diff.y / len };
            bullets.push(new Bullet(this.pos, direction, this.BULLET_DMG));
            this.last_shot = now;
        }
    }

    draw(context) {
        context.fillStyle = '#7878b4';
        context.beginPath();
        context.arc(this.pos.x, this.pos.y, 14, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#c8c8ff';
        context.lineWidth = 2;
        context.beginPath();
        context.arc(this.pos.x, this.pos.y, 14, 0, Math.PI * 2);
        context.stroke();
    }
}

class Mine {
    constructor(pos) {
        this.pos = { ...pos };
        this.alive = true;
        this.exploding = false;
        this.explode_timer = 0;
        this.RADIUS = 15;
        this.EXPLOSION = 80;
        this.DAMAGE = 5;
    }

    checkTrigger(zombies) {
        for (let z of zombies) {
            const d = Math.hypot(z.center().x - this.pos.x, z.center().y - this.pos.y);
            if (d < this.RADIUS + 20) {
                this.exploding = true;
                this.explode_timer = Date.now();
                return;
            }
        }
    }

    applyExplosion(zombies, player = null) {
        for (let z of zombies) {
            const d = Math.hypot(z.center().x - this.pos.x, z.center().y - this.pos.y);
            if (d < this.EXPLOSION) {
                z.health -= this.DAMAGE;
                if (z.health <= 0) {
                    z.alive = false;
                    if (player) player.money += getKillReward(z.max_hp);
                }
            }
        }
    }

    draw(context) {
        if (this.exploding) {
            const age = Date.now() - this.explode_timer;
            const alpha = Math.max(0, 1 - (age / 255) * 3);
            const radius = Math.min(this.EXPLOSION, (age / 200) * this.EXPLOSION);
            context.fillStyle = `rgba(255, 120, 0, ${alpha})`;
            context.beginPath();
            context.arc(this.pos.x, this.pos.y, radius, 0, Math.PI * 2);
            context.fill();
            if (age > 400) this.alive = false;
        } else {
            context.fillStyle = '#c82828';
            context.beginPath();
            context.arc(this.pos.x, this.pos.y, this.RADIUS, 0, Math.PI * 2);
            context.fill();
            context.strokeStyle = '#ff6464';
            context.lineWidth = 2;
            context.beginPath();
            context.arc(this.pos.x, this.pos.y, this.RADIUS, 0, Math.PI * 2);
            context.stroke();
        }
    }
}

class Dog {
    constructor() {
        this.pos = { x: 100, y: 100 };
        this.last_atk = 0;
        this.target = null;
        this.SPEED = 3.5;
        this.RANGE = 160;
        this.ATTACK_DMG = 1;
        this.ATTACK_CD = 600;
    }

    update(playerCenter, zombies, player = null) {
        const now = Date.now();
        this.target = null;
        let best = this.RANGE;
        for (let z of zombies) {
            const d = Math.hypot(playerCenter.x - z.center().x, playerCenter.y - z.center().y);
            if (d < best) {
                best = d;
                this.target = z;
            }
        }

        if (this.target) {
            const diff = { x: this.target.center().x - this.pos.x, y: this.target.center().y - this.pos.y };
            const len = Math.sqrt(diff.x * diff.x + diff.y * diff.y);
            if (len > 0) {
                this.pos.x += (diff.x / len) * this.SPEED;
                this.pos.y += (diff.y / len) * this.SPEED;
            }
            const dist = Math.hypot(this.target.center().x - this.pos.x, this.target.center().y - this.pos.y);
            if (dist < 30 && now - this.last_atk > this.ATTACK_CD) {
                this.target.health -= this.ATTACK_DMG;
                if (this.target.health <= 0) {
                    this.target.alive = false;
                    if (player) player.money += getKillReward(this.target.max_hp);
                }
                this.last_atk = now;
            }
        } else {
            const diff = { x: playerCenter.x - this.pos.x, y: playerCenter.y - this.pos.y };
            const len = Math.sqrt(diff.x * diff.x + diff.y * diff.y);
            if (len > 40) {
                this.pos.x += (diff.x / len) * this.SPEED;
                this.pos.y += (diff.y / len) * this.SPEED;
            }
        }
    }

    draw(context) {
        context.fillStyle = '#c89650';
        context.beginPath();
        context.arc(this.pos.x, this.pos.y, 12, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#f0c878';
        context.lineWidth = 2;
        context.beginPath();
        context.arc(this.pos.x, this.pos.y, 12, 0, Math.PI * 2);
        context.stroke();
    }
}

function spawnWave(wave, zombie_speed, zombie_health) {
    let variance, powered_spawn;
    if (zombie_health === 1) {
        variance = [0, 0, 0, 1, 2];
        powered_spawn = 0.05;
    } else if (zombie_health === 2) {
        variance = [0, 1, 1, 2];
        powered_spawn = 0.3;
    } else {
        variance = [0, 0, 1, 1, 2];
        powered_spawn = 0.15;
    }

    let newZombies = [];
    
    // Spawn boss every 5 waves (waves 5, 10, 15, etc)
    if (wave > 1 && wave % 5 === 0) {
        const bossSide = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)];
        let bx, by;
        if (bossSide === 'top') { bx = WIDTH / 2; by = -80; }
        else if (bossSide === 'bottom') { bx = WIDTH / 2; by = HEIGHT; }
        else if (bossSide === 'left') { bx = -80; by = HEIGHT / 2; }
        else { bx = WIDTH + 80; by = HEIGHT / 2; }
        newZombies.push(new Boss(bx, by));
    }

    for (let i = 0; i < wave * 3 + 2; i++) {
        const side = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)];
        let x, y;
        if (side === 'top') { x = Math.random() * WIDTH; y = -60; }
        else if (side === 'bottom') { x = Math.random() * WIDTH; y = HEIGHT + 10; }
        else if (side === 'left') { x = -60; y = Math.random() * HEIGHT; }
        else { x = WIDTH + 10; y = Math.random() * HEIGHT; }

        const spd = zombie_speed * (0.85 + Math.random() * 0.3);
        const baseHp = zombie_health + Math.floor(wave / 3) + variance[Math.floor(Math.random() * variance.length)];
        
        let powered_type = 'normal';
        let hp = baseHp;
        let speed = spd;
        
        // Power-up logic starts at wave 7
        if (wave >= 7 && Math.random() < powered_spawn) {
            const powerTypes = ['speed', 'damage', 'tank'];
            powered_type = powerTypes[Math.floor(Math.random() * powerTypes.length)];
            hp = baseHp + 2;
            speed = spd * 1.2;
        }
        
        newZombies.push(new Zombie(x, y, hp, speed, powered_type));
    }
    return newZombies;
}

function resetGame() {
    state = {
        player: new Player(),
        bullets: [],
        zombies: [],
        turrets: [],
        mines: [],
        dog: null,
        boss: null,
        wave: 1,
        difficulty: "Medium",
        z_speed: 1.5,
        z_health: 1,
        game_state: "menu",
        weapons_owned: []
    };
    state.zombies = spawnWave(state.wave, state.z_speed, state.z_health);
}

// Input handling
const keys = {};
const mousePos = { x: 0, y: 0 };
let currentMenu = null;

window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (state.game_state === 'game') {
        if (e.key === 'r' || e.key === 'R') state.player.reload();
        if (e.key === '1') { state.player.weapon = 'pistol'; state.player.fire_delay = state.player.fire_delays.pistol; }
        if (e.key === '2' && state.weapons_owned.includes('uzi')) { state.player.weapon = 'uzi'; state.player.fire_delay = state.player.fire_delays.uzi; }
        if (e.key === '3' && state.weapons_owned.includes('shotgun')) { state.player.weapon = 'shotgun'; state.player.fire_delay = state.player.fire_delays.shotgun; }
        if (e.key === '4' && state.weapons_owned.includes('rpg')) { state.player.weapon = 'rpg'; state.player.fire_delay = state.player.fire_delays.rpg; }
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mousePos.x = e.clientX - rect.left;
    mousePos.y = e.clientY - rect.top;
});

canvas.addEventListener('click', (e) => {
    if (state.game_state === 'game') {
        const bullets = state.player.tryShoot(mousePos);
        state.bullets.push(...bullets);
    } else if (currentMenu) {
        currentMenu(e);
    }
});

// Drawing functions
function drawMenu() {
    ctx.fillStyle = '#0f0f14';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    
    // Background pattern
    ctx.strokeStyle = '#1a1a25';
    ctx.lineWidth = 1;
    for (let x = 0; x < WIDTH; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, HEIGHT);
        ctx.stroke();
    }
    for (let y = 0; y < HEIGHT; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
    }

    ctx.font = 'bold 48px Arial';
    ctx.fillStyle = '#3c0000';
    ctx.textAlign = 'center';
    ctx.fillText('Zombie Survival', WIDTH / 2, 100);
    ctx.fillStyle = '#dc2828';
    ctx.fillText('Zombie Survival', WIDTH / 2, 100);

    const diff = state.difficulty;
    const easy_btn = drawButton('Easy', 350, 195, 200, 44, 
        mousePos.x >= 350 && mousePos.x <= 550 && mousePos.y >= 195 && mousePos.y <= 239,
        diff === 'Easy');
    const med_btn = drawButton('Medium', 350, 250, 200, 44,
        mousePos.x >= 350 && mousePos.x <= 550 && mousePos.y >= 250 && mousePos.y <= 294,
        diff === 'Medium');
    const hard_btn = drawButton('Hard', 350, 305, 200, 44,
        mousePos.x >= 350 && mousePos.x <= 550 && mousePos.y >= 305 && mousePos.y <= 349,
        diff === 'Hard');

    ctx.fillStyle = '#b4e6b4';
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`Selected: ${diff}`, WIDTH / 2, 358);

    const start_btn = drawButton('▶  Start Game', 350, 385, 200, 48,
        mousePos.x >= 350 && mousePos.x <= 550 && mousePos.y >= 385 && mousePos.y <= 433);
    const howto_btn = drawButton('How To Play', 350, 445, 200, 44,
        mousePos.x >= 350 && mousePos.x <= 550 && mousePos.y >= 445 && mousePos.y <= 489);

    currentMenu = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (isPointInRect(x, y, easy_btn)) {
            state.difficulty = 'Easy';
            state.z_speed = 1.0;
            state.z_health = 1;
        } else if (isPointInRect(x, y, med_btn)) {
            state.difficulty = 'Medium';
            state.z_speed = 1.5;
            state.z_health = 1;
        } else if (isPointInRect(x, y, hard_btn)) {
            state.difficulty = 'Hard';
            state.z_speed = 2.5;
            state.z_health = 2;
        } else if (isPointInRect(x, y, start_btn)) {
            state.zombies = spawnWave(1, state.z_speed, state.z_health);
            state.game_state = 'game';
            currentMenu = null;
        } else if (isPointInRect(x, y, howto_btn)) {
            state.game_state = 'howto';
            currentMenu = null;
        }
    };
}

function drawHowTo() {
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    
    // Background pattern
    ctx.strokeStyle = '#1a1a25';
    ctx.lineWidth = 1;
    for (let x = 0; x < WIDTH; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, HEIGHT);
        ctx.stroke();
    }
    for (let y = 0; y < HEIGHT; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
    }

    ctx.font = '48px Arial';
    ctx.fillStyle = '#dcdcff';
    ctx.textAlign = 'center';
    ctx.fillText('How To Play', WIDTH / 2, 120);

    const lines = [
        ['WASD / Arrow Keys', 'Move your character'],
        ['Mouse', 'Aim'],
        ['Left Click', 'Shoot'],
        ['1 / 2 / 3 / 4', 'Switch: Pistol/Uzi/Shotgun/RPG'],
        ['R', 'Reload ammo (watch bar!)'],
        ['Survive waves', 'Kill all zombies to proceed'],
        ['Earn $10-20/kill', 'More for tougher zombies'],
        ['Powered Zombies', 'Colors show type after wave 7'],
        ['RPG weapon', 'Area damage, great for crowds']
    ];

    ctx.font = '18px Arial';
    for (let i = 0; i < lines.length; i++) {
        ctx.fillStyle = '#ffdc50';
        ctx.textAlign = 'left';
        ctx.fillText(lines[i][0] + ':', 200, 170 + i * 38);
        ctx.fillStyle = '#c8c8c8';
        ctx.fillText(lines[i][1], 460, 170 + i * 38);
    }

    const back_btn = drawButton('← Back', 350, 510, 200, 44,
        mousePos.x >= 350 && mousePos.x <= 550 && mousePos.y >= 510 && mousePos.y <= 554);

    currentMenu = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (isPointInRect(x, y, back_btn)) {
            state.game_state = 'menu';
            currentMenu = null;
        }
    };
}

function drawGame() {
    // Draw background image if loaded, otherwise fallback
    if (images.background.complete && images.background.naturalHeight !== 0) {
        ctx.drawImage(images.background, 0, 0, WIDTH, HEIGHT);
    } else {
        // Fallback to grid pattern if image not loaded
        ctx.fillStyle = '#142814';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.strokeStyle = '#193219';
        ctx.lineWidth = 1;
        for (let x = 0; x < WIDTH; x += 60) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, HEIGHT);
            ctx.stroke();
        }
        for (let y = 0; y < HEIGHT; y += 60) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(WIDTH, y);
            ctx.stroke();
        }
    }

    const p = state.player;
    p.handleInput(keys);

    for (let t of state.turrets) {
        t.update(state.zombies, state.bullets);
    }

    for (let i = state.mines.length - 1; i >= 0; i--) {
        const m = state.mines[i];
        if (!m.exploding) m.checkTrigger(state.zombies);
        else if (!m.alive) state.mines.splice(i, 1);
        else m.applyExplosion(state.zombies, p);
    }

    for (let i = state.bullets.length - 1; i >= 0; i--) {
        state.bullets[i].update();
        if (!state.bullets[i].alive) {
            // RPG explosions
            if (state.bullets[i] instanceof RPGBullet) {
                state.bullets[i].explode(state.zombies, p);
            }
            state.bullets.splice(i, 1);
        }
    }

    for (let i = state.zombies.length - 1; i >= 0; i--) {
        const z = state.zombies[i];
        z.moveToward(p.center());

        for (let j = state.bullets.length - 1; j >= 0; j--) {
            const b = state.bullets[j];
            if (b.alive && Math.hypot(z.pos.x + z.SIZE / 2 - b.pos.x, z.pos.y + z.SIZE / 2 - b.pos.y) < z.SIZE / 2 + b.RADIUS) {
                let damageDealt = b.damage;
                // Apply damage multiplier for damage-type powered zombies
                if (z.powered_type === 'damage') {
                    damageDealt = b.damage * z.damage_multiplier;
                }
                z.health -= damageDealt;
                b.alive = false;
                
                // RPG explodes on hit
                if (b instanceof RPGBullet) {
                    b.explode(state.zombies, p);
                } else if (z.health <= 0) {
                    z.alive = false;
                    p.money += getKillReward(z.max_hp);
                }
            }
        }

        if (z.alive && Math.hypot(z.pos.x + z.SIZE / 2 - (p.pos.x + p.SIZE / 2), z.pos.y + z.SIZE / 2 - (p.pos.y + p.SIZE / 2)) < (z.SIZE + p.SIZE) / 2) {
            let damageToPlayer = 1;
            // Damage-type zombies deal extra damage
            if (z.powered_type === 'damage') {
                damageToPlayer = 2;
            }
            p.lives -= damageToPlayer;
            z.alive = false;
            if (p.lives <= 0) state.game_state = 'gameover';
        }
    }

    // Handle boss fights
    if (state.boss) {
        state.boss.moveToward(p.center());

        // Boss collision with bullets
        for (let j = state.bullets.length - 1; j >= 0; j--) {
            const b = state.bullets[j];
            if (b.alive && Math.hypot(state.boss.pos.x + state.boss.SIZE / 2 - b.pos.x, state.boss.pos.y + state.boss.SIZE / 2 - b.pos.y) < state.boss.SIZE / 2 + b.RADIUS) {
                state.boss.health -= b.damage;
                b.alive = false;
                if (state.boss.health <= 0) {
                    state.boss.alive = false;
                    p.money += 200; // Big reward for boss
                }
            }
        }

        // Boss collision with turret bullets
        for (let t of state.turrets) {
            const d = Math.hypot(state.boss.center().x - t.pos.x, state.boss.center().y - t.pos.y);
            if (d < t.RANGE) {
                const diff = { x: state.boss.center().x - t.pos.x, y: state.boss.center().y - t.pos.y };
                const len = Math.sqrt(diff.x * diff.x + diff.y * diff.y);
                const direction = { x: diff.x / len, y: diff.y / len };
                state.bullets.push(new Bullet(t.pos, direction, t.BULLET_DMG));
            }
        }

        // Boss collision with player
        if (Math.hypot(state.boss.pos.x + state.boss.SIZE / 2 - (p.pos.x + p.SIZE / 2), state.boss.pos.y + state.boss.SIZE / 2 - (p.pos.y + p.SIZE / 2)) < (state.boss.SIZE + p.SIZE) / 2) {
            p.lives -= state.boss.damage_per_hit;
            if (p.lives <= 0) state.game_state = 'gameover';
        }
    }

    state.zombies = state.zombies.filter(z => z.alive);
    state.bullets = state.bullets.filter(b => b.alive);

    for (let t of state.turrets) t.draw(ctx);
    for (let m of state.mines) m.draw(ctx);
    for (let b of state.bullets) b.draw(ctx);
    for (let z of state.zombies) z.draw(ctx);
    
    if (state.boss && state.boss.alive) {
        state.boss.draw(ctx);
    }

    if (state.dog) {
        state.dog.update(p.center(), state.zombies, p);
        state.dog.draw(ctx);
    }

    p.draw(ctx);

    // Check if wave is complete (all zombies and boss defeated)
    if (state.zombies.length === 0 && (!state.boss || !state.boss.alive)) {
        state.game_state = 'shop';
        state.boss = null;
    }

    // HUD
    ctx.fillStyle = 'rgba(0, 0, 0, 190)';
    ctx.fillRect(0, 0, WIDTH, 55);
    ctx.fillStyle = '#ff5050';
    ctx.font = '24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`❤  ${p.lives}`, 20, 30);
    ctx.fillStyle = '#50ff50';
    ctx.fillText(`$  ${p.money}`, 180, 30);
    ctx.fillStyle = '#fff050';
    ctx.fillText(`Wave  ${state.wave}`, 400, 30);
    ctx.fillStyle = '#c8c864';
    ctx.fillText(`${p.weapon.toUpperCase()} | Ammo: ${p.ammo}/${p.max_ammo}`, 620, 30);
}

function drawShop() {
    ctx.fillStyle = '#191923';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    
    // Background pattern
    ctx.strokeStyle = '#2a2a35';
    ctx.lineWidth = 1;
    for (let x = 0; x < WIDTH; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, HEIGHT);
        ctx.stroke();
    }
    for (let y = 0; y < HEIGHT; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
    }

    ctx.font = '48px Arial';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('SHOP', WIDTH / 2, 80);

    ctx.font = '24px Arial';
    ctx.fillStyle = '#50ff50';
    ctx.fillText(`Money: $${state.player.money}`, WIDTH / 2, 125);

    ctx.font = '18px Arial';
    ctx.fillStyle = '#c8c8c8';
    ctx.fillText(`Wave ${state.wave} cleared! Wave ${state.wave + 1} incoming.`, WIDTH / 2, 155);

    const BX = 310, BW = 280, BH = 40;
    const p = state.player;
    const weapons_owned = state.weapons_owned;

    const buttons = [];
    buttons.push({ 
        name: 'dmg',
        text: `Upgrade Damage  ($75) — Dmg: ${p.damage}`,
        y: 165,
        disabled: p.money < 75
    });
    buttons.push({
        name: 'uzi',
        text: weapons_owned.includes('uzi') ? 'Uzi (owned)' : 'Buy Uzi ($150)',
        y: 206,
        disabled: p.money < 150 || weapons_owned.includes('uzi')
    });
    buttons.push({
        name: 'shotgun',
        text: weapons_owned.includes('shotgun') ? 'Shotgun (owned)' : 'Buy Shotgun ($200)',
        y: 247,
        disabled: p.money < 200 || weapons_owned.includes('shotgun')
    });
    buttons.push({
        name: 'rpg',
        text: weapons_owned.includes('rpg') ? 'RPG (owned)' : 'Buy RPG ($300)',
        y: 288,
        disabled: p.money < 300 || weapons_owned.includes('rpg')
    });
    buttons.push({
        name: 'health',
        text: `Extra Health    ($50) — HP: ${p.lives}`,
        y: 329,
        disabled: p.money < 50
    });
    buttons.push({
        name: 'ammo',
        text: `More Ammo       ($60) — Max: ${p.max_ammo}`,
        y: 370,
        disabled: p.money < 60
    });
    buttons.push({
        name: 'reload',
        text: `Faster Reload   ($80) — ${p.reload_delay}ms`,
        y: 411,
        disabled: p.money < 80
    });
    buttons.push({
        name: 'turret',
        text: `Buy Turret ($150) — Owned: ${state.turrets.length}`,
        y: 452,
        disabled: p.money < 150
    });
    buttons.push({
        name: 'mine',
        text: `Buy Mine   ($100)  — Laid: ${state.mines.length}`,
        y: 493,
        disabled: p.money < 100
    });
    const dogText = state.dog ? 'Dog (owned)' : 'Buy Dog ($250)';
    buttons.push({
        name: 'dog',
        text: dogText,
        y: 534,
        disabled: p.money < 250 || state.dog !== null
    });
    buttons.push({
        name: 'continue',
        text: '▶  Next Wave',
        y: 575,
        disabled: false
    });

    const buttonRects = {};
    for (let btn of buttons) {
        const hover = mousePos.x >= BX && mousePos.x <= BX + BW && mousePos.y >= btn.y && mousePos.y <= btn.y + BH;
        buttonRects[btn.name] = { x: BX, y: btn.y, w: BW, h: BH };
        drawButton(btn.text, BX, btn.y, BW, BH, hover, btn.disabled);
    }

    currentMenu = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (isPointInRect(x, y, buttonRects.dmg) && p.money >= 75) { p.damage++; p.money -= 75; }
        if (isPointInRect(x, y, buttonRects.uzi) && p.money >= 150 && !weapons_owned.includes('uzi')) { weapons_owned.push('uzi'); p.money -= 150; }
        if (isPointInRect(x, y, buttonRects.shotgun) && p.money >= 200 && !weapons_owned.includes('shotgun')) { weapons_owned.push('shotgun'); p.money -= 200; }
        if (isPointInRect(x, y, buttonRects.rpg) && p.money >= 300 && !weapons_owned.includes('rpg')) { weapons_owned.push('rpg'); p.money -= 300; }
        if (isPointInRect(x, y, buttonRects.health) && p.money >= 50) { p.lives++; p.money -= 50; }
        if (isPointInRect(x, y, buttonRects.ammo) && p.money >= 60) { p.max_ammo += 5; p.money -= 60; }
        if (isPointInRect(x, y, buttonRects.reload) && p.money >= 80) { p.reload_delay = Math.max(200, p.reload_delay - 100); p.money -= 80; }
        if (isPointInRect(x, y, buttonRects.turret) && p.money >= 150) { state.turrets.push(new Turret(p.center())); p.money -= 150; }
        if (isPointInRect(x, y, buttonRects.mine) && p.money >= 100) { state.mines.push(new Mine(p.center())); p.money -= 100; }
        if (isPointInRect(x, y, buttonRects.dog) && p.money >= 250 && !state.dog) { state.dog = new Dog(); p.money -= 250; }
        if (isPointInRect(x, y, buttonRects.continue)) {
            state.wave++;
            state.zombies = spawnWave(state.wave, state.z_speed, state.z_health);
            state.game_state = 'game';
            currentMenu = null;
        }
    };
}

function drawGameOver() {
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    
    // Background pattern
    ctx.strokeStyle = '#1a1a25';
    ctx.lineWidth = 1;
    for (let x = 0; x < WIDTH; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, HEIGHT);
        ctx.stroke();
    }
    for (let y = 0; y < HEIGHT; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
    }

    ctx.font = '48px Arial';
    ctx.fillStyle = '#dc1e1e';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', WIDTH / 2, 220);

    ctx.font = '24px Arial';
    ctx.fillStyle = '#c8c8c8';
    ctx.fillText(`You survived ${state.wave} wave(s)`, WIDTH / 2, 290);

    const restart_btn = drawButton('↺  Play Again', WIDTH / 2 - 100, 340, 200, 50,
        mousePos.x >= WIDTH / 2 - 100 && mousePos.x <= WIDTH / 2 + 100 && mousePos.y >= 340 && mousePos.y <= 390);

    currentMenu = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (isPointInRect(x, y, restart_btn)) {
            resetGame();
            currentMenu = null;
        }
    };
}

// Main game loop
function gameLoop() {
    const gs = state.game_state;

    if (gs === 'menu') drawMenu();
    else if (gs === 'howto') drawHowTo();
    else if (gs === 'game') drawGame();
    else if (gs === 'shop') drawShop();
    else if (gs === 'gameover') drawGameOver();

    requestAnimationFrame(gameLoop);
}

// Initialize
resetGame();
gameLoop();
