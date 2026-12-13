// Seamless 3D Blocky Overworld for Bronze Chronicles
// 4 Connected Zones: Mitisvale -> Sunbrick Trail -> Whisperwood Grove -> Silvanburg & Bronze Sanctum
import { getAlertSprite } from '../data/sprites.js';

export const ZONES = {
  mitisvale: {
    id: 'mitisvale',
    name: 'Mitisvale',
    sub: 'Peaceful Starter Town',
    bgm: 'town',
    biome: 'meadow',
    sky: {
      top: [0.20, 0.52, 0.90], mid: [0.58, 0.81, 0.97], bot: [0.84, 0.93, 0.99],
      fog: [0.68, 0.84, 0.96], fogStart: 42, fogEnd: 105, sun: [0.55, 0.88, 0.42],
    },
  },
  sunbrick: {
    id: 'sunbrick',
    name: 'Sunbrick Trail',
    sub: 'Route 1 · Wild Grass & Rookie Trainers',
    bgm: 'route',
    biome: 'meadow',
    sky: {
      top: [0.18, 0.50, 0.88], mid: [0.56, 0.80, 0.96], bot: [0.84, 0.93, 0.98],
      fog: [0.65, 0.83, 0.95], fogStart: 40, fogEnd: 102, sun: [0.58, 0.86, 0.40],
    },
  },
  whisperwood: {
    id: 'whisperwood',
    name: 'Whisperwood Grove',
    sub: 'Misty Emerald Forest · Rare Creatures',
    bgm: 'route',
    biome: 'forest',
    sky: {
      top: [0.11, 0.34, 0.42], mid: [0.28, 0.56, 0.54], bot: [0.52, 0.72, 0.62],
      fog: [0.34, 0.56, 0.52], fogStart: 30, fogEnd: 82, sun: [0.35, 0.85, 0.38],
    },
  },
  silvanburg: {
    id: 'silvanburg',
    name: 'Silvanburg & Bronze Sanctum',
    sub: 'Home of Gym Leader Aurelia',
    bgm: 'town',
    biome: 'gym',
    sky: {
      top: [0.26, 0.44, 0.74], mid: [0.76, 0.66, 0.56], bot: [0.95, 0.82, 0.64],
      fog: [0.80, 0.71, 0.60], fogStart: 40, fogEnd: 105, sun: [0.62, 0.78, 0.48],
    },
  },
};

export const ENCOUNTER_TABLES = {
  sunbrick: [
    { speciesId: 'breezlet', minLv: 3, maxLv: 5, weight: 28 },
    { speciesId: 'nimbun',   minLv: 3, maxLv: 5, weight: 28 },
    { speciesId: 'pebblin',  minLv: 4, maxLv: 6, weight: 24 },
    { speciesId: 'sparkit',  minLv: 4, maxLv: 6, weight: 16 },
    { speciesId: 'leafkit',  minLv: 5, maxLv: 5, weight: 4 },
  ],
  whisperwood: [
    { speciesId: 'gloomoth',  minLv: 6, maxLv: 9,  weight: 26 },
    { speciesId: 'aquafin',   minLv: 6, maxLv: 9,  weight: 24 },
    { speciesId: 'sparkit',   minLv: 7, maxLv: 9,  weight: 18 },
    { speciesId: 'ferrumite', minLv: 7, maxLv: 10, weight: 18 },
    { speciesId: 'cobalisk',  minLv: 8, maxLv: 10, weight: 10 },
    { speciesId: 'embercub',  minLv: 7, maxLv: 8,  weight: 4 },
  ],
};

export function getZoneAt(x, z) {
  if (x > 21 && z < -4 && z > -46) return ZONES.whisperwood;
  if (z <= -43) return ZONES.silvanburg;
  if (z <= -3) return ZONES.sunbrick;
  return ZONES.mitisvale;
}

export class World {
  constructor() {
    this.boxes = [];        // Static 3D architecture/props: { x, y, z, sx, sy, sz, color, pat, ry }
    this.colliders = [];    // { x0, z0, x1, z1 }
    this.grassPatches = []; // { x0, z0, x1, z1, table, blades: [{x,z,h,p}] }
    this.npcs = [];
    this.crates = [];
    this.healPads = [];
    this.doors = [];
    this.particles = [];
    this.buildWorld();
  }

  addBox(x, y, z, sx, sy, sz, color, pat = 1, ry = 0) {
    this.boxes.push({ x, y, z, sx, sy, sz, color, pat, ry });
  }

  addSolidBox(x, y, z, sx, sy, sz, color, pat = 1) {
    this.addBox(x, y, z, sx, sy, sz, color, pat);
    this.colliders.push({ x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2 });
  }

  addTree(x, z, style = 'oak') {
    const trunkH = style === 'pine' ? 2.6 : 2.2;
    this.addBox(x, trunkH / 2, z, 0.85, trunkH, 0.85, [0.45, 0.29, 0.17], 4);
    if (style === 'pine') {
      this.addBox(x, 2.8, z, 3.0, 1.4, 3.0, [0.14, 0.42, 0.24], 1);
      this.addBox(x, 4.0, z, 2.2, 1.3, 2.2, [0.17, 0.49, 0.28], 1);
      this.addBox(x, 5.1, z, 1.2, 1.1, 1.2, [0.22, 0.56, 0.33], 1);
    } else {
      this.addBox(x, 3.2, z, 2.9, 2.0, 2.9, [0.24, 0.62, 0.26], 1);
      this.addBox(x, 4.4, z, 2.0, 1.0, 2.0, [0.31, 0.70, 0.31], 1);
    }
    this.colliders.push({ x0: x - 0.65, x1: x + 0.65, z0: z - 0.65, z1: z + 0.65 });
  }

  addHouse(x, z, w, d, h, wallCol, roofCol, accentCol, doorSide = 'south') {
    // Foundation & main walls
    this.addBox(x, 0.2, z, w + 0.4, 0.4, d + 0.4, [0.55, 0.54, 0.56], 3);
    this.addSolidBox(x, 0.4 + h / 2, z, w, h, d, wallCol, 3);
    // Stepped blocky pitched roof
    this.addBox(x, 0.4 + h + 0.35, z, w + 0.9, 0.7, d + 0.9, roofCol, 6);
    this.addBox(x, 0.4 + h + 1.05, z, w * 0.72, 0.75, d * 0.72, roofCol, 6);
    this.addBox(x, 0.4 + h + 1.65, z, w * 0.42, 0.55, d * 0.42, accentCol, 1);

    // Door & glowing windows on front face
    const fz = doorSide === 'south' ? z + d / 2 + 0.06 : z - d / 2 - 0.06;
    this.addBox(x, 1.45, fz, 1.6, 2.3, 0.14, [0.26, 0.18, 0.13], 4);
    this.addBox(x, 2.9, fz, 2.4, 0.38, 0.22, accentCol, 7);
    this.addBox(x - w * 0.3, 2.1, fz, 1.2, 1.1, 0.14, [0.68, 0.90, 1.0], 7);
    this.addBox(x + w * 0.3, 2.1, fz, 1.2, 1.1, 0.14, [0.68, 0.90, 1.0], 7);
  }

  addLamp(x, z, glowCol = [1.0, 0.88, 0.52]) {
    this.addBox(x, 1.6, z, 0.28, 3.2, 0.28, [0.24, 0.27, 0.34], 1);
    this.addBox(x, 3.4, z, 0.65, 0.65, 0.65, glowCol, 7);
    this.colliders.push({ x0: x - 0.25, x1: x + 0.25, z0: z - 0.25, z1: z + 0.25 });
  }

  addFlowerBed(x, z, col) {
    this.addBox(x, 0.12, z, 1.8, 0.24, 1.2, [0.42, 0.30, 0.20], 4);
    for (let dx = -0.55; dx <= 0.55; dx += 0.55) {
      this.addBox(x + dx, 0.36, z - 0.2, 0.24, 0.28, 0.24, col, 7);
      this.addBox(x + dx * 0.8, 0.34, z + 0.25, 0.22, 0.26, 0.22, [1.0, 0.92, 0.45], 7);
    }
  }

  addTallGrass(x0, z0, x1, z1, table, dark = false) {
    const blades = [];
    for (let gx = x0 + 0.5; gx <= x1 - 0.4; gx += 1.15) {
      for (let gz = z0 + 0.5; gz <= z1 - 0.4; gz += 1.15) {
        const jx = ((Math.sin(gx * 12.3 + gz * 5.7) * 0.5) * 0.45);
        const jz = ((Math.cos(gx * 7.1 + gz * 13.4) * 0.5) * 0.45);
        blades.push({
          x: gx + jx,
          z: gz + jz,
          h: 0.72 + (Math.abs(Math.sin(gx + gz)) * 0.34),
          phase: gx * 0.7 + gz * 0.9,
          dark,
        });
      }
    }
    // Darker turf bed underneath
    this.addBox(
      (x0 + x1) / 2, 0.03, (z0 + z1) / 2,
      x1 - x0, 0.08, z1 - z0,
      dark ? [0.14, 0.36, 0.18] : [0.20, 0.52, 0.20],
      2
    );
    this.grassPatches.push({ x0, z0, x1, z1, table, blades });
  }

  addArchway(x, z, col = [0.76, 0.58, 0.38]) {
    this.addSolidBox(x - 3.6, 2.5, z, 1.2, 5.0, 1.2, col, 3);
    this.addSolidBox(x + 3.6, 2.5, z, 1.2, 5.0, 1.2, col, 3);
    this.addBox(x, 5.2, z, 8.8, 0.9, 1.5, col, 3);
    this.addBox(x, 5.9, z, 5.4, 0.5, 1.2, [0.92, 0.70, 0.35], 1);
  }

  buildWorld() {
    // ========================
    // 1. TERRAIN BASE PLATES
    // ========================
    // Mitisvale + Sunbrick green grass floor
    this.addBox(0, -0.5, -10, 48, 1, 70, [0.34, 0.69, 0.32], 2);
    // Whisperwood Grove deeper forest floor
    this.addBox(42, -0.5, -24, 42, 1, 42, [0.22, 0.49, 0.25], 2);
    // Silvanburg bronze-brick plateau floor
    this.addBox(0, -0.5, -65, 50, 1, 46, [0.56, 0.52, 0.45], 3);

    // ========================
    // 2. MITISVALE (STARTER TOWN)  z: [-3 .. 24]
    // ========================
    // Town cobblestone plaza & roads
    this.addBox(0, 0.03, 9, 12, 0.08, 12, [0.76, 0.72, 0.64], 3);
    this.addBox(0, 0.03, 2, 4.4, 0.08, 14, [0.78, 0.72, 0.60], 3); // North road
    this.addBox(-8, 0.03, 9.5, 10, 0.08, 3.4, [0.78, 0.72, 0.60], 3); // West path to Lab
    this.addBox(8, 0.03, 9.5, 10, 0.08, 3.4, [0.78, 0.72, 0.60], 3);  // East path to Center
    this.addBox(0, 0.03, 18, 22, 0.08, 3.2, [0.78, 0.72, 0.60], 3);   // South lane

    // Town central fountain
    this.addSolidBox(0, 0.45, 9, 3.4, 0.9, 3.4, [0.78, 0.78, 0.82], 3);
    this.addBox(0, 0.72, 9, 2.6, 0.5, 2.6, [0.25, 0.72, 0.96], 5);
    this.addBox(0, 1.5, 9, 0.75, 1.5, 0.75, [0.85, 0.85, 0.88], 1);
    this.addBox(0, 2.35, 9, 0.45, 0.45, 0.45, [0.55, 0.90, 1.0], 7);

    // Prof. Copper's Research Lab (NW Mitisvale) + Walkable Door Portal
    this.addHouse(-12.5, 3.5, 8.5, 6.5, 4.2, [0.90, 0.91, 0.94], [0.20, 0.58, 0.68], [0.42, 0.88, 0.95]);
    this.addBox(-12.5, 0.08, 7.35, 2.2, 0.10, 1.3, [0.42, 0.92, 0.96], 7);
    this.doors.push({ x: -12.5, z: 7.35, r: 1.25, to: 'prof_lab', spawnX: 0, spawnZ: 4.1, label: "Enter Prof. Copper's Lab" });

    // Mitisvale Aether Center (NE Mitisvale) + Walkable Door Portal
    this.addHouse(12.5, 3.5, 8.2, 6.2, 4.0, [0.95, 0.94, 0.95], [0.82, 0.24, 0.28], [0.40, 0.95, 0.65]);
    this.addBox(12.5, 0.08, 7.2, 2.2, 0.10, 1.3, [0.40, 0.95, 0.68], 7);
    this.doors.push({ x: 12.5, z: 7.2, r: 1.25, to: 'aether_center_mitis', spawnX: 0, spawnZ: 3.2, label: 'Enter Aether Center' });

    // Player's Cottage (SW Mitisvale) + Walkable Door Portal
    this.addHouse(-12.5, 15.5, 7.2, 5.6, 3.5, [0.93, 0.86, 0.74], [0.78, 0.42, 0.26], [0.95, 0.76, 0.40]);
    this.addBox(-12.5, 0.08, 18.85, 2.0, 0.10, 1.2, [0.96, 0.78, 0.38], 7);
    this.doors.push({ x: -12.5, z: 18.85, r: 1.2, to: 'player_home_1f', spawnX: 0, spawnZ: 2.8, label: 'Enter Your Home' });

    // Mitisvale Item Mart (SE Mitisvale) + Walkable Door Portal
    this.addHouse(12.5, 15.5, 7.2, 5.6, 3.5, [0.92, 0.93, 0.96], [0.22, 0.48, 0.82], [0.50, 0.82, 1.0]);
    this.addBox(12.5, 0.08, 18.85, 2.0, 0.10, 1.2, [0.45, 0.78, 1.0], 7);
    this.doors.push({ x: 12.5, z: 18.85, r: 1.2, to: 'mart_mitis', spawnX: 0, spawnZ: 2.8, label: 'Enter Item Mart' });

    // Town lamps & flowerbeds
    this.addLamp(-4.5, 4.5); this.addLamp(4.5, 4.5);
    this.addLamp(-4.5, 14.5); this.addLamp(4.5, 14.5);
    this.addFlowerBed(-6.5, 13.2, [0.95, 0.36, 0.44]);
    this.addFlowerBed(6.5, 13.2, [0.40, 0.68, 1.0]);
    this.addFlowerBed(-6.5, 5.8, [1.0, 0.72, 0.26]);
    this.addFlowerBed(6.5, 5.8, [0.96, 0.42, 0.76]);

    // Town South & Side perimeter trees
    for (let tx = -21; tx <= 21; tx += 4.2) {
      this.addTree(tx, 23.2, 'oak');
    }
    for (let tz = -2; tz <= 22; tz += 4.4) {
      this.addTree(-21.5, tz, 'oak');
      this.addTree(21.5, tz, 'oak');
    }

    // North Gate into Sunbrick Trail
    this.addArchway(0, -3.5, [0.74, 0.56, 0.36]);
    // Gate side fences
    this.addSolidBox(-12.5, 0.7, -3.5, 15.5, 1.4, 0.5, [0.58, 0.40, 0.24], 4);
    this.addSolidBox(12.5, 0.7, -3.5, 15.5, 1.4, 0.5, [0.58, 0.40, 0.24], 4);

    // ========================
    // 3. SUNBRICK TRAIL (ROUTE 1)  z: [-43 .. -4]
    // ========================
    // Main Route Path
    this.addBox(0, 0.03, -23.5, 4.4, 0.08, 39, [0.80, 0.70, 0.52], 3);
    // East Branch into Whisperwood Grove
    this.addBox(12, 0.03, -25, 22, 0.08, 4.0, [0.76, 0.66, 0.48], 3);

    // Sparkling Brook across Route 1 (z = -20)
    this.addBox(-12.5, -0.04, -20, 20, 0.16, 3.6, [0.20, 0.64, 0.92], 5);
    this.addBox(12.5, -0.04, -20, 20, 0.16, 3.6, [0.20, 0.64, 0.92], 5);
    this.colliders.push({ x0: -22, x1: -2.8, z0: -21.8, z1: -18.2 });
    this.colliders.push({ x0: 2.8, x1: 21.5, z0: -21.8, z1: -18.2 });
    // Wooden Bridge over Brook
    this.addBox(0, 0.16, -20, 5.4, 0.24, 4.4, [0.56, 0.38, 0.22], 4);
    this.addBox(-2.5, 0.65, -20, 0.28, 0.85, 4.4, [0.46, 0.30, 0.16], 4);
    this.addBox(2.5, 0.65, -20, 0.28, 0.85, 4.4, [0.46, 0.30, 0.16], 4);

    // 3 Tall Grass Patches on Sunbrick Trail
    this.addTallGrass(-16, -16.5, -4.5, -7.5, 'sunbrick', false);
    this.addTallGrass(4.5, -16.5, 16, -7.5, 'sunbrick', false);
    this.addTallGrass(-16, -37.5, -4.5, -26.5, 'sunbrick', false);

    // Route boundary trees
    for (let tz = -6; tz >= -40; tz -= 4.2) {
      this.addTree(-21.5, tz, 'oak');
      if (tz > -21 || tz < -29) this.addTree(21.5, tz, 'oak'); // opening into Whisperwood!
    }
    this.addTree(11, -33, 'oak');
    this.addTree(15, -37, 'oak');

    // ========================
    // 4. WHISPERWOOD GROVE  x: [22 .. 62], z: [-44 .. -4]
    // ========================
    this.addBox(39, 0.03, -25, 34, 0.08, 3.6, [0.54, 0.48, 0.36], 3);
    // Forest Pond (NE Whisperwood)
    this.addBox(48, -0.04, -13, 10, 0.16, 7, [0.16, 0.56, 0.72], 5);
    this.colliders.push({ x0: 43, x1: 53, z0: -16.5, z1: -9.5 });

    // Glowing Healing Spring Crystal in center of Whisperwood
    this.addBox(40, 0.08, -25, 3.0, 0.14, 3.0, [0.36, 0.94, 0.76], 7);
    this.addBox(40, 1.3, -25, 0.75, 1.9, 0.75, [0.48, 1.0, 0.86], 7, 0.7);
    this.healPads.push({ x: 40, z: -25, radius: 2.0 });

    // 3 Dense Tall Grass Patches in Whisperwood
    this.addTallGrass(26, -18, 38, -9, 'whisperwood', true);
    this.addTallGrass(26, -38, 40, -29, 'whisperwood', true);
    this.addTallGrass(44, -38, 56, -29, 'whisperwood', true);

    // Whisperwood perimeter pines & glowing mushrooms
    for (let tx = 24; tx <= 60; tx += 4.2) {
      this.addTree(tx, -5.5, 'pine');
      this.addTree(tx, -42.5, 'pine');
    }
    for (let tz = -8; tz >= -40; tz -= 4.2) {
      this.addTree(60.5, tz, 'pine');
    }
    const shrooms = [[28, -21], [35, -27], [46, -21], [54, -28], [43, -18]];
    for (const [mx, mz] of shrooms) {
      this.addBox(mx, 0.35, mz, 0.25, 0.7, 0.25, [0.88, 0.86, 0.80], 1);
      this.addBox(mx, 0.78, mz, 0.78, 0.34, 0.78, [0.38, 0.90, 0.86], 7);
    }

    // ========================
    // 5. SILVANBURG & THE BRONZE SANCTUM (GYM)  z: [-86 .. -43]
    // ========================
    // Grand Archway into Silvanburg
    this.addArchway(0, -43.5, [0.76, 0.48, 0.24]);
    this.addSolidBox(-12.5, 0.7, -43.5, 15.5, 1.4, 0.5, [0.58, 0.38, 0.22], 3);
    this.addSolidBox(12.5, 0.7, -43.5, 15.5, 1.4, 0.5, [0.58, 0.38, 0.22], 3);

    // Grand Bronze-trimmed Boulevard leading straight to the Sanctum
    this.addBox(0, 0.04, -55, 6.4, 0.1, 22, [0.74, 0.58, 0.40], 3);
    this.addBox(0, 0.04, -55, 28, 0.08, 4.2, [0.72, 0.62, 0.48], 3);

    // Silvanburg Aether Center (West) & Bronze Outfitter (East) with Walkable Doors
    this.addHouse(-15.5, -51.5, 7.6, 5.8, 3.8, [0.95, 0.93, 0.92], [0.82, 0.24, 0.28], [0.40, 0.95, 0.65]);
    this.addBox(-15.5, 0.08, -48.0, 2.2, 0.10, 1.3, [0.40, 0.95, 0.68], 7);
    this.doors.push({ x: -15.5, z: -48.0, r: 1.25, to: 'aether_center_silvan', spawnX: 0, spawnZ: 3.2, label: 'Enter Silvanburg Aether Center' });

    this.addHouse(15.5, -51.5, 7.6, 5.8, 3.8, [0.92, 0.90, 0.86], [0.74, 0.46, 0.22], [0.98, 0.76, 0.38]);
    this.addBox(15.5, 0.08, -48.0, 2.2, 0.10, 1.3, [0.96, 0.76, 0.38], 7);
    this.doors.push({ x: 15.5, z: -48.0, r: 1.25, to: 'mart_silvan', spawnX: 0, spawnZ: 2.8, label: 'Enter Bronze Outfitter' });

    // Bronze Sanctum Grand Temple Exterior + Walkable Portal into Puzzle Gym Hall!
    this.addHouse(0, -68.5, 16.0, 10.5, 6.0, [0.52, 0.36, 0.24], [0.78, 0.52, 0.24], [0.98, 0.76, 0.34]);
    this.addBox(0, 0.12, -62.5, 3.4, 0.14, 1.8, [0.98, 0.76, 0.32], 7);
    this.doors.push({ x: 0, z: -62.5, r: 1.55, to: 'bronze_gym_hall', spawnX: 0, spawnZ: 9.0, label: 'Enter Bronze Sanctum Gym' });

    // 4 Towering Sanctum Courtyard Pillars with Lit Braziers
    const gymPillars = [[-9.5, -62.5], [9.5, -62.5], [-9.5, -57.5], [9.5, -57.5]];
    for (const [px, pz] of gymPillars) {
      this.addSolidBox(px, 2.8, pz, 1.4, 5.6, 1.4, [0.64, 0.40, 0.20], 3);
      this.addBox(px, 5.8, pz, 1.9, 0.5, 1.9, [0.92, 0.68, 0.34], 1);
      this.addBox(px, 6.4, pz, 0.75, 0.8, 0.75, [1.0, 0.56, 0.16], 7);
    }

    // Silvanburg perimeter walls
    this.addSolidBox(-23.5, 1.6, -65, 1.4, 3.2, 44, [0.48, 0.38, 0.30], 3);
    this.addSolidBox(23.5, 1.6, -65, 1.4, 3.2, 44, [0.48, 0.38, 0.30], 3);
    this.addSolidBox(0, 1.6, -86.5, 48, 3.2, 1.4, [0.48, 0.38, 0.30], 3);

    this.addLamp(-4.5, -50, [1.0, 0.78, 0.36]);
    this.addLamp(4.5, -50, [1.0, 0.78, 0.36]);

    // ========================
    // 6. OVERWORLD NPCs & TRAINERS
    // ========================
    this.npcs = [
      // Mitisvale town greeters
      {
        id: 'rival_town_greet', name: 'Kael', role: 'rival_greet',
        x: -6.5, z: 12.2, facing: -0.6,
        shirt: [0.68, 0.20, 0.28], pants: [0.18, 0.20, 0.28], hair: [0.14, 0.16, 0.24], skin: [0.92, 0.76, 0.62],
      },
      {
        id: 'guide_finn', name: 'Guide Finn', role: 'guide_tutorial',
        x: -3.2, z: -1.4, facing: 0.3,
        shirt: [0.32, 0.68, 0.48], pants: [0.28, 0.30, 0.36], hair: [0.85, 0.66, 0.28], skin: [0.92, 0.75, 0.60],
      },
      {
        id: 'town_elena', name: 'Elena', role: 'talk',
        x: 4.2, z: 12.8, facing: -0.5,
        shirt: [0.88, 0.44, 0.62], pants: [0.28, 0.34, 0.48], hair: [0.36, 0.22, 0.16], skin: [0.94, 0.78, 0.65],
        lines: [
          'Every building in Mitisvale has a glowing doorway—step right onto the doormat to go inside!',
          'Visit the crimson Aether Center anytime your creatures need healing or Storage Box access.',
        ],
      },

      // Sunbrick Trail Trainers
      {
        id: 'trainer_leo', name: 'Leo', title: 'Scout', role: 'trainer',
        x: 3.4, z: -13.5, facing: -Math.PI / 2, biome: 'meadow',
        shirt: [0.26, 0.66, 0.36], pants: [0.45, 0.36, 0.24], hair: [0.32, 0.22, 0.14], skin: [0.92, 0.74, 0.58],
        intro: "Hey, rookie! Our eyes met—that means it's time for a creature battle!",
        defeat: "Whoa, you're a natural! Don't forget to stock up on Capture Orbs inside Mitisvale Mart.",
        reward: 220,
        team: [['nimbun', 4], ['breezlet', 4]],
      },
      {
        id: 'trainer_bram', name: 'Bram', title: 'Hiker', role: 'trainer',
        x: -3.4, z: -31.5, facing: Math.PI / 2, biome: 'meadow',
        shirt: [0.76, 0.46, 0.22], pants: [0.34, 0.32, 0.28], hair: [0.28, 0.20, 0.14], skin: [0.86, 0.66, 0.50],
        intro: 'My rocky partners love this trail! Think your team can crack their defense?',
        defeat: 'Hah! Solid strategy! Whisperwood Grove to the east has rare creatures if you want to train.',
        reward: 320,
        team: [['pebblin', 5], ['ferrumite', 6]],
      },

      // Whisperwood Grove Trainers
      {
        id: 'trainer_talia', name: 'Talia', title: 'Forest Ranger', role: 'trainer',
        x: 31.5, z: -22.2, facing: -0.4, biome: 'forest',
        shirt: [0.18, 0.54, 0.44], pants: [0.22, 0.26, 0.30], hair: [0.68, 0.26, 0.22], skin: [0.94, 0.78, 0.66],
        intro: 'Whisperwood Grove tests every trainer. Show me the bond you share with your team!',
        defeat: 'Impressive! Step onto the glowing spring crystal nearby whenever your party needs healing.',
        reward: 440,
        team: [['aquafin', 7], ['gloomoth', 8]],
      },
      {
        id: 'rival_kael', name: 'Kael', title: 'Rival', role: 'rival',
        x: 52.0, z: -25.0, facing: -Math.PI / 2, biome: 'forest',
        shirt: [0.68, 0.20, 0.28], pants: [0.18, 0.20, 0.28], hair: [0.14, 0.16, 0.24], skin: [0.92, 0.76, 0.62],
        intro: "Rematch time! Since our lab battle I've trained nonstop—let's see if you're ready for Leader Aurelia!",
        defeat: "Tch... alright, you got strong fast! Take these 2 Super Orbs—go take on the Bronze Sanctum Gym in Silvanburg!",
        reward: 650,
        gift: { item: 'superOrb', qty: 2 },
      },

      // Silvanburg Greeter
      {
        id: 'silvan_herald', name: 'Herald Vance', role: 'talk',
        x: -4.2, z: -56.5, facing: 0.4,
        shirt: [0.84, 0.58, 0.26], pants: [0.24, 0.22, 0.24], hair: [0.42, 0.30, 0.20], skin: [0.92, 0.75, 0.62],
        lines: [
          'Welcome to Silvanburg! Ahead stands the Bronze Sanctum Gym.',
          'Inside, you must activate both Bronze Conduit floor tiles to lower the barrier blocking Gym Leader Aurelia!',
        ],
      },
    ];

    // ========================
    // 7. COLLECTIBLE ITEM CRATES
    // ========================
    this.crates = [
      { id: 'crate_1', x: -17.5, z: -12, item: 'captureOrb', qty: 3, label: '3× Capture Orbs' },
      { id: 'crate_2', x: 16.5,  z: -33, item: 'potion',     qty: 2, label: '2× Potions' },
      { id: 'crate_3', x: 54.5,  z: -12, item: 'superOrb',   qty: 2, label: '2× Super Orbs' },
      { id: 'crate_4', x: 55.5,  z: -37, item: 'superPotion',qty: 2, label: '2× Super Potions' },
      { id: 'crate_5', x: -18.0, z: -60, item: 'revive',     qty: 2, label: '2× Revive Crystals' },
    ];
  }

  collides(x, z, r, state = null) {
    // Outer world bounds
    if (x < -21.5 || x > 59.5 || z > 22.0 || z < -84.5) return true;
    for (const c of this.colliders) {
      if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) return true;
    }
    for (const n of this.npcs) {
      if (n.role === 'rival_greet' && state && (state.starterId || state.metRivalInTown)) continue;
      if (Math.hypot(x - n.x, z - n.z) < r + 0.55) return true;
    }
    return false;
  }

  resolveMovement(x, z, dx, dz, radius = 0.55, state = null) {
    let nx = x + dx;
    let nz = z;
    if (this.collides(nx, nz, radius, state)) nx = x;
    nz = z + dz;
    if (this.collides(nx, nz, radius, state)) nz = z;
    return { x: nx, z: nz };
  }

  getGrassAt(x, z) {
    for (const g of this.grassPatches) {
      if (x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1) return g;
    }
    return null;
  }

  spawnHealParticles(x, z) {
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 0.3 + Math.random() * 1.1;
      this.particles.push({
        x: x + Math.cos(a) * rad,
        y: 0.2 + Math.random() * 0.4,
        z: z + Math.sin(a) * rad,
        vy: 1.6 + Math.random() * 1.8,
        life: 0.9 + Math.random() * 0.4,
        color: i % 2 === 0 ? [0.42, 1.0, 0.72] : [1.0, 0.95, 0.55],
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  render(renderer, player, state, time, camPos) {
    // 1. Static architecture & terrain (culled gently by distance for 60fps smoothness)
    const cx = camPos[0], cz = camPos[2];
    for (const b of this.boxes) {
      // Keep large ground slabs always visible; cull small distant props > 92 units
      if (b.sx < 25 && b.sz < 25) {
        const dx = b.x - cx, dz = b.z - cz;
        if (dx * dx + dz * dz > 92 * 92) continue;
      }
      renderer.drawBox(b.x, b.y, b.z, b.sx, b.sy, b.sz, b.color, b.pat, b.ry || 0);
    }

    // 2. Swaying 3D Tall Grass blades
    for (const patch of this.grassPatches) {
      const mx = (patch.x0 + patch.x1) * 0.5, mz = (patch.z0 + patch.z1) * 0.5;
      if ((mx - cx) ** 2 + (mz - cz) ** 2 > 75 * 75) continue;
      for (const bl of patch.blades) {
        const sway = Math.sin(time * 2.6 + bl.phase) * 0.14;
        const col = bl.dark ? [0.16, 0.50, 0.24] : [0.22, 0.66, 0.24];
        renderer.drawBox(bl.x, bl.h * 0.48, bl.z, 0.36, bl.h, 0.36, col, 1, bl.phase, sway, sway * 0.5);
      }
    }

    // 3. Collectible Item Crates (bobbing golden cubes)
    for (const cr of this.crates) {
      if (state.openedCrates[cr.id]) continue;
      const bob = Math.sin(time * 3.2 + cr.x) * 0.14;
      renderer.drawBox(cr.x, 0.55 + bob, cr.z, 0.72, 0.72, 0.72, [0.92, 0.66, 0.24], 1, time * 1.4);
      renderer.drawBox(cr.x, 0.55 + bob, cr.z, 0.80, 0.20, 0.80, [1.0, 0.90, 0.45], 7, time * 1.4);
    }

    // 4. NPCs & Trainers (articulated blocky Roblox-inspired characters!)
    const alertSpr = getAlertSprite();
    for (const n of this.npcs) {
      if (n.role === 'rival_greet' && (state.starterId || state.metRivalInTown)) continue;
      if ((n.x - cx) ** 2 + (n.z - cz) ** 2 > 85 * 85) continue;
      this.drawCharacter(renderer, n.x, n.z, n.facing, 0, n.shirt, n.pants, n.hair, n.skin, false);

      // Undefeated trainer/rival or story greeter floating indicator
      const isUndefeatedBattle = (n.role === 'trainer' || n.role === 'rival')
        && !state.defeatedTrainers[n.id];
      const storyPing = (n.role === 'rival_greet' && !state.metRivalInTown)
        || (n.role === 'guide_tutorial' && state.starterId && !state.didCaptureTutorial);
      if (isUndefeatedBattle || storyPing) {
        const bob = Math.sin(time * 5 + n.x) * 0.16;
        renderer.drawBillboard('__alert', alertSpr, n.x, 2.75 + bob, n.z, 0.72, 0.72);
      }
    }

    // 5. Player Character (with red/bronze explorer cap & backpack!)
    this.drawCharacter(
      renderer,
      player.x,
      player.z,
      player.facing,
      player.walkPhase,
      [0.20, 0.46, 0.88], // hero jacket
      [0.22, 0.24, 0.34], // pants
      [0.86, 0.26, 0.24], // explorer cap
      [0.95, 0.79, 0.65], // skin
      true
    );

    // 6. Floating World Particles
    for (const p of this.particles) {
      renderer.drawBox(p.x, p.y, p.z, 0.22, 0.22, 0.22, p.color, 7, time * 3);
    }
  }

  drawCharacter(renderer, x, z, ry, walkPhase, shirt, pants, hairOrCap, skin, isHero) {
    const swing = Math.sin(walkPhase) * 0.55;
    const bounce = Math.abs(Math.sin(walkPhase)) * 0.08;
    const cos = Math.cos(ry), sin = Math.sin(ry);
    const localToWorld = (lx, ly, lz) => [
      x + lx * cos + lz * sin,
      ly + bounce,
      z - lx * sin + lz * cos,
    ];

    // Soft drop shadow
    renderer.drawBox(x, 0.05, z, 0.95, 0.04, 0.95, [0.05, 0.08, 0.12, 0.35], 0);

    // Legs
    const [llx, lly, llz] = localToWorld(-0.18, 0.36, 0);
    const [rlx, rly, rlz] = localToWorld(0.18, 0.36, 0);
    renderer.drawBox(llx, lly, llz, 0.30, 0.72, 0.32, pants, 1, ry, swing);
    renderer.drawBox(rlx, rly, rlz, 0.30, 0.72, 0.32, pants, 1, ry, -swing);

    // Torso
    const [tx, ty, tz] = localToWorld(0, 1.08, 0);
    renderer.drawBox(tx, ty, tz, 0.72, 0.76, 0.40, shirt, 1, ry);

    // Arms
    const [lax, lay, laz] = localToWorld(-0.52, 1.08, 0);
    const [rax, ray, raz] = localToWorld(0.52, 1.08, 0);
    renderer.drawBox(lax, lay, laz, 0.26, 0.70, 0.28, shirt, 1, ry, -swing * 0.9);
    renderer.drawBox(rax, ray, raz, 0.26, 0.70, 0.28, shirt, 1, ry, swing * 0.9);

    // Head
    const [hx, hy, hz] = localToWorld(0, 1.76, 0);
    renderer.drawBox(hx, hy, hz, 0.56, 0.56, 0.56, skin, 0, ry);

    // Hair or Cap
    const [cx, cy, cz] = localToWorld(0, 2.02, 0);
    renderer.drawBox(cx, cy, cz, 0.62, 0.24, 0.62, hairOrCap, 1, ry);

    if (isHero) {
      // Cap visor facing +Z local
      const [vx, vy, vz] = localToWorld(0, 1.94, 0.34);
      renderer.drawBox(vx, vy, vz, 0.56, 0.10, 0.26, [0.94, 0.76, 0.34], 1, ry);
      // Explorer Backpack on -Z local
      const [bx, by, bz] = localToWorld(0, 1.10, -0.32);
      renderer.drawBox(bx, by, bz, 0.56, 0.60, 0.26, [0.76, 0.48, 0.22], 1, ry);
    }
  }

  drawMinimap(canvas, player, state) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Map world [-24..64] x [-88..26] onto 144x144
    const sx = (wx) => ((wx + 26) / 92) * w;
    const sz = (wz) => ((wz + 90) / 118) * h;

    // Zone fills
    ctx.fillStyle = '#24472c';
    ctx.fillRect(sx(-24), sz(-44), sx(24) - sx(-24), sz(24) - sz(-44));
    ctx.fillStyle = '#18362a';
    ctx.fillRect(sx(22), sz(-44), sx(62) - sx(22), sz(-4) - sz(-44));
    ctx.fillStyle = '#473c30';
    ctx.fillRect(sx(-24), sz(-88), sx(24) - sx(-24), sz(-44) - sz(-88));

    // Tall grass patches
    ctx.fillStyle = '#38a852';
    for (const g of this.grassPatches) {
      ctx.fillRect(sx(g.x0), sz(g.z0), sx(g.x1) - sx(g.x0), sz(g.z1) - sz(g.z0));
    }

    // Paths
    ctx.fillStyle = '#c4a97d';
    ctx.fillRect(sx(-2.5), sz(-75), sx(2.5) - sx(-2.5), sz(18) - sz(-75));
    ctx.fillRect(sx(0), sz(-27), sx(52) - sx(0), sz(-23) - sz(-27));

    // Healing pads
    ctx.fillStyle = '#48f0a4';
    for (const hp of this.healPads) {
      ctx.beginPath();
      ctx.arc(sx(hp.x), sz(hp.z), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Undefeated trainers
    ctx.fillStyle = '#ff5a5a';
    for (const n of this.npcs) {
      if ((n.role === 'trainer' || n.role === 'rival' || n.role === 'gym_leader') && !state.defeatedTrainers[n.id]) {
        ctx.beginPath();
        ctx.arc(sx(n.x), sz(n.z), n.role === 'gym_leader' ? 4.5 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player dot
    const px = sx(player.x), pz = sz(player.z);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, pz, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b9eff';
    ctx.beginPath();
    ctx.arc(px, pz, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }
}
