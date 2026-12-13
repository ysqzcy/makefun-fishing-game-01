// Tackle shop stock: four upgrade lines, three tiers each. Every tier
// changes how the cast, the wait or the fight actually feels.

export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Bamboo Rod', cost: 0, blurb: 'Reels in at a gentle pace.' },
      { name: 'Cork & Carbon Rod', cost: 90, blurb: 'Reel 35% faster, casts farther.' },
      { name: 'Lanternwood Rod', cost: 240, blurb: 'Reel 75% faster. A joy to hold.' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Cotton Line', cost: 0, blurb: 'Snaps if you bully a surge.' },
      { name: 'Braided Line', cost: 70, blurb: 'Tension builds 30% slower.' },
      { name: 'Moonwire Line', cost: 190, blurb: 'Tension builds 55% slower.' },
    ],
  },
  {
    id: 'bait', name: 'Bait', icon: 'bait',
    tiers: [
      { name: 'Bread Crust', cost: 0, blurb: 'The minnows approve.' },
      { name: 'Glow Worms', cost: 60, blurb: 'Faster bites, rarer fish.' },
      { name: 'Ember Lure', cost: 170, blurb: 'The deep ones come to look.' },
    ],
  },
  {
    id: 'lantern', name: 'Lantern', icon: 'lantern',
    tiers: [
      { name: 'Candle Jar', cost: 0, blurb: 'Night falls when it falls.' },
      { name: 'Oil Lantern', cost: 80, blurb: 'Evening lasts 25% longer.' },
      { name: 'Cove Beacon', cost: 210, blurb: 'Evening lasts 50% longer.' },
    ],
  },
];

export function gearTier(state, id) {
  return state.gear[id] ?? 0;
}

// Derived numbers the fight and the clock read, in one place.
export function tackleStats(state) {
  const rod = gearTier(state, 'rod');
  const line = gearTier(state, 'line');
  const bait = gearTier(state, 'bait');
  const lantern = gearTier(state, 'lantern');
  return {
    reelSpeed: 3.4 * [1, 1.35, 1.75][rod],          // metres per second
    castBonus: [0, 60, 120][rod],                    // extra pixels of reach
    tensionRate: [1, 0.7, 0.45][line],               // tension build multiplier
    biteSpeed: [1, 1.35, 1.7][bait],                 // wait-time divisor
    baitTier: bait,
    dayLength: 360 * [1, 1.25, 1.5][lantern],        // seconds of evening
  };
}
