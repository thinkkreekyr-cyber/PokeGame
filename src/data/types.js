// Elemental Types & Effectiveness Chart

export const TYPE_COLORS = {
  Fire:     '#e85d35',
  Water:    '#3b95e8',
  Grass:    '#42b85c',
  Electric: '#e6b822',
  Earth:    '#b88346',
  Wind:     '#65c2cc',
  Bronze:   '#b87a3d',
  Shadow:   '#7452b8',
  Normal:   '#8b95a8',
};

// Attacking type -> { defendingType: multiplier }
const CHART = {
  Fire:     { Grass: 2, Bronze: 2, Water: 0.5, Earth: 0.5, Fire: 0.5 },
  Water:    { Fire: 2, Earth: 2, Grass: 0.5, Water: 0.5 },
  Grass:    { Water: 2, Earth: 2, Fire: 0.5, Wind: 0.5, Bronze: 0.5, Grass: 0.5 },
  Electric: { Water: 2, Wind: 2, Earth: 0.5, Grass: 0.5, Electric: 0.5 },
  Earth:    { Fire: 2, Electric: 2, Bronze: 2, Grass: 0.5, Wind: 0.5 },
  Wind:     { Grass: 2, Shadow: 2, Electric: 0.5, Bronze: 0.5 },
  Bronze:   { Wind: 2, Earth: 2, Shadow: 2, Fire: 0.5, Water: 0.5, Bronze: 0.5 },
  Shadow:   { Shadow: 2, Wind: 1.5, Bronze: 0.5, Normal: 0.5 },
  Normal:   { Bronze: 0.5, Shadow: 0.5 },
};

export function getTypeMultiplier(moveType, defenderTypes) {
  const row = CHART[moveType] || {};
  let mult = 1;
  for (const dt of defenderTypes) {
    if (row[dt] !== undefined) mult *= row[dt];
  }
  return mult;
}
