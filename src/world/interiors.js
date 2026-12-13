// 6 Walkable 3D Interiors for Bronze Chronicles (Brick Bronze Episode-1 Format)
// player_bedroom, player_home_1f, prof_lab, aether_center, item_mart, bronze_gym_hall
import { getAlertSprite, getOrbSprite } from '../data/sprites.js';

function makeRoomBase(w, d, wallH, floorCol, wallCol, trimCol, floorPat = 4) {
  const boxes = [];
  const colliders = [];
  // Floor
  boxes.push({ x: 0, y: -0.3, z: 0, sx: w, sy: 0.6, sz: d, color: floorCol, pat: floorPat });
  // Back wall (-Z)
  boxes.push({ x: 0, y: wallH / 2, z: -d / 2 - 0.3, sx: w + 1.2, sy: wallH, sz: 0.6, color: wallCol, pat: 1 });
  boxes.push({ x: 0, y: wallH + 0.15, z: -d / 2 - 0.3, sx: w + 1.4, sy: 0.3, sz: 0.8, color: trimCol, pat: 1 });
  // Left wall (-X)
  boxes.push({ x: -w / 2 - 0.3, y: wallH / 2, z: 0, sx: 0.6, sy: wallH, sz: d + 0.6, color: wallCol, pat: 1 });
  // Right wall (+X)
  boxes.push({ x: w / 2 + 0.3, y: wallH / 2, z: 0, sx: 0.6, sy: wallH, sz: d + 0.6, color: wallCol, pat: 1 });
  // Low front rim (+Z) so camera sees cleanly inside
  boxes.push({ x: 0, y: 0.25, z: d / 2 + 0.25, sx: w + 1.2, sy: 0.5, sz: 0.5, color: trimCol, pat: 1 });

  return { boxes, colliders, bounds: { x0: -w / 2 + 0.7, x1: w / 2 - 0.7, z0: -d / 2 + 0.7, z1: d / 2 - 0.7 } };
}

function addProp(room, x, y, z, sx, sy, sz, color, pat = 1, solid = true, ry = 0) {
  room.boxes.push({ x, y, z, sx, sy, sz, color, pat, ry });
  if (solid) {
    room.colliders.push({ x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2 });
  }
}

export function buildInteriors() {
  const rooms = {};

  // =========================================================
  // 1. PLAYER BEDROOM (2F) — Starting room!
  // =========================================================
  {
    const r = makeRoomBase(11, 9, 4.2, [0.76, 0.58, 0.40], [0.92, 0.88, 0.78], [0.56, 0.38, 0.22], 4);
    r.id = 'player_bedroom';
    r.name = "Your Bedroom (2F)";
    r.sub = 'Mitisvale Home';
    r.bgm = 'interior';
    r.biome = 'meadow';
    r.sky = {
      top: [0.10, 0.14, 0.24], mid: [0.14, 0.19, 0.30], bot: [0.18, 0.22, 0.32],
      fog: [0.14, 0.18, 0.28], fogStart: 28, fogEnd: 65, sun: [0.4, 0.9, 0.5],
    };
    // Rug
    addProp(r, 0, 0.03, 0.5, 4.6, 0.06, 3.6, [0.28, 0.52, 0.82], 1, false);
    // Cozy Bed (NW corner)
    addProp(r, -3.5, 0.4, -2.5, 2.4, 0.8, 3.4, [0.55, 0.34, 0.18], 4, true);
    addProp(r, -3.5, 0.9, -2.2, 2.2, 0.3, 2.8, [0.88, 0.32, 0.32], 1, false);
    addProp(r, -3.5, 1.0, -3.5, 1.8, 0.35, 0.7, [0.96, 0.96, 0.98], 1, false);
    // Study Desk + Glowing PC Monitor
    addProp(r, 0.8, 0.6, -3.4, 3.0, 1.2, 1.3, [0.60, 0.40, 0.24], 4, true);
    addProp(r, 0.8, 1.65, -3.6, 1.3, 0.9, 0.2, [0.18, 0.22, 0.30], 1, false);
    addProp(r, 0.8, 1.65, -3.48, 1.1, 0.72, 0.06, [0.38, 0.82, 1.0], 7, false);
    // Bookshelf
    addProp(r, -0.8, 1.3, -4.1, 1.6, 2.6, 0.7, [0.48, 0.30, 0.16], 4, true);
    // Wall Window
    addProp(r, -3.4, 2.4, -4.45, 2.2, 1.5, 0.12, [0.68, 0.90, 1.0], 7, false);
    // Stairs Down Mat (East side)
    addProp(r, 4.0, 0.06, -2.5, 2.0, 0.12, 2.2, [0.94, 0.74, 0.34], 7, false);
    r.portals = [
      { x: 4.0, z: -2.5, r: 1.25, to: 'player_home_1f', spawnX: 4.0, spawnZ: -1.8, label: 'Go Downstairs' },
    ];
    r.npcs = [];
    r.interactables = [
      { id: 'bedroom_pc', x: 0.8, z: -2.6, r: 1.8, label: 'Check Adventure Notes', speaker: 'Bronze Frontier Journal', text: "Note from Mom: 'Head downstairs when you're awake! Prof. Copper asked to see you at the Research Lab today!'" },
    ];
    rooms[r.id] = r;
  }

  // =========================================================
  // 2. PLAYER HOME (1F) — Mom & Sprint Boots
  // =========================================================
  {
    const r = makeRoomBase(12, 10, 4.2, [0.80, 0.66, 0.48], [0.95, 0.90, 0.82], [0.64, 0.42, 0.24], 4);
    r.id = 'player_home_1f';
    r.name = "Mitisvale Home (1F)";
    r.sub = 'Living Room';
    r.bgm = 'interior';
    r.biome = 'meadow';
    r.sky = rooms.player_bedroom.sky;

    // Dining Table & Chairs
    addProp(r, -1.8, 0.55, 0.0, 3.0, 1.1, 1.8, [0.58, 0.38, 0.22], 4, true);
    addProp(r, -1.8, 1.2, 0.0, 0.7, 0.3, 0.7, [0.95, 0.84, 0.45], 7, false); // lamp centerpiece
    // Kitchen Counter (NW)
    addProp(r, -4.4, 0.6, -3.5, 2.8, 1.2, 1.6, [0.88, 0.88, 0.92], 1, true);
    // Sofa (SW)
    addProp(r, -4.4, 0.5, 2.2, 1.6, 1.0, 3.2, [0.76, 0.30, 0.28], 1, true);
    // TV on back wall
    addProp(r, 0.6, 1.4, -4.5, 2.4, 1.4, 0.25, [0.16, 0.20, 0.28], 1, false);
    addProp(r, 0.6, 1.4, -4.35, 2.1, 1.15, 0.06, [0.46, 0.86, 0.96], 7, false);

    // Stairs Up (NE)
    addProp(r, 4.2, 0.06, -3.4, 2.0, 0.12, 2.0, [0.94, 0.74, 0.34], 7, false);
    // Exit Front Door Mat (South Center)
    addProp(r, 0, 0.06, 4.2, 2.6, 0.12, 1.2, [0.42, 0.92, 0.64], 7, false);

    r.portals = [
      { x: 4.2, z: -3.4, r: 1.2, to: 'player_bedroom', spawnX: 3.4, spawnZ: -0.6, label: 'Go Upstairs' },
      { x: 0, z: 4.2, r: 1.35, to: 'overworld', spawnX: -12.5, spawnZ: 19.8, label: 'Step Outside to Mitisvale' },
    ];
    r.npcs = [
      {
        id: 'mom_inside', name: 'Mom', role: 'mom_story',
        x: 0.4, z: 0.2, facing: 0.2,
        shirt: [0.92, 0.54, 0.42], pants: [0.36, 0.44, 0.58], hair: [0.46, 0.26, 0.16], skin: [0.94, 0.77, 0.64],
      },
    ];
    r.interactables = [];
    rooms[r.id] = r;
  }

  // =========================================================
  // 3. PROF. COPPER'S RESEARCH LAB — 3D Starter Table & First Rival Battle!
  // =========================================================
  {
    const r = makeRoomBase(15, 13, 4.8, [0.84, 0.88, 0.92], [0.88, 0.93, 0.96], [0.20, 0.58, 0.68], 1);
    r.id = 'prof_lab';
    r.name = "Prof. Copper's Research Lab";
    r.sub = 'Starter Selection Chamber';
    r.bgm = 'interior';
    r.biome = 'meadow';
    r.sky = {
      top: [0.08, 0.18, 0.26], mid: [0.12, 0.26, 0.34], bot: [0.16, 0.30, 0.38],
      fog: [0.12, 0.24, 0.32], fogStart: 30, fogEnd: 70, sun: [0.3, 0.95, 0.4],
    };

    // Glowing Lab Floor Runner
    addProp(r, 0, 0.03, 0.5, 3.2, 0.06, 10.5, [0.24, 0.68, 0.78], 1, false);
    // Lab Computer Banks (West & East)
    addProp(r, -5.8, 1.1, -3.8, 2.2, 2.2, 2.2, [0.30, 0.38, 0.48], 1, true);
    addProp(r, -5.8, 1.6, -2.65, 1.6, 1.0, 0.1, [0.40, 0.95, 0.92], 7, false);
    addProp(r, 5.8, 1.1, -3.8, 2.2, 2.2, 2.2, [0.30, 0.38, 0.48], 1, true);
    addProp(r, 5.8, 1.6, -2.65, 1.6, 1.0, 0.1, [0.95, 0.76, 0.38], 7, false);
    // Lab Bookshelves
    addProp(r, -6.2, 1.3, 1.5, 1.2, 2.6, 3.8, [0.46, 0.34, 0.24], 4, true);
    addProp(r, 6.2, 1.3, 1.5, 1.2, 2.6, 3.8, [0.46, 0.34, 0.24], 4, true);

    // ICONIC 3D STARTER PEDESTAL TABLE (Center-North)
    addProp(r, 0, 0.55, -2.6, 5.4, 1.1, 1.9, [0.22, 0.32, 0.44], 1, true);
    addProp(r, 0, 1.15, -2.6, 5.0, 0.12, 1.5, [0.48, 0.90, 0.96], 7, false);

    // Exit Mat (South)
    addProp(r, 0, 0.06, 5.6, 2.8, 0.12, 1.2, [0.42, 0.92, 0.64], 7, false);

    r.portals = [
      { x: 0, z: 5.6, r: 1.4, to: 'overworld', spawnX: -12.5, spawnZ: 8.6, label: 'Exit Research Lab' },
    ];
    r.npcs = [
      {
        id: 'prof_copper_lab', name: 'Prof. Copper', role: 'starter',
        x: 0, z: -4.4, facing: 0,
        shirt: [0.94, 0.94, 0.97], pants: [0.30, 0.34, 0.44], hair: [0.68, 0.42, 0.22], skin: [0.95, 0.78, 0.64],
      },
      {
        id: 'rival_kael_lab', name: 'Kael', title: 'Rival', role: 'rival_lab',
        x: 3.4, z: 1.2, facing: -0.7, biome: 'meadow',
        shirt: [0.68, 0.20, 0.28], pants: [0.18, 0.20, 0.28], hair: [0.14, 0.16, 0.24], skin: [0.92, 0.76, 0.62],
      },
    ];
    r.starterTable = { x: 0, z: -2.6 };
    r.interactables = [
      { id: 'starter_table', x: 0, z: -1.4, r: 2.6, role: 'starter_table', label: 'Inspect Starter Capsules' },
    ];
    rooms[r.id] = r;
  }

  // =========================================================
  // 4. AETHER CENTER (HEALING STATION) — Shared layout for Mitisvale & Silvanburg!
  // =========================================================
  const buildCenter = (id, name, exitX, exitZ) => {
    const r = makeRoomBase(14, 11, 4.4, [0.94, 0.92, 0.94], [0.96, 0.95, 0.96], [0.84, 0.26, 0.32], 1);
    r.id = id;
    r.name = name;
    r.sub = 'Healing & Storage Station';
    r.bgm = 'interior';
    r.biome = 'meadow';
    r.sky = rooms.prof_lab.sky;

    // Emblem rug
    addProp(r, 0, 0.03, 0.8, 4.2, 0.06, 4.2, [0.88, 0.34, 0.38], 1, false);
    addProp(r, 0, 0.05, 0.8, 2.2, 0.06, 2.2, [0.96, 0.96, 0.98], 1, false);
    // Reception Counter
    addProp(r, 0, 0.65, -2.4, 7.6, 1.3, 1.4, [0.86, 0.28, 0.34], 1, true);
    addProp(r, 0, 1.35, -2.4, 7.8, 0.14, 1.5, [0.98, 0.98, 0.98], 1, false);
    // Animated 3D Healing Machine behind counter
    addProp(r, -2.2, 1.2, -4.3, 2.0, 2.4, 1.2, [0.82, 0.86, 0.92], 1, true);
    r.healMachinePos = { x: -2.2, y: 1.75, z: -3.62 };
    // Storage PC Terminal (East corner)
    addProp(r, 5.2, 1.2, -3.8, 1.6, 2.4, 1.2, [0.24, 0.44, 0.78], 1, true);
    addProp(r, 5.2, 1.7, -3.14, 1.1, 0.9, 0.08, [0.46, 0.90, 1.0], 7, false);
    // Cozy Waiting Bench
    addProp(r, -5.2, 0.45, 1.6, 1.4, 0.9, 3.4, [0.34, 0.68, 0.86], 1, true);
    // Exit Mat
    addProp(r, 0, 0.06, 4.7, 2.8, 0.12, 1.2, [0.42, 0.92, 0.64], 7, false);

    r.portals = [
      { x: 0, z: 4.7, r: 1.4, to: 'overworld', spawnX: exitX, spawnZ: exitZ, label: 'Exit Aether Center' },
    ];
    r.npcs = [
      {
        id: `${id}_nurse`, name: id.includes('silvan') ? 'Nurse Lyra' : 'Nurse Aria', role: 'heal',
        x: 0, z: -3.6, facing: 0,
        shirt: [0.98, 0.92, 0.94], pants: [0.88, 0.32, 0.42], hair: [0.95, 0.56, 0.68], skin: [0.96, 0.80, 0.68],
      },
    ];
    r.interactables = [
      { id: `${id}_counter`, x: 0, z: -1.1, r: 2.2, role: 'heal_counter', label: 'Heal Party at Counter' },
      { id: `${id}_pc`, x: 5.0, z: -2.4, r: 2.0, role: 'open_party', label: 'Open Storage Box PC' },
    ];
    rooms[r.id] = r;
  };
  buildCenter('aether_center_mitis', 'Mitisvale Aether Center', 12.5, 8.6);
  buildCenter('aether_center_silvan', 'Silvanburg Aether Center', -15.5, -46.6);

  // =========================================================
  // 5. ITEM MART — Mitisvale & Silvanburg
  // =========================================================
  const buildMart = (id, name, exitX, exitZ, accent) => {
    const r = makeRoomBase(12, 10, 4.2, [0.90, 0.92, 0.96], [0.92, 0.94, 0.98], accent, 1);
    r.id = id;
    r.name = name;
    r.sub = 'Orbs, Potions & Supplies';
    r.bgm = 'interior';
    r.biome = 'meadow';
    r.sky = rooms.prof_lab.sky;

    // Shop Counter (West)
    addProp(r, -3.2, 0.65, -0.5, 1.4, 1.3, 5.0, accent, 1, true);
    // Stocked Display Shelves (East & North)
    addProp(r, 3.6, 1.1, -2.5, 3.0, 2.2, 1.2, [0.34, 0.42, 0.54], 1, true);
    addProp(r, 3.6, 1.1, 1.0, 3.0, 2.2, 1.2, [0.34, 0.42, 0.54], 1, true);
    addProp(r, 3.6, 1.6, -1.85, 2.4, 0.35, 0.2, [0.95, 0.42, 0.42], 7, false);
    addProp(r, 3.6, 1.6, 1.65, 2.4, 0.35, 0.2, [0.42, 0.90, 0.64], 7, false);
    // Exit Mat
    addProp(r, 0, 0.06, 4.2, 2.6, 0.12, 1.2, [0.42, 0.92, 0.64], 7, false);

    r.portals = [
      { x: 0, z: 4.2, r: 1.35, to: 'overworld', spawnX: exitX, spawnZ: exitZ, label: `Exit ${name}` },
    ];
    r.npcs = [
      {
        id: `${id}_clerk`, name: id.includes('silvan') ? 'Forgemaster Orin' : 'Clerk Milo', role: 'shop',
        x: -4.4, z: -0.5, facing: Math.PI / 2,
        shirt: accent, pants: [0.20, 0.24, 0.34], hair: [0.22, 0.18, 0.16], skin: [0.90, 0.72, 0.56],
      },
    ];
    r.interactables = [
      { id: `${id}_buy`, x: -1.8, z: -0.5, r: 2.2, role: 'shop_counter', shopName: name, label: `Shop at ${name}` },
    ];
    rooms[r.id] = r;
  };
  buildMart('mart_mitis', 'Mitisvale Item Mart', 12.5, 20.0, [0.22, 0.52, 0.88]);
  buildMart('mart_silvan', 'Silvanburg Bronze Outfitter', 15.5, -46.6, [0.78, 0.48, 0.22]);

  // =========================================================
  // 6. BRONZE SANCTUM GYM HALL — Interactive 3D Conduit Puzzle + Leader Aurelia!
  // =========================================================
  {
    const r = makeRoomBase(18, 24, 5.8, [0.36, 0.26, 0.20], [0.46, 0.32, 0.22], [0.92, 0.68, 0.32], 3);
    r.id = 'bronze_gym_hall';
    r.name = 'Bronze Sanctum Gym';
    r.sub = 'Activate Both Bronze Conduits to Unlock Leader Aurelia';
    r.bgm = 'gym';
    r.biome = 'gym';
    r.sky = {
      top: [0.22, 0.12, 0.08], mid: [0.42, 0.24, 0.14], bot: [0.64, 0.38, 0.20],
      fog: [0.36, 0.22, 0.14], fogStart: 28, fogEnd: 68, sun: [0.4, 0.9, 0.4],
    };

    // Central Bronze Carpet
    addProp(r, 0, 0.04, 0, 4.4, 0.08, 22, [0.68, 0.44, 0.22], 1, false);
    // Decorative Pillars + Lit Braziers
    for (const [px, pz] of [[-7.2, 6], [7.2, 6], [-7.2, -1], [7.2, -1], [-7.2, -8], [7.2, -8]]) {
      addProp(r, px, 2.6, pz, 1.4, 5.2, 1.4, [0.62, 0.38, 0.20], 3, true);
      addProp(r, px, 5.4, pz, 0.75, 0.75, 0.75, [1.0, 0.56, 0.16], 7, false);
    }
    // Raised Leader Altar (North)
    addProp(r, 0, 0.22, -9.2, 10.5, 0.44, 4.6, [0.58, 0.38, 0.20], 1, false);
    addProp(r, 0, 3.4, -11.6, 3.2, 3.2, 0.35, [0.96, 0.74, 0.34], 7, false);

    // Exit Mat (South)
    addProp(r, 0, 0.06, 10.8, 3.2, 0.12, 1.4, [0.42, 0.92, 0.64], 7, false);

    r.portals = [
      { x: 0, z: 10.8, r: 1.5, to: 'overworld', spawnX: 0, spawnZ: -61.5, label: 'Exit Bronze Sanctum' },
    ];
    // Interactive Gym Conduit Switches & Laser Gate!
    r.gymPuzzle = {
      switches: [
        { id: 'gym_sw_west', x: -5.4, z: 2.5, label: 'West Conduit' },
        { id: 'gym_sw_east', x: 5.4, z: -4.2, label: 'East Conduit' },
      ],
      gateZ: -6.2,
    };
    r.npcs = [
      {
        id: 'gym_rowan', name: 'Rowan', title: 'Sanctum Guard', role: 'trainer',
        x: -3.2, z: 2.5, facing: Math.PI / 2, biome: 'gym', isGym: true,
        shirt: [0.74, 0.48, 0.24], pants: [0.26, 0.20, 0.16], hair: [0.24, 0.18, 0.14], skin: [0.92, 0.76, 0.62],
        intro: 'Step on the West and East Bronze Conduits to drop the sanctum barrier—if you can get past me first!',
        defeat: 'Well fought! Go ahead and step on the glowing West Conduit tile.',
        reward: 480,
        team: [['ferrumite', 9], ['pebblin', 9]],
      },
      {
        id: 'gym_mira', name: 'Mira', title: 'Sanctum Adept', role: 'trainer',
        x: 3.2, z: -4.2, facing: -Math.PI / 2, biome: 'gym', isGym: true,
        shirt: [0.80, 0.54, 0.26], pants: [0.24, 0.20, 0.18], hair: [0.86, 0.66, 0.32], skin: [0.94, 0.78, 0.66],
        intro: "My Cobalisk guards the East Conduit! Let's see your bronze mettle!",
        defeat: 'Sparkling strategy! Flip the East Conduit to lower Leader Aurelia’s gate.',
        reward: 540,
        team: [['sparkit', 10], ['cobalisk', 10]],
      },
      {
        id: 'gym_aurelia', name: 'Aurelia', title: 'Gym Leader', role: 'gym_leader',
        x: 0, z: -9.4, facing: 0, biome: 'gym', isGym: true,
        shirt: [0.90, 0.62, 0.24], pants: [0.28, 0.18, 0.14], hair: [0.96, 0.78, 0.38], skin: [0.94, 0.78, 0.64],
        intro: 'You solved the Bronze Conduit trial and reached my altar! Face the full might of my Bronze Champions!',
        defeat: 'Magnificent! Your courage outshines hammered bronze. I proudly award you the Bronze Emblem Badge!',
        reward: 1500,
        team: [['ferrumite', 11], ['cobalisk', 12], ['bronzodon', 14]],
      },
    ];
    r.interactables = [];
    rooms[r.id] = r;
  }

  return rooms;
}

export function renderInterior(renderer, world, room, player, state, time, healGlow = 0) {
  for (const b of room.boxes) {
    renderer.drawBox(b.x, b.y, b.z, b.sx, b.sy, b.sz, b.color, b.pat, b.ry || 0);
  }

  // 3D Starter Capsules sitting on Prof. Copper's table!
  if (room.starterTable) {
    const colors = [
      { id: 'embercub', dx: -1.5, col: '#e85d35' },
      { id: 'dewdrop',  dx: 0.0,  col: '#3b95e8' },
      { id: 'leafkit',  dx: 1.5,  col: '#42b85c' },
    ];
    for (const c of colors) {
      if (state.starterId === c.id) continue; // Taken by player!
      const bob = Math.sin(time * 3.5 + c.dx) * 0.08;
      const spr = getOrbSprite(c.col);
      renderer.drawBillboard(`lab_orb_${c.id}`, spr, room.starterTable.x + c.dx, 1.35 + bob, room.starterTable.z, 0.72, 0.72);
    }
  }

  // Animated Healing Machine Orbs in Aether Center
  if (room.healMachinePos) {
    const p = room.healMachinePos;
    const pulse = healGlow > 0 ? 0.5 + Math.sin(time * 18) * 0.5 : 0.2 + Math.sin(time * 2.5) * 0.12;
    const col = healGlow > 0 ? [0.45, 1.0, 0.75] : [0.35 + pulse * 0.3, 0.85, 0.95];
    renderer.drawBox(p.x, p.y, p.z, 1.3, 0.65, 0.15, col, 7);
  }

  // Gym Conduit Puzzle Switches & Laser Barrier Gate
  if (room.gymPuzzle) {
    const pz = room.gymPuzzle;
    let allOn = true;
    for (const sw of pz.switches) {
      const on = Boolean(state.gymSwitches[sw.id]);
      if (!on) allOn = false;
      const col = on ? [0.40, 1.0, 0.68] : [0.95, 0.52, 0.20];
      renderer.drawBox(sw.x, 0.09, sw.z, 1.9, 0.14, 1.9, col, 7);
      // Glowing conduit line leading to the center gate
      const midX = sw.x * 0.5;
      renderer.drawBox(midX, 0.06, sw.z, Math.abs(sw.x), 0.06, 0.28, col, 7);
    }
    if (!allOn) {
      // Glowing Bronze Energy Barrier blocking the altar
      const flicker = 0.72 + Math.sin(time * 10) * 0.15;
      renderer.drawBox(0, 1.5, pz.gateZ, 16.5, 2.8, 0.35, [1.0, 0.56, 0.20, flicker * 0.75], 7);
      renderer.drawBox(-8.2, 1.6, pz.gateZ, 0.8, 3.2, 0.8, [0.92, 0.68, 0.32], 1);
      renderer.drawBox(8.2, 1.6, pz.gateZ, 0.8, 3.2, 0.8, [0.92, 0.68, 0.32], 1);
    }
  }

  // NPCs inside room
  const alertSpr = getAlertSprite();
  for (const n of room.npcs) {
    // Hide Rival Kael in lab once lab rival battle is done
    if (n.role === 'rival_lab' && state.defeatedTrainers.rival_kael_lab) continue;
    world.drawCharacter(renderer, n.x, n.z, n.facing, 0, n.shirt, n.pants, n.hair, n.skin, false);

    const showAlert = (n.role === 'starter' && !state.starterId)
      || (n.role === 'mom_story' && !state.talkedToMom)
      || ((n.role === 'trainer' || n.role === 'gym_leader') && !state.defeatedTrainers[n.id]);
    if (showAlert) {
      const bob = Math.sin(time * 5 + n.x) * 0.16;
      renderer.drawBillboard('__alert', alertSpr, n.x, 2.75 + bob, n.z, 0.7, 0.7);
    }
  }

  // Player character
  world.drawCharacter(
    renderer,
    player.x,
    player.z,
    player.facing,
    player.walkPhase,
    [0.20, 0.46, 0.88],
    [0.22, 0.24, 0.34],
    [0.86, 0.26, 0.24],
    [0.95, 0.79, 0.65],
    true
  );

  // World heal particles also work inside rooms
  for (const p of world.particles) {
    renderer.drawBox(p.x, p.y, p.z, 0.22, 0.22, 0.22, p.color, 7, time * 3);
  }
}

export function resolveInteriorMovement(room, state, x, z, dx, dz, radius = 0.52) {
  const blocked = (tx, tz) => {
    const b = room.bounds;
    if (tx < b.x0 || tx > b.x1 || tz < b.z0 || tz > b.z1) return true;
    for (const c of room.colliders) {
      if (tx + radius > c.x0 && tx - radius < c.x1 && tz + radius > c.z0 && tz - radius < c.z1) return true;
    }
    // Gym puzzle laser barrier
    if (room.gymPuzzle) {
      const allOn = room.gymPuzzle.switches.every((sw) => state.gymSwitches[sw.id]);
      if (!allOn && Math.abs(tz - room.gymPuzzle.gateZ) < 0.75) return true;
    }
    for (const n of room.npcs) {
      if (n.role === 'rival_lab' && state.defeatedTrainers.rival_kael_lab) continue;
      if (Math.hypot(tx - n.x, tz - n.z) < radius + 0.55) return true;
    }
    return false;
  };
  let nx = x + dx;
  if (blocked(nx, z)) nx = x;
  let nz = z + dz;
  if (blocked(nx, nz)) nz = z;
  return { x: nx, z: nz };
}
