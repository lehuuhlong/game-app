<div align="center">

# 🎮 GamePortal
### The Next-Generation Browser Arcade & Real-Time Multiplayer Arena

[![Next.js](https://img.shields.io/badge/Next.js-16.2_(Turbopack)-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-black?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Matter.js](https://img.shields.io/badge/Matter.js-2D_Physics-4B5563?style=for-the-badge)](https://brm.io/matter-js/)
[![Socket.io](https://img.shields.io/badge/Socket.io-v4-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Web Audio](https://img.shields.io/badge/Web_Audio_API-Synthesizer-f59e0b?style=for-the-badge)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

<p align="center">
  <b>A unified, zero-install web gaming platform built with modern web technologies.</b><br/>
  Featuring <b>21 logic puzzles, rigid-body physics simulations, retro arcade classics, and real-time multiplayer duels</b> with zero-latency WebSocket synchronization, cryptographic anti-cheat validation, global leaderboards, and high-performance 60 FPS gameplay.
</p>

[✨ Live Demo](#-quick-start-local-development) • [🕹️ Games Library (21 Games)](#-games-library) • [🏗️ Architecture](#-system-architecture) • [🛡️ Anti-Cheat & Security](#-anti-cheat--security-architecture) • [🚀 Quick Start](#-quick-start-local-development)

---

</div>

## 🌟 Highlights & Key Features

- 🎯 **21 Fully Playable Games**: From competitive 1v1 online multiplayer duels (Chess, Caro, Monopoly, Battleship) to physics simulations (8 Ball Pool) and beloved arcade/logic classics (Pikachu Onet, Line 98, Space Invaders, Brick Breaker, Block Drop, Dino Egg Pop, Nonogram, 2048, Minesweeper, Sudoku, Wordle, Flappy Bird, Snake).
- ⚡ **Zero-Latency Real-Time Engine**: Built on Socket.io with room matchmaking, reconnection tolerance, game clock synchronization, and spectator-ready lobbies.
- 🎨 **State-of-the-Art Neon Arcade Aesthetic**: Crafted with modern glassmorphism, dynamic micro-interactions (Framer Motion), interactive 3D WebGL hero canvas (Three.js), and a cohesive dark neon arcade palette.
- 🚀 **60 FPS Hardware-Accelerated Performance**: HTML5 Canvas 2D and Three.js WebGL loops equipped with `IntersectionObserver` viewport auto-pausing (0% CPU/GPU overhead when off-screen).
- 🔊 **Pure Web Audio Synthesis (Zero MP3/WAV Dependencies)**: 100% procedural sound design generated via code oscillators and filters, cutting asset downloads to 0 KB and bypassing browser autoplay policy restrictions.
- 🛡️ **Cryptographic Anti-Cheat & Fair Play Engine**: Session-bound cryptographic tokens (`useGameSession`), rate-of-score velocity anomaly rejection, and strict server-side validation to prevent tampering.
- 🏆 **Global Leaderboards & Head-to-Head Tracking**: MongoDB Atlas persistence with B-tree indexed queries, personal bests, Elo-styled win rates, and direct rival match histories.
- 🔐 **Frictionless Authentication**: Zero-friction guest play and persistent login with custom avatar uploads and cloud-synced player profiles.

---

## 🕹️ Games Library

The portal hosts **21 complete games** organized across three core categories:

### ⚔️ Real-Time Multiplayer Duels (Socket.io Engine)

| Game | Mode | Category | Engine & Key Features |
| :--- | :---: | :---: | :--- |
| **[Chess](src/games/chess)** | ⚔️ 1v1 Online / AI | Strategy | Standard FIDE chess rules, 15-minute game clocks, move validation via `chess.js`, and FEN state synchronization. |
| **[Caro (Gomoku)](src/games/caro)** | ⚔️ 1v1 Online | Board Game | 25×25 tactical grid, real-time move validation, 30s turn countdown, and $O(1)$ winning cell detection with `React.memo` optimization. |
| **[Monopoly](src/games/monopoly)** | ⚔️ 2–4P Online | Board Game | 32-space interactive board with 3D dice physics, property acquisitions, house/hotel upgrades, World Tour flights, and bankruptcy resolution. |
| **[Battleship](src/games/battleship)** | ⚔️ 1v1 Online | Tactical Combat | 10×10 naval grid, strategic fleet deployment (Carrier, Battleship, Cruiser, Submarine, Destroyer), fog-of-war, and radar animations. |
| **[Word Chain](src/games/wordchain)** | ⚔️ 1v1 Online | Word Game | Fast-paced bilingual (Vietnamese & English) vocabulary chain game with real-time dictionary validation and combo multipliers. |

### 🎱 Physics, Reflex & Action Arcade

| Game | Mode | Category | Engine & Key Features |
| :--- | :---: | :---: | :--- |
| **[8 Ball Pool](src/games/billiards)** | 🎱 2-Player Local | Physics Simulation | Realistic 2D rigid body physics powered by **Matter.js**. Features cue stick rotation, power charging, elastic ball collisions, rail bounce restitution, and pocket detection. |
| **[Cyber Space Invaders](src/games/spaceinvaders)** | 🚀 Solo Arcade | Retro Shoot 'Em Up | High-octane space shooter with parametric Bézier dive-bombs, progressive alien attack waves, EMP laser power-ups, particle bursts, and Dreadnought boss encounters. |
| **[Neon Brick Breaker](src/games/brickbreaker)** | 🧱 Solo Arcade | Breakout Arcade | High-octane voxel block breaker with laser-charged spheres, multi-ball drops, blaster cannons, sound synthesis, and shattering indestructible brick bosses. |
| **[Snake](src/games/neonsnake)** | 🐍 Solo Arcade | Classic Casual | Fluid smooth-segmented arcade serpent with golden apple combo chains, progressive speed surges, glowing food spawns, and crisp collision physics. |
| **[Flappy Bird](src/games/flappybird)** | 🐤 Solo Arcade | Endless Flight | Responsive HTML5 Canvas flight game with tap/spacebar controls, progressive pipe velocity, shrinking gaps, collision detection, and high score tracking. |
| **[T-Rex Runner](src/games/trex)** | 🏃 Solo Arcade | Endless Runner | High-performance HTML5 Canvas infinite runner with jump/duck gravity physics, cactus & pterodactyl obstacles, and dynamic day/night transitions. |
| **[Aim Trainer](src/games/aimtrainer)** | ⚡ Solo Arcade | Reflex Action | 60-second reaction time and precision target trial with click accuracy percentage, target hit streaks, and real-time score counters. |

### 🧩 Logic, Strategy & Classic Puzzles

| Game | Mode | Category | Engine & Key Features |
| :--- | :---: | :---: | :--- |
| **[Retro Block Drop](src/games/blockdrop)** | 🧱 Solo Puzzle | Falling Blocks | Classic falling-block puzzle with shiny 3D gems, SRS rotation, hard drop ghost projections, line-clear combo multipliers, and escalating gravity speeds. |
| **[Pikachu (Onet Connect)](src/games/pikachu)** | ⚡ Solo Puzzle | Classic Tile Match | Legendary 3-line animal tile connection classic. Links identical pairs with unobstructed pathlines ($\le 2$ turns), combo lightning storms, shuffle lifelines, and a ticking timer. |
| **[Line 98 (Color Lines)](src/games/line98)** | 🔴 Solo Puzzle | Strategic Logic | Classic Color Lines on a 9×9 grid. Align 5+ balls of the same color, score intersecting combo clears, forecast upcoming balls, and plan multi-turn pathfinding. |
| **[Dino Egg Pop](src/games/eggpop)** | 🦕 Solo Puzzle | Bubble Shooter | Prehistoric bubble shooter with wall bounce trajectory angles, match-3 egg popping, cascading cluster drops, and ceiling drop pacing. |
| **[Neon Nonogram](src/games/nonogram)** | 🎨 Solo Puzzle | Japanese Picross | Picture logic deduction puzzle. Use row and column numeric clues to fill neon cells, reveal hidden pixel art, and beat the clock without exhausting lifelines. |
| **[2048](src/games/2048)** | 🧠 Solo Puzzle | Sliding Grid | Smooth tile sliding physics, keyboard/swipe controls, score multipliers, and undo move mechanics. |
| **[Minesweeper](src/games/minesweeper)** | 💣 Solo Puzzle | Classic Logic | Beginner (9×9), Intermediate (16×16), and Expert (30×16) boards with chording (auto-clear), flag placement, and sub-millisecond timers. |
| **[Sudoku](src/games/sudoku)** | 🔢 Solo Puzzle | Number Logic | 9×9 grid with Easy, Medium, and Hard difficulty presets. Features pencil/notes mode, auto-highlighting, and an error-tracking heart system. |
| **[Wordle](src/games/wordle)** | 🔤 Solo Puzzle | Word Challenge | 5-letter daily mystery word challenge with color-coded feedback (Green/Yellow/Gray), physical keyboard support, and streak tracking. |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client["🖥️ Frontend Client (Next.js 16 + React 19)"]
        UI["Landing & Arcade Bento Grid UI"]
        GameCanvas["HTML5 2D Canvas & WebGL Three.js"]
        MatterPhysics["Matter.js 2D Rigid Body Physics"]
        WebAudio["Pure Web Audio Synthesizer"]
        SessionHook["useGameSession (Cryptographic Token)"]
    end

    subgraph RealTime["⚡ Real-Time Multiplayer Engine (Node.js)"]
        WS["Socket.io Server (Rooms, Matching, Clocks)"]
        RoomState["In-Memory Game States (Chess, Monopoly, Caro)"]
    end

    subgraph BackendAPI["🛡️ REST & Security Layer (Next.js App Router)"]
        REST["Next.js Route Handlers (/api/*)"]
        SecurityEngine["Anti-Cheat Security Engine (gameSecurity.ts)"]
        RateLimiter["IP & Session Rate Limiter"]
    end

    subgraph Storage["🍃 Persistence Layer"]
        DB[(MongoDB Atlas Database)]
        UserColl[("Users & Player Profiles")]
        MatchColl[("Match Records & Elo")]
        ScoreColl[("Leaderboards & High Scores")]
    end

    Client -->|"1. HTTP Requests / Auth"| REST
    Client <-->|"2. WebSocket Duplex Events"| WS
    Client -->|"3. Submit Score + Token"| REST
    WS <--> RoomState
    WS -.->|"4. Persist Match Outcome"| REST
    REST --> SecurityEngine
    SecurityEngine --> RateLimiter
    REST --> DB
    DB --- UserColl
    DB --- MatchColl
    DB --- ScoreColl
```

---

## 🛡️ Anti-Cheat & Security Architecture

GamePortal implements a robust, multi-layer anti-cheat architecture designed to preserve the integrity of global leaderboards and tournament rankings:

1. **Cryptographic Session Tokens (`useGameSession`)**:
   - Each gameplay session initiates with a unique, time-stamped cryptographic session token.
   - Scores cannot be submitted without an active, verified session token matching the specific game ID.
2. **Rate-of-Score Velocity Validation (`src/lib/gameSecurity.ts`)**:
   - Every game enforces mathematically calibrated velocity thresholds:
     - `minDurationSeconds`: Reject scores submitted unrealistically fast.
     - `maxScorePossible`: Absolute upper bound sanity ceiling.
     - `maxRateOfScore`: Maximum allowable points per second ($PTS / sec$).
   - Scores violating physical human capability are rejected with auditable security logs.
3. **Double-Submission & Replay Guard**:
   - Session tokens are invalidated immediately upon first score submission to prevent replay attacks.
4. **Rate Limiting & IP Throttling**:
   - All score endpoints are protected with strict sliding-window rate limiters.

---

## ⚡ Audio & Graphics Engineering

- **Pure Web Audio API Synthesizer (0 KB Audio Footprint)**:
  - All game sound effects (jumps, laser blasts, paddle bounces, explosions, combos, fanfare) are synthesized mathematically in real-time via `OscillatorNode`, `GainNode`, and `BiquadFilterNode`.
  - Zero external MP3/WAV files to load, zero network latency, and zero audio asset 404s.
  - Browser autoplay policy compliant with lazy `AudioContext` initialization on first user interaction.
- **Viewport Visibility Auto-Pausing**:
  - Three.js WebGL hero rendering loops and Canvas animation frames dynamically suspend when scrolled out of view via `IntersectionObserver` and `document.visibilitychange`.
  - Reduces idle GPU/CPU consumption to **0%**.
- **Matter.js 2D Rigid Body Physics**:
  - 8 Ball Pool utilizes Matter.js for authentic linear momentum, friction damping, cushion elasticity, and pocket suction gravity.

---

## 📁 Repository Structure

```text
game-app/
├── src/
│   ├── app/                      # Next.js 16 App Router
│   │   ├── api/                  # REST API (Auth, Leaderboard, Score, Games Session)
│   │   ├── games/                # 21 Individual Game routes (/games/chess, /games/billiards, ...)
│   │   ├── leaderboard/          # Global ranking leaderboard page
│   │   ├── globals.css           # Global Tailwind CSS v4 & dark neon tokens
│   │   ├── layout.tsx            # Root layout with persistent dark arcade theme
│   │   └── page.tsx              # Arcade Hero, Bento Grid, Daily Spotlight, Coming Soon
│   ├── components/
│   │   ├── auth/                 # Instant login & player profile modals
│   │   ├── landing/              # observatory landing, /games launcher, game art, ActiveRoomsBar
│   │   ├── leaderboard/          # ChampionsPodium, PlayerProfileModal, Search
│   │   └── shared/               # Navbar, Footer, BrandMark
│   ├── config/                   # Game metadata registry (games.ts)
│   ├── games/                    # 21 Complete Game Implementations
│   │   ├── 2048/                 # 2048 sliding tile engine
│   │   ├── aimtrainer/           # Precision reflex clicking trial
│   │   ├── battleship/           # Naval strategy grid combat
│   │   ├── billiards/            # 8-Ball Pool Matter.js physics engine
│   │   ├── blockdrop/            # Falling-block 3D gem engine
│   │   ├── brickbreaker/         # Voxel arcade breakout engine
│   │   ├── caro/                 # 25x25 Gomoku memoized grid
│   │   ├── chess/                # FIDE Chess clock & move synchronizer
│   │   ├── eggpop/               # Dino egg prehistoric bubble shooter
│   │   ├── flappybird/           # Canvas endless flight engine
│   │   ├── line98/               # Color Lines 9x9 alignment engine
│   │   ├── minesweeper/          # Chording minefield engine
│   │   ├── monopoly/             # Monopoly board, travel, and trading logic
│   │   ├── neonsnake/            # Smooth-segmented arcade serpent engine
│   │   ├── nonogram/             # Japanese picture logic deduction engine
│   │   ├── pikachu/              # Onet Connect 3-line pathfinding engine
│   │   ├── spaceinvaders/        # Galaga-style arcade space shooter
│   │   ├── sudoku/               # 9x9 grid generator with pencil notes
│   │   ├── trex/                 # Canvas 60 FPS dino runner
│   │   ├── wordchain/            # Vietnamese/English dictionary word chain
│   │   └── wordle/               # 5-letter word puzzle solver
│   ├── hooks/                    # useGameSession cryptographic lifecycle hook
│   ├── lib/                      # MongoDB connection, gameSecurity.ts, rateLimit.ts
│   ├── models/                   # Mongoose models (User, Match, GameSession)
│   └── types/                    # Shared TypeScript interfaces & socket events
├── socket-server/                # Standalone Node.js Socket.io server
│   ├── handlers.ts               # Real-time game logic handlers (Monopoly, Chess, Caro, Battleship)
│   ├── server.ts                 # Express & Socket.io server entry point
│   └── types.ts                  # Socket event signatures
└── public/                       # Static game assets (e.g. creature sprites), icons, and badges
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js**: v20.x or higher
- **npm** / **pnpm** / **yarn**
- **MongoDB**: Local MongoDB instance or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone the Repository
```bash
git clone https://github.com/lehuuhlong/game-app.git
cd game-app
```

### 2. Install Dependencies
```bash
# Install frontend client dependencies
npm install

# Install real-time socket server dependencies
cd socket-server
npm install
cd ..
```

### 3. Environment Configuration
Create a `.env.local` file in the project root:
```env
# MongoDB Atlas Connection URI
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/game-portal?retryWrites=true&w=majority

# Real-time WebSocket Server URL
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

### 4. Run Development Servers
Start both the Next.js frontend client and the Socket.io server simultaneously:

```bash
# Terminal 1: Next.js Frontend (Runs on http://localhost:3000)
npm run dev

# Terminal 2: Socket.io Real-Time Server (Runs on http://localhost:4000)
cd socket-server
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 🗺️ Coming Next to the Portal (Roadmap)

We are actively engineering next-gen arcade experiences scheduled for upcoming releases:

- 👾 **Neon Maze Muncher (Cyber Pac-Man)**: High-speed neon labyrinth chase with smart A* ghost chasing algorithms, power pellets, chaser eating frenzies, and procedurally generated cyber mazes.
- 🛡️ **Cyber Tank 1990 (Battle City Neo)**: Iconic 8-bit tank combat reborn in neon. Features destructible voxel brick barricades, eagle core defense, tactical airdrop power-ups, and 1v1 duel & co-op survival modes.

---

## 🌐 Production Deployment

GamePortal is designed for decoupled, zero-downtime deployment:

### 1. Deploy the Socket Server (e.g. Railway / Render / Fly.io)
1. Deploy the `/socket-server` directory as a Node.js WebSocket service.
2. Set Environment Variables:
   - `PORT` = `4000`
   - `CLIENT_ORIGIN` = `https://your-frontend-domain.vercel.app`
3. Obtain your live Socket server public URL (e.g., `https://game-socket.up.railway.app`).

### 2. Deploy the Frontend (e.g. Vercel)
1. Import the root repository into [Vercel](https://vercel.com).
2. Configure Environment Variables in Project Settings:
   - `MONGODB_URI` = Production MongoDB connection string.
   - `NEXT_PUBLIC_SOCKET_URL` = Live Socket server URL from Step 1.
3. Deploy!

---

## 🛠️ Tech Stack & Key Libraries

| Layer | Technologies |
| :--- | :--- |
| **Frontend Framework** | [Next.js 16.2](https://nextjs.org/) (App Router, Turbopack, Server Actions), [React 19](https://react.dev/) |
| **Language & Typings** | [TypeScript 5.x](https://www.typescriptlang.org/) |
| **Styling & Design System** | [Tailwind CSS v4](https://tailwindcss.com/), CSS Custom Variables, Neon Glassmorphism |
| **2D Physics Engine** | [Matter.js](https://brm.io/matter-js/) (Used in 8 Ball Pool / Billiards) |
| **3D & Motion** | [Three.js](https://threejs.org/) (WebGL), [Framer Motion](https://www.framer.com/motion/), [Lenis](https://github.com/darkroomengineering/lenis) |
| **Audio Engine** | Pure Web Audio API Synthesizer (Zero external audio files) |
| **Real-Time WebSockets** | [Socket.io 4.x](https://socket.io/), [Socket.io Client](https://socket.io/docs/v4/client-api/) |
| **Database & ODM** | [MongoDB Atlas](https://www.mongodb.com/), [Mongoose](https://mongoosejs.com/) |
| **Security & Anti-Cheat** | Custom Cryptographic Session Tokens (`useGameSession`), Velocity Checks (`gameSecurity.ts`) |
| **Chess Engine** | [chess.js](https://github.com/jhlywa/chess.js) |

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/NewArcadeGame`)
3. Commit your Changes (`git commit -m 'feat: add new arcade game'`)
4. Push to the Branch (`git push origin feature/NewArcadeGame`)
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.

<div align="center">
  <sub>Built with precision and passion by <a href="https://github.com/lehuuhlong">Le Huu Hoang Long</a>.</sub>
</div>
