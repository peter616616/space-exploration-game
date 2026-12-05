// Every tuning number, colour and world fact in one place. The view is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule depends on screen size.
// The world is a star system 2600x1800 around the star Vela Prime at its centre.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const STAR = { x: 1300, y: 900, radius: 64 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 320,
  drag: 0.45,
  maxSpeed: 470,
  fuelMax: 100,
  thrustDrain: 3.1,
  scanCost: 5,
  hullMax: 100,
  cargoCap: 40,
};

export const STATION = { x: 1300, y: 688, radius: 34, dockRange: 120, refuelRate: 30, depositRate: 14 };

export const SCAN = { range: 78, seconds: 2.2, score: 100 };
export const DEPOSIT_SCORE = 10;
export const RELIC_BONUS = 50;
export const MISSION_SECONDS = 360;
export const FLARE_PERIOD = 52;
export const FLARE_WARN = 4;
export const FLARE_PUSH = 260;

export const ASTEROIDS = { count: 26, beltInner: 640, beltOuter: 880, minRadius: 10, maxRadius: 22, hitDamage: 12 };

// Planets are placed by angle (degrees, 0 = east, clockwise) and distance from the star.
// Each one is a survey target: scanning it reveals its resources and logs its discovery.
export const PLANETS = [
  { name: 'Emberfall', kind: 'Lava world', angle: -102, dist: 350, radius: 46,
    base: '#c1440e', dark: '#5e1f04', light: '#ff9a3d', ring: false,
    yield: { ore: 8, ice: 0, bio: 0, relic: 0 },
    find: 'Molten titanium rivers under a cracked basalt crust. Rich ore, no life.' },
  { name: 'Glaciem', kind: 'Ice world', angle: -38, dist: 520, radius: 52,
    base: '#9fd8ef', dark: '#3d7ea6', light: '#eaf7ff', ring: false,
    yield: { ore: 0, ice: 9, bio: 0, relic: 0 },
    find: 'Kilometres of clean water ice. Fuel and life support, if we melt it.' },
  { name: 'Verdant', kind: 'Ocean world', angle: 152, dist: 480, radius: 56,
    base: '#2e8b6a', dark: '#0f4d38', light: '#7fe0b2', ring: false,
    yield: { ore: 0, ice: 2, bio: 9, relic: 0 },
    find: 'Algae seas and drifting spore clouds. The first living world we have seen.' },
  { name: 'Dustfall', kind: 'Desert world', angle: 34, dist: 560, radius: 48,
    base: '#c9a227', dark: '#7a5c10', light: '#f2dd8a', ring: false,
    yield: { ore: 4, ice: 0, bio: 0, relic: 4 },
    find: 'Buried vaults under the dunes. Someone built here, long ago.' },
  { name: 'The Maw', kind: 'Gas giant', angle: -162, dist: 380, radius: 78,
    base: '#b98a4a', dark: '#6e4a1e', light: '#f0c98a', ring: true,
    yield: { ore: 0, ice: 6, bio: 2, relic: 0 },
    find: 'Storm bands the size of moons. Skimmed volatiles and drifting spores.' },
  { name: "Kestrel's Rest", kind: 'Ruin world', angle: 96, dist: 620, radius: 40,
    base: '#8a7f8d', dark: '#4a424e', light: '#cfc3d4', ring: false,
    yield: { ore: 0, ice: 0, bio: 0, relic: 6 },
    find: 'A dead city, doors open, lights still warm. Six relic caches intact.' },
  { name: 'Pale Choir', kind: 'Anomaly', angle: 12, dist: 700, radius: 36,
    base: '#7a6ff0', dark: '#332a8a', light: '#c9c2ff', ring: false,
    yield: { ore: 0, ice: 0, bio: 0, relic: 3 },
    find: 'A signal that answers back. It knows our name. Take the relics, leave fast.' },
  { name: 'Thornfield', kind: 'Rocky world', angle: 142, dist: 700, radius: 50,
    base: '#9a6a4f', dark: '#54341f', light: '#d8a077', ring: false,
    yield: { ore: 9, ice: 0, bio: 0, relic: 0 },
    find: 'Iron ridges and open pit craters. The best ore in the Reach.' },
  { name: 'Hollow Moon', kind: 'Ice moon', angle: -56, dist: 800, radius: 34,
    base: '#b8c7d4', dark: '#5f7488', light: '#eef4f8', ring: false,
    yield: { ore: 0, ice: 5, bio: 3, relic: 0 },
    find: 'A hollow crust over a warm sea. Ice above, life below.' },
];

export const PALETTE = {
  backdrop: '#05070f',
  nebulaA: 'rgba(58, 40, 120, 0.55)',
  nebulaB: 'rgba(16, 90, 110, 0.45)',
  nebulaC: 'rgba(120, 30, 70, 0.35)',
  panel: 'rgba(10, 16, 30, 0.82)',
  panelEdge: '#2a3a5c',
  text: '#eef2fa',
  muted: '#93a1bd',
  amber: '#ffc857',
  teal: '#4fd8c7',
  red: '#ff5d5d',
  green: '#7be495',
  ship: '#e8f1ff',
  engine: '#ff9a3d',
  star: '#ffd98a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-survey.best';
