/* ========================================
   PLAYER - Ball physics & rendering
   Platformer style: ball sticks to ground,
   press Up/W/Space to jump
   ======================================== */

class Player {
    constructor() {
        this.x = 64;
        this.y = 300;
        this.vx = 0;
        this.vy = 0;
        this.baseRadius = 14;
        this.radius = 14;
        this.alive = true;
        this.lives = 3;
        this.score = 0;
        this.ringsCollected = 0;
        this.totalRings = 0;
        this.grounded = false;
        this.wasGrounded = false;
        this.lastCheckpoint = null;
        this.spawnX = 64;
        this.spawnY = 300;
        this.deathTimer = 0;
        this.invincibleTimer = 0;
        this.squash = 1;
        this.stretch = 1;
        this.trail = [];
        this.jumpPressed = false;
        this.coyoteTime = 0;     // grace period for jumping after leaving edge
        this.jumpBufferTime = 0; // buffer jump input

        // Cheat code modifiers
        this.jumpMultiplier = 1.0;
        this.speedMultiplier = 1.0;
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.alive = true;
        this.deathTimer = 0;
        this.invincibleTimer = 1.0;
        this.squash = 1;
        this.stretch = 1;
        this.trail = [];
        this.grounded = false;
        this.wasGrounded = false;
        this.coyoteTime = 0;
        this.jumpBufferTime = 0;
    }

    fullReset(x, y, totalRings) {
        this.reset(x, y);
        this.spawnX = x;
        this.spawnY = y;
        this.lives = 3;
        this.score = 0;
        this.ringsCollected = 0;
        this.totalRings = totalRings;
        this.lastCheckpoint = null;
    }

    update(dt, keys) {
        if (!this.alive) {
            this.deathTimer -= dt;
            return;
        }

        if (this.invincibleTimer > 0) {
            this.invincibleTimer -= dt;
        }

        // ---- Horizontal movement ----
        const moveSpeed = 420 * this.speedMultiplier;
        const maxHSpeed = 300 * this.speedMultiplier;

        if (keys.left) {
            this.vx -= moveSpeed * dt;
        }
        if (keys.right) {
            this.vx += moveSpeed * dt;
        }

        // Clamp horizontal speed
        if (Math.abs(this.vx) > maxHSpeed) {
            this.vx = Math.sign(this.vx) * maxHSpeed;
        }

        // ---- Jumping ----
        // Track coyote time (can still jump shortly after leaving a platform)
        if (this.grounded) {
            this.coyoteTime = 0.1;
        } else {
            this.coyoteTime -= dt;
        }

        // Buffer jump input
        if (keys.up && !this.jumpPressed) {
            this.jumpBufferTime = 0.12;
        }
        if (!keys.up) {
            this.jumpPressed = false;
        }
        this.jumpBufferTime -= dt;

        // Execute jump
        const jumpVelocity = -480 * this.jumpMultiplier;
        if (this.jumpBufferTime > 0 && this.coyoteTime > 0 && !this.jumpPressed) {
            this.vy = jumpVelocity;
            this.jumpPressed = true;
            this.jumpBufferTime = 0;
            this.coyoteTime = 0;
            this.grounded = false;
            // Jump squash effect
            this.squash = 1.3;
            this.stretch = 0.7;
            AudioManager.playBounce();
        }

        // Variable jump height — release early for shorter jump
        if (!keys.up && this.vy < jumpVelocity * 0.4) {
            this.vy *= 0.85;
        }

        // ---- Gravity ----
        this.vy += PHYSICS.gravity * dt;
        if (this.vy > PHYSICS.maxFallSpeed) {
            this.vy = PHYSICS.maxFallSpeed;
        }

        // ---- Friction ----
        if (this.grounded) {
            this.vx *= Math.pow(PHYSICS.friction, dt * 60);
            // Stop completely if very slow
            if (Math.abs(this.vx) < 5) this.vx = 0;
        } else {
            this.vx *= Math.pow(PHYSICS.airFriction, dt * 60);
        }

        // ---- Move ----
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // ---- Squash and stretch ----
        const speedRatio = Math.abs(this.vy) / 400;
        if (!this.grounded) {
            if (this.vy > 100) {
                // Falling
                this.squash = 1 + speedRatio * 0.15;
                this.stretch = 1 - speedRatio * 0.1;
            } else if (this.vy < -100) {
                // Rising
                this.squash = 1 + speedRatio * 0.1;
                this.stretch = 1 - speedRatio * 0.08;
            }
        } else {
            // Return to normal on ground
            this.squash += (1 - this.squash) * 12 * dt;
            this.stretch += (1 - this.stretch) * 12 * dt;
        }

        // ---- Trail ----
        if (!this.grounded || Math.abs(this.vx) > 50) {
            this.trail.push({ x: this.x, y: this.y, age: 0 });
        }
        if (this.trail.length > 8) this.trail.shift();
        this.trail.forEach(t => t.age += dt);

        this.wasGrounded = this.grounded;
        this.grounded = false;
    }

    die() {
        if (this.invincibleTimer > 0) return false;
        this.alive = false;
        this.lives--;
        this.deathTimer = 1.0;
        AudioManager.playDeath();
        Camera.shake(12, 0.3);
        ParticleSystem.emitDeath(this.x, this.y);
        return true;
    }

    respawn() {
        const spX = this.lastCheckpoint ? this.lastCheckpoint.x : this.spawnX;
        const spY = this.lastCheckpoint ? this.lastCheckpoint.y : this.spawnY;
        this.reset(spX, spY);
    }

    draw(ctx, camX, camY, animTime) {
        if (!this.alive) {
            if (this.deathTimer > 0 && Math.sin(this.deathTimer * 20) > 0) {
                ctx.globalAlpha = 0.3;
                this.drawBall(ctx, camX, camY, animTime);
                ctx.globalAlpha = 1;
            }
            return;
        }

        // Invincibility flash
        if (this.invincibleTimer > 0 && Math.sin(this.invincibleTimer * 20) > 0) {
            ctx.globalAlpha = 0.5;
        }

        // Trail
        this.trail.forEach((t, i) => {
            const alpha = (1 - t.age * 4) * 0.12;
            if (alpha <= 0) return;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.arc(t.x - camX, t.y - camY, this.radius * 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        this.drawBall(ctx, camX, camY, animTime);
        ctx.globalAlpha = 1;
    }

    drawBall(ctx, camX, camY, animTime) {
        const sx = this.x - camX;
        const sy = this.y - camY;
        const r = this.radius;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(this.stretch, this.squash);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(2, r + 4, r * 0.8, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main ball gradient
        const grad = ctx.createRadialGradient(-3, -3, 1, 0, 0, r);
        grad.addColorStop(0, '#ff6b6b');
        grad.addColorStop(0.4, '#e74c3c');
        grad.addColorStop(1, '#c0392b');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Highlight
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(-r * 0.2, -r * 0.3, r * 0.35, 0, Math.PI * 2);
        ctx.fill();

        // Subtle outline
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        // Face - eyes look in direction of movement
        const eyeOffsetX = Math.sign(this.vx || 0.1) * 2;
        const eyeScale = r / 14; // Scale eyes relative to ball size
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc((-3 + eyeOffsetX) * eyeScale, -2 * eyeScale, 2.5 * eyeScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc((3 + eyeOffsetX) * eyeScale, -2 * eyeScale, 2.5 * eyeScale, 0, Math.PI * 2);
        ctx.fill();
        // Pupils
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.arc((-2.5 + eyeOffsetX) * eyeScale, -1.5 * eyeScale, 1.2 * eyeScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc((3.5 + eyeOffsetX) * eyeScale, -1.5 * eyeScale, 1.2 * eyeScale, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
