// shots.js — deterministic screenshot scenes (?shot=cover|title|catch|shop).
// Each scene sets up real game state and lets the normal renderer draw it;
// nothing here paints pixels of its own.
import { WATER_Y } from './state.js';
import { speciesById } from './species.js';

export function setupShot(G, name) {
  G.shot = name;
  if (name === 'title') {
    G.screen = 'title';
    G.castsLeft = 3; // dusk, matching the hero koi's caption
    G.time = 8.2;
    return;
  }
  G.screen = 'play';

  if (name === 'cover') {
    // Dusk on day 3: a big Amber Koi leaping on a taut line, ledger filling up.
    G.day = 3;
    G.castsLeft = 3; // two casts into Dusk
    G.spotIdx = 0;
    G.gear = { rod: 1, line: 1, bait: 1 };
    G.coins = 486;
    G.earned = 912;
    G.catches = 9;
    G.todayLog = [
      { name: 'Dawn Trout', kg: 1.2, value: 70 },
      { name: 'Reed Perch', kg: 0.9, value: 31 },
      { name: 'Harbour Mackerel', kg: 1.1, value: 44 },
      { name: 'Amber Koi', kg: 2.4, value: 178 },
    ];
    G.best = { name: 'Amber Koi', kg: 2.4, value: 178 };
    G.phase = 'reeling';
    G.bobberX = 700;
    G.time = 12.0;
    G.hooked = {
      sp: speciesById('koi'), kg: 3.8, value: 352, perfect: true,
      progress: 0.68, tension: 0.55, surge: 0, surgeIn: 2.5,
      slackT: 0, overT: 0, jumpSeed: 0.56, wasJumping: true,
    };
    // splash droplets frozen around where the fish left the water
    for (let i = 0; i < 42; i++) {
      const a = -Math.PI / 2 + (G.rand() - 0.5) * 1.9;
      const d = 14 + G.rand() * 74;
      G.particles.push({
        x: 515 + Math.cos(a) * d, y: WATER_Y + Math.sin(a) * d * 0.72,
        vx: 0, vy: 0, life: 0.9, maxLife: 0.9, r: 1.8 + G.rand() * 3.4, color: '#eaf7fc',
      });
    }
    G.rings.push({ x: 515, y: WATER_Y + 5, r: 46, life: 0.8, maxLife: 0.9 });
    G.rings.push({ x: 515, y: WATER_Y + 5, r: 24, life: 0.9, maxLife: 0.9 });
    return;
  }

  if (name === 'catch') {
    // Midday at the Coral Shallows: the catch card over clear water.
    G.day = 2;
    G.castsLeft = 6; // into Midday
    G.spotIdx = 2;
    G.gear = { rod: 0, line: 0, bait: 1 };
    G.coins = 342;
    G.earned = 538;
    G.catches = 6;
    G.todayLog = [
      { name: 'Coral Snapper', kg: 1.8, value: 112 },
      { name: 'Silver Minnow', kg: 0.4, value: 10 },
      { name: 'Parrot Wrasse', kg: 1.4, value: 154 },
    ];
    G.best = { name: 'Parrot Wrasse', kg: 1.4, value: 154 };
    G.phase = 'caught';
    G.time = 6.4;
    G.lastCatch = { sp: speciesById('parrot'), kg: 1.4, value: 154, perfect: true };
    return;
  }

  if (name === 'shop') {
    // Night at the Reed Marsh, spending the day's takings.
    G.day = 4;
    G.castsLeft = 2; // into Night
    G.spotIdx = 1;
    G.gear = { rod: 1, line: 0, bait: 1 };
    G.coins = 520;
    G.earned = 1040;
    G.catches = 14;
    G.todayLog = [
      { name: 'Pond Carp', kg: 2.9, value: 87 },
      { name: 'Mud Catfish', kg: 3.4, value: 129 },
      { name: 'Reed Perch', kg: 1.1, value: 37 },
    ];
    G.best = { name: 'Mud Catfish', kg: 3.4, value: 129 };
    G.phase = 'ready';
    G.shopOpen = true;
    G.time = 9.6;
  }
}
