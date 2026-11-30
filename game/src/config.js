// Emberfall Vale — tuning constants.
// One place for every number that shapes how the game feels, so balance
// can be adjusted without touching the systems that use the numbers.
// Times are in seconds, distances in world pixels, rates per second.

export const CONFIG = {
  // World: a single pine valley the camera roams over.
  worldWidth: 3200,
  worldHeight: 2400,

  // A full day is 90s of daylight and 45s of night; wolves come with dusk.
  dayLength: 90,
  nightLength: 45,

  // The wanderer, Ash.
  playerSpeed: 175,
  playerRadius: 16,
  maxHealth: 100,
  maxHunger: 100,

  // Gathering: how close you must stand, and what one hit yields.
  gatherRange: 100,
  woodPerChop: 2,
  stonePerMine: 2,
  berriesPerPick: 3,
  treeHits: 3,
  rockHits: 3,
  bushHits: 3,
  resourceRespawn: 45,

  // Crafting costs. A campfire answers the night; a spear answers wolves.
  fireCost: { wood: 5, stone: 3 },
  spearCost: { wood: 3, stone: 2 },
  fireRadius: 150,
  fireLightRadius: 230,
  fireFuel: 150,
  fireRefuelWood: 2,
  fireRefuelAmount: 45,

  // Wolves: the night threat.
  wolfHp: 30,
  wolfSpeed: 118,
  wolfDamage: 12,
  wolfSpawnDistance: 600,

  // The spear: reach, arc and damage of one swing.
  spearDamage: 15,
  spearRange: 78,
  spearArc: 1.15,
  spearKnockback: 95,

  // Hunger and health: the slow clocks that end a run.
  hungerDrain: 0.45,
  hungerRainMult: 1.4,
  berryFood: 18,
  cookedBerryFood: 32,
  cookBatch: 5,
  regenRate: 1.6,
  starveRate: 2.0,

  // Weather: rain comes and goes, and makes the belly empty faster.
  rainFirstAfter: 45,
  rainLength: 14,
  rainGapMin: 40,
  rainGapMax: 80,
};
