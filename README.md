![Bounce Game Screenshot](screenshot.png)

A pure HTML5 Canvas and JavaScript recreation of the classic Nokia mobile game "Bounce" (originally released in 2001). 

Play the classic platformer with smooth physics, authentic visuals, synthesized retro audio, and progressive level difficulty!

## 🚀 Desktop Version (Windows)
You can now run this game as a proper Windows application!
1. Download the latest release.
2. Run `Bounce Game Setup 1.0.0.exe`.
3. Play directly from your Desktop!

## Features
- **Standalone Windows App**: Built with Electron for a native experience.
- **8 Progressive Levels**: Ranging from an easy tutorial to near-impossible challenges.
... (rest of features) ...

## 🛠️ Setup & Running

### 🐍 Python Environment (Best Practices)
This project includes a local virtual environment for development scripts and isolated dependencies.
1. **Initialize Environment**: `python -m venv .venv`
2. **Activate Environment**: 
   - Windows: `.\.venv\Scripts\Activate.ps1`
   - Linux/Mac: `source .venv/bin/activate`
3. **Install Dependencies**: `pip install -r requirements.txt` (includes `numpy`)

### 🎮 How to Play

#### Desktop Version (Standalone)
The most convenient way to play on Windows:
1. Navigate to the `dist` folder.
2. Run **`Bounce Game Setup 1.0.0.exe`** to install the game on your PC.
3. Launch from the Desktop shortcut!

#### Web / Developer Version
1. Clone the repository.
2. **Option A**: Open `index.html` in any modern web browser.
3. **Option B (Recommended)**: Run a local web server:
   ```bash
   python -m http.server 8080
   ```
   Then visit `http://localhost:8080` in your browser.

### Controls
- **Arrow Keys** or **A/D** to move Left/Right.
- **Up Arrow**, **W**, or **Space** to Jump.
- **P** or **Escape** to pause the game.

### Objective
Navigate the red ball to the exit portal. You must collect **all golden rings** in the level before the exit portal will open. Avoid falling down holes or touching red spikes!

## Cheat Codes
Stuck on a hard level? Try typing these numbers on your keyboard during gameplay:
- `7474`: **Big Ball Mode** - The ball becomes giant and can jump 1.5x higher. (Toggle off by typing it again).
- `6767`: **Speed Ball Mode** - The ball shrinks and moves much faster. (Toggle off by typing it again).

*Tip: The later levels (especially 3, 5, 7, and 8) might be designed with these secrets in mind!*

## Tech Stack
- **HTML5 Canvas** for rendering.
- **Vanilla JavaScript (ES6)** for all game logic, physics, and state management.
- **Web Audio API** for synthesized bleeps, bloops, and chiptune music.
- **CSS3** for UI overlays.
- Zero external libraries or frameworks.

## Author
Created as a faithful tribute to the classic mobile gaming era.
