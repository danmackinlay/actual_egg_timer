/**
 * The doneness words under the slider, one row or two (`src/ui/tickRows.ts`):
 * one row while every word clears its neighbour, two once any would not, and
 * the end words held on the slider in either.
 *
 * Zero dependencies: node:test + node:assert/strict only.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { TICK_GAP_PX, tickLayout } from '../src/ui/tickRows.ts';

/** The ticks' centres on a 360px page, as measured (`HANDOFF-26`): the
 *  slider from 0 to 328, its ticks inset 17px either side. */
const CENTRES = [17, 82, 138, 199, 311].map((x) => x - 17);
const LEFT = -17;
const RIGHT = 328 - 17;

test('words that clear their neighbours take one row, where they were', () => {
  const laid = tickLayout(CENTRES, [32, 26, 36, 34, 26], LEFT, RIGHT, TICK_GAP_PX);
  assert.equal(laid.twoRows, false);
  assert.deepEqual(laid.centres, CENTRES);
});

test('two words closer than the gap take two rows', () => {
  // Weich and Wachsweich, 3px apart.
  const laid = tickLayout(CENTRES, [44, 36, 70, 30, 30], LEFT, RIGHT, TICK_GAP_PX);
  assert.equal(laid.twoRows, true);
});

test('words that overlap take two rows', () => {
  const laid = tickLayout(CENTRES, [36, 56, 70, 28, 46], LEFT, RIGHT, TICK_GAP_PX);
  assert.equal(laid.twoRows, true);
});

test('exactly the gap is room enough', () => {
  const laid = tickLayout([0, 20], [10, 10], -100, 100, 10);
  assert.equal(laid.twoRows, false);
});

test('an end word is held on the slider, and the room is counted from there', () => {
  // A 60px word at the soft end would stick 13px past the slider's edge.
  const held = tickLayout([0, 80], [60, 20], -17, 300, TICK_GAP_PX);
  assert.deepEqual(held.centres, [13, 80]);
  assert.equal(held.twoRows, false);
  // Held inward, it now meets its neighbour.
  const meets = tickLayout([0, 50], [60, 20], -17, 300, TICK_GAP_PX);
  assert.equal(meets.centres[0], 13);
  assert.equal(meets.twoRows, true);
  // And the firm end alike.
  assert.equal(tickLayout([0, 300], [20, 40], -17, 317, TICK_GAP_PX).centres[1], 297);
});
