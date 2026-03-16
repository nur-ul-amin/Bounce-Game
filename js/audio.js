/* ========================================
   AUDIO SYSTEM - Web Audio API synthesis
   No external files needed
   ======================================== */

const AudioManager = {
    ctx: null,
    sfxEnabled: true,
    musicEnabled: true,
    musicOsc: null,
    musicGain: null,
    musicPlaying: false,
    melodyInterval: null,

    init() {
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio not supported');
        }
        const settings = SaveManager.getSettings();
        this.sfxEnabled = settings.sfxEnabled;
        this.musicEnabled = settings.musicEnabled;
    },

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    playTone(freq, duration, type = 'square', volume = 0.15, delay = 0) {
        if (!this.ctx || !this.sfxEnabled) return;
        this.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);

        gain.gain.setValueAtTime(volume, this.ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);

        osc.start(this.ctx.currentTime + delay);
        osc.stop(this.ctx.currentTime + delay + duration);
    },

    playBounce() {
        this.playTone(300, 0.08, 'sine', 0.12);
        this.playTone(450, 0.06, 'sine', 0.08, 0.03);
    },

    playRingCollect() {
        this.playTone(800, 0.1, 'square', 0.1);
        this.playTone(1000, 0.1, 'square', 0.1, 0.08);
        this.playTone(1200, 0.15, 'square', 0.08, 0.16);
    },

    playCheckpoint() {
        this.playTone(523, 0.12, 'square', 0.1);
        this.playTone(659, 0.12, 'square', 0.1, 0.1);
        this.playTone(784, 0.12, 'square', 0.1, 0.2);
        this.playTone(1047, 0.2, 'square', 0.1, 0.3);
    },

    playDeath() {
        this.playTone(400, 0.15, 'sawtooth', 0.12);
        this.playTone(300, 0.15, 'sawtooth', 0.1, 0.1);
        this.playTone(200, 0.2, 'sawtooth', 0.08, 0.2);
        this.playTone(100, 0.3, 'sawtooth', 0.06, 0.3);
    },

    playSpring() {
        this.playTone(200, 0.1, 'sine', 0.12);
        this.playTone(400, 0.1, 'sine', 0.1, 0.05);
        this.playTone(800, 0.15, 'sine', 0.08, 0.1);
    },

    playLevelComplete() {
        const notes = [523, 587, 659, 784, 880, 1047];
        notes.forEach((f, i) => {
            this.playTone(f, 0.15, 'square', 0.1, i * 0.1);
        });
    },

    playGameOver() {
        this.playTone(400, 0.2, 'sawtooth', 0.1);
        this.playTone(350, 0.2, 'sawtooth', 0.1, 0.2);
        this.playTone(300, 0.2, 'sawtooth', 0.1, 0.4);
        this.playTone(200, 0.4, 'sawtooth', 0.1, 0.6);
    },

    playClick() {
        this.playTone(600, 0.05, 'square', 0.08);
    },

    // Simple chiptune music loop
    startMusic() {
        if (!this.ctx || !this.musicEnabled || this.musicPlaying) return;
        this.resume();
        this.musicPlaying = true;

        const melody = [
            262, 294, 330, 262, 330, 349, 392, 0,
            392, 440, 392, 349, 330, 262, 294, 0,
            262, 294, 330, 392, 349, 330, 294, 262,
            294, 330, 294, 262, 220, 262, 0, 0
        ];
        let idx = 0;

        const playNote = () => {
            if (!this.musicPlaying || !this.musicEnabled) return;
            const freq = melody[idx % melody.length];
            if (freq > 0) {
                this.playTone(freq, 0.18, 'square', 0.04);
                // Harmony
                this.playTone(freq * 0.5, 0.18, 'triangle', 0.02);
            }
            idx++;
        };

        playNote();
        this.melodyInterval = setInterval(playNote, 220);
    },

    stopMusic() {
        this.musicPlaying = false;
        if (this.melodyInterval) {
            clearInterval(this.melodyInterval);
            this.melodyInterval = null;
        }
    },

    toggleSFX() {
        this.sfxEnabled = !this.sfxEnabled;
        SaveManager.saveSettings({ sfxEnabled: this.sfxEnabled });
        return this.sfxEnabled;
    },

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        SaveManager.saveSettings({ musicEnabled: this.musicEnabled });
        if (this.musicEnabled) {
            this.startMusic();
        } else {
            this.stopMusic();
        }
        return this.musicEnabled;
    }
};
