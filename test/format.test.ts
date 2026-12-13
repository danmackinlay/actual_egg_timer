/**
 * Locale formatting: numbers, times of day, the plural rule with visible
 * decimals, the formatting locale each app derives, and Czech formatting end
 * to end through the web's own renderer with a pseudo-Czech catalogue - Czech's
 * plural rule and Czech numbers, and no Czech words.
 *
 * `fixtures/format.json` holds the Swift app to the same answers; this file
 * says what the answers ARE, in the cases a person would check by eye.
 *
 * Zero dependencies: node:test + node:assert/strict only.
 */

// Before anything reads the clock: the time-of-day tests read local hours.
process.env['TZ'] = 'UTC';

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { parseCatalogue, pluralCategory, render } from '../src/core/copy.ts';
import {
  countDecimals, formatCount, formatNumber, formatTimeOfDay, formattingLocale, roundTo, unpadHour,
} from '../src/core/format.ts';
import type { SousVideEstimate } from '../src/core/sousvide.ts';
import { forceFormatLocale, formatLocale, t, useCatalogue } from '../src/ui/copy.ts';
import { show, useUnits } from '../src/ui/units.ts';
import { spokenClock } from '../src/ui/countdown.ts';
import { sousVideCopy } from '../src/ui/sousvide.ts';
import { english } from '../tools/copyNotes.ts';
import { asRead } from '../tools/text.ts';

const NBSP = ' ';
const NNBSP = ' ';

/** A 58 °C bath's answer, near enough: most of a day, bound by the white. */
const BATH: SousVideEstimate = {
  bath_C: 58, equilibrate_s: 1500, yolkHold_s: 3000, whiteHold_s: 80260, total_s: 81760, whiteBound: true,
};

// Node reports its own navigator.language, which may be en-US and so start in
// Imperial; these tests read metric, by choice.
useUnits('metric');

const EN = parseCatalogue(JSON.parse(readFileSync('copy/en.json', 'utf8')));
const PSEUDO = parseCatalogue(JSON.parse(readFileSync('test/pseudo-cs.json', 'utf8')), EN);

// --------------------------------------------------------------------------
// 1. numbers
// --------------------------------------------------------------------------

test('numbers in each supported locale: the separators, the grouping, the precision', () => {
  assert.equal(formatNumber('en-US', 1234.5, 1), '1,234.5');
  assert.equal(formatNumber('en-GB', 1234.5, 1), '1,234.5');
  assert.equal(formatNumber('cs-CZ', 1234.5, 1), `1${NBSP}234,5`, 'Czech groups with a no-break space');
  assert.equal(formatNumber('cs-CZ', 2.4, 1), '2,4');
  assert.equal(formatNumber('cs-CZ', 2, 2), '2,00', 'the precision is the caller\'s, not the locale\'s');
  assert.equal(formatNumber('en-US', 16400, 0), '16,400');
  assert.equal(formatNumber('cs-CZ', -1300, 0), `-1${NBSP}300`);
});

test('the rounding is ours: halves up, on the decimal, and never a signed zero', () => {
  assert.equal(roundTo(2.45, 1), 2.5);
  assert.equal(roundTo(-2.5, 0), -2, 'halves go up, as in units.ts');
  assert.ok(Object.is(roundTo(-0.4, 0), 0), 'no -0');
  assert.equal(formatNumber('en-US', -0.004, 2), '0.00');
  assert.equal(formatNumber('en-US', -0, 0), '0');
});

test('a count shows the decimals it has, up to three', () => {
  assert.equal(countDecimals(2), 0);
  assert.equal(countDecimals(1.5), 1);
  assert.equal(countDecimals(0.125), 3);
  assert.equal(countDecimals(1.0004), 0, 'rounded to three first');
  assert.equal(formatCount('cs-CZ', 1.5), '1,5');
  assert.equal(formatCount('en-US', 1234567), '1,234,567');
});

// --------------------------------------------------------------------------
// 2. times of day
// --------------------------------------------------------------------------

test('a time of day follows the locale\'s clock', () => {
  const at = (h: number, m: number): number => h * 3600 + m * 60;
  assert.equal(formatTimeOfDay('en-US', at(15, 5), false), `3:05${NNBSP}PM`);
  assert.equal(formatTimeOfDay('en-GB', at(15, 5), false), '15:05');
  assert.equal(formatTimeOfDay('cs-CZ', at(15, 5), false), '15:05');
  assert.equal(formatTimeOfDay('en-GB', at(8, 47), false), '8:47', 'the hour is never zero-padded, even in en-GB');
  assert.equal(formatTimeOfDay('cs-CZ', at(8, 47), false), '8:47');
  assert.equal(formatTimeOfDay('en-US', at(7, 41) + 12, true), `7:41:12${NNBSP}AM`);
  assert.equal(formatTimeOfDay('en-GB', at(7, 41) + 12, true), '7:41:12');
});

test('the space before AM and PM is U+202F in both apps, whatever V8 prints', () => {
  const raw = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' }).format(0);
  assert.match(raw, /12:00[  ]AM/, 'Intl prints one of the two');
  assert.equal(formatTimeOfDay('en-US', 0, false), `12:00${NNBSP}AM`);
});

test('a device\'s own 12/24-hour setting rides along as -u-hc-', () => {
  assert.equal(formatTimeOfDay('en-US-u-hc-h23', 15 * 3600 + 5 * 60, false), '15:05');
  assert.equal(formatTimeOfDay('en-GB-u-hc-h12', 15 * 3600 + 5 * 60, false), `3:05${NNBSP}pm`);
});

test('no time of day zero-pads its hour, in any locale; minutes and seconds keep two digits', () => {
  const at = (h: number, m: number): number => h * 3600 + m * 60;
  for (const locale of ['en-GB', 'en-CZ', 'en-DE', 'cs-CZ', 'cs', 'en-US-u-hc-h23']) {
    assert.equal(formatTimeOfDay(locale, at(9, 5), false), '9:05', locale);
    assert.equal(formatTimeOfDay(locale, at(0, 5), false), '0:05', `${locale} midnight`);
    assert.equal(formatTimeOfDay(locale, at(15, 5), false), '15:05', locale);
    assert.equal(formatTimeOfDay(locale, at(9, 5) + 9, true), '9:05:09', locale);
  }
  assert.equal(formatTimeOfDay('en-US', at(9, 5), false), `9:05${NNBSP}AM`, '12-hour English was never padded');
  assert.equal(formatTimeOfDay('en-GB-u-hc-h12', at(9, 5), false), `9:05${NNBSP}am`);
  assert.equal(unpadHour('09:05'), '9:05');
  assert.equal(unpadHour('00:05'), '0:05');
  assert.equal(unpadHour('0:05'), '0:05', 'one digit is left alone');
  assert.equal(unpadHour('10:05'), '10:05');
  assert.equal(unpadHour(`a${NNBSP}09:05`), `a${NNBSP}9:05`, 'a day period before the hour');
});

// --------------------------------------------------------------------------
// 3. the plural rule, with the decimals a number is shown with
// --------------------------------------------------------------------------

test('the rules agree with Intl.PluralRules when the decimals are given', () => {
  for (const locale of ['en', 'cs']) {
    for (const n of [0, 1, 2, 3, 5, 21, 1.5, 0.5, 12.5]) {
      for (const v of [0, 1, 2]) {
        if (roundTo(n, v) !== n) continue;
        const intl = new Intl.PluralRules(locale, { minimumFractionDigits: v, maximumFractionDigits: v });
        assert.equal(pluralCategory(locale, n, v), intl.select(n), `${locale} ${n} to ${v}`);
      }
    }
  }
});

test('"2,00 l" is Czech many, and "1.0" is English other: CLDR counts visible decimals', () => {
  assert.equal(pluralCategory('cs', 2, 2), 'many');
  assert.equal(pluralCategory('cs', 2, 0), 'few');
  assert.equal(pluralCategory('en', 1, 1), 'other');
  assert.equal(render(PSEUDO, 'format.litres', { value: { value: 2, decimals: 2 } }, 'cs-CZ'), '2,00 [l:many]');
  assert.equal(render(PSEUDO, 'format.litres', { value: { value: 2, decimals: 0 } }, 'cs-CZ'), '2 [l:few]');
  assert.equal(render(PSEUDO, 'format.litres', { value: 1.5 }, 'cs-CZ'), '1,5 [l:many]');
});

// --------------------------------------------------------------------------
// 4. the formatting locale
// --------------------------------------------------------------------------

test('the formatting locale is the UI language in the device\'s region', () => {
  assert.equal(formattingLocale('en', 'GB', null), 'en-GB');
  assert.equal(formattingLocale('en', 'DE', null), 'en-DE', 'English words, German numbers');
  assert.equal(formattingLocale('cs', 'CZ', null), 'cs-CZ');
  assert.equal(formattingLocale('en', null, null), 'en');
  assert.equal(formattingLocale('en-x-1750', 'US', null), 'en-US', 'a register is not a format');
  assert.equal(formattingLocale('en', 'au', 'h23'), 'en-AU-u-hc-h23');
  assert.equal(formattingLocale('en', 'GBR', null), 'en', 'not a region');
});

test('a Czech UI formats as Czech wherever the device is; an English one follows the region', () => {
  assert.equal(formattingLocale('cs', 'US', null), 'cs-CZ', 'Czech has one convention of its own');
  assert.equal(formattingLocale('cs', 'GB', null), 'cs-CZ');
  assert.equal(formattingLocale('cs', null, null), 'cs-CZ');
  assert.equal(formattingLocale('cs', 'US', 'h12'), 'cs-CZ-u-hc-h12', 'the device\'s own clock setting still rides along');
  assert.equal(formattingLocale('en', 'CZ', null), 'en-CZ', 'English has many, so the region decides');
  assert.equal(formatNumber(formattingLocale('cs', 'US', null), 1234.5, 1), `1${NBSP}234,5`);
  assert.equal(formatNumber(formattingLocale('cs', 'GB', null), 2.4, 1), '2,4');
  assert.equal(formatNumber(formattingLocale('en', 'DE', null), 2.4, 1), '2,4', 'F4\'s en-DE stands');
  assert.equal(formatNumber(formattingLocale('en', 'CZ', null), 1234.5, 1), `1${NBSP}234,5`);
  assert.equal(formatTimeOfDay(formattingLocale('en', 'CZ', null), 9 * 3600 + 5 * 60, false), '9:05',
    'en-CZ: the web printed 09:05 and iOS 9:05; both print 9:05');
});

test('a German UI writes German numbers abroad, and Swiss ones in Switzerland', () => {
  assert.equal(formattingLocale('de', 'DE', null), 'de-DE');
  assert.equal(formattingLocale('de', 'AU', null), 'de-DE', 'German words, German numbers, not the region\'s English');
  assert.equal(formattingLocale('de', 'US', 'h12'), 'de-DE-u-hc-h12');
  assert.equal(formattingLocale('de', null, null), 'de-DE');
  assert.equal(formattingLocale('de', 'ch', null), 'de-CH', 'Switzerland writes its own');
  assert.equal(formattingLocale('de', 'LI', null), 'de-LI');
  assert.equal(formattingLocale('de', 'AT', null), 'de-DE', 'Intl and Foundation disagree on de-AT');
  assert.equal(formatNumber(formattingLocale('de', 'US', null), 1234.5, 1), '1.234,5');
  assert.equal(formatNumber(formattingLocale('de', 'CH', null), 1234.5, 1), '1\'234.5');
  assert.equal(formatNumber(formattingLocale('de', 'AT', null), 1234.5, 1), '1.234,5');
  assert.equal(formatTimeOfDay(formattingLocale('de', 'US', null), 15 * 3600 + 5 * 60, false), '15:05');
});

// --------------------------------------------------------------------------
// 5. English, through the web's renderer
// --------------------------------------------------------------------------

test('the screen reader hears "1 second", never "1 seconds"', () => {
  useCatalogue(EN);
  forceFormatLocale('en-GB');
  try {
    const seconds = (n: number, form: string): string => english('spoken.seconds', { seconds: n }, form);
    const clock = (m: number, mForm: string, s: number, sForm: string): string =>
      english('spoken.minutesSeconds', { minutes: english('spoken.minutes', { minutes: m }, mForm), seconds: seconds(s, sForm) });
    assert.equal(spokenClock(1), seconds(1, 'one'));
    assert.equal(spokenClock(45), seconds(45, 'other'));
    assert.equal(spokenClock(61), clock(1, 'one', 1, 'one'));
    assert.equal(spokenClock(677), clock(11, 'other', 17, 'other'));
    assert.equal(spokenClock(120), clock(2, 'other', 0, 'other'), 'as before: the seconds are always said');
  } finally {
    forceFormatLocale(null);
  }
});

test('English numbers and clocks by region', () => {
  useCatalogue(EN);
  try {
    forceFormatLocale('en-US');
    assert.equal(asRead(show('altitude', 1500)), asRead(english('format.metres', { value: '1,500' })));
    forceFormatLocale('en-GB');
    assert.equal(asRead(show('water', 2)), asRead(english('format.litres', { value: '2.00' })), 'unchanged');
  } finally {
    forceFormatLocale(null);
  }
});

// --------------------------------------------------------------------------
// 6. Czech formatting, end to end, with no Czech words
// --------------------------------------------------------------------------

test('forced to cs-CZ, the web renders the pseudo catalogue with Czech numbers and clock', () => {
  useCatalogue(PSEUDO);
  forceFormatLocale('cs-CZ');
  try {
    assert.equal(formatLocale(), 'cs-CZ');
    assert.equal(show('water', 1.5), '1,50 [l:many]', 'fractional litres are many');
    assert.equal(show('altitude', 1250), `1${NBSP}250 [m]`);
    assert.equal(asRead(show('boilingPoint', 99.74)), asRead(english('format.celsius', { value: '99,7' })), 'a key the pseudo lacks falls back, numbers stay Czech');
    assert.equal(spokenClock(1), '1 [s:one]');
    assert.equal(spokenClock(3 * 60 + 2), '3 [min:few] + 2 [s:few]');
    assert.equal(spokenClock(5 * 60 + 21), '5 [min:other] + 21 [s:other]');
    assert.equal(t('learned.tuned', { eggs: 1.5 }), '[tuned] 1,5 [eggs:many]');

    // Wednesday 1 October 2025, 15:05 UTC, and 81,760 s earlier is 16:22:20
    // the day before.
    const copy = sousVideCopy(BATH, Date.UTC(2025, 9, 1, 15, 5));
    // The duration and the bath's temperature are keys the pseudo lacks: English words, Czech numbers.
    const duration = english('duration.hoursMinutes', { hours: 22, minutes: 43 });
    assert.equal(asRead(copy.subline), asRead(`[subline] 16:22 · ${duration} · ${english('format.celsius', { value: '58' })}`));
    assert.equal(copy.headline, english('sousvide.start.yesterday'), 'a key the pseudo lacks is English');
  } finally {
    forceFormatLocale(null);
    useCatalogue(EN);
  }
});

test('a weekday comes from the catalogue, in both apps', () => {
  useCatalogue(PSEUDO);
  forceFormatLocale('cs-CZ');
  try {
    // Four days before Wednesday 1 October 2025 is Saturday.
    const now = Date.UTC(2025, 9, 1, 12, 0);
    const est = { ...BATH, total_s: 4 * 86400 };
    assert.equal(sousVideCopy(est, now).headline, '[last] [saturday]');
  } finally {
    forceFormatLocale(null);
    useCatalogue(EN);
  }
});
