// 18 Original Creatures for Bronze Chronicles + Instance & Leveling Helpers
import { MOVES } from './moves.js';

export const SPECIES = {
  // --- STARTERS & EVOLUTIONS ---
  embercub: {
    id: 'embercub', num: 1, name: 'Embercub', types: ['Fire'],
    base: { hp: 48, atk: 60, def: 46, spa: 62, spd: 48, spe: 60 },
    catchRate: 45, xpYield: 64,
    evo: { level: 10, into: 'pyrolynx' },
    desc: 'A spirited flame cub whose tail sparks brighter whenever it faces a worthy rival.',
    learnset: [
      [1, 'tackle'], [1, 'focusHowl'], [4, 'emberSpark'], [7, 'quickDash'], [9, 'flameFang'],
    ],
  },
  pyrolynx: {
    id: 'pyrolynx', num: 2, name: 'Pyrolynx', types: ['Fire', 'Bronze'],
    base: { hp: 72, atk: 88, def: 68, spa: 84, spd: 66, spe: 86 },
    catchRate: 30, xpYield: 145,
    desc: 'Forged bronze gauntlets armor its forepaws, channeling searing heat into every strike.',
    learnset: [
      [1, 'emberSpark'], [1, 'flameFang'], [10, 'bronzeClaw'], [13, 'blazingBurst'],
    ],
  },

  dewdrop: {
    id: 'dewdrop', num: 3, name: 'Dewdrop', types: ['Water'],
    base: { hp: 54, atk: 48, def: 56, spa: 62, spd: 60, spe: 46 },
    catchRate: 45, xpYield: 64,
    evo: { level: 10, into: 'tidalox' },
    desc: 'A cheerful river otter creature that stores pure spring water in its collar crest.',
    learnset: [
      [1, 'tackle'], [1, 'leerGlare'], [4, 'aquaJet'], [7, 'bubblePulse'], [9, 'bodySlam'],
    ],
  },
  tidalox: {
    id: 'tidalox', num: 4, name: 'Tidalox', types: ['Water', 'Earth'],
    base: { hp: 82, atk: 74, def: 84, spa: 88, spd: 80, spe: 62 },
    catchRate: 30, xpYield: 145,
    desc: 'Commanding river currents and stone beds alike, Tidalox shields allies from fierce storms.',
    learnset: [
      [1, 'aquaJet'], [1, 'bubblePulse'], [10, 'mudQuake'], [13, 'tidalSurge'],
    ],
  },

  leafkit: {
    id: 'leafkit', num: 5, name: 'Leafkit', types: ['Grass'],
    base: { hp: 52, atk: 55, def: 52, spa: 58, spd: 54, spe: 58 },
    catchRate: 45, xpYield: 64,
    evo: { level: 10, into: 'floragale' },
    desc: 'Its leafy ears catch forest breezes to sense hidden trails and approaching creatures.',
    learnset: [
      [1, 'tackle'], [1, 'focusHowl'], [4, 'vineWhip'], [7, 'sporeCloud'], [9, 'razorLeaf'],
    ],
  },
  floragale: {
    id: 'floragale', num: 6, name: 'Floragale', types: ['Grass', 'Wind'],
    base: { hp: 76, atk: 78, def: 70, spa: 86, spd: 76, spe: 88 },
    catchRate: 30, xpYield: 145,
    desc: 'Glides effortlessly over Whisperwood canopies, scattering emerald petals on the wind.',
    learnset: [
      [1, 'vineWhip'], [1, 'razorLeaf'], [10, 'aeroSlash'], [13, 'solarBloom'],
    ],
  },

  // --- WILD & TRAINER CREATURES ---
  breezlet: {
    id: 'breezlet', num: 7, name: 'Breezlet', types: ['Wind'],
    base: { hp: 44, atk: 46, def: 40, spa: 54, spd: 45, spe: 68 },
    catchRate: 210, xpYield: 52,
    evo: { level: 10, into: 'zephyrwyn' },
    desc: 'A nimble sky-blue finch often spotted hopping along Sunbrick Trail.',
    learnset: [
      [1, 'tackle'], [3, 'gustWing'], [6, 'quickDash'], [9, 'aeroSlash'],
    ],
  },
  zephyrwyn: {
    id: 'zephyrwyn', num: 8, name: 'Zephyrwyn', types: ['Wind'],
    base: { hp: 68, atk: 70, def: 60, spa: 84, spd: 68, spe: 96 },
    catchRate: 90, xpYield: 132,
    desc: 'Soars at blistering altitudes and dives with wind blades sharp enough to split timber.',
    learnset: [
      [1, 'gustWing'], [1, 'aeroSlash'], [12, 'galeCyclone'],
    ],
  },

  pebblin: {
    id: 'pebblin', num: 9, name: 'Pebblin', types: ['Earth'],
    base: { hp: 56, atk: 62, def: 74, spa: 32, spd: 44, spe: 32 },
    catchRate: 190, xpYield: 58,
    evo: { level: 11, into: 'cragolem' },
    desc: 'Disguises itself among trailside stones until startled into a rolling tackle.',
    learnset: [
      [1, 'tackle'], [3, 'pebbleToss'], [6, 'ironGuard'], [9, 'mudQuake'],
    ],
  },
  cragolem: {
    id: 'cragolem', num: 10, name: 'Cragolem', types: ['Earth', 'Bronze'],
    base: { hp: 84, atk: 90, def: 102, spa: 48, spd: 64, spe: 42 },
    catchRate: 70, xpYield: 148,
    desc: 'Ancient ore veins fuse across its granite shell, making it nearly impervious to weak strikes.',
    learnset: [
      [1, 'pebbleToss'], [1, 'mudQuake'], [11, 'bronzeClaw'], [14, 'tectonic'],
    ],
  },

  sparkit: {
    id: 'sparkit', num: 11, name: 'Sparkit', types: ['Electric'],
    base: { hp: 44, atk: 54, def: 42, spa: 64, spd: 48, spe: 78 },
    catchRate: 175, xpYield: 60,
    evo: { level: 11, into: 'voltrix' },
    desc: 'Stores static in its tufted cheeks and darts between grass blades like a yellow flash.',
    learnset: [
      [1, 'quickDash'], [3, 'sparkJolt'], [7, 'focusHowl'], [9, 'voltDash'],
    ],
  },
  voltrix: {
    id: 'voltrix', num: 12, name: 'Voltrix', types: ['Electric'],
    base: { hp: 68, atk: 76, def: 62, spa: 94, spd: 72, spe: 104 },
    catchRate: 75, xpYield: 142,
    desc: 'Its lightning mane crackles loud enough to light up Whisperwood during night storms.',
    learnset: [
      [1, 'sparkJolt'], [1, 'voltDash'], [12, 'thunderArc'],
    ],
  },

  nimbun: {
    id: 'nimbun', num: 13, name: 'Nimbun', types: ['Normal'],
    base: { hp: 58, atk: 58, def: 50, spa: 46, spd: 52, spe: 72 },
    catchRate: 215, xpYield: 56,
    desc: 'Beloved by beginner trainers for its energetic leaps and dependable all-around balance.',
    learnset: [
      [1, 'tackle'], [3, 'quickDash'], [6, 'focusHowl'], [9, 'bodySlam'],
    ],
  },

  gloomoth: {
    id: 'gloomoth', num: 14, name: 'Gloomoth', types: ['Shadow', 'Wind'],
    base: { hp: 62, atk: 52, def: 56, spa: 84, spd: 76, spe: 74 },
    catchRate: 115, xpYield: 98,
    desc: 'Drifts quietly through shaded Whisperwood hollows, dusting foes with eerie spores.',
    learnset: [
      [1, 'gustWing'], [4, 'shadeSneak'], [7, 'venomHex'], [10, 'sporeCloud'], [12, 'eclipsePulse'],
    ],
  },

  aquafin: {
    id: 'aquafin', num: 15, name: 'Aquafin', types: ['Water'],
    base: { hp: 66, atk: 68, def: 64, spa: 76, spd: 66, spe: 70 },
    catchRate: 125, xpYield: 92,
    desc: 'A sleek brook drake whose dorsal fins slice cleanly through rapid currents.',
    learnset: [
      [1, 'aquaJet'], [5, 'bubblePulse'], [8, 'bodySlam'], [12, 'tidalSurge'],
    ],
  },

  ferrumite: {
    id: 'ferrumite', num: 16, name: 'Ferrumite', types: ['Bronze'],
    base: { hp: 60, atk: 74, def: 88, spa: 54, spd: 62, spe: 48 },
    catchRate: 110, xpYield: 96,
    desc: 'A stout bronze-plated beetle prized by Silvanburg artisans and gym apprentices.',
    learnset: [
      [1, 'tackle'], [4, 'ironGuard'], [6, 'bronzeClaw'], [10, 'alloyCannon'],
    ],
  },

  cobalisk: {
    id: 'cobalisk', num: 17, name: 'Cobalisk', types: ['Bronze', 'Earth'],
    base: { hp: 74, atk: 84, def: 86, spa: 70, spd: 68, spe: 64 },
    catchRate: 70, xpYield: 128,
    desc: 'Crystalline bronze ridges gleam down its spine; it guards ancient ruins fearlessly.',
    learnset: [
      [1, 'pebbleToss'], [5, 'bronzeClaw'], [8, 'mudQuake'], [11, 'alloyCannon'],
    ],
  },

  bronzodon: {
    id: 'bronzodon', num: 18, name: 'Bronzodon', types: ['Bronze', 'Fire'],
    base: { hp: 92, atk: 96, def: 94, spa: 84, spd: 78, spe: 62 },
    catchRate: 35, xpYield: 185,
    desc: 'The iconic titan of the Bronze Sanctum. Molten vents glow between its hammered bronze plates.',
    learnset: [
      [1, 'bronzeClaw'], [1, 'flameFang'], [10, 'alloyCannon'], [12, 'anvilSmash'], [14, 'blazingBurst'],
    ],
  },
};

export const SPECIES_LIST = Object.values(SPECIES).sort((a, b) => a.num - b.num);
export const STARTER_IDS = ['embercub', 'dewdrop', 'leafkit'];

export function calcStats(speciesId, level) {
  const sp = SPECIES[speciesId];
  const b = sp.base;
  return {
    maxHp: Math.floor(((b.hp * 2 * level) / 100) + level + 11),
    atk:   Math.floor(((b.atk * 2 * level) / 100) + 6),
    def:   Math.floor(((b.def * 2 * level) / 100) + 6),
    spa:   Math.floor(((b.spa * 2 * level) / 100) + 6),
    spd:   Math.floor(((b.spd * 2 * level) / 100) + 6),
    spe:   Math.floor(((b.spe * 2 * level) / 100) + 6),
  };
}

export function xpForLevel(level) {
  return Math.floor(14 * level * level);
}

export function createCreature(speciesId, level = 5) {
  const sp = SPECIES[speciesId];
  const stats = calcStats(speciesId, level);
  const learned = sp.learnset
    .filter(([lv]) => lv <= level)
    .map(([, moveId]) => moveId);
  const uniqueMoves = [...new Set(learned)].slice(-4);
  if (uniqueMoves.length === 0) uniqueMoves.push('tackle');

  return {
    uid: `${speciesId}_${Date.now()}_${Math.floor(Math.random() * 99999)}`,
    speciesId,
    nickname: sp.name,
    level,
    xp: xpForLevel(level),
    nextXp: xpForLevel(level + 1),
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    atk: stats.atk,
    def: stats.def,
    spa: stats.spa,
    spd: stats.spd,
    spe: stats.spe,
    status: null, // 'BRN' | 'PAR' | 'PSN' | 'SLP' | null
    sleepTurns: 0,
    moves: uniqueMoves.map((id) => ({ id, pp: MOVES[id].pp, maxPp: MOVES[id].pp })),
  };
}

export function healCreature(c) {
  c.hp = c.maxHp;
  c.status = null;
  c.sleepTurns = 0;
  for (const m of c.moves) {
    m.pp = m.maxPp;
  }
}

export function grantXp(c, amount) {
  c.xp += amount;
  const events = [];
  while (c.xp >= c.nextXp && c.level < 50) {
    c.level += 1;
    const prevMax = c.maxHp;
    const stats = calcStats(c.speciesId, c.level);
    c.maxHp = stats.maxHp;
    c.hp = Math.min(c.maxHp, c.hp + Math.max(1, c.maxHp - prevMax));
    c.atk = stats.atk;
    c.def = stats.def;
    c.spa = stats.spa;
    c.spd = stats.spd;
    c.spe = stats.spe;
    c.nextXp = xpForLevel(c.level + 1);
    events.push({ type: 'level', level: c.level });

    // Learn any new moves at this level
    const sp = SPECIES[c.speciesId];
    for (const [lv, moveId] of sp.learnset) {
      if (lv === c.level && !c.moves.some((m) => m.id === moveId)) {
        const moveObj = { id: moveId, pp: MOVES[moveId].pp, maxPp: MOVES[moveId].pp };
        if (c.moves.length < 4) c.moves.push(moveObj);
        else c.moves[0] = moveObj;
        events.push({ type: 'move', moveName: MOVES[moveId].name });
      }
    }

    // Check evolution
    if (sp.evo && c.level >= sp.evo.level) {
      const oldName = c.nickname;
      const newSp = SPECIES[sp.evo.into];
      c.speciesId = newSp.id;
      if (c.nickname === sp.name) c.nickname = newSp.name;
      const eStats = calcStats(c.speciesId, c.level);
      const hpDiff = Math.max(0, eStats.maxHp - c.maxHp);
      c.maxHp = eStats.maxHp;
      c.hp = Math.min(c.maxHp, c.hp + hpDiff);
      c.atk = eStats.atk;
      c.def = eStats.def;
      c.spa = eStats.spa;
      c.spd = eStats.spd;
      c.spe = eStats.spe;
      for (const [lv, moveId] of newSp.learnset) {
        if (lv <= c.level && !c.moves.some((m) => m.id === moveId)) {
          const moveObj = { id: moveId, pp: MOVES[moveId].pp, maxPp: MOVES[moveId].pp };
          if (c.moves.length < 4) c.moves.push(moveObj);
          else c.moves[0] = moveObj;
          events.push({ type: 'move', moveName: MOVES[moveId].name });
        }
      }
      events.push({ type: 'evolve', from: oldName, to: newSp.name, speciesId: newSp.id });
    }
  }
  return events;
}
