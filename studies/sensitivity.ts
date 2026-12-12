/**
 * Which constants, and which of the cook's inputs, move the recommended time
 * by more than a cook could notice, and which of those can the learned
 * time-scale not absorb?
 *
 * Run: npm run sensitivity                          (everything but the eggs)
 *      npm run sensitivity -- <imported.jsonl>      (and the eggs)
 *      npm run sensitivity -- <section> [<file>]    (one section: reference,
 *                                                    grid, eggs)
 *
 * The file is `npm run eggs -- import` output, a cook's own eggs: it stays
 * in fit/data/, which git ignores, and this prints summaries over its eggs
 * only, never an egg, as studies/decideEggs.ts does.
 *
 * Quoted by nothing yet; the session that merges it decides what the
 * documents quote. What feedback can learn is `npm run rank`'s question
 * (INFERENCE.md section 2), and what the inputs are worth one at a time on
 * the default pot is README.md section 9; neither is redone here.
 *
 * Read-only. Nothing in src/ is touched, and nothing in src/ imports this.
 *
 * Method. Every constant README.md section 6 lists that a cook's time
 * depends on is moved to each end of a range: its stated interval where
 * section 6 gives one, else a range marked "judgement", which is this
 * study's. Every input the cook gives is moved by the error a cook would
 * plausibly make. Each is moved alone, and the recommended time re-solved:
 *  1. at six reference cooks, a table each;
 *  2. after the time-scale: the one alpha that best matches the moved
 *     model's six times (least squares in log time), and the alpha the
 *     owner would learn from cook 2 alone, with the seconds each leaves;
 *  3. against a threshold, the seconds between the doneness words either
 *     side of the cook's target (`DONENESS_ANCHORS`), the smallest change a
 *     cook could put a word to;
 *  4. a verdict: keep, absorbed, or negligible;
 *  5. locally, over a grid of setups, since what holds at six cooks need not
 *     hold at every cook;
 *  6. with the file: the probe readings' residuals, and the same
 *     sensitivities at each egg's own setup, at the default alpha and at
 *     the one the owner has learned.
 *
 * Most of the constants are module constants read inside `simulate`, so the
 * loop, the pan's schedule, the cooling and the sphere are restated here
 * with every one of them as an argument (the approach of perturbed.ts,
 * carried to the whole cook), and the restated solve is checked against
 * `simulate` and `solveCookTime` at the defaults before anything is
 * printed. The restated solve bisects to SOLVE_TOL_S here, not the app's
 * second, so that a change of a few tenths is not lost in the tolerance.
 */

import { readFileSync } from 'node:fs';
import {
  ALPHA_DEFAULT, C_EGG, C_WATER, CARRYOVER_WINDOW, DT_SIM, EGG_CUP_OPENED_S, H_AIR, LATENT_HEAT_WATER,
  MODE_COUNT, RAMP_R, RHO_EGG, STANDING_REF_LITRES, STANDING_VOLUME_EXPONENT, T_COLD_TAP_C, T_ICE_BATH_C,
  T_ROOM_C, TAU_DIP_RECOVERY, TAU_PLUNGE, TAU_STANDING_REF_S, TAU_STANDING_SCALE, TREF_WHITE_C, TREF_YOLK_C,
  WET_SHELL_KG_M2, YOLK_RADIUS_FRAC, Z_WHITE, Z_YOLK,
} from '../src/core/constants.ts';
import { eggFromMass } from '../src/core/geometry.ts';
import type { CookSetup, Cooling, HeatAfterBoil, StartMode } from '../src/core/protocol.ts';
import {
  DONENESS_ANCHORS, SCAN_STEP_S, SOLVE_HI_S, SOLVE_LO_S, STANDING_HORIZON_S, STANDING_KNEE, WHITE_DOSE_TARGET,
  donenessFromSlider, simulate, solveCookTime,
} from '../src/core/solve.ts';
import { boilingPointAtAltitude } from '../src/core/thermo.ts';
import { ROOM_EGG_FROM_C } from '../src/core/inputs.ts';
import { type EggRecord, recordCookTime_s } from '../src/core/record.ts';
import { readFitRecord } from '../tools/eggsImport.ts';

const args = process.argv.slice(2);
const SECTIONS = ['reference', 'grid', 'eggs'];
const only = args.length > 0 && SECTIONS.includes(args[0]) ? args[0] : 'all';
const filePath = args.find((a) => !SECTIONS.includes(a) && a !== 'all') ?? null;
const run = (name: string): boolean => only === 'all' || only === name;

/** The bisection tolerance of the restated solve, s. */
const SOLVE_TOL = 0.02;

/** The alpha the owner has learned from his own eggs, m^2/s (from the replay
 *  of 12 December, as the session that asked for this section gave it). */
const ALPHA_LEARNED = 1.41e-7;

/* ================================================================ the model */

/** Every constant the restated cook reads. */
interface Consts {
  alpha: number;
  modeCount: number;
  dt: number;
  carryover: number;
  yolkFrac: number;
  zYolk: number;
  zWhite: number;
  whiteTarget: number;
  rampR: number;
  /** TAU_STANDING_SCALE, which multiplies TAU_STANDING_REF_S. */
  tauStandingScale: number;
  standingExp: number;
  hAir: number;
  wetShell: number;
  latent: number;
  cWater: number;
  cEgg: number;
  rhoEgg: number;
  tIce: number;
  tColdTap: number;
  tRoom: number;
  tauPlunge: number;
  tauDip: number;
  eggCupOpened: number;
}

const K0: Consts = {
  alpha: ALPHA_DEFAULT, modeCount: MODE_COUNT, dt: DT_SIM, carryover: CARRYOVER_WINDOW,
  yolkFrac: YOLK_RADIUS_FRAC, zYolk: Z_YOLK, zWhite: Z_WHITE, whiteTarget: WHITE_DOSE_TARGET,
  rampR: RAMP_R, tauStandingScale: TAU_STANDING_SCALE, standingExp: STANDING_VOLUME_EXPONENT,
  hAir: H_AIR, wetShell: WET_SHELL_KG_M2, latent: LATENT_HEAT_WATER, cWater: C_WATER, cEgg: C_EGG,
  rhoEgg: RHO_EGG, tIce: T_ICE_BATH_C, tColdTap: T_COLD_TAP_C, tRoom: T_ROOM_C, tauPlunge: TAU_PLUNGE,
  tauDip: TAU_DIP_RECOVERY, eggCupOpened: EGG_CUP_OPENED_S,
};

/** What the cook says, before the app turns it into a pot (`cookSetupOf` in
 *  running.ts, restated so that the defaults it reads can move). */
interface Choices {
  mass_g: number;
  /** Where the egg came from: the fridge at `egg_C`, the room, or a
   *  temperature the cook typed, `egg_C`. */
  eggFrom: 'fridge' | 'room' | 'custom';
  egg_C: number;
  /** The room as the cook gave it, or null: assumed (T_ROOM_C). */
  room_C: number | null;
  altitude_m: number;
  startMode: StartMode;
  afterBoil: HeatAfterBoil;
  cooling: Cooling;
  waterLitres: number;
  eggCount: number;
  /** The cold tap as the cook gave it, or null: assumed (T_COLD_TAP_C). */
  tap_C: number | null;
  /** What a cold pan starts at: the tap, or (a record from before the tap
   *  was asked) the room. */
  pan: 'tap' | 'room';
  timeToBoil_s: number;
  level: number;
}

interface Pot { radius_m: number; mass_kg: number; setup: CookSetup }

function potOf(ch: Choices, k: Consts): Pot {
  const eggStart = ch.eggFrom === 'room' ? (ch.room_C ?? k.tRoom) : ch.egg_C;
  const ambient = ch.room_C ?? (eggStart >= ROOM_EGG_FROM_C ? eggStart : k.tRoom);
  const tap = ch.tap_C ?? k.tColdTap;
  const mass = ch.mass_g / 1000;
  const setup: CookSetup = {
    startMode: ch.startMode, afterBoil: ch.afterBoil, eggStart_C: eggStart, ambient_C: ambient,
    boiling_C: boilingPointAtAltitude(ch.altitude_m), timeToBoil_s: ch.timeToBoil_s, cooling: ch.cooling,
    waterLitres: ch.waterLitres, eggCount: ch.eggCount,
    ...(ch.cooling === 'tap' && ch.tap_C !== null ? { coolingWater_C: ch.tap_C } : {}),
    ...(ch.startMode === 'cold' && ch.pan === 'tap' ? { panStart_C: tap } : {}),
  };
  return { radius_m: Math.cbrt(3 * (mass / k.rhoEgg) / (4 * Math.PI)), mass_kg: mass, setup };
}

/* ------------------------------------------- the sphere, with its modes free */

interface Sphere {
  R: number;
  n: number;
  dt: number;
  coef: number[];
  amp: number[];
  decay: number[];
  /** (1 - decay) / lambda, per mode. */
  gain: number[];
  /** sin(n pi x) at the white's radius. */
  sinWhite: number[];
  whiteFrac: number;
  /** (3 / 2R^2) sum c_n^2 (1 - e_n) / (lambda_n dt): robinSurface's g. */
  robinG: number;
  surface: number;
}

function sphereOf(k: Consts, R: number, initial_C: number, surface_C: number): Sphere {
  const n = k.modeCount;
  const coef: number[] = []; const amp: number[] = []; const decay: number[] = [];
  const gain: number[] = []; const sinWhite: number[] = [];
  let g = 0;
  for (let i = 0; i < n; i++) {
    const m = i + 1;
    const lam = k.alpha * (m * Math.PI / R) ** 2;
    coef.push(2 * R * (m % 2 === 1 ? 1 : -1) / (m * Math.PI));
    amp.push(coef[i] * (initial_C - surface_C));
    decay.push(Math.exp(-lam * k.dt));
    gain.push((1 - decay[i]) / lam);
    sinWhite.push(Math.sin(m * Math.PI * k.yolkFrac));
    g += coef[i] * coef[i] * gain[i] / k.dt;
  }
  return {
    R, n, dt: k.dt, coef, amp, decay, gain, sinWhite, whiteFrac: k.yolkFrac,
    robinG: 1.5 / (R * R) * g, surface: surface_C,
  };
}

function stepTo(s: Sphere, next: number): void {
  const slope = (next - s.surface) / s.dt;
  for (let i = 0; i < s.n; i++) s.amp[i] = s.amp[i] * s.decay[i] - s.coef[i] * slope * s.gain[i];
  s.surface = next;
}

function centreOf(s: Sphere): number {
  let sum = 0;
  for (let i = 0; i < s.n; i++) sum += (i + 1) * s.amp[i];
  return s.surface + Math.PI * sum / s.R;
}

function whiteOf(s: Sphere): number {
  let sum = 0;
  for (let i = 0; i < s.n; i++) sum += s.amp[i] * s.sinWhite[i];
  return s.surface + sum / (s.whiteFrac * s.R);
}

/** `robinSurface` (sphere.ts), restated over this sphere. */
function robin(s: Sphere, ambient: number, tau: number, loss: number): number {
  let now = 0; let held = 0;
  for (let i = 0; i < s.n; i++) {
    now += s.amp[i] * s.coef[i];
    held += s.amp[i] * s.coef[i] * s.decay[i];
  }
  const w = 1.5 / (s.R * s.R);
  const ts = s.surface;
  const a = s.dt / tau;
  const g = s.robinG;
  return (ts + w * now - a * (0.5 * ts - ambient) - loss - g * ts - w * held) / (1 - g + 0.5 * a);
}

/* --------------------------------------------------- the pan and the cooling */

function bath(p: Pot, k: Consts, t: number): number {
  const s = p.setup;
  const standing = s.afterBoil === 'off';
  if (s.startMode === 'cold') {
    if (t < s.timeToBoil_s) {
      const start = s.panStart_C ?? s.ambient_C;
      const tau = s.timeToBoil_s / Math.log(k.rampR / (k.rampR - 1));
      const v = start + k.rampR * (s.boiling_C - start) * (1 - Math.exp(-t / tau));
      return v > s.boiling_C ? s.boiling_C : v;
    }
    if (!standing) return s.boiling_C;
    return standingAt(k, t - s.timeToBoil_s, s.boiling_C, s.ambient_C, s.waterLitres);
  }
  const water = s.waterLitres * k.cWater;
  const eggs = s.eggCount * p.mass_kg * k.cEgg;
  const dip = water + eggs > 0 ? eggs * (s.boiling_C - s.eggStart_C) / (water + eggs) : 0;
  if (!standing) return s.boiling_C - dip * Math.exp(-t / k.tauDip);
  return standingAt(k, t, s.boiling_C - dip, s.ambient_C, s.waterLitres);
}

function standingAt(k: Consts, since: number, from: number, ambient: number, litres: number): number {
  const tau = k.tauStandingScale * TAU_STANDING_REF_S * Math.pow(litres / STANDING_REF_LITRES, k.standingExp);
  return ambient + (from - ambient) * Math.exp(-since / tau);
}

function inAir(c: Cooling): boolean { return c === 'counter' || c === 'eggCup'; }

function cooled(s: Sphere, p: Pot, k: Consts, elapsed: number, waterAtPull: number): number {
  const set = p.setup;
  const dt = s.dt;
  if (inAir(set.cooling)) {
    const area = 4 * Math.PI * p.radius_m * p.radius_m;
    const wet = k.wetShell * area * k.latent / (p.mass_kg * k.cEgg);
    const before = elapsed > dt ? elapsed - dt : 0;
    const drying = wet * (Math.exp(-before / k.tauPlunge) - Math.exp(-elapsed / k.tauPlunge));
    const tau = p.mass_kg * k.cEgg / (k.hAir * area);
    if (elapsed >= dt) return robin(s, set.ambient_C, tau, drying);
    const out = elapsed / dt;
    if (!(out > 0)) return waterAtPull;
    const counter = robin(s, set.ambient_C, tau, drying / out);
    return waterAtPull + (counter - waterAtPull) * out;
  }
  if (set.cooling === 'bowl') throw new Error('the study cooks no bowl');
  const target = set.cooling === 'ice' ? k.tIce : (set.coolingWater_C ?? k.tColdTap);
  return target + (waterAtPull - target) * Math.exp(-elapsed / k.tauPlunge);
}

interface Run { yolk: number; white: number; probe_C: number; peak_C: number }

/** One cook of `cook_s`: `simulate`, restated. With `probeAfter`, the centre
 *  that long after the pull, and no early stop before it. */
function cook(p: Pot, k: Consts, cook_s: number, probeAfter: number | null = null): Run {
  const set = p.setup;
  const initial = bath(p, k, 0);
  const s = sphereOf(k, p.radius_m, set.eggStart_C, initial);
  const end = cook_s + (set.cooling === 'eggCup' ? k.eggCupOpened : k.carryover);
  const probeAt = probeAfter === null ? 0 : cook_s + probeAfter;
  let t = 0; let yolk = 0; let white = 0;
  let waterAtPull = initial; let pulled = false;
  let prev = set.eggStart_C; let peakRate = 0; let peak = set.eggStart_C;
  let probe = Number.NaN;
  while (t < end) {
    const tNext = t + s.dt;
    let next: number;
    if (tNext < cook_s) next = bath(p, k, tNext);
    else {
      if (!pulled) { waterAtPull = s.surface; pulled = true; }
      next = cooled(s, p, k, tNext - cook_s, waterAtPull);
    }
    stepTo(s, next);
    t = tNext;
    const centre = centreOf(s);
    const rate = Math.pow(10, (centre - TREF_YOLK_C) / k.zYolk);
    yolk += rate * s.dt / 60;
    white += Math.pow(10, (whiteOf(s) - TREF_WHITE_C) / k.zWhite) * s.dt / 60;
    if (centre > peak) peak = centre;
    if (Number.isNaN(probe) && t >= probeAt) probe = centre;
    if (rate > peakRate) peakRate = rate;
    if (t > cook_s && t >= probeAt && centre < prev && rate < 1e-6 * peakRate) break;
    prev = centre;
  }
  return { yolk, white, probe_C: probe, peak_C: peak };
}

/* --------------------------------------------------------------- the solve */

interface Solved { t: number; reachable: boolean }

function bisectFor(
  p: Pot, k: Consts, target: number, white: boolean, lo0: number, hi0: number,
): number {
  let lo = lo0; let hi = hi0;
  while (hi - lo > SOLVE_TOL) {
    const mid = 0.5 * (lo + hi);
    const r = cook(p, k, mid);
    if ((white ? r.white : r.yolk) < target) lo = mid; else hi = mid;
  }
  return hi;
}

/** `solveCookTime`, restated: the time the app recommends. */
function solve(ch: Choices, k: Consts): Solved {
  const p = potOf(ch, k);
  const yolkTarget = donenessFromSlider(ch.level).yolkDose_min;
  if (p.setup.afterBoil !== 'off') {
    const minCook = bisectFor(p, k, k.whiteTarget, true, SOLVE_LO_S, SOLVE_HI_S);
    if (cook(p, k, minCook).yolk >= yolkTarget) return { t: minCook, reachable: false };
    return { t: bisectFor(p, k, yolkTarget, false, SOLVE_LO_S, SOLVE_HI_S), reachable: true };
  }
  // The heat off: scan, then bisect inside the first step that crosses.
  const heatOff = p.setup.startMode === 'cold' ? p.setup.timeToBoil_s : 0;
  const times: number[] = []; const yolks: number[] = []; const whites: number[] = [];
  for (let t = SOLVE_LO_S; t <= heatOff + STANDING_HORIZON_S; t += SCAN_STEP_S) {
    const r = cook(p, k, t);
    times.push(t); yolks.push(r.yolk); whites.push(r.white);
  }
  const crossing = (vals: number[], target: number, white: boolean): number => {
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] < target) continue;
      if (i === 0) return times[0];
      return bisectFor(p, k, target, white, times[i - 1], times[i]);
    }
    return -1;
  };
  const whiteCook = crossing(whites, k.whiteTarget, true);
  const yolkCook = crossing(yolks, yolkTarget, false);
  let peak = 0;
  for (let i = 1; i < yolks.length; i++) if (yolks[i] > yolks[peak]) peak = i;
  const minCook = whiteCook > 0 ? whiteCook : times[peak];
  if (whiteCook < 0 || yolkCook < 0) {
    const knee = crossing(yolks, STANDING_KNEE * yolks[peak], false);
    return { t: knee > 0 ? knee : times[peak], reachable: false };
  }
  if (cook(p, k, minCook).yolk >= yolkTarget) return { t: minCook, reachable: false };
  return { t: Math.max(yolkCook, whiteCook), reachable: true };
}

/** The seconds between the doneness words either side of the target: the
 *  smaller of the two gaps when the target is a word, the gap it sits in
 *  when it lies between two. A word the pan cannot reach gives no gap. */
interface Threshold { gap: number; below: number; above: number }

function thresholdOf(ch: Choices, k: Consts, at: number): Threshold {
  const levels = DONENESS_ANCHORS.map((a) => a.level);
  const timeAt = (level: number): Solved => solve({ ...ch, level }, k);
  let lowerLevel = -1; let upperLevel = -1;
  for (const l of levels) {
    if (l < ch.level - 1e-9) lowerLevel = l;
    if (l > ch.level + 1e-9 && upperLevel < 0) upperLevel = l;
  }
  const onWord = levels.some((l) => Math.abs(l - ch.level) < 1e-9);
  const lower = lowerLevel >= 0 ? timeAt(lowerLevel) : null;
  const upper = upperLevel >= 0 ? timeAt(upperLevel) : null;
  const below = lower !== null && lower.reachable ? at - lower.t : Number.NaN;
  const above = upper !== null && upper.reachable ? upper.t - at : Number.NaN;
  const ok = (x: number): boolean => Number.isFinite(x) && x > 0.5;
  let gap: number;
  if (onWord) {
    gap = ok(below) && ok(above) ? Math.min(below, above) : ok(below) ? below : ok(above) ? above : Number.NaN;
  } else {
    gap = ok(below) && ok(above) ? below + above : Number.NaN;
  }
  return { gap, below, above };
}

/* ========================================================== the variables */

type Change = (ch: Choices, k: Consts) => { ch: Choices; k: Consts };

interface Variable {
  name: string;
  kind: 'constant' | 'input' | 'numerics';
  /** Where the range comes from. */
  source: string;
  ends: [string, string];
  change: [Change, Change];
}

function constant(name: string, key: keyof Consts, lo: number, hi: number, source: string, show: (x: number) => string = String): Variable {
  const at = (v: number): Change => (ch, k) => ({ ch, k: { ...k, [key]: v } });
  return { name, kind: 'constant', source, ends: [show(lo), show(hi)], change: [at(lo), at(hi)] };
}

function numerics(name: string, key: keyof Consts, lo: number, hi: number): Variable {
  return { ...constant(name, key, lo, hi, 'numerical'), kind: 'numerics' };
}

const CONSTANTS: Variable[] = [
  {
    // Relative, so that at a learned alpha it moves by the same factor.
    name: 'ALPHA_DEFAULT', kind: 'constant', source: 'section 6: Buay 1.5-1.8e-7, as a factor', ends: ['x0.882', 'x1.059'],
    change: [(ch, k) => ({ ch, k: { ...k, alpha: k.alpha * 1.5 / 1.7 } }), (ch, k) => ({ ch, k: { ...k, alpha: k.alpha * 1.8 / 1.7 } })],
  },
  constant('YOLK_RADIUS_FRAC', 'yolkFrac', Math.cbrt(0.28), Math.cbrt(0.38), 'judgement: yolk 28-38% of volume', (x) => x.toFixed(3)),
  constant('Z_YOLK', 'zYolk', 4.54, 4.80, 'section 6: Vega CI'),
  constant('Z_WHITE', 'zWhite', 4.87, 5.55, 'section 6: Weijers 490-430 kJ/mol'),
  constant('WHITE_DOSE_TARGET', 'whiteTarget', 0.025, 0.1, 'judgement: a factor of two'),
  constant('RAMP_R', 'rampR', 2, 5, 'judgement'),
  constant('TAU_STANDING_SCALE', 'tauStandingScale', 0.6, 1.5, 'judgement: the lid, the pan; REF_S the same'),
  constant('STANDING_VOLUME_EXPONENT', 'standingExp', 0, 2 / 3, 'judgement', (x) => x.toFixed(2)),
  constant('H_AIR', 'hAir', 13.8, 16.3, 'section 6: convection + radiation'),
  constant('WET_SHELL_KG_M2', 'wetShell', 0.007, 0.030, 'section 6: 7-30 um'),
  constant('LATENT_HEAT_WATER', 'latent', 2.257e6, 2.283e6, 'section 6: 100-90 C', (x) => x.toExponential(3)),
  constant('C_WATER', 'cWater', 4180, 4216, 'judgement: water 20-100 C'),
  constant('C_EGG', 'cEgg', 3000, 3400, 'judgement'),
  constant('RHO_EGG', 'rhoEgg', 1070, 1100, 'section 6: s.g. 1.07-1.10'),
  constant('T_ICE_BATH_C', 'tIce', 0, 4, 'judgement'),
  constant('T_COLD_TAP_C', 'tColdTap', 5, 25, 'section 6: mains 5-25 C'),
  constant('T_ROOM_C', 'tRoom', 17, 23, 'judgement'),
  constant('TAU_PLUNGE', 'tauPlunge', 2, 8, 'judgement'),
  constant('TAU_DIP_RECOVERY', 'tauDip', 30, 180, 'judgement'),
  constant('EGG_CUP_OPENED_S', 'eggCupOpened', 60, 180, 'judgement'),
];

const NUMERICS: Variable[] = [
  numerics('MODE_COUNT', 'modeCount', 20, 80),
  numerics('DT_SIM', 'dt', 0.25, 1.0),
  numerics('CARRYOVER_WINDOW', 'carryover', 600, 1800),
];

function input(name: string, ends: [string, string], lo: (ch: Choices, k: Consts) => Choices, hi: (ch: Choices, k: Consts) => Choices): Variable {
  return {
    name, kind: 'input', source: 'a cook\'s plausible error', ends,
    change: [(ch, k) => ({ ch: lo(ch, k), k }), (ch, k) => ({ ch: hi(ch, k), k })],
  };
}

const roomOf = (ch: Choices, k: Consts): number => ch.room_C ?? k.tRoom;
const tapOf = (ch: Choices, k: Consts): number => ch.tap_C ?? k.tColdTap;

const INPUTS: Variable[] = [
  input('mass', ['-5 g', '+5 g'], (ch) => ({ ...ch, mass_g: ch.mass_g - 5 }), (ch) => ({ ...ch, mass_g: ch.mass_g + 5 })),
  input('fridge', ['2 C', '8 C'],
    (ch) => (ch.eggFrom === 'fridge' ? { ...ch, egg_C: 2 } : ch), (ch) => (ch.eggFrom === 'fridge' ? { ...ch, egg_C: 8 } : ch)),
  input('room', ['-3 C', '+3 C'], (ch, k) => ({ ...ch, room_C: roomOf(ch, k) - 3 }), (ch, k) => ({ ...ch, room_C: roomOf(ch, k) + 3 })),
  input('tap', ['-5 C', '+5 C'], (ch, k) => ({ ...ch, tap_C: tapOf(ch, k) - 5 }), (ch, k) => ({ ...ch, tap_C: tapOf(ch, k) + 5 })),
  input('water volume', ['-25%', '+25%'],
    (ch) => ({ ...ch, waterLitres: ch.waterLitres * 0.75 }), (ch) => ({ ...ch, waterLitres: ch.waterLitres * 1.25 })),
  input('egg count', ['-1', '+1'], (ch) => ({ ...ch, eggCount: Math.max(1, ch.eggCount - 1) }), (ch) => ({ ...ch, eggCount: ch.eggCount + 1 })),
  input('altitude', ['-300 m', '+300 m'],
    (ch) => ({ ...ch, altitude_m: ch.altitude_m - 300 }), (ch) => ({ ...ch, altitude_m: ch.altitude_m + 300 })),
  input('time to boil', ['-20%', '(none)'], (ch) => ({ ...ch, timeToBoil_s: ch.timeToBoil_s * 0.8 }), (ch) => ch),
];

const VARIABLES: Variable[] = [...CONSTANTS, ...INPUTS];

/* ===================================================== the reference cooks */

const BASE: Choices = {
  mass_g: 68, eggFrom: 'fridge', egg_C: 4, room_C: null, altitude_m: 0, startMode: 'hot', afterBoil: 'hold',
  cooling: 'ice', waterLitres: 2, eggCount: 2, tap_C: null, pan: 'tap', timeToBoil_s: 480, level: 0.41,
};

interface Ref { name: string; ch: Choices }

const COOKS: Ref[] = [
  { name: '1 fridge egg into boiling water, ice bath, jammy (the default pot)', ch: BASE },
  {
    name: '2 the owner: cold start kept boiling, 1 L, six 63 g eggs at a 17 C room, tap 18 C, boil 466 s, under the tap, 0.3',
    ch: {
      ...BASE, mass_g: 63, eggFrom: 'room', room_C: 17, startMode: 'cold', cooling: 'tap', waterLitres: 1,
      eggCount: 6, tap_C: 18, timeToBoil_s: 466, level: 0.3,
    },
  },
  {
    name: '3 cold start, heat off, lid on: fridge eggs, 1 L (off the 2 L anchor), boil 300 s, ice, jammy',
    ch: { ...BASE, startMode: 'cold', afterBoil: 'off', waterLitres: 1, timeToBoil_s: 300 },
  },
  { name: '4 boiling start, rested on the counter, fudgy', ch: { ...BASE, cooling: 'counter', level: 0.62 } },
  { name: '5 boiling start, the egg cup, soft', ch: { ...BASE, cooling: 'eggCup', level: 0.22 } },
  { name: '6 boiling start at 1500 m, ice bath, jammy', ch: { ...BASE, altitude_m: 1500 } },
];

/* ---------------------------------------------------------------- helpers */

const f1 = (x: number): string => (Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(1) : '   -');
const pad = (s: string, n: number): string => (s.length >= n ? s : s + ' '.repeat(n - s.length));
const lpad = (s: string, n: number): string => (s.length >= n ? s : ' '.repeat(n - s.length) + s);
const median = (xs: number[]): number => {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (v.length === 0) return Number.NaN;
  return v.length % 2 === 1 ? v[(v.length - 1) / 2] : 0.5 * (v[v.length / 2 - 1] + v[v.length / 2]);
};
const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]): number => {
  const m = mean(xs);
  return xs.length < 2 ? Number.NaN : Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
};

function moved(v: Variable, end: number, ch: Choices, k: Consts): number {
  return movedSolve(v, end, ch, k).t;
}

function movedSolve(v: Variable, end: number, ch: Choices, k: Consts): Solved {
  const c = v.change[end](ch, k);
  return solve(c.ch, c.k);
}

/* ============================================================ the check */

const started = performance.now();
console.log('== the restated cook against simulate() and solveCookTime(), at the defaults');
{
  let worstDose = 0; let worstTime = 0;
  for (const r of COOKS) {
    const p = potOf(r.ch, K0);
    const egg = eggFromMass(r.ch.mass_g / 1000);
    const sol = solveCookTime(egg, p.setup, { alpha_m2s: ALPHA_DEFAULT }, donenessFromSlider(r.ch.level));
    const theirs = simulate(egg, p.setup, { alpha_m2s: ALPHA_DEFAULT }, sol.result.cookTime_s);
    const mine = cook(p, K0, sol.result.cookTime_s);
    worstDose = Math.max(worstDose, Math.abs(Math.log10(mine.yolk / theirs.yolkDose_min)),
      Math.abs(Math.log10(mine.white / theirs.whiteDose_min)));
    worstTime = Math.max(worstTime, Math.abs(solve(r.ch, K0).t - sol.result.cookTime_s));
  }
  console.log(`  worst |log10 dose| difference at the app's time ${worstDose.toExponential(2)}; `
    + `worst |time| difference ${worstTime.toFixed(2)} s (the app bisects to 1 s, this to ${SOLVE_TOL} s)`);
}

/* ------------------------------------------- the reference: what each moves */

interface RefResult {
  base: Solved[];
  thr: Threshold[];
  /** [variable][end][cook]: the moved time minus the base, s. */
  delta: number[][][];
  /** [variable][end][cook]: whether the moved model still reaches the target. */
  reached: boolean[][][];
  /** [variable][end]: ln(alpha'/alpha) fitted on all six, and on cook 2. */
  fitAll: number[][];
  fitOwner: number[][];
  /** [variable][end][cook]: seconds left after each fit (moved minus refit). */
  leftAll: number[][][];
  leftOwner: number[][][];
  numerics: number[][][];
}

/** The base model's time against ln(alpha/ALPHA_DEFAULT), on a grid, per
 *  cook: what the refit interpolates. */
const U_LO = -0.45; const U_STEP = 0.01; const U_N = 91;

function curveOf(ch: Choices): number[] {
  const out: number[] = [];
  for (let i = 0; i < U_N; i++) out.push(Math.log(solve(ch, { ...K0, alpha: ALPHA_DEFAULT * Math.exp(U_LO + i * U_STEP) }).t));
  return out;
}

/** Catmull-Rom on the grid. */
function interp(curve: number[], u: number): number {
  const x = (u - U_LO) / U_STEP;
  const i = Math.max(1, Math.min(U_N - 3, Math.floor(x)));
  const s = x - i;
  const p0 = curve[i - 1]; const p1 = curve[i]; const p2 = curve[i + 1]; const p3 = curve[i + 2];
  return p1 + 0.5 * s * (p2 - p0 + s * (2 * p0 - 5 * p1 + 4 * p2 - p3 + s * (3 * (p1 - p2) + p3 - p0)));
}

function goldenMin(f: (u: number) => number, a0: number, b0: number): number {
  let a = a0; let b = b0;
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a); let d = a + g * (b - a);
  for (let it = 0; it < 80; it++) {
    if (f(c) < f(d)) b = d; else a = c;
    c = b - g * (b - a); d = a + g * (b - a);
  }
  return 0.5 * (a + b);
}

function reference(): RefResult {
  const base = COOKS.map((r) => solve(r.ch, K0));
  const thr = COOKS.map((r, i) => thresholdOf(r.ch, K0, base[i].t));
  const curves = COOKS.map((r) => curveOf(r.ch));
  const uMax = U_LO + (U_N - 1) * U_STEP;
  const delta: number[][][] = []; const reached: boolean[][][] = []; const fitAll: number[][] = []; const fitOwner: number[][] = [];
  const leftAll: number[][][] = []; const leftOwner: number[][][] = [];
  for (const v of VARIABLES) {
    const dv: number[][] = []; const rv: boolean[][] = []; const fa: number[] = []; const fo: number[] = [];
    const la: number[][] = []; const lo: number[][] = [];
    for (let end = 0; end < 2; end++) {
      const sols = COOKS.map((r) => movedSolve(v, end, r.ch, K0));
      const t = sols.map((x) => x.t);
      dv.push(t.map((x, i) => x - base[i].t));
      rv.push(sols.map((x) => x.reachable));
      const lt = t.map(Math.log);
      const u = goldenMin((uu) => curves.reduce((acc, cv, i) => acc + (interp(cv, uu) - lt[i]) ** 2, 0), U_LO + U_STEP, uMax - U_STEP);
      fa.push(u);
      la.push(t.map((x, i) => x - Math.exp(interp(curves[i], u))));
      const uo = goldenMin((uu) => (interp(curves[1], uu) - lt[1]) ** 2, U_LO + U_STEP, uMax - U_STEP);
      fo.push(uo);
      lo.push(t.map((x, i) => x - Math.exp(interp(curves[i], uo))));
    }
    delta.push(dv); reached.push(rv); fitAll.push(fa); fitOwner.push(fo); leftAll.push(la); leftOwner.push(lo);
  }
  const numericsDelta = NUMERICS.map((v) => [0, 1].map((end) => COOKS.map((r, i) => moved(v, end, r.ch, K0) - base[i].t)));
  return { base, thr, delta, reached, fitAll, fitOwner, leftAll, leftOwner, numerics: numericsDelta };
}

/** Worst |x| / threshold over cooks and ends. */
function worstRatio(x: number[][], thr: number[]): number {
  let w = 0;
  for (const e of x) e.forEach((d, i) => { w = Math.max(w, Math.abs(d) / thr[i]); });
  return w;
}

function verdictOf(before: number, after: number): string {
  if (before < 1) return 'negligible';
  return after >= 1 ? 'keep' : 'absorbed';
}

const needRef = run('reference') || run('grid') || run('eggs');
const ref = needRef ? reference() : null;

if (ref !== null && run('reference')) {
  const gaps = ref.thr.map((t) => t.gap);
  console.log('\n== 3. the threshold: seconds between the doneness words either side of each cook\'s target');
  COOKS.forEach((r, i) => {
    const b = ref.base[i];
    console.log(`  ${pad(r.name.slice(0, 2), 3)} recommended ${b.t.toFixed(1)} s${b.reachable ? '' : ' (target not reached: the white or the pan binds)'}; `
      + `word below ${f1(ref.thr[i].below)} s, above ${f1(ref.thr[i].above)} s; threshold ${ref.thr[i].gap.toFixed(1)} s`);
  });

  console.log('\n== 1. what each variable moves, one cook at a time: seconds of recommended time at each end of its range');
  COOKS.forEach((r, i) => {
    console.log(`\n${r.name}`);
    console.log(`   base ${ref.base[i].t.toFixed(1)} s, threshold ${gaps[i].toFixed(1)} s; * the moved model no longer reaches the target`);
    const order = VARIABLES.map((_, j) => j).sort((a, b) => Math.max(Math.abs(ref.delta[b][0][i]), Math.abs(ref.delta[b][1][i]))
      - Math.max(Math.abs(ref.delta[a][0][i]), Math.abs(ref.delta[a][1][i])));
    for (const j of order) {
      const v = VARIABLES[j];
      const lo = ref.delta[j][0][i]; const hi = ref.delta[j][1][i];
      if (Math.abs(lo) < 0.05 && Math.abs(hi) < 0.05) continue;
      const mark = (end: number): string => (ref.reached[j][end][i] ? ' ' : '*');
      console.log(`   ${pad(v.name, 25)} ${lpad(v.ends[0], 9)} ${lpad(f1(lo), 7)}${mark(0)}  ${lpad(v.ends[1], 9)} ${lpad(f1(hi), 7)}${mark(1)}  ${v.source}`);
    }
    const zero = order.filter((j) => Math.abs(ref.delta[j][0][i]) < 0.05 && Math.abs(ref.delta[j][1][i]) < 0.05).map((j) => VARIABLES[j].name);
    if (zero.length > 0) console.log(`   under 0.05 s either way: ${zero.join(', ')}`);
  });

  console.log('\n   numerics (worst |s| over the six cooks): finer than the app\'s should move nothing; coarser shows the margin');
  NUMERICS.forEach((v, j) => {
    const w = (end: number): string => {
      const xs = ref.numerics[j][end].map(Math.abs);
      const m = Math.max(...xs);
      return `${lpad(m.toFixed(2), 6)} s (cook ${xs.indexOf(m) + 1})`;
    };
    console.log(`   ${pad(v.name, 25)} at ${lpad(v.ends[0], 5)}: ${w(0)}   at ${lpad(v.ends[1], 5)}: ${w(1)}`);
  });
  console.log('   not in the cook at all: H_EFF and K_EGG (the Biot number only), EGG_VOLUME_COEFF and EGG_LENGTH_RATIO');
  console.log('   (the minor diameter only; a cook by mass never reads them), ALPHA_REL_SD (the prior\'s width).');
  console.log('   Definitional, not varied: TREF_YOLK_C, TREF_WHITE_C, YOLK_DOSE_RUNNY, YOLK_DOSE_HARD (they say what the');
  console.log('   words mean; the yolk offset the cook\'s answers teach is the same freedom).');

  console.log('\n== 2. what the time-scale absorbs');
  console.log('   alpha\'/alpha fitted on all six (least squares in log time), then on cook 2 alone; and the seconds');
  console.log('   left in each cook after it (moved model minus refit default model; cooks 1-6)');
  VARIABLES.forEach((v, j) => {
    for (let end = 0; end < 2; end++) {
      if (ref.delta[j][end].every((d) => Math.abs(d) < 0.05)) continue;
      const all = ref.leftAll[j][end].map((x) => lpad(f1(x), 6)).join(' ');
      const own = ref.leftOwner[j][end].map((x) => lpad(f1(x), 6)).join(' ');
      console.log(`   ${pad(v.name, 25)} ${lpad(v.ends[end], 9)}  six: x${Math.exp(ref.fitAll[j][end]).toFixed(3)} [${all}]`
        + `   cook 2: x${Math.exp(ref.fitOwner[j][end]).toFixed(3)} [${own}]`);
    }
  });

  console.log('\n== 4. the verdict: the worst |seconds| / threshold over the six cooks and both ends,');
  console.log('   before alpha, after alpha fitted on all six, after alpha fitted on cook 2 alone');
  console.log('   keep: above 1 after the six-cook alpha; absorbed: above 1 before, under after; negligible: under 1 before.');
  console.log('   For an input, "absorbed" means a cook who always makes that error has it learned away, not that it may go unasked.');
  VARIABLES.forEach((v, j) => {
    const before = worstRatio(ref.delta[j], gaps);
    const all = worstRatio(ref.leftAll[j], gaps);
    const own = worstRatio(ref.leftOwner[j], gaps);
    console.log(`   ${pad(v.name, 25)} ${pad(v.kind, 9)} ${lpad(before.toFixed(2), 6)} ${lpad(all.toFixed(2), 6)} ${lpad(own.toFixed(2), 6)}   `
      + `${pad(verdictOf(before, all), 10)} (on cook 2's alpha: ${verdictOf(before, own)})`);
  });
}

/* ============================================ 5. a grid of setups, locally */

if (run('grid') && ref !== null) {
  console.log('\n== 5. locally: the same, over a grid of setups at the default alpha');
  const masses = [53, 68, 76];
  const levels = [0.22, 0.41, 0.62];
  interface Cell { label: string; groups: string[]; ch: Choices; base: number; thr: number }
  const cells: Cell[] = [];
  let tried = 0;
  const add = (ch: Choices, label: string, groups: string[]): void => {
    tried += 1;
    const b = solve(ch, K0);
    if (!b.reachable) return;
    const thr = thresholdOf(ch, K0, b.t).gap;
    if (!Number.isFinite(thr)) return;
    cells.push({ label, groups, ch, base: b.t, thr });
  };
  for (const start of ['hot', 'cold'] as StartMode[]) for (const cooling of ['ice', 'tap', 'counter', 'eggCup'] as Cooling[]) {
    for (const mass_g of masses) for (const level of levels) {
      add({ ...BASE, startMode: start, cooling, mass_g, level }, `${start}/${cooling}/${mass_g} g/${level}`, [start, cooling]);
    }
  }
  // The heat off, where the pan is all the heat there is: a cold start, at
  // three volumes, each with a time to boil in proportion (240 s a litre).
  for (const litres of [1, 2, 3]) for (const mass_g of masses) for (const level of levels) {
    add({ ...BASE, startMode: 'cold', afterBoil: 'off', waterLitres: litres, timeToBoil_s: 240 * litres, mass_g, level },
      `off/${litres} L/${mass_g} g/${level}`, ['heat off']);
  }
  console.log(`   ${cells.length} reachable setups with a threshold, of ${tried}: kept boiling, start {hot, cold} x cooling`);
  console.log('   {ice, tap, counter, egg cup} x {53, 68, 76} g x {soft, jammy, fudgy}, 2 L, an eight-minute boil; and a cold');
  console.log('   start with the heat off and an ice bath, {1, 2, 3} L (240 s a litre to boil) x the same sizes and words.');
  console.log('   Fridge eggs, two of them, sea level. Threshold range '
    + `${Math.min(...cells.map((c) => c.thr)).toFixed(0)}-${Math.max(...cells.map((c) => c.thr)).toFixed(0)} s.`);
  console.log('   per variable: worst |s| / threshold and where; how many setups cross 1, and which; how many still cross');
  console.log('   after the alpha cook 2\'s refit gives for that change (section 2) is applied at the setup');
  for (const [j, v] of [...VARIABLES, ...NUMERICS].entries()) {
    let worst = 0; let where = '';
    let crosses = 0; let crossesAfter = 0;
    const by: Record<string, number> = {};
    for (const c of cells) {
      let r = 0; let rAfter = 0;
      for (let end = 0; end < 2; end++) {
        const t = moved(v, end, c.ch, K0);
        const d = Math.abs(t - c.base) / c.thr;
        r = Math.max(r, d);
        if (d >= 1 && j < VARIABLES.length) {
          const refit = solve(c.ch, { ...K0, alpha: ALPHA_DEFAULT * Math.exp(ref.fitOwner[j][end]) }).t;
          rAfter = Math.max(rAfter, Math.abs(t - refit) / c.thr);
        }
      }
      if (r > worst) { worst = r; where = c.label; }
      if (r >= 1) {
        crosses += 1;
        for (const g of c.groups) by[g] = (by[g] ?? 0) + 1;
      }
      if (rAfter >= 1) crossesAfter += 1;
    }
    const split = Object.entries(by).map(([key, n]) => `${key} ${n}`).join(', ');
    console.log(`   ${pad(v.name, 25)} ${lpad(worst.toFixed(2), 6)} at ${pad(where, 22)} crosses ${lpad(String(crosses), 2)}/${cells.length}`
      + `${split === '' ? '' : ` (${split})`}${crosses > 0 && j < VARIABLES.length ? `; after alpha ${crossesAfter}` : ''}`);
  }
}

/* ======================================================== 6. the owner's eggs */

/** A record's setup as the choices that would make it, with what the record
 *  cannot say taken as given: its room, its tap, its boiling point. */
function choicesOf(r: EggRecord): Choices {
  const s = r.setup;
  let lo = -500; let hi = 6000;
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (boilingPointAtAltitude(mid) > s.boiling_C) lo = mid; else hi = mid;
  }
  const tap = s.panStart_C ?? s.coolingWater_C ?? null;
  return {
    mass_g: r.egg.mass_g, eggFrom: s.eggFrom, egg_C: s.eggStart_C, room_C: s.ambient_C, altitude_m: 0.5 * (lo + hi),
    startMode: s.startMode, afterBoil: s.afterBoil, cooling: s.cooling, waterLitres: s.waterLitres, eggCount: s.eggCount,
    tap_C: tap, pan: s.startMode === 'cold' && s.panStart_C === undefined ? 'room' : 'tap',
    timeToBoil_s: s.timeToBoil_s, level: r.level,
  };
}

if (run('eggs') && filePath === null) {
  console.log('\n== 6. the owner\'s eggs: skipped, no file given (npm run sensitivity -- <imported.jsonl>)');
}

if (run('eggs') && filePath !== null && ref !== null) {
  const lines = readFileSync(filePath, 'utf8').split('\n').filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as { record: unknown });
  const records: EggRecord[] = [];
  for (const l of lines) {
    const f = readFitRecord(l.record);
    if (f !== null) records.push(f.record);
  }
  const mismatched = records.filter((r) => r.setup.panStart_C !== undefined && r.setup.coolingWater_C !== undefined
    && r.setup.panStart_C !== r.setup.coolingWater_C).length;
  console.log(`\n== 6. the owner's eggs: ${lines.length} records, ${records.length} read`
    + `${mismatched > 0 ? `, ${mismatched} whose pan and cooling water differ (the pan's taken)` : ''}`);

  // 6a. The probe readings against the model's centre at after_s.
  const probed = records.filter((r) => r.probe !== null);
  const residuals = (k: Consts): { at: number[]; peak: number[] } => {
    const at: number[] = []; const peak: number[] = [];
    for (const r of probed) {
      const reading = r.probe as { centre_C: number; after_s: number | null };
      const p = potOf(choicesOf(r), k);
      const out = cook(p, k, recordCookTime_s(r), reading.after_s ?? 0);
      if (reading.after_s !== null) at.push(reading.centre_C - out.probe_C);
      peak.push(reading.centre_C - out.peak_C);
    }
    return { at, peak };
  };
  const r0 = residuals(K0);
  console.log(`\n   6a. probe readings: ${probed.length} eggs with one, ${r0.at.length} with when it was asked for (after_s).`);
  console.log(`   reading minus the model's centre at after_s, default constants: mean ${f1(r0.at.length > 0 ? mean(r0.at) : Number.NaN)} C, `
    + `sd ${sd(r0.at).toFixed(2)} C, n ${r0.at.length}; against the model's peak instead: mean ${f1(mean(r0.peak))} C, sd ${sd(r0.peak).toFixed(2)} C`);
  const rl = residuals({ ...K0, alpha: ALPHA_LEARNED });
  console.log(`   at the learned alpha ${ALPHA_LEARNED.toExponential(2)}: mean ${f1(mean(rl.at))} C, sd ${sd(rl.at).toFixed(2)} C`);
  console.log('   negative is a yolk cooler, so softer, than the model said. Every constant that moves the mean by 0.05 C or more:');
  console.log('   (shift is the change in the mean residual; a positive shift is a constant that has the model predict cooler,');
  console.log('   that is softer, and so would account for yolks softer than predicted)');
  const quiet: string[] = [];
  for (const v of CONSTANTS) {
    const shifts = [0, 1].map((end) => mean(residuals(v.change[end](BASE, K0).k).at) - mean(r0.at));
    if (shifts.every((x) => Math.abs(x) < 0.05)) { quiet.push(v.name); continue; }
    const parts = [0, 1].map((end) => `${lpad(v.ends[end], 9)}: shift ${lpad(f1(shifts[end]), 5)} C`);
    console.log(`   ${pad(v.name, 25)} ${parts.join('   ')}`);
  }
  console.log(`   under 0.05 C either way: ${quiet.join(', ')}`);

  // 6b. Local sensitivities at each egg's own setup.
  const ownerFit = (j: number, end: number): number => Math.exp(ref.fitOwner[j][end]);
  for (const alpha of [ALPHA_DEFAULT, ALPHA_LEARNED]) {
    const k = { ...K0, alpha };
    const eggs = records.map((r) => {
      const ch = choicesOf(r);
      const b = solve(ch, k);
      return { ch, base: b.t, reachable: b.reachable, thr: thresholdOf(ch, k, b.t).gap };
    }).filter((e) => e.reachable && Number.isFinite(e.thr));
    console.log(`\n   6b. locally at each egg's own setup, alpha ${alpha.toExponential(2)}: ${eggs.length} of ${records.length} eggs `
      + `reachable with a threshold (median ${median(eggs.map((e) => e.thr)).toFixed(0)} s, `
      + `range ${Math.min(...eggs.map((e) => e.thr)).toFixed(0)}-${Math.max(...eggs.map((e) => e.thr)).toFixed(0)} s)`);
    console.log('   per variable over the eggs: largest and median |s| at the worse end; eggs where that crosses the threshold;');
    console.log('   then the same after the alpha that cook 2\'s refit gives for that change (section 2) is applied here');
    for (const [j, v] of VARIABLES.entries()) {
      const d: number[] = []; const left: number[] = []; let cross = 0; let crossLeft = 0;
      for (const e of eggs) {
        let worst = 0; let worstLeft = 0;
        for (let end = 0; end < 2; end++) {
          const c = v.change[end](e.ch, k);
          const t = solve(c.ch, c.k).t;
          const dt = t - e.base;
          if (Math.abs(dt) > Math.abs(worst)) worst = dt;
          if (Math.abs(dt) >= 0.05) {
            const refit = solve(e.ch, { ...k, alpha: alpha * ownerFit(j, end) }).t;
            if (Math.abs(t - refit) > Math.abs(worstLeft)) worstLeft = t - refit;
          }
        }
        d.push(Math.abs(worst)); left.push(Math.abs(worstLeft));
        if (Math.abs(worst) >= e.thr) cross += 1;
        if (Math.abs(worstLeft) >= e.thr) crossLeft += 1;
      }
      console.log(`   ${pad(v.name, 25)} largest ${lpad(Math.max(...d).toFixed(1), 6)}  median ${lpad(median(d).toFixed(1), 6)}  cross ${lpad(String(cross), 2)}/${eggs.length}`
        + `   after: largest ${lpad(Math.max(...left).toFixed(1), 6)}  median ${lpad(median(left).toFixed(1), 6)}  cross ${lpad(String(crossLeft), 2)}/${eggs.length}`);
    }
  }
}

console.log(`\n(${((performance.now() - started) / 1000).toFixed(0)} s)`);
