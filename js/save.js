/* ========================================
   SAVE SYSTEM - localStorage persistence
   ======================================== */

const SaveManager = {
    SAVE_KEY: 'bounce_game_save',

    defaultData: {
        highestLevel: 1,
        levelData: {},
        totalScore: 0,
        settings: {
            sfxEnabled: true,
            musicEnabled: true
        }
    },

    load() {
        try {
            const raw = localStorage.getItem(this.SAVE_KEY);
            if (raw) {
                const data = JSON.parse(raw);
                // Merge with defaults to handle new fields
                return { ...this.defaultData, ...data, settings: { ...this.defaultData.settings, ...(data.settings || {}) } };
            }
        } catch (e) {
            console.warn('Failed to load save data:', e);
        }
        return { ...this.defaultData };
    },

    save(data) {
        try {
            localStorage.setItem(this.SAVE_KEY, JSON.stringify(data));
        } catch (e) {
            console.warn('Failed to save data:', e);
        }
    },

    getLevelData(levelIndex) {
        const data = this.load();
        return data.levelData[levelIndex] || { bestScore: 0, stars: 0, completed: false };
    },

    saveLevelComplete(levelIndex, score, stars, totalLevels) {
        const data = this.load();
        const existing = data.levelData[levelIndex] || { bestScore: 0, stars: 0, completed: false };

        data.levelData[levelIndex] = {
            bestScore: Math.max(existing.bestScore, score),
            stars: Math.max(existing.stars, stars),
            completed: true
        };

        // Unlock next level
        if (levelIndex + 1 < totalLevels) {
            data.highestLevel = Math.max(data.highestLevel, levelIndex + 2);
        }

        data.totalScore = Object.values(data.levelData).reduce((sum, l) => sum + l.bestScore, 0);
        this.save(data);
        return data;
    },

    isLevelUnlocked(levelIndex) {
        const data = this.load();
        return levelIndex < data.highestLevel;
    },

    getSettings() {
        return this.load().settings;
    },

    saveSettings(settings) {
        const data = this.load();
        data.settings = { ...data.settings, ...settings };
        this.save(data);
    },

    resetProgress() {
        this.save({ ...this.defaultData });
    }
};
