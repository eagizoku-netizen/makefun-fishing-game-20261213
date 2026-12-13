// species.js — the 14 fish of Lantern Pier: where and when each bites, its weight,
// price, fight, and the colours and pattern the renderer draws it with.
// spots: 0 Lantern Pier, 1 Reed Marsh, 2 Coral Shallows, 3 Moonlit Deep.
// times: 0 Dawn, 1 Midday, 2 Dusk, 3 Night.
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', spots: [0, 1, 2], times: [0, 1, 2], rarity: 30, minKg: 0.1, maxKg: 0.5, price: 26, fight: 0.12, pattern: 'plain', depth: 0.30,
    colors: { body: '#b9cdd6', belly: '#eef6f8', fin: '#7fa3b3', accent: '#5d8496' }, note: 'Quick silver in the shallows.' },
  { id: 'perch', name: 'Reed Perch', spots: [0, 1], times: [0, 1, 2], rarity: 24, minKg: 0.3, maxKg: 1.4, price: 34, fight: 0.30, pattern: 'stripes', depth: 0.42,
    colors: { body: '#7fae5a', belly: '#e8e3b0', fin: '#c96f3b', accent: '#3e6330' }, note: 'Striped hunter of the reed beds.' },
  { id: 'carp', name: 'Pond Carp', spots: [1], times: [1, 2], rarity: 18, minKg: 0.8, maxKg: 3.6, price: 30, fight: 0.42, pattern: 'scales', depth: 0.46,
    colors: { body: '#b08a4f', belly: '#e6d3a3', fin: '#8a6a38', accent: '#7c5c2e' }, note: 'Slow, heavy, and stubborn.' },
  { id: 'trout', name: 'Dawn Trout', spots: [0, 2], times: [0], rarity: 14, minKg: 0.4, maxKg: 1.8, price: 58, fight: 0.48, pattern: 'spots', depth: 0.36,
    colors: { body: '#8fb8a8', belly: '#f2e3c8', fin: '#d98a68', accent: '#b34a3a' }, note: 'Only rises while the mist is on the water.' },
  { id: 'koi', name: 'Amber Koi', spots: [0, 1], times: [2, 3], rarity: 9, minKg: 0.9, maxKg: 4.2, price: 74, fight: 0.55, pattern: 'bands', depth: 0.44,
    colors: { body: '#e8913a', belly: '#fbe8c8', fin: '#c95f22', accent: '#fff3dd' }, note: 'The pier keeper swears it glows at dusk.' },
  { id: 'catfish', name: 'Mud Catfish', spots: [1], times: [2, 3], rarity: 12, minKg: 1.2, maxKg: 5.5, price: 38, fight: 0.62, pattern: 'plain', depth: 0.40,
    colors: { body: '#5d6470', belly: '#c9cdd2', fin: '#454b55', accent: '#2f343c' }, note: 'Whiskers first, questions later.' },
  { id: 'snapper', name: 'Coral Snapper', spots: [2], times: [1, 2], rarity: 15, minKg: 0.6, maxKg: 2.8, price: 62, fight: 0.50, pattern: 'stripes', depth: 0.42,
    colors: { body: '#d95f6e', belly: '#f6c9c4', fin: '#a83a4a', accent: '#7e2a38' }, note: 'Painted the colour of the reef it guards.' },
  { id: 'parrot', name: 'Parrot Wrasse', spots: [2], times: [0, 1], rarity: 10, minKg: 0.4, maxKg: 1.6, price: 88, fight: 0.44, pattern: 'bands', depth: 0.40,
    colors: { body: '#2fa8a0', belly: '#bfe8d8', fin: '#e8b23a', accent: '#1d6f8a' }, note: 'Crunches coral and looks proud of it.' },
  { id: 'mackerel', name: 'Harbour Mackerel', spots: [0, 3], times: [0, 1], rarity: 20, minKg: 0.3, maxKg: 1.2, price: 40, fight: 0.38, pattern: 'stripes', depth: 0.34,
    colors: { body: '#4a7fa5', belly: '#e8f0f2', fin: '#33597a', accent: '#24425e' }, note: 'Runs in bright, nervous schools.' },
  { id: 'eel', name: 'Lantern Eel', spots: [0, 3], times: [3], rarity: 8, minKg: 0.7, maxKg: 3.0, price: 96, fight: 0.66, pattern: 'glow', depth: 0.24,
    colors: { body: '#3a4a6b', belly: '#8fa3c8', fin: '#2a3852', accent: '#ffd76a' }, note: 'A ribbon of lamplight under black water.' },
  { id: 'sturgeon', name: 'Old Sturgeon', spots: [3], times: [2, 3], rarity: 5, minKg: 4.0, maxKg: 14.0, price: 66, fight: 0.88, pattern: 'scales', depth: 0.38,
    colors: { body: '#6b7a72', belly: '#d8ddd2', fin: '#4c5850', accent: '#39443e' }, note: 'Older than the pier. It knows it.' },
  { id: 'tuna', name: 'Bluefin Runner', spots: [3], times: [1], rarity: 6, minKg: 3.0, maxKg: 11.0, price: 82, fight: 0.92, pattern: 'plain', depth: 0.40,
    colors: { body: '#2e5f8a', belly: '#eef4f6', fin: '#e8b23a', accent: '#1d425f' }, note: 'A torpedo with a lunch appointment.' },
  { id: 'moonfish', name: 'Moonfish', spots: [2, 3], times: [3], rarity: 4, minKg: 1.0, maxKg: 4.8, price: 140, fight: 0.70, pattern: 'glow', depth: 0.52,
    colors: { body: '#c8d4e8', belly: '#f6f9ff', fin: '#93a8cc', accent: '#ffe9a3' }, note: 'Round as the moon it follows to the surface.' },
  { id: 'king', name: 'Tide King', spots: [3], times: [0, 3], rarity: 1.6, minKg: 6.0, maxKg: 18.0, price: 180, fight: 1.0, pattern: 'bands', depth: 0.44,
    colors: { body: '#7a3a8a', belly: '#e8c8f0', fin: '#e8b23a', accent: '#ffd76a' }, note: 'One per season, says the ledger. Maybe.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Weighted pick of what bites here, now, at this cast distance with this bait.
// distanceZone: 0 near, 1 mid, 2 far. Rare fish favour far casts and better bait.
export function pickSpecies(rand, spotIdx, timeIdx, distanceZone, baitTier) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotIdx)) continue;
    const inTime = sp.times.includes(timeIdx);
    let w = sp.rarity * (inTime ? 1 : 0.06);
    const rareness = 1 - Math.min(1, sp.rarity / 30);
    w *= 0.45 + distanceZone * 0.55 * (0.3 + rareness);
    w *= 1 + baitTier * 0.85 * rareness;
    pool.push([sp, w]);
  }
  let total = 0;
  for (const [, w] of pool) total += w;
  let roll = rand() * total;
  for (const [sp, w] of pool) {
    roll -= w;
    if (roll <= 0) return sp;
  }
  return pool[pool.length - 1][0];
}

export function rollWeight(rand, sp) {
  const t = Math.pow(rand(), 1.6); // most fish are modest, a few are trophies
  return Math.round((sp.minKg + (sp.maxKg - sp.minKg) * t) * 10) / 10;
}

export function fishValue(sp, kg, perfectHook) {
  const base = Math.round(sp.price * kg);
  return perfectHook ? Math.round(base * 1.25) : base;
}
