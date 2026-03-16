/* ========================================
   GAME OBJECTS - Moving platforms, etc.
   ======================================== */

class MovingPlatform {
    constructor(x, y, width, height, moveAxis, moveRange, speed) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.moveAxis = moveAxis; // 'x' or 'y'
        this.startX = x;
        this.startY = y;
        this.moveRange = moveRange;
        this.speed = speed;
        this.direction = 1;
        this.vx = 0;
        this.vy = 0;
    }

    update(dt) {
        if (this.moveAxis === 'x') {
            this.vx = this.speed * this.direction * dt;
            this.x += this.vx;
            if (this.x > this.startX + this.moveRange) {
                this.x = this.startX + this.moveRange;
                this.direction = -1;
            } else if (this.x < this.startX) {
                this.x = this.startX;
                this.direction = 1;
            }
        } else {
            this.vy = this.speed * this.direction * dt;
            this.y += this.vy;
            if (this.y > this.startY + this.moveRange) {
                this.y = this.startY + this.moveRange;
                this.direction = -1;
            } else if (this.y < this.startY) {
                this.y = this.startY;
                this.direction = 1;
            }
        }
    }
}

// Extract moving platforms from level data
function createMovingPlatforms(levelData) {
    const platforms = [];
    for (let y = 0; y < levelData.length; y++) {
        for (let x = 0; x < levelData[0].length; x++) {
            if (levelData[y][x] === TILE.MOVING_H) {
                platforms.push(new MovingPlatform(
                    x * TILE_SIZE, y * TILE_SIZE,
                    TILE_SIZE * 3, TILE_SIZE,
                    'x', TILE_SIZE * 4, 60
                ));
                levelData[y][x] = TILE.EMPTY; // Remove from static grid
            } else if (levelData[y][x] === TILE.MOVING_V) {
                platforms.push(new MovingPlatform(
                    x * TILE_SIZE, y * TILE_SIZE,
                    TILE_SIZE * 2, TILE_SIZE,
                    'y', TILE_SIZE * 3, 50
                ));
                levelData[y][x] = TILE.EMPTY;
            }
        }
    }
    return platforms;
}

// Count total rings in a level
function countRings(levelData) {
    let count = 0;
    for (let y = 0; y < levelData.length; y++) {
        for (let x = 0; x < levelData[0].length; x++) {
            if (levelData[y][x] === TILE.RING) count++;
        }
    }
    return count;
}

// Find player start position in level
function findPlayerStart(levelData) {
    // Look for bottom-most empty space above a solid or breakable tile in the first few columns
    for (let x = 1; x < Math.min(6, levelData[0].length); x++) {
        for (let y = levelData.length - 2; y > 0; y--) {
            if (levelData[y][x] === TILE.EMPTY && 
               (levelData[y + 1][x] === TILE.SOLID || levelData[y + 1][x] === TILE.BREAKABLE)) {
                return { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE - 8 };
            }
        }
    }
    return { x: 64, y: 300 };
}
