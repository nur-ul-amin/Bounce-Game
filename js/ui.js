/* ========================================
   UI SYSTEM - Menus, HUD, overlays
   ======================================== */

const UI = {
    screens: {},
    
    init() {
        this.screens = {
            mainMenu: document.getElementById('main-menu'),
            levelSelect: document.getElementById('level-select'),
            settings: document.getElementById('settings-screen'),
            hud: document.getElementById('hud'),
            pause: document.getElementById('pause-menu'),
            gameOver: document.getElementById('game-over'),
            levelComplete: document.getElementById('level-complete'),
            levelIntro: document.getElementById('level-intro'),
        };
    },

    hideAll() {
        Object.values(this.screens).forEach(s => {
            s.classList.remove('active');
            s.classList.add('hidden');
        });
    },

    show(screenName) {
        const el = this.screens[screenName];
        if (el) {
            el.classList.remove('hidden');
            el.classList.add('active');
        }
    },

    hide(screenName) {
        const el = this.screens[screenName];
        if (el) {
            el.classList.add('hidden');
            el.classList.remove('active');
        }
    },

    showMainMenu() {
        this.hideAll();
        this.show('mainMenu');
        
        // Show/hide continue button
        const saveData = SaveManager.load();
        const continueBtn = document.getElementById('btn-continue');
        if (saveData.highestLevel > 1 || (saveData.levelData[0] && saveData.levelData[0].completed)) {
            continueBtn.style.display = '';
        } else {
            continueBtn.style.display = 'none';
        }
    },

    showLevelSelect() {
        this.hideAll();
        this.show('levelSelect');
        this.buildLevelGrid();
    },

    buildLevelGrid() {
        const grid = document.getElementById('level-grid');
        grid.innerHTML = '';
        const saveData = SaveManager.load();

        LEVELS.forEach((level, i) => {
            const tile = document.createElement('div');
            const unlocked = i < saveData.highestLevel;
            tile.className = `level-tile ${unlocked ? 'unlocked' : 'locked'}`;

            if (unlocked) {
                const ld = saveData.levelData[i] || {};
                const stars = ld.stars || 0;
                tile.innerHTML = `
                    <div class="level-num">${i + 1}</div>
                    <div class="level-stars">
                        ${[1,2,3].map(s => `<span class="${s <= stars ? 'earned' : ''}">★</span>`).join('')}
                    </div>
                `;
                tile.addEventListener('click', () => {
                    AudioManager.playClick();
                    if (typeof Game !== 'undefined') Game.startLevel(i);
                });
            } else {
                tile.innerHTML = `<div class="lock-icon">🔒</div>`;
            }
            grid.appendChild(tile);
        });
    },

    showSettings() {
        this.hideAll();
        this.show('settings');
        this.updateToggles();
    },

    updateToggles() {
        const sfxBtn = document.getElementById('toggle-sfx');
        const musicBtn = document.getElementById('toggle-music');
        sfxBtn.textContent = AudioManager.sfxEnabled ? 'ON' : 'OFF';
        sfxBtn.dataset.on = AudioManager.sfxEnabled;
        musicBtn.textContent = AudioManager.musicEnabled ? 'ON' : 'OFF';
        musicBtn.dataset.on = AudioManager.musicEnabled;
    },

    showHUD() {
        this.screens.hud.classList.remove('hidden');
    },

    hideHUD() {
        this.screens.hud.classList.add('hidden');
    },

    updateHUD(player, levelName) {
        document.getElementById('lives-count').textContent = player.lives;
        document.getElementById('rings-collected').textContent = player.ringsCollected;
        document.getElementById('rings-total').textContent = player.totalRings;
        document.getElementById('hud-score').textContent = player.score;
        document.getElementById('hud-level-name').textContent = levelName;
    },

    showPause() {
        this.show('pause');
    },

    hidePause() {
        this.hide('pause');
    },

    showGameOver() {
        this.show('gameOver');
    },

    showLevelComplete(ringsCollected, totalRings, livesLeft, score, stars) {
        document.getElementById('stat-rings').textContent = `${ringsCollected}/${totalRings}`;
        document.getElementById('stat-lives').textContent = livesLeft;
        document.getElementById('stat-score').textContent = score;

        const display = document.getElementById('star-display');
        display.innerHTML = [1,2,3].map(s =>
            `<span class="star ${s <= stars ? 'earned' : ''}" style="animation-delay: ${s * 0.2}s">★</span>`
        ).join('');

        this.show('levelComplete');
    },

    showLevelIntro(levelData, callback) {
        document.getElementById('intro-level-name').textContent = levelData.name;
        document.getElementById('intro-level-subtitle').textContent = levelData.subtitle;
        document.getElementById('intro-level-hint').textContent = levelData.hint;
        
        this.hideAll();
        this.showHUD();
        this.show('levelIntro');

        const countdownEl = document.getElementById('intro-countdown');
        let count = 3;
        countdownEl.textContent = count;

        const interval = setInterval(() => {
            count--;
            if (count > 0) {
                countdownEl.textContent = count;
                AudioManager.playClick();
            } else {
                clearInterval(interval);
                this.hide('levelIntro');
                AudioManager.playClick();
                callback();
            }
        }, 800);
    },

    // Check if next level button should show
    updateNextLevelButton(currentLevelIndex) {
        const btn = document.getElementById('btn-next-level');
        if (currentLevelIndex >= LEVELS.length - 1) {
            btn.textContent = '🏆 You Win!';
            btn.disabled = true;
        } else {
            btn.innerHTML = '<span class="btn-icon">▶</span> Next Level';
            btn.disabled = false;
        }
    }
};
