/* ========================================
   PARTICLE SYSTEM
   Visual effects for game events
   ======================================== */

class Particle {
    constructor(x, y, vx, vy, color, life, size, gravity = 0) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.size = size;
        this.gravity = gravity;
    }

    update(dt) {
        this.vy += this.gravity * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
    }

    draw(ctx, camX, camY) {
        const alpha = Math.max(0, this.life / this.maxLife);
        const s = this.size * (0.5 + 0.5 * alpha);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x - camX, this.y - camY, s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    isDead() {
        return this.life <= 0;
    }
}

const ParticleSystem = {
    particles: [],

    clear() {
        this.particles = [];
    },

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dt);
            if (this.particles[i].isDead()) {
                this.particles.splice(i, 1);
            }
        }
    },

    draw(ctx, camX, camY) {
        this.particles.forEach(p => p.draw(ctx, camX, camY));
    },

    // Ring collection sparkle
    emitRingCollect(x, y) {
        const colors = ['#ffd700', '#ffea70', '#fff4b0', '#ffa500'];
        for (let i = 0; i < 16; i++) {
            const angle = (Math.PI * 2 / 16) * i + Math.random() * 0.3;
            const speed = 80 + Math.random() * 120;
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                colors[Math.floor(Math.random() * colors.length)],
                0.5 + Math.random() * 0.3,
                2 + Math.random() * 3,
                100
            ));
        }
    },

    // Death explosion
    emitDeath(x, y) {
        const colors = ['#f85149', '#ff6b6b', '#ff9999', '#ffcccc'];
        for (let i = 0; i < 24; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 50 + Math.random() * 200;
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                colors[Math.floor(Math.random() * colors.length)],
                0.6 + Math.random() * 0.4,
                2 + Math.random() * 5,
                200
            ));
        }
    },

    // Checkpoint glow
    emitCheckpoint(x, y) {
        const colors = ['#43b581', '#5edc8e', '#90f5b0'];
        for (let i = 0; i < 20; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 30 + Math.random() * 80;
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed - 40,
                colors[Math.floor(Math.random() * colors.length)],
                0.8 + Math.random() * 0.5,
                2 + Math.random() * 4,
                -50
            ));
        }
    },

    // Spring launch trail
    emitSpring(x, y) {
        const colors = ['#ff6b35', '#ffaa33', '#ffdd55'];
        for (let i = 0; i < 12; i++) {
            this.particles.push(new Particle(
                x + (Math.random() - 0.5) * 20, y,
                (Math.random() - 0.5) * 40,
                20 + Math.random() * 60,
                colors[Math.floor(Math.random() * colors.length)],
                0.4 + Math.random() * 0.3,
                2 + Math.random() * 3,
                100
            ));
        }
    },

    // Breakable block debris
    emitBreakBlock(x, y) {
        const colors = ['#8b7355', '#a08060', '#c0a080', '#d4b896'];
        for (let i = 0; i < 10; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 100;
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed - 80,
                colors[Math.floor(Math.random() * colors.length)],
                0.5 + Math.random() * 0.4,
                3 + Math.random() * 4,
                300
            ));
        }
    },

    // Portal sparkle
    emitPortal(x, y) {
        const colors = ['#43b581', '#ffd700', '#ff6b35'];
        for (let i = 0; i < 3; i++) {
            this.particles.push(new Particle(
                x + (Math.random() - 0.5) * 24,
                y + (Math.random() - 0.5) * 32,
                (Math.random() - 0.5) * 20,
                -20 - Math.random() * 30,
                colors[Math.floor(Math.random() * colors.length)],
                0.5 + Math.random() * 0.5,
                1.5 + Math.random() * 2,
                -20
            ));
        }
    }
};
