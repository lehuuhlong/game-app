/**
 * Cyber Tank — hand-authored sector layouts + the per-sector difficulty ramp.
 *
 * Legend (15 columns x 17 rows, one 32 px tile per character):
 *   .  floor          #  data-block (destructible, absorbs shells)
 *   S  steel pylon    ~  slow-field (tanks at half speed)
 *   G  firewall gate (opens and closes on a timer)
 *   C  capacitor (explosive block: one hit lights a short fuse, the blast hurts everything nearby)
 *   U  uplink node    P  player deploy point    E  enemy warp portal
 *   B  boss deploy point (also a blink anchor)  b  extra boss blink anchor
 * The arena edge behaves like steel. Twelve layouts form one cycle; every 4th is a boss arena.
 * After sector 12 the cycle repeats, mirrored on odd cycles, with tougher units and bosses.
 */

import { CONFIG, COLS, ROWS, TILE_SIZE, bossForSector, cycleOf, isBossSector } from './config';
import { TILE, type BossKind, type EnemyKind, type Vec2 } from './types';

interface SectorLayout {
  name: string;
  rows: readonly string[];
}

export const SECTOR_LAYOUTS: readonly SectorLayout[] = [
  {
    name: 'Boot Sector',
    rows: [
      'E......E......E',
      '...............',
      '.##.##.S.##.##.',
      '.#...........#.',
      '.#..~~...~~..#.',
      '....~~.#.~~....',
      '..S....#....S..',
      '...............',
      '.###.##.##.###.',
      '...............',
      '.U....S.S....U.',
      '...............',
      '..##..~~~..##..',
      '..#.........#..',
      '...............',
      '...##..P..##...',
      '...............',
    ],
  },
  {
    name: 'Relay Cross',
    rows: [
      'E.............E',
      '..#####.#####..',
      '..#.........#..',
      '..#..S...S..#..',
      '.......U.......',
      '.~~~.#####.~~~.',
      '.~~~.......~~~.',
      '.....S...S.....',
      '.#.#.......#.#.',
      '.#.#..~~~..#.#.',
      '.U.....S.....U.',
      '...............',
      '.SS.##...##.SS.',
      '...............',
      '..###.....###..',
      '......#P#......',
      '...............',
    ],
  },
  {
    name: 'Pylon Field',
    rows: [
      'E.....E.E.....E',
      '...............',
      '..S...S.S...S..',
      '...............',
      '.S..#.....#..S.',
      '....#..U..#....',
      '..S.#.....#.S..',
      '....###.###....',
      '.~~.........~~.',
      '.~~..S...S..~~.',
      '...............',
      '..#S.......S#..',
      '..#....U....#..',
      '..#.........#..',
      '...S.S...S.S...',
      '.......P.......',
      '...............',
    ],
  },
  {
    name: 'Siege Yard',
    rows: [
      'E.............E',
      '...............',
      '.......B.......',
      '...............',
      '...............',
      '..S...#.#...S..',
      '..S.........S..',
      '.....~~~~~.....',
      '...............',
      '.##...S.S...##.',
      '...............',
      '..S..#...#..S..',
      '...............',
      '.~~...#.#...~~.',
      '...............',
      '.......P.......',
      'E.............E',
    ],
  },
  {
    name: 'Firewall',
    rows: [
      'E.............E',
      '...............',
      '###.#######.###',
      '...............',
      '.U.....S.....U.',
      '...............',
      '##.####.####.##',
      '.......~.......',
      '..S..~~~~~..S..',
      '.......~.......',
      '##.####.####.##',
      '...............',
      '.......U.......',
      '...............',
      '###.###.###.###',
      '.......P.......',
      '...............',
    ],
  },
  {
    name: 'Cache Vault',
    rows: [
      'E......E......E',
      '...............',
      '.#####...#####.',
      '.#....S.S....#.',
      '.#.~~.....~~.#.',
      '.#.~~..U..~~.#.',
      '.#...........#.',
      '.###.##.##.###.',
      '...............',
      '~~..S.....S..~~',
      '~~...........~~',
      '...##.###.##...',
      '...#...U...#...',
      '...#.......#...',
      '...##.....##...',
      '.......P.......',
      '...............',
    ],
  },
  {
    name: 'Capacitor Bank',
    rows: [
      'E......E......E',
      '...............',
      '.#C#...S...#C#.',
      '...............',
      '..SS..CCC..SS..',
      '...............',
      '.U....#.#....U.',
      '......#.#......',
      '.~~..C...C..~~.',
      '......#.#......',
      '...............',
      '..S.##...##.S..',
      '...C.......C...',
      '.......U.......',
      '..#..S...S..#..',
      '.......P.......',
      '...............',
    ],
  },
  {
    name: 'Prism Well',
    rows: [
      'E.............E',
      '...............',
      '..S.........S..',
      '...............',
      '...............',
      '.......B.......',
      '...............',
      '...............',
      '..##..S.S..##..',
      '...............',
      '.S...~~~~~...S.',
      '...............',
      '..#.#.....#.#..',
      '...............',
      '.SS..#...#..SS.',
      '.......P.......',
      'E.............E',
    ],
  },
  {
    name: 'Phase Gate',
    rows: [
      'E.............E',
      '...............',
      '.SSSS.GGG.SSSS.',
      '.U...........U.',
      '...............',
      '.####.....####.',
      '....S.GGG.S....',
      '...............',
      '.~~...S.S...~~.',
      '...............',
      '.SSGGSS.SSGGSS.',
      '...............',
      '...#...U...#...',
      '...............',
      '..##..#.#..##..',
      '.......P.......',
      '...............',
    ],
  },
  {
    name: 'Core Dump',
    rows: [
      'E.....E.E.....E',
      '...............',
      '.~~~~.....~~~~.',
      '.~U~~.S.S.~~U~.',
      '.~~~~.....~~~~.',
      '...............',
      '..##.#####.##..',
      '..#.........#..',
      '....S.....S....',
      '.......U.......',
      '....S.....S....',
      '..#.........#..',
      '..##.#####.##..',
      '...............',
      '.~~~.......~~~.',
      '.~~~...P...~~~.',
      '...............',
    ],
  },
  {
    name: 'Kernel Bridge',
    rows: [
      'E.....E.E.....E',
      '...............',
      '.SGS.......SGS.',
      '.S.S..CCC..S.S.',
      '.SUS.......SUS.',
      '.S.S.......S.S.',
      '...............',
      '.~~~~.GGG.~~~~.',
      '.......U.......',
      '.~~~~.GGG.~~~~.',
      '...............',
      '..C#..S.S..#C..',
      '...............',
      '.#.###...###.#.',
      '.......P.......',
      '...............',
      '...............',
    ],
  },
  {
    name: 'Deep Archive',
    rows: [
      'E......E......E',
      '...............',
      '..b.........b..',
      '...............',
      '.S..##...##..S.',
      '.S...........S.',
      '.....~~B~~.....',
      '...............',
      '..#.S.....S.#..',
      '..#.........#..',
      '.......b.......',
      '.SS..C...C..SS.',
      '...............',
      '...##.....##...',
      '.......P.......',
      '...............',
      'E.............E',
    ],
  },
];

export interface SectorBlueprint {
  name: string;
  tiles: Uint8Array;
  blockHp: Uint8Array;
  gates: number[];
  playerSpawn: Vec2;
  portals: Vec2[];
  nodes: Vec2[];
  roster: EnemyKind[];
  maxAlive: number;
  spawnInterval: number;
  boss: BossKind | null;
  bossSpawn: Vec2 | null;
  bossAnchors: Vec2[];
}

export function tileCenter(tx: number, ty: number): Vec2 {
  return { x: tx * TILE_SIZE + TILE_SIZE / 2, y: ty * TILE_SIZE + TILE_SIZE / 2 };
}

/** First sector each archetype can appear in. */
export const UNLOCK_SECTOR: Record<EnemyKind, number> = {
  skitter: 1,
  bulwark: 1,
  mortar: 2,
  hunter: 3,
  ram: 3,
  sapper: 5,
  splitter: 6,
  warden: 7,
  phantom: 9,
};

/** The newly introduced unit is guaranteed twice on its debut sector so players meet it. */
const FEATURED: Record<number, EnemyKind> = { 3: 'ram', 5: 'sapper', 6: 'splitter', 7: 'warden', 9: 'phantom' };

const MAX_WARDENS = 2; // per sector — a Warden behind a wall of shielded units gets tedious fast

/** Enemy mix weights for a sector: new archetypes unlock gradually (see UNLOCK_SECTOR). */
function rosterWeights(sector: number): Record<EnemyKind, number> {
  const w: Record<EnemyKind, number> = {
    skitter: 0,
    bulwark: 0,
    mortar: 0,
    hunter: 0,
    ram: 0,
    sapper: 0,
    splitter: 0,
    warden: 0,
    phantom: 0,
  };
  if (sector <= 1) {
    w.skitter = 5;
    w.bulwark = 1;
    return w;
  }
  if (sector === 2) {
    w.skitter = 4;
    w.bulwark = 1;
    w.mortar = 1.5;
    return w;
  }
  const s = sector;
  w.skitter = Math.max(2, 6 - s * 0.4);
  w.bulwark = Math.min(3, 1 + s * 0.15);
  w.mortar = Math.min(2.5, 1.5 + s * 0.1);
  w.hunter = Math.min(2.5, 1 + (s - 3) * 0.25);
  w.ram = Math.min(2, 1 + (s - 3) * 0.15);
  if (s >= UNLOCK_SECTOR.sapper) w.sapper = Math.min(1.6, 1 + (s - 5) * 0.1);
  if (s >= UNLOCK_SECTOR.splitter) w.splitter = 1.2;
  if (s >= UNLOCK_SECTOR.warden) w.warden = 0.7;
  if (s >= UNLOCK_SECTOR.phantom) w.phantom = 1.1;
  return w;
}

function pickWeighted(weights: Record<EnemyKind, number>): EnemyKind {
  const entries = Object.entries(weights) as [EnemyKind, number][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = Math.random() * total;
  for (const [kind, w] of entries) {
    if (w <= 0) continue;
    roll -= w;
    if (roll <= 0) return kind;
  }
  return 'skitter';
}

export function rosterSize(sector: number): number {
  return Math.min(22, 5 + 2 * sector);
}

function buildRoster(sector: number): EnemyKind[] {
  const weights = rosterWeights(sector);
  const roster: EnemyKind[] = [];
  const size = rosterSize(sector);
  let wardens = 0;
  const featured = sector <= CONFIG.sectorsPerCycle ? FEATURED[sector] : undefined;
  for (let i = 0; i < size; i++) {
    let kind: EnemyKind;
    if (sector === 1 && i < 2) kind = 'skitter'; // learn to aim before the Bulwark shows up
    else if (featured && (i === 2 || i === 6)) kind = featured;
    else kind = pickWeighted(weights);
    if (kind === 'warden') {
      if (wardens >= MAX_WARDENS || i === 0) kind = 'skitter'; // never open with a lone support unit
      else wardens += 1;
    }
    roster.push(kind);
  }
  return roster;
}

export function buildSector(sector: number): SectorBlueprint {
  const index = (sector - 1) % SECTOR_LAYOUTS.length;
  const mirrored = cycleOf(sector) % 2 === 1;
  const layout = SECTOR_LAYOUTS[index];
  const boss = isBossSector(sector) ? bossForSector(sector) : null;

  const tiles = new Uint8Array(COLS * ROWS);
  const blockHp = new Uint8Array(COLS * ROWS);
  const gates: number[] = [];
  const portals: Vec2[] = [];
  const nodes: Vec2[] = [];
  const bossAnchors: Vec2[] = [];
  let bossSpawn: Vec2 | null = null;
  let playerSpawn: Vec2 = tileCenter(Math.floor(COLS / 2), ROWS - 2);

  for (let ty = 0; ty < ROWS; ty++) {
    const raw = layout.rows[ty] ?? '';
    const row = mirrored ? raw.split('').reverse().join('') : raw;
    for (let tx = 0; tx < COLS; tx++) {
      const ch = row[tx] ?? '.';
      const i = ty * COLS + tx;
      switch (ch) {
        case '#':
          tiles[i] = TILE.BLOCK;
          blockHp[i] = CONFIG.blockHp;
          break;
        case 'S':
          tiles[i] = TILE.STEEL;
          break;
        case '~':
          tiles[i] = TILE.SLOW;
          break;
        case 'G':
          tiles[i] = TILE.GATE_OPEN; // gates start open; the simulation toggles them
          gates.push(i);
          break;
        case 'C':
          tiles[i] = TILE.CAPACITOR;
          blockHp[i] = 1;
          break;
        case 'U':
          nodes.push(tileCenter(tx, ty));
          break;
        case 'P':
          playerSpawn = tileCenter(tx, ty);
          break;
        case 'E':
          portals.push(tileCenter(tx, ty));
          break;
        case 'B':
          bossSpawn = tileCenter(tx, ty);
          bossAnchors.unshift(bossSpawn);
          break;
        case 'b':
          bossAnchors.push(tileCenter(tx, ty));
          break;
        default:
          break;
      }
    }
  }

  return {
    name: mirrored ? `${layout.name} (Mirror)` : layout.name,
    tiles,
    blockHp,
    gates,
    playerSpawn,
    portals,
    nodes: boss ? [] : nodes, // boss sectors clear when the boss falls
    roster: boss ? [] : buildRoster(sector),
    maxAlive: Math.min(7, 2 + Math.ceil(sector / 2)),
    spawnInterval: Math.max(0.7, 2.2 - (sector - 1) * 0.15),
    boss,
    bossSpawn: boss ? (bossSpawn ?? tileCenter(Math.floor(COLS / 2), 3)) : null,
    bossAnchors,
  };
}
