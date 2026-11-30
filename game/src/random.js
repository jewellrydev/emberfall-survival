// Emberfall Vale — seeded random numbers.
// The valley, its trees and its weather all come from one seed, so a given
// seed always grows the same valley. Screenshot scenes use a fixed seed,
// which is what makes the renders stable from run to run.

// mulberry32: a small, fast, well-behaved PRNG. The state is kept in a
// closure so each RNG instance is independent of the others.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A friendly wrapper around a seeded stream: ranges, integers, picks and
// coin flips, all drawn from the same stream in call order.
export class RNG {
  constructor(seed) {
    this.stream = mulberry32(seed);
  }

  // A float in [0, 1).
  next() {
    return this.stream();
  }

  // A float in [min, max).
  range(min, max) {
    return min + this.stream() * (max - min);
  }

  // An integer in [min, max], both ends inclusive.
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  // One element of a list, uniformly at random.
  pick(list) {
    return list[Math.floor(this.stream() * list.length)];
  }

  // True with probability p (0..1).
  chance(p) {
    return this.stream() < p;
  }

  // An angle in radians, 0..2PI.
  angle() {
    return this.stream() * Math.PI * 2;
  }
}
