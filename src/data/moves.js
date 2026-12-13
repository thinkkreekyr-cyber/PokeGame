// Moves Database (32 moves across 9 elemental types)

export const MOVES = {
  // Normal
  tackle:      { id: 'tackle',      name: 'Tackle',       type: 'Normal',   cat: 'phys', power: 40, acc: 100, pp: 35, vfx: 'impact' },
  quickDash:   { id: 'quickDash',   name: 'Quick Dash',   type: 'Normal',   cat: 'phys', power: 45, acc: 100, pp: 30, priority: 1, vfx: 'impact' },
  bodySlam:    { id: 'bodySlam',    name: 'Body Slam',    type: 'Normal',   cat: 'phys', power: 75, acc: 100, pp: 15, status: { kind: 'PAR', chance: 0.2 }, vfx: 'impact' },
  focusHowl:   { id: 'focusHowl',   name: 'Focus Howl',   type: 'Normal',   cat: 'stat', power: 0,  acc: 100, pp: 25, selfBuff: { atk: 1 }, desc: 'Raises Attack.' },
  ironGuard:   { id: 'ironGuard',   name: 'Iron Guard',   type: 'Bronze',   cat: 'stat', power: 0,  acc: 100, pp: 20, selfBuff: { def: 2 }, desc: 'Sharply raises Defense.' },
  leerGlare:   { id: 'leerGlare',   name: 'Intimidate',   type: 'Normal',   cat: 'stat', power: 0,  acc: 100, pp: 30, foeDebuff: { def: -1 }, desc: 'Lowers foe Defense.' },

  // Fire
  emberSpark:  { id: 'emberSpark',  name: 'Ember Spark',  type: 'Fire',     cat: 'spec', power: 45, acc: 100, pp: 25, status: { kind: 'BRN', chance: 0.15 }, vfx: 'fire' },
  flameFang:   { id: 'flameFang',   name: 'Flame Fang',   type: 'Fire',     cat: 'phys', power: 65, acc: 95,  pp: 15, status: { kind: 'BRN', chance: 0.15 }, vfx: 'fire' },
  blazingBurst:{ id: 'blazingBurst',name: 'Blaze Burst',  type: 'Fire',     cat: 'spec', power: 88, acc: 90,  pp: 10, status: { kind: 'BRN', chance: 0.2 }, vfx: 'fire' },

  // Water
  aquaJet:     { id: 'aquaJet',     name: 'Aqua Jet',     type: 'Water',    cat: 'phys', power: 45, acc: 100, pp: 25, priority: 1, vfx: 'water' },
  bubblePulse: { id: 'bubblePulse', name: 'Bubble Pulse', type: 'Water',    cat: 'spec', power: 60, acc: 100, pp: 20, foeDebuff: { spe: -1, chance: 0.25 }, vfx: 'water' },
  tidalSurge:  { id: 'tidalSurge',  name: 'Tidal Surge',  type: 'Water',    cat: 'spec', power: 88, acc: 92,  pp: 10, vfx: 'water' },

  // Grass
  vineWhip:    { id: 'vineWhip',    name: 'Vine Lash',    type: 'Grass',    cat: 'phys', power: 45, acc: 100, pp: 25, vfx: 'grass' },
  razorLeaf:   { id: 'razorLeaf',   name: 'Razor Leaf',   type: 'Grass',    cat: 'phys', power: 60, acc: 95,  pp: 20, critHigh: true, vfx: 'grass' },
  sporeCloud:  { id: 'sporeCloud',  name: 'Spore Cloud',  type: 'Grass',    cat: 'stat', power: 0,  acc: 85,  pp: 15, status: { kind: 'SLP', chance: 1.0 }, desc: 'Puts foe to sleep.' },
  solarBloom:  { id: 'solarBloom',  name: 'Solar Bloom',  type: 'Grass',    cat: 'spec', power: 90, acc: 90,  pp: 10, vfx: 'grass' },

  // Electric
  sparkJolt:   { id: 'sparkJolt',   name: 'Spark Jolt',   type: 'Electric', cat: 'spec', power: 45, acc: 100, pp: 25, status: { kind: 'PAR', chance: 0.2 }, vfx: 'electric' },
  voltDash:    { id: 'voltDash',    name: 'Volt Dash',    type: 'Electric', cat: 'phys', power: 68, acc: 100, pp: 15, status: { kind: 'PAR', chance: 0.15 }, vfx: 'electric' },
  thunderArc:  { id: 'thunderArc',  name: 'Thunder Arc',  type: 'Electric', cat: 'spec', power: 90, acc: 90,  pp: 10, status: { kind: 'PAR', chance: 0.25 }, vfx: 'electric' },

  // Earth
  pebbleToss:  { id: 'pebbleToss',  name: 'Pebble Toss',  type: 'Earth',    cat: 'phys', power: 50, acc: 95,  pp: 25, vfx: 'earth' },
  mudQuake:    { id: 'mudQuake',    name: 'Tremor Slam',  type: 'Earth',    cat: 'phys', power: 72, acc: 95,  pp: 15, vfx: 'earth' },
  tectonic:    { id: 'tectonic',    name: 'Tectonic Crush',type:'Earth',    cat: 'phys', power: 92, acc: 90,  pp: 10, vfx: 'earth' },

  // Wind
  gustWing:    { id: 'gustWing',    name: 'Gust Wing',    type: 'Wind',     cat: 'spec', power: 45, acc: 100, pp: 30, vfx: 'wind' },
  aeroSlash:   { id: 'aeroSlash',   name: 'Aero Slash',   type: 'Wind',     cat: 'spec', power: 68, acc: 95,  pp: 15, critHigh: true, vfx: 'wind' },
  galeCyclone: { id: 'galeCyclone', name: 'Gale Cyclone', type: 'Wind',     cat: 'spec', power: 88, acc: 90,  pp: 10, vfx: 'wind' },

  // Bronze
  bronzeClaw:  { id: 'bronzeClaw',  name: 'Bronze Claw',  type: 'Bronze',   cat: 'phys', power: 55, acc: 95,  pp: 20, selfBuff: { atk: 1, chance: 0.2 }, vfx: 'bronze' },
  alloyCannon: { id: 'alloyCannon', name: 'Alloy Cannon', type: 'Bronze',   cat: 'spec', power: 78, acc: 95,  pp: 12, vfx: 'bronze' },
  anvilSmash:  { id: 'anvilSmash',  name: 'Anvil Smash',  type: 'Bronze',   cat: 'phys', power: 92, acc: 88,  pp: 10, vfx: 'bronze' },

  // Shadow
  shadeSneak:  { id: 'shadeSneak',  name: 'Shade Sneak',  type: 'Shadow',   cat: 'phys', power: 45, acc: 100, pp: 25, priority: 1, vfx: 'shadow' },
  venomHex:    { id: 'venomHex',    name: 'Venom Hex',    type: 'Shadow',   cat: 'spec', power: 60, acc: 100, pp: 15, status: { kind: 'PSN', chance: 0.35 }, vfx: 'shadow' },
  eclipsePulse:{ id: 'eclipsePulse',name: 'Eclipse Pulse',type: 'Shadow',   cat: 'spec', power: 84, acc: 95,  pp: 10, vfx: 'shadow' },
};
