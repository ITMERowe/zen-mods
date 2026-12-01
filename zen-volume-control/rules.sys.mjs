// The sound rules, with no browser objects in them (see test.mjs).
export const NEUTRAL = Object.freeze({ db: 0, mono: false, normalize: false });
export const MIN_DB = -32;
export const MAX_DB = 32;

export const gainOf = db => Math.pow(10, db / 20);
export const isNeutral = s => s.db === 0 && !s.mono && !s.normalize;

export const clean = s => ({
  db: Math.max(MIN_DB, Math.min(MAX_DB, Math.round(Number(s?.db) || 0))),
  mono: !!s?.mono,
  normalize: !!s?.normalize,
});

// One step (about every 100 ms) of loudness normalisation, in dB. It aims for an even level, turns loud
// sound down quickly, brings quiet sound up slowly, holds still in silence, and never boosts into clipping.
export const TARGET_RMS = -16;
export const MAX_BOOST = 12;
export const MAX_CUT = -18;
export const nextAutoGain = (current, rmsDb, peakDb) => {
  if (!(rmsDb > -55)) return current;
  let wanted = Math.max(MAX_CUT, Math.min(MAX_BOOST, TARGET_RMS - rmsDb));
  if (wanted > 0) wanted = Math.min(wanted, Math.max(0, -1 - peakDb));
  return wanted < current ? Math.max(wanted, current - 1.5) : Math.min(wanted, current + 0.15);
};
