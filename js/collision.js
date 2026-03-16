/* ========================================
   COLLISION DETECTION
   Circle vs AABB, tile-based
   ======================================== */

const Collision = {
    // Circle vs AABB collision
    circleRect(cx, cy, cr, rx, ry, rw, rh) {
        const closestX = Math.max(rx, Math.min(cx, rx + rw));
        const closestY = Math.max(ry, Math.min(cy, ry + rh));
        const dx = cx - closestX;
        const dy = cy - closestY;
        return (dx * dx + dy * dy) < (cr * cr);
    },

    // Get the tile at a world position
    getTile(level, wx, wy) {
        const tx = Math.floor(wx / TILE_SIZE);
        const ty = Math.floor(wy / TILE_SIZE);
        if (tx < 0 || ty < 0 || ty >= level.length || tx >= level[0].length) {
            return TILE.EMPTY;
        }
        return level[ty][tx];
    },

    // Check if a tile is solid (blocks movement)
    isSolid(type) {
        return type === TILE.SOLID || type === TILE.BREAKABLE;
    },

    isSpike(type) {
        return type === TILE.SPIKE_TOP || type === TILE.SPIKE_BOTTOM ||
               type === TILE.SPIKE_LEFT || type === TILE.SPIKE_RIGHT;
    },

    // Resolve ball collision against level tiles
    // Returns collision info: { grounded, hitSpike, hitSpring, hitCheckpoint, hitExit, hitRing, hitBreakable, ringPos, checkpointPos, breakablePos }
    resolvePlayerLevel(player, level, tileStates) {
        const result = {
            grounded: false,
            hitSpike: false,
            hitSpring: false,
            hitCheckpoint: null,
            hitExit: false,
            hitRing: null,
            hitBreakable: null,
        };

        const px = player.x;
        const py = player.y;
        const pr = player.radius;

        // Determine tile range to check
        const minTX = Math.floor((px - pr - 4) / TILE_SIZE);
        const maxTX = Math.floor((px + pr + 4) / TILE_SIZE);
        const minTY = Math.floor((py - pr - 4) / TILE_SIZE);
        const maxTY = Math.floor((py + pr + 4) / TILE_SIZE);

        for (let ty = minTY; ty <= maxTY; ty++) {
            for (let tx = minTX; tx <= maxTX; tx++) {
                if (ty < 0 || tx < 0 || ty >= level.length || tx >= level[0].length) continue;

                const tileType = level[ty][tx];
                if (tileType === TILE.EMPTY || tileType === TILE.DECORATION_1 || tileType === TILE.DECORATION_2) continue;

                const tileX = tx * TILE_SIZE;
                const tileY = ty * TILE_SIZE;
                const key = `${tx},${ty}`;

                // Ring collection - bigger hitbox to match bigger visual
                if (tileType === TILE.RING) {
                    const state = tileStates[key];
                    if (!state || !state.collected) {
                        if (this.circleRect(px, py, pr + 6, tileX, tileY, TILE_SIZE, TILE_SIZE)) {
                            result.hitRing = { tx, ty, key };
                        }
                    }
                    continue;
                }

                // Checkpoint
                if (tileType === TILE.CHECKPOINT) {
                    if (this.circleRect(px, py, pr, tileX, tileY, TILE_SIZE, TILE_SIZE)) {
                        result.hitCheckpoint = { tx, ty, key };
                    }
                    continue;
                }

                // Exit portal
                if (tileType === TILE.EXIT) {
                    if (this.circleRect(px, py, pr, tileX + 4, tileY + 4, TILE_SIZE - 8, TILE_SIZE - 8)) {
                        result.hitExit = true;
                    }
                    continue;
                }

                // Spring
                if (tileType === TILE.SPRING) {
                    if (this.circleRect(px, py, pr, tileX, tileY, TILE_SIZE, TILE_SIZE)) {
                        // Only trigger from top
                        if (player.vy > 0 && py + pr > tileY && py < tileY + TILE_SIZE / 2) {
                            result.hitSpring = true;
                        }
                    }
                    // Also treat spring base as solid
                    if (this.circleRect(px, py, pr, tileX + 2, tileY + TILE_SIZE - 8, TILE_SIZE - 4, 8)) {
                        this.resolveCircleAABB(player, tileX + 2, tileY + TILE_SIZE - 8, TILE_SIZE - 4, 8, result);
                    }
                    continue;
                }

                // Spikes
                if (this.isSpike(tileType)) {
                    // Use a smaller hitbox for spikes
                    let hx, hy, hw, hh;
                    if (tileType === TILE.SPIKE_TOP) {
                        hx = tileX + 6; hy = tileY + 6; hw = TILE_SIZE - 12; hh = TILE_SIZE - 6;
                    } else if (tileType === TILE.SPIKE_BOTTOM) {
                        hx = tileX + 6; hy = tileY; hw = TILE_SIZE - 12; hh = TILE_SIZE - 6;
                    } else if (tileType === TILE.SPIKE_LEFT) {
                        hx = tileX + 6; hy = tileY + 6; hw = TILE_SIZE - 6; hh = TILE_SIZE - 12;
                    } else {
                        hx = tileX; hy = tileY + 6; hw = TILE_SIZE - 6; hh = TILE_SIZE - 12;
                    }
                    if (this.circleRect(px, py, pr - 2, hx, hy, hw, hh)) {
                        if (player.invincibleForever) {
                            // Bounce off spikes safely
                            if (tileType === TILE.SPIKE_TOP) player.vy = -400;
                            else if (tileType === TILE.SPIKE_BOTTOM) player.vy = 400;
                            else if (tileType === TILE.SPIKE_LEFT) player.vx = 400;
                            else player.vx = -400;
                        } else {
                            result.hitSpike = true;
                        }
                        return result;
                    }
                    continue;
                }

                // Moving platforms handled separately

                // Breakable block
                if (tileType === TILE.BREAKABLE) {
                    const state = tileStates[key];
                    if (state && state.broken) continue;

                    if (this.circleRect(px, py, pr, tileX, tileY, TILE_SIZE, TILE_SIZE)) {
                        this.resolveCircleAABB(player, tileX, tileY, TILE_SIZE, TILE_SIZE, result);
                        // If hit from top (bouncing on it)
                        if (result.grounded) {
                            result.hitBreakable = { tx, ty, key };
                        }
                    }
                    continue;
                }

                // Solid tile
                if (this.isSolid(tileType)) {
                    if (this.circleRect(px, py, pr, tileX, tileY, TILE_SIZE, TILE_SIZE)) {
                        this.resolveCircleAABB(player, tileX, tileY, TILE_SIZE, TILE_SIZE, result);
                    }
                }
            }
        }

        // Level bounds
        if (py + pr > level.length * TILE_SIZE) {
            // Fell below level = death
            result.hitSpike = true;
        }
        if (px - pr < 0) {
            player.x = pr;
            player.vx = Math.abs(player.vx) * 0.5;
        }
        if (px + pr > level[0].length * TILE_SIZE) {
            player.x = level[0].length * TILE_SIZE - pr;
            player.vx = -Math.abs(player.vx) * 0.5;
        }

        return result;
    },

    resolveCircleAABB(player, rx, ry, rw, rh, result) {
        const px = player.x;
        const py = player.y;
        const pr = player.radius;

        const closestX = Math.max(rx, Math.min(px, rx + rw));
        const closestY = Math.max(ry, Math.min(py, ry + rh));
        const dx = px - closestX;
        const dy = py - closestY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist === 0) return;

        const overlap = pr - dist;
        if (overlap <= 0) return;

        const nx = dx / dist;
        const ny = dy / dist;

        // Push out
        player.x += nx * overlap;
        player.y += ny * overlap;

        // Determine which face was hit
        if (Math.abs(ny) > Math.abs(nx)) {
            // Vertical collision
            if (ny < 0) {
                // Hit from top - land on ground (platformer style)
                result.grounded = true;
                player.vy = 0;
            } else {
                // Hit ceiling
                player.vy = Math.abs(player.vy) * 0.3;
            }
        } else {
            // Horizontal collision
            player.vx = -player.vx * 0.3;
        }
    },

    // Check moving platform collision
    resolvePlayerMovingPlatform(player, platform, result) {
        const px = player.x;
        const py = player.y;
        const pr = player.radius;

        if (this.circleRect(px, py, pr, platform.x, platform.y, platform.width, platform.height)) {
            this.resolveCircleAABB(player, platform.x, platform.y, platform.width, platform.height, result);

            // If standing on platform, inherit its velocity
            if (result.grounded && platform.moveAxis === 'x') {
                player.x += platform.vx;
            }
        }
    }
};
