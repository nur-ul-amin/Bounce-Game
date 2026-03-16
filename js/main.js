/* ========================================
   MAIN GAME LOOP - State machine & boot
   ======================================== */

const Game = {
    state: 'menu', // menu, playing, paused, gameover, levelcomplete, intro
    currentLevel: 0,
    player: null,
    levelData: null, // Deep copy of current level grid
    tileStates: {},  // State per tile (collected, activated, broken, etc.)
    movingPlatforms: [],
    animTime: 0,
    lastTime: 0,
    keys: { left: false, right: false, up: false, down: false },
    exitActive: false,

    // Cheat code system
    cheatBuffer: '',
    cheatTimeout: null,
    activeCheat: null,

    init() {
        Renderer.init();
        AudioManager.init();
        UI.init();
        this.player = new Player();
        this.bindEvents();
        UI.showMainMenu();
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    },

    bindEvents() {
        // Keyboard input
        document.addEventListener('keydown', (e) => {
            this.handleKey(e.key, true);
            // First interaction - resume audio context
            AudioManager.resume();
        });

        document.addEventListener('keyup', (e) => {
            this.handleKey(e.key, false);
        });

        // Menu buttons
        document.getElementById('btn-play').addEventListener('click', () => {
            AudioManager.playClick();
            this.startLevel(0);
        });

        document.getElementById('btn-continue').addEventListener('click', () => {
            AudioManager.playClick();
            const save = SaveManager.load();
            // Continue from highest unlocked but incomplete, or last level
            let lvl = Math.min(save.highestLevel - 1, LEVELS.length - 1);
            this.startLevel(lvl);
        });

        document.getElementById('btn-levels').addEventListener('click', () => {
            AudioManager.playClick();
            UI.showLevelSelect();
        });

        document.getElementById('btn-settings').addEventListener('click', () => {
            AudioManager.playClick();
            UI.showSettings();
        });

        document.getElementById('btn-back-levels').addEventListener('click', () => {
            AudioManager.playClick();
            UI.showMainMenu();
        });

        document.getElementById('btn-back-settings').addEventListener('click', () => {
            AudioManager.playClick();
            UI.showMainMenu();
        });

        document.getElementById('toggle-sfx').addEventListener('click', () => {
            AudioManager.toggleSFX();
            UI.updateToggles();
            AudioManager.playClick();
        });

        document.getElementById('toggle-music').addEventListener('click', () => {
            AudioManager.toggleMusic();
            UI.updateToggles();
        });

        document.getElementById('btn-resume').addEventListener('click', () => {
            AudioManager.playClick();
            this.resumeGame();
        });

        document.getElementById('btn-restart').addEventListener('click', () => {
            AudioManager.playClick();
            this.restartLevel();
        });

        document.getElementById('btn-quit').addEventListener('click', () => {
            AudioManager.playClick();
            this.quitToMenu();
        });

        document.getElementById('btn-retry').addEventListener('click', () => {
            AudioManager.playClick();
            this.restartLevel();
        });

        document.getElementById('btn-quit-gameover').addEventListener('click', () => {
            AudioManager.playClick();
            this.quitToMenu();
        });

        document.getElementById('btn-next-level').addEventListener('click', () => {
            AudioManager.playClick();
            if (this.currentLevel < LEVELS.length - 1) {
                this.startLevel(this.currentLevel + 1);
            }
        });

        document.getElementById('btn-quit-complete').addEventListener('click', () => {
            AudioManager.playClick();
            UI.hideAll();
            UI.showLevelSelect();
            this.state = 'menu';
            AudioManager.stopMusic();
        });
    },

    handleKey(key, pressed) {
        switch (key) {
            case 'ArrowLeft': case 'a': case 'A': this.keys.left = pressed; break;
            case 'ArrowRight': case 'd': case 'D': this.keys.right = pressed; break;
            case 'ArrowUp': case 'w': case 'W': case ' ': this.keys.up = pressed; break;
            case 'ArrowDown': case 's': case 'S': this.keys.down = pressed; break;
            case 'p': case 'P': case 'Escape':
                if (pressed) {
                    if (this.state === 'playing') this.pauseGame();
                    else if (this.state === 'paused') this.resumeGame();
                }
                break;
        }

        // Cheat code tracking (letters and numbers)
        if (pressed && key.length === 1) {
            this.cheatBuffer += key.toLowerCase();
            if (this.cheatTimeout) clearTimeout(this.cheatTimeout);
            this.cheatTimeout = setTimeout(() => { this.cheatBuffer = ''; }, 3000);

            // Check cheat codes
            if (this.cheatBuffer.endsWith('7474')) {
                this.activateCheat('bigball');
                this.cheatBuffer = '';
            } else if (this.cheatBuffer.endsWith('6767')) {
                this.activateCheat('speedball');
                this.cheatBuffer = '';
            } else if (this.cheatBuffer.endsWith('noorish')) {
                this.activateCheat('noorish');
                this.cheatBuffer = '';
            }
        }
    },

    activateCheat(cheatName) {
        if (!this.player) return;

        if (this.activeCheat === cheatName) {
            // Toggle off
            this.activeCheat = null;
            this.player.radius = this.player.baseRadius;
            this.player.jumpMultiplier = 1.0;
            this.player.speedMultiplier = 1.0;
            AudioManager.playDeath(); // feedback sound
            return;
        }

        this.activeCheat = cheatName;

        if (cheatName === 'bigball') {
            // 7474: Bigger ball (but still fits in gaps) + higher jumps
            this.player.radius = this.player.baseRadius * 1.4;
            this.player.jumpMultiplier = 1.6;
            this.player.speedMultiplier = 1.0;
            this.player.invincibleForever = false;
            AudioManager.playSpring();
            AudioManager.playLevelComplete();
        } else if (cheatName === 'speedball') {
            // 6767: Smaller ball + faster speed
            this.player.radius = this.player.baseRadius * 0.65;
            this.player.jumpMultiplier = 1.0;
            this.player.speedMultiplier = 1.8;
            this.player.invincibleForever = false;
            AudioManager.playSpring();
            AudioManager.playRingCollect();
        } else if (cheatName === 'noorish') {
            // Secret God Mode
            this.player.radius = this.player.baseRadius;
            this.player.jumpMultiplier = 1.3;
            this.player.speedMultiplier = 1.5;
            this.player.invincibleForever = true; 
            this.player.lives = 99;
            AudioManager.playLevelComplete();
            ParticleSystem.emitPortal(this.player.x, this.player.y);
        }

        Camera.shake(6, 0.3);
    },

    startLevel(index) {
        this.currentLevel = index;
        const levelDef = LEVELS[index];

        // Deep copy level data
        this.levelData = levelDef.data.map(row => [...row]);
        this.tileStates = {};
        this.movingPlatforms = createMovingPlatforms(this.levelData);
        this.exitActive = false;

        // Find start position
        const start = findPlayerStart(this.levelData);
        const totalRings = countRings(this.levelData);

        this.player.fullReset(start.x, start.y, totalRings);

        // Init camera
        Camera.init(this.levelData[0].length, this.levelData.length);
        Camera.x = Math.max(0, start.x - CANVAS_W / 2);
        Camera.y = Math.max(0, start.y - CANVAS_H / 2);

        ParticleSystem.clear();

        // Update HUD
        UI.updateHUD(this.player, levelDef.name);

        // Show level intro
        this.state = 'intro';
        UI.showLevelIntro(levelDef, () => {
            this.state = 'playing';
            AudioManager.startMusic();
        });
    },

    restartLevel() {
        UI.hideAll();
        this.startLevel(this.currentLevel);
    },

    pauseGame() {
        this.state = 'paused';
        UI.showPause();
        AudioManager.stopMusic();
    },

    resumeGame() {
        this.state = 'playing';
        UI.hidePause();
        AudioManager.startMusic();
    },

    quitToMenu() {
        this.state = 'menu';
        UI.hideAll();
        UI.showMainMenu();
        AudioManager.stopMusic();
    },

    loop(timestamp) {
        const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
        this.lastTime = timestamp;
        this.animTime += dt;

        if (this.state === 'playing') {
            this.update(dt);
            this.render();
        } else if (this.state === 'intro') {
            // Still render the level behind the intro overlay
            this.render();
        } else if (this.state === 'paused' || this.state === 'gameover' || this.state === 'levelcomplete') {
            this.render();
        }

        requestAnimationFrame((t) => this.loop(t));
    },

    update(dt) {
        const player = this.player;
        const level = this.levelData;

        // Update player
        player.update(dt, this.keys);

        // Update moving platforms
        this.movingPlatforms.forEach(p => p.update(dt));

        // Update particles
        ParticleSystem.update(dt);

        if (!player.alive) {
            if (player.deathTimer <= 0) {
                if (player.lives <= 0) {
                    this.state = 'gameover';
                    UI.showGameOver();
                    AudioManager.playGameOver();
                    AudioManager.stopMusic();
                } else {
                    player.respawn();
                }
            }
            return;
        }

        // Collision detection
        const collisionResult = Collision.resolvePlayerLevel(player, level, this.tileStates);

        // Moving platform collisions
        this.movingPlatforms.forEach(p => {
            Collision.resolvePlayerMovingPlatform(player, p, collisionResult);
        });

        if (collisionResult.grounded) {
            player.grounded = true;
            // Landing squash effect
            if (!player.wasGrounded && player.vy >= 0) {
                player.squash = 0.75;
                player.stretch = 1.25;
            }
        }

        // Hit spike
        if (collisionResult.hitSpike) {
            player.die();
            return;
        }

        // Hit spring
        if (collisionResult.hitSpring) {
            player.vy = -650;
            player.squash = 1.4;
            player.stretch = 0.6;
            AudioManager.playSpring();
            ParticleSystem.emitSpring(player.x, player.y + player.radius);
        }

        // Collect ring
        if (collisionResult.hitRing) {
            const key = collisionResult.hitRing.key;
            this.tileStates[key] = { collected: true };
            player.ringsCollected++;
            player.score += 100;
            AudioManager.playRingCollect();
            ParticleSystem.emitRingCollect(
                collisionResult.hitRing.tx * TILE_SIZE + TILE_SIZE / 2,
                collisionResult.hitRing.ty * TILE_SIZE + TILE_SIZE / 2
            );

            // Check if all rings collected
            if (player.ringsCollected >= player.totalRings) {
                this.exitActive = true;
            }
        }

        // Activate checkpoint
        if (collisionResult.hitCheckpoint) {
            const key = collisionResult.hitCheckpoint.key;
            if (!this.tileStates[key] || !this.tileStates[key].activated) {
                this.tileStates[key] = { activated: true };
                player.lastCheckpoint = {
                    x: collisionResult.hitCheckpoint.tx * TILE_SIZE + TILE_SIZE / 2,
                    y: collisionResult.hitCheckpoint.ty * TILE_SIZE - player.radius - 4
                };
                player.score += 200;
                AudioManager.playCheckpoint();
                ParticleSystem.emitCheckpoint(
                    collisionResult.hitCheckpoint.tx * TILE_SIZE + TILE_SIZE / 2,
                    collisionResult.hitCheckpoint.ty * TILE_SIZE + TILE_SIZE / 2
                );
            }
        }

        // Hit breakable block
        if (collisionResult.hitBreakable) {
            const key = collisionResult.hitBreakable.key;
            const state = this.tileStates[key] || { hits: 0 };
            state.hits = (state.hits || 0) + 1;
            if (state.hits >= 2) {
                state.broken = true;
                // Remove from level
                this.levelData[collisionResult.hitBreakable.ty][collisionResult.hitBreakable.tx] = TILE.EMPTY;
                ParticleSystem.emitBreakBlock(
                    collisionResult.hitBreakable.tx * TILE_SIZE + TILE_SIZE / 2,
                    collisionResult.hitBreakable.ty * TILE_SIZE + TILE_SIZE / 2
                );
            }
            this.tileStates[key] = state;
        }

        // Hit exit
        if (collisionResult.hitExit && this.exitActive) {
            this.completeLevel();
            return;
        }

        // Update exit portal tile state
        // Find all exit tiles and update their state
        for (let y = 0; y < level.length; y++) {
            for (let x = 0; x < level[0].length; x++) {
                if (level[y][x] === TILE.EXIT) {
                    this.tileStates[`${x},${y}`] = { active: this.exitActive };
                    // Emit portal particles if active
                    if (this.exitActive && Math.random() < 0.3) {
                        ParticleSystem.emitPortal(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2);
                    }
                }
            }
        }

        // Camera follow
        Camera.follow(player.x, player.y, dt);

        // Update HUD
        UI.updateHUD(player, LEVELS[this.currentLevel].name);
    },

    completeLevel() {
        this.state = 'levelcomplete';
        AudioManager.playLevelComplete();
        AudioManager.stopMusic();

        const player = this.player;

        // Calculate stars
        let stars = 1; // Completed = 1 star
        if (player.ringsCollected >= player.totalRings) stars = 2; // All rings = 2
        if (player.lives >= 3) stars = 3; // All rings + no deaths = 3

        // Bonus score
        player.score += player.lives * 300;
        player.score += stars * 500;

        // Save
        SaveManager.saveLevelComplete(this.currentLevel, player.score, stars, LEVELS.length);

        // Show UI
        UI.updateNextLevelButton(this.currentLevel);
        UI.showLevelComplete(
            player.ringsCollected,
            player.totalRings,
            player.lives,
            player.score,
            stars
        );
    },

    render() {
        const ctx = Renderer.ctx;
        const levelDef = LEVELS[this.currentLevel];
        const theme = THEMES[levelDef.theme];
        const camX = Camera.getDrawX();
        const camY = Camera.getDrawY();

        // Clear
        Renderer.clear(theme);

        // Background
        Renderer.drawBackground(camX, camY, theme, this.levelData[0].length, this.levelData.length);

        // Draw tiles
        for (let y = 0; y < this.levelData.length; y++) {
            for (let x = 0; x < this.levelData[0].length; x++) {
                const type = this.levelData[y][x];
                if (type !== TILE.EMPTY) {
                    const key = `${x},${y}`;
                    Renderer.drawTile(x, y, type, theme, camX, camY, this.animTime, this.tileStates[key]);
                }
            }
        }

        // Draw moving platforms
        this.movingPlatforms.forEach(p => {
            Renderer.drawMovingPlatform(p, theme, camX, camY);
        });

        // Draw particles
        ParticleSystem.draw(ctx, camX, camY);

        // Draw player
        this.player.draw(ctx, camX, camY, this.animTime);
    }
};

// Boot
window.addEventListener('DOMContentLoaded', () => {
    Game.init();
});
