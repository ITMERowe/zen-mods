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

// One step of loudness normalisation. `level` is the smoothed loudness in dB (null until sound is heard),
// `db` the gain now, `blockDb` the loudness just measured, `seconds` the time since the last step.
// It follows the programme, not single words: silence holds everything still, loud sound is turned down
// quickly, quiet sound comes up slowly. Peaks are left to the limiter that follows.
export const TARGET_DB = -16;
export const MAX_BOOST = 12;
export const MAX_CUT = -18;
const SILENCE_DB = -50;
const CLOSE_ENOUGH = 1.5;
export const stepLevel = ({ level, db }, blockDb, seconds) => {
  if (!(blockDb >= SILENCE_DB)) return { level, db };
  // Far below the level is probably a pause in speech: follow it very slowly, so that a programme that
  // really became quieter is still brought up in the end.
  const tau = level === null || blockDb > level ? 1 : blockDb < level - 12 ? 15 : 4;
  const keep = level === null ? 0 : Math.exp(-seconds / tau);
  const power = keep * 10 ** ((level ?? 0) / 10) + (1 - keep) * 10 ** (blockDb / 10);
  level = 10 * Math.log10(power);
  const wanted = Math.max(MAX_CUT, Math.min(MAX_BOOST, TARGET_DB - level));
  if (Math.abs(wanted - db) > CLOSE_ENOUGH) {
    db = wanted < db ? Math.max(wanted, db - 6 * seconds) : Math.min(wanted, db + seconds);
  }
  return { level, db };
};
