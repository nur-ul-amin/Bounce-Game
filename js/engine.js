/* ========================================
   GAME ENGINE - Canvas, Camera, Physics
   ======================================== */

const TILE_SIZE = 32;
const CANVAS_W = 800;
const CANVAS_H = 500;

const PHYSICS = {
    gravity: 980,
    maxFallSpeed: 600,
    friction: 0.88,
    airFriction: 0.95,
    bounceCoefficient: 0.55,
    minBounceVel: 150,
};

// Tile types
const TILE = {
    EMPTY: 0,
    SOLID: 1,
    SPIKE_TOP: 2,
    RING: 3,
    CHECKPOINT: 4,
    SPRING: 5,
    EXIT: 6,
    MOVING_H: 7,
    BREAKABLE: 8,
    SPIKE_BOTTOM: 9,
    SPIKE_LEFT: 10,
    SPIKE_RIGHT: 11,
    MOVING_V: 12,
    DECORATION_1: 13,
    DECORATION_2: 14,
};

const Camera = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    shakeX: 0,
    shakeY: 0,
    shakeDuration: 0,
    shakeIntensity: 0,
    levelWidth: 0,
    levelHeight: 0,

    init(levelW, levelH) {
        this.levelWidth = levelW * TILE_SIZE;
        this.levelHeight = levelH * TILE_SIZE;
        this.x = 0;
        this.y = 0;
        this.shakeDuration = 0;
    },

    follow(targetX, targetY, dt) {
        this.targetX = targetX - CANVAS_W / 2;
        this.targetY = targetY - CANVAS_H / 2;

        // Clamp to level bounds
        this.targetX = Math.max(0, Math.min(this.targetX, this.levelWidth - CANVAS_W));
        this.targetY = Math.max(0, Math.min(this.targetY, this.levelHeight - CANVAS_H));

        // Smooth lerp
        const lerpSpeed = 4;
        this.x += (this.targetX - this.x) * lerpSpeed * dt;
        this.y += (this.targetY - this.y) * lerpSpeed * dt;

        // Screen shake
        if (this.shakeDuration > 0) {
            this.shakeDuration -= dt;
            const intensity = this.shakeIntensity * (this.shakeDuration / 0.3);
            this.shakeX = (Math.random() - 0.5) * intensity;
            this.shakeY = (Math.random() - 0.5) * intensity;
        } else {
            this.shakeX = 0;
            this.shakeY = 0;
        }
    },

    shake(intensity = 8, duration = 0.25) {
        this.shakeIntensity = intensity;
        this.shakeDuration = duration;
    },

    getDrawX() { return Math.round(this.x + this.shakeX); },
    getDrawY() { return Math.round(this.y + this.shakeY); }
};

// Theme colors for levels
const THEMES = {
    underground: {
        bg1: '#0a0e14',
        bg2: '#131a24',
        platformFill: '#3d4f5f',
        platformStroke: '#5a7a8a',
        platformTop: '#6a9aaa',
        spikeColor: '#c0392b',
        bgElements: '#0f1922',
    },
    forest: {
        bg1: '#0a1a0f',
        bg2: '#0d2418',
        platformFill: '#2d5a3f',
        platformStroke: '#4a8a5f',
        platformTop: '#5eaa70',
        spikeColor: '#c0392b',
        bgElements: '#0d1f14',
    },
    industrial: {
        bg1: '#1a1418',
        bg2: '#241a20',
        platformFill: '#5a4a50',
        platformStroke: '#8a7a80',
        platformTop: '#aa9a9f',
        spikeColor: '#e74c3c',
        bgElements: '#1f161a',
    },
    sky: {
        bg1: '#0a1428',
        bg2: '#142038',
        platformFill: '#4a6a8a',
        platformStroke: '#6a8aaa',
        platformTop: '#8aaaca',
        spikeColor: '#e74c3c',
        bgElements: '#101c30',
    }
};

const Renderer = {
    canvas: null,
    ctx: null,

    init() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = CANVAS_W;
        this.canvas.height = CANVAS_H;
    },

    clear(theme) {
        const ctx = this.ctx;
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        grad.addColorStop(0, theme.bg1);
        grad.addColorStop(1, theme.bg2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    },

    drawBackground(camX, camY, theme, levelW, levelH) {
        const ctx = this.ctx;
        // Parallax dots
        ctx.fillStyle = theme.bgElements;
        for (let i = 0; i < 40; i++) {
            const bx = ((i * 137 + 50) % (levelW * TILE_SIZE)) - camX * 0.3;
            const by = ((i * 97 + 30) % (levelH * TILE_SIZE)) - camY * 0.3;
            const wrappedX = ((bx % CANVAS_W) + CANVAS_W) % CANVAS_W;
            const wrappedY = ((by % CANVAS_H) + CANVAS_H) % CANVAS_H;
            ctx.beginPath();
            ctx.arc(wrappedX, wrappedY, 1 + (i % 3), 0, Math.PI * 2);
            ctx.fill();
        }
    },

    drawTile(x, y, type, theme, camX, camY, animTime, tileState) {
        const ctx = this.ctx;
        const sx = x * TILE_SIZE - camX;
        const sy = y * TILE_SIZE - camY;

        // Skip if off screen
        if (sx > CANVAS_W + TILE_SIZE || sx < -TILE_SIZE || sy > CANVAS_H + TILE_SIZE || sy < -TILE_SIZE) return;

        const T = TILE_SIZE;

        switch (type) {
            case TILE.SOLID:
                // Main block
                ctx.fillStyle = theme.platformFill;
                ctx.fillRect(sx, sy, T, T);
                // Top edge highlight
                ctx.fillStyle = theme.platformTop;
                ctx.fillRect(sx, sy, T, 3);
                // Border
                ctx.strokeStyle = theme.platformStroke;
                ctx.lineWidth = 0.5;
                ctx.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
                // Inner detail
                ctx.fillStyle = 'rgba(0,0,0,0.1)';
                ctx.fillRect(sx + 4, sy + 8, T - 8, T - 12);
                break;

            case TILE.SPIKE_TOP:
                ctx.fillStyle = theme.spikeColor;
                ctx.beginPath();
                ctx.moveTo(sx, sy + T);
                ctx.lineTo(sx + T / 2, sy + 4);
                ctx.lineTo(sx + T, sy + T);
                ctx.closePath();
                ctx.fill();
                // Shine
                ctx.fillStyle = 'rgba(255,255,255,0.2)';
                ctx.beginPath();
                ctx.moveTo(sx + T / 2 - 2, sy + 8);
                ctx.lineTo(sx + T / 2, sy + 4);
                ctx.lineTo(sx + T / 2 + 2, sy + 8);
                ctx.closePath();
                ctx.fill();
                break;

            case TILE.SPIKE_BOTTOM:
                ctx.fillStyle = theme.spikeColor;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + T / 2, sy + T - 4);
                ctx.lineTo(sx + T, sy);
                ctx.closePath();
                ctx.fill();
                break;

            case TILE.SPIKE_LEFT:
                ctx.fillStyle = theme.spikeColor;
                ctx.beginPath();
                ctx.moveTo(sx + T, sy);
                ctx.lineTo(sx + 4, sy + T / 2);
                ctx.lineTo(sx + T, sy + T);
                ctx.closePath();
                ctx.fill();
                break;

            case TILE.SPIKE_RIGHT:
                ctx.fillStyle = theme.spikeColor;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + T - 4, sy + T / 2);
                ctx.lineTo(sx, sy + T);
                ctx.closePath();
                ctx.fill();
                break;

            case TILE.RING:
                if (tileState && tileState.collected) break;
                const ringBob = Math.sin(animTime * 3 + x * 0.5) * 4;
                const ringScale = 0.9 + Math.sin(animTime * 4) * 0.1;
                ctx.save();
                ctx.translate(sx + T / 2, sy + T / 2 + ringBob);
                ctx.scale(ringScale, ringScale);
                // Large outer glow
                ctx.fillStyle = 'rgba(255, 215, 0, 0.12)';
                ctx.beginPath();
                ctx.arc(0, 0, 22, 0, Math.PI * 2);
                ctx.fill();
                // Mid glow
                ctx.fillStyle = 'rgba(255, 215, 0, 0.08)';
                ctx.beginPath();
                ctx.arc(0, 0, 18, 0, Math.PI * 2);
                ctx.fill();
                // Ring body (bigger)
                ctx.strokeStyle = '#ffd700';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(0, 0, 14, 0, Math.PI * 2);
                ctx.stroke();
                // Inner ring highlight
                ctx.strokeStyle = '#ffea70';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, 10, 0, Math.PI * 2);
                ctx.stroke();
                // Center dot
                ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, Math.PI * 2);
                ctx.fill();
                // Sparkle (bigger orbit)
                ctx.fillStyle = '#fff';
                const sparkleAngle = animTime * 2;
                ctx.beginPath();
                ctx.arc(Math.cos(sparkleAngle) * 11, Math.sin(sparkleAngle) * 11, 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                break;

            case TILE.CHECKPOINT:
                const cpActive = tileState && tileState.activated;
                const flagColor = cpActive ? '#43b581' : '#8b949e';
                const poleColor = cpActive ? '#5edc8e' : '#666';
                // Pole
                ctx.fillStyle = poleColor;
                ctx.fillRect(sx + T / 2 - 2, sy + 4, 4, T - 4);
                // Flag
                const flagWave = cpActive ? Math.sin(animTime * 4) * 3 : 0;
                ctx.fillStyle = flagColor;
                ctx.beginPath();
                ctx.moveTo(sx + T / 2 + 2, sy + 4);
                ctx.lineTo(sx + T - 2 + flagWave, sy + 10);
                ctx.lineTo(sx + T / 2 + 2, sy + 16);
                ctx.closePath();
                ctx.fill();
                // Glow if active
                if (cpActive) {
                    ctx.fillStyle = 'rgba(67, 181, 129, 0.2)';
                    ctx.beginPath();
                    ctx.arc(sx + T / 2, sy + T / 2, 18, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;

            case TILE.SPRING:
                // Base
                ctx.fillStyle = '#ff6b35';
                ctx.fillRect(sx + 4, sy + T - 8, T - 8, 8);
                // Coil
                const springCompress = tileState && tileState.compressed ? 4 : 0;
                ctx.strokeStyle = '#ffaa33';
                ctx.lineWidth = 2;
                ctx.beginPath();
                for (let i = 0; i < 4; i++) {
                    const cy = sy + T - 10 - i * (5 - springCompress);
                    ctx.moveTo(sx + 8, cy);
                    ctx.lineTo(sx + T - 8, cy - 2);
                    ctx.moveTo(sx + T - 8, cy - 2);
                    ctx.lineTo(sx + 8, cy - 4);
                }
                ctx.stroke();
                // Top cap
                ctx.fillStyle = '#ffdd55';
                ctx.fillRect(sx + 4, sy + T - 12 - (20 - springCompress * 4), T - 8, 4);
                break;

            case TILE.EXIT:
                const exitReady = tileState && tileState.active;
                // Portal frame
                ctx.fillStyle = exitReady ? 'rgba(67, 181, 129, 0.3)' : 'rgba(100, 100, 100, 0.2)';
                ctx.fillRect(sx + 2, sy + 2, T - 4, T - 4);
                // Swirl
                ctx.save();
                ctx.translate(sx + T / 2, sy + T / 2);
                const swirlSpeed = exitReady ? animTime * 2 : animTime * 0.5;
                for (let i = 0; i < 3; i++) {
                    const angle = swirlSpeed + (i * Math.PI * 2 / 3);
                    const r = 8 + Math.sin(animTime * 3 + i) * 3;
                    ctx.fillStyle = exitReady
                        ? `hsla(${150 + i * 30}, 70%, 60%, ${0.5 + Math.sin(animTime * 4 + i) * 0.3})`
                        : `hsla(0, 0%, 50%, 0.3)`;
                    ctx.beginPath();
                    ctx.arc(Math.cos(angle) * r, Math.sin(angle) * r, 3, 0, Math.PI * 2);
                    ctx.fill();
                }
                // Arrow indicator if ready
                if (exitReady) {
                    ctx.fillStyle = '#43b581';
                    ctx.font = '16px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillText('▶', 0, 5);
                }
                ctx.restore();
                break;

            case TILE.BREAKABLE:
                if (tileState && tileState.broken) break;
                const crackLevel = tileState ? (tileState.hits || 0) : 0;
                ctx.fillStyle = '#8b7355';
                ctx.fillRect(sx, sy, T, T);
                ctx.strokeStyle = '#6a5a42';
                ctx.lineWidth = 0.5;
                ctx.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
                // Cracks
                if (crackLevel > 0) {
                    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(sx + T / 2, sy);
                    ctx.lineTo(sx + T / 2 + 5, sy + T / 2);
                    ctx.lineTo(sx + T - 4, sy + T);
                    ctx.stroke();
                    if (crackLevel > 1) {
                        ctx.beginPath();
                        ctx.moveTo(sx, sy + T / 3);
                        ctx.lineTo(sx + T / 2, sy + T / 2 + 3);
                        ctx.stroke();
                    }
                }
                // "X" marks
                ctx.fillStyle = 'rgba(0,0,0,0.15)';
                ctx.fillRect(sx + 6, sy + 6, 6, 6);
                ctx.fillRect(sx + T - 12, sy + T - 12, 6, 6);
                break;

            case TILE.DECORATION_1:
                // Small dots/moss on walls
                ctx.fillStyle = 'rgba(67, 181, 129, 0.15)';
                ctx.beginPath();
                ctx.arc(sx + 8, sy + 20, 3, 0, Math.PI * 2);
                ctx.arc(sx + 20, sy + 12, 2, 0, Math.PI * 2);
                ctx.arc(sx + 26, sy + 24, 2.5, 0, Math.PI * 2);
                ctx.fill();
                break;

            case TILE.DECORATION_2:
                // Stalactite/stalagmite decorative
                ctx.fillStyle = 'rgba(100, 120, 140, 0.2)';
                ctx.beginPath();
                ctx.moveTo(sx + 8, sy);
                ctx.lineTo(sx + 12, sy + 16);
                ctx.lineTo(sx + 4, sy);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(sx + 20, sy);
                ctx.lineTo(sx + 24, sy + 12);
                ctx.lineTo(sx + 16, sy);
                ctx.closePath();
                ctx.fill();
                break;
        }
    },

    drawMovingPlatform(platform, theme, camX, camY) {
        const ctx = this.ctx;
        const sx = platform.x - camX;
        const sy = platform.y - camY;
        const w = platform.width;
        const h = platform.height;

        ctx.fillStyle = theme.platformFill;
        ctx.fillRect(sx, sy, w, h);
        ctx.fillStyle = theme.platformTop;
        ctx.fillRect(sx, sy, w, 3);
        ctx.strokeStyle = theme.platformStroke;
        ctx.lineWidth = 0.5;
        ctx.strokeRect(sx + 0.5, sy + 0.5, w - 1, h - 1);

        // Moving indicator arrows
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        if (platform.moveAxis === 'x') {
            ctx.fillText('◀▶', sx + w / 2, sy + h / 2 + 4);
        } else {
            ctx.fillText('▲▼', sx + w / 2, sy + h / 2 + 4);
        }
    }
};
