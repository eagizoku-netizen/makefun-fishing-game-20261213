// spots.js — the 4 fishing spots, the 4 times of day (with their palettes),
// and the 9 pieces of gear the harbour shop sells.
export const SPOTS = [
  { id: 'pier', name: 'Lantern Pier', scenery: 'pier', blurb: 'Koi at dusk, eels by lamplight.' },
  { id: 'marsh', name: 'Reed Marsh', scenery: 'marsh', blurb: 'Carp and catfish in still water.' },
  { id: 'coral', name: 'Coral Shallows', scenery: 'coral', blurb: 'Bright reef fish in clear water.' },
  { id: 'deep', name: 'Moonlit Deep', scenery: 'deep', blurb: 'Sturgeon, tuna — and the Tide King.' },
];

export const TIMES = [
  { id: 'dawn', name: 'Dawn', skyTop: '#7fa8c9', skyBottom: '#f6cf9a', sun: '#fff0c0', sunX: 0.72, sunY: 0.34,
    waterTop: '#4a90a8', waterBottom: '#1d4e63', hill: '#5d7f8a', glow: 0.25 },
  { id: 'midday', name: 'Midday', skyTop: '#4aa3d8', skyBottom: '#cfeaf2', sun: '#fffbe0', sunX: 0.55, sunY: 0.14,
    waterTop: '#2e9db8', waterBottom: '#14586e', hill: '#6fa08a', glow: 0.0 },
  { id: 'dusk', name: 'Dusk', skyTop: '#4a4a7a', skyBottom: '#f28a5a', sun: '#ffb060', sunX: 0.80, sunY: 0.40,
    waterTop: '#3a6a8a', waterBottom: '#16324a', hill: '#3d4a63', glow: 0.85 },
  { id: 'night', name: 'Night', skyTop: '#0d1b33', skyBottom: '#274a63', sun: '#f4f7ff', sunX: 0.78, sunY: 0.16,
    waterTop: '#1d4258', waterBottom: '#0a2233', hill: '#16283a', glow: 1.0 },
];

// Gear tiers: index 0 is what you start with. Effects are read by cast/reel logic.
export const GEAR = {
  rod: [
    { name: 'Bamboo Rod', price: 0, castBonus: 0, safeWidth: 0.34, blurb: 'Grandfather\'s. Honest bend.' },
    { name: 'Cedar Fly Rod', price: 180, castBonus: 0.14, safeWidth: 0.42, blurb: 'Casts farther, forgives more.' },
    { name: 'Carbon Tide Rod', price: 430, castBonus: 0.28, safeWidth: 0.52, blurb: 'Reaches the deep water easily.' },
  ],
  line: [
    { name: 'Hemp Twine', price: 0, maxTension: 0.86, blurb: 'Snaps if you bully a big fish.' },
    { name: 'Braided Silk', price: 150, maxTension: 0.95, blurb: 'Holds through a hard run.' },
    { name: 'Moonwire', price: 380, maxTension: 1.05, blurb: 'For sturgeon. And kings.' },
  ],
  bait: [
    { name: 'Bread Crumb', price: 0, biteSpeed: 1.0, blurb: 'The minnows approve.' },
    { name: 'Glow Shrimp', price: 120, biteSpeed: 0.72, blurb: 'Faster bites, rarer fish.' },
    { name: 'Starlight Lure', price: 300, biteSpeed: 0.5, blurb: 'Everything curious comes to look.' },
  ],
};

export const GOAL_COINS = 2000;
export const DAYS = 7;
export const CASTS_PER_DAY = 8;
