// The fish of Lantern Cove: ten species with their own shape, colours,
// weight range, price per kilo, fight strength and favourite water.
// Zones: 'reeds' (the shallows), 'channel' (the deep run), 'lantern'
// (the far water under the cove lantern). phase: 0 dusk, 1 late, 2 night.

export const SPECIES = [
  { id: 'minnow', name: 'Copper Minnow', rarity: 'common', zones: ['reeds'], kg: [0.1, 0.4], price: 18, strength: 0.35, body: '#c97b4a', belly: '#f2c894', fin: '#8a4f2a', shape: 'slim', stripes: 0 },
  { id: 'perch', name: 'Sun Perch', rarity: 'common', zones: ['reeds', 'channel'], kg: [0.3, 1.1], price: 26, strength: 0.55, body: '#d9a441', belly: '#f7e3ae', fin: '#b3542e', shape: 'deep', stripes: 4 },
  { id: 'pike', name: 'Reed Pike', rarity: 'uncommon', zones: ['reeds'], kg: [0.8, 2.6], price: 34, strength: 0.95, body: '#5d7d4f', belly: '#cfd8a8', fin: '#3c5533', shape: 'long', stripes: 0, spots: true },
  { id: 'carp', name: 'Lantern Carp', rarity: 'common', zones: ['channel', 'lantern'], kg: [0.9, 3.4], price: 30, strength: 0.8, body: '#b87333', belly: '#e8b877', fin: '#7d4a1e', shape: 'deep', stripes: 0, whiskers: true },
  { id: 'catfish', name: 'Channel Catfish', rarity: 'uncommon', zones: ['channel'], kg: [1.2, 4.5], price: 38, strength: 1.15, body: '#4a5a6a', belly: '#aebac2', fin: '#2f3c47', shape: 'long', stripes: 0, whiskers: true },
  { id: 'trout', name: 'Moon Trout', rarity: 'rare', zones: ['channel', 'lantern'], kg: [0.6, 2.2], price: 72, strength: 1.05, body: '#7fa8b8', belly: '#e8f2f4', fin: '#c96a7a', shape: 'slim', stripes: 0, spots: true },
  { id: 'eel', name: 'Glass Eel', rarity: 'rare', zones: ['lantern'], kg: [0.4, 1.4], price: 95, strength: 0.9, body: '#9fd8d0', belly: '#e6fff8', fin: '#5aa79c', shape: 'eel', stripes: 0, glow: true },
  { id: 'koi', name: 'Ember Koi', rarity: 'rare', zones: ['reeds', 'lantern'], kg: [0.7, 2.8], price: 110, strength: 1.0, body: '#e8e2d4', belly: '#ffffff', fin: '#d94f30', shape: 'deep', stripes: 0, patches: true },
  { id: 'sturgeon', name: 'Dusk Sturgeon', rarity: 'epic', zones: ['channel', 'lantern'], kg: [3.5, 9.0], price: 85, strength: 1.55, body: '#5a4a6a', belly: '#b8a8c8', fin: '#3a2f47', shape: 'long', stripes: 0, plates: true },
  { id: 'lanternback', name: 'Old Lanternback', rarity: 'legendary', zones: ['lantern'], kg: [5.0, 11.0], price: 160, strength: 1.9, body: '#2e4a5a', belly: '#f2c14e', fin: '#f2994a', shape: 'deep', stripes: 0, glow: true, plates: true },
];

export const RARITY_COLOUR = {
  common: '#cfe3ee', uncommon: '#8fe3a8', rare: '#7ac7ff', epic: '#d29bff', legendary: '#ffd34e',
};

const BASE_WEIGHT = { common: 100, uncommon: 46, rare: 16, epic: 5, legendary: 1.6 };

// Which fish takes the bait: zone first, then bait quality and the hour.
// Better bait and later water both tilt the table toward the rare end.
export function pickSpecies(rng, zone, baitTier, phase, perfectSpot) {
  const pairs = [];
  for (const s of SPECIES) {
    let w = BASE_WEIGHT[s.rarity];
    if (!s.zones.includes(zone)) w *= 0.06;
    if (s.rarity === 'rare' || s.rarity === 'epic' || s.rarity === 'legendary') {
      w *= 1 + baitTier * 0.55 + phase * 0.35 + (perfectSpot ? 0.8 : 0);
    }
    if (s.id === 'lanternback' && phase < 1) w *= 0.15;
    pairs.push([s, w]);
  }
  return rng.weighted(pairs);
}

// A landed fish: species, a weight skewed toward the small end, its value.
export function rollCatch(rng, species) {
  const t = Math.pow(rng.next(), 1.35);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const value = Math.max(2, Math.round(kg * species.price));
  return { species, kg: Math.round(kg * 100) / 100, value };
}
