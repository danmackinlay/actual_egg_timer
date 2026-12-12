/**
 * The web app's words: which catalogue is active, loading it, and the two
 * calls everything else uses - `t` for a key, `tRef` for what core returned.
 * And the locale its numbers and times are written in, which is the UI's
 * language in the browser's region (`formattingLocale` in core).
 *
 * The catalogue is `copy/<locale>.json`, fetched at boot beside the scripts.
 * `index.html` carries no English of its own: its text nodes are marked
 * `data-copy="key"` and filled in here, so the page and the scripts cannot
 * disagree about a word, and neither can this app and the iOS one, which
 * bundles the same files.
 */

import {
  type Catalogue, type CopyArgs, type CopyArgsOf, type CopyKey, type CopyRef, DEFAULT_LANGUAGE, catalogueChain, parseCatalogue,
  render, renderRef, systemLanguage,
} from '../core/copy.ts';
import { formatTimeOfDay, formattingLocale } from '../core/format.ts';
import { request } from './idle.ts';
import { LANGUAGE_TAGS, linkedLanguage } from './settings.ts';

/** The language on screen, and the catalogues that render it. */
let active: { language: string; catalogue: Catalogue } | null = null;

/** Every chain of catalogues fetched so far, so a language picked twice is
 *  fetched once. English is the fallback beneath every other. */
const fetched = new Map<string, Promise<Catalogue>>();

async function fetchCatalogue(locale: string, fallback: Catalogue | null): Promise<Catalogue> {
  const response = await request(`copy/${locale}.json`);
  if (!response.ok) throw new Error(`copy/${locale}.json: ${response.status}`);
  return parseCatalogue(await response.json(), fallback);
}

/** A chain of catalogues, the first consulted first (`catalogueChain`), each
 *  fetched over the rest. */
function catalogueFor(chain: readonly string[]): Promise<Catalogue> {
  const id = chain.join(' > ');
  let promise = fetched.get(id);
  if (promise === undefined) {
    promise = chain.length === 1
      ? fetchCatalogue(chain[0], null)
      : catalogueFor(chain.slice(1)).then((below) => fetchCatalogue(chain[0], below));
    // A failed fetch is not remembered: the next ask tries again.
    promise.catch(() => fetched.delete(id));
    fetched.set(id, promise);
  }
  return promise;
}

/**
 * Fetch the catalogues that render a language, English beneath them for any
 * key they lack: `en-x-1750` over `en`, and in an American browser `en-US`
 * over `en`, the few words an American kitchen says differently. The browser
 * tells a page one language tag, `navigator.language`, and REGION is its
 * region, so that is the region the words follow. A catalogue that cannot be
 * fetched falls back to English whole, rather than leave the page without
 * words.
 *
 * A cook who never chose reads SYSTEM_LANGUAGE. The cook can pick another in
 * Settings, and the units switch can move an English cook into the English of
 * 1750 (`languageAfterFlip` in settings.ts, LANGUAGE.md section 6); `main.ts` loads the
 * one they last had, and the page calls this again to change it in place,
 * re-rendering what it drew.
 */
export async function loadCopy(language: string = DEFAULT_LANGUAGE): Promise<Catalogue> {
  const chain = catalogueChain(language, [], REGION);
  try {
    active = { language: language, catalogue: await catalogueFor(chain) };
  } catch (error) {
    if (chain.length === 1) throw error;
    active = { language: 'en', catalogue: await catalogueFor(['en']) };
  }
  return active.catalogue;
}

/** Install a catalogue already in hand - for a test, or a second language. */
export function useCatalogue(catalogue: Catalogue): void {
  active = { language: catalogue.locale, catalogue: catalogue };
}

function catalogue(): Catalogue {
  if (active === null) throw new Error('copy used before loadCopy()');
  return active.catalogue;
}

/** The language on screen, `en` or `en-x-1750`, for `<html lang>`, the
 *  picker and the record's `lang`: never an overlay's tag, which only says
 *  which words an English page uses. */
export function activeLocale(): string {
  if (active === null) throw new Error('copy used before loadCopy()');
  return active.language;
}

/** The region in the browser's language tag - the `US` in `en-US` - or null
 *  when the tag names none. It decides how numbers and times are written, and
 *  (in `units.ts`) which carton's size classes to offer, which system a cook
 *  starts in, and which Imperial unit water is in. */
function browserRegion(): string | null {
  try {
    return new Intl.Locale(navigator.language).region ?? null;
  } catch {
    return null;
  }
}

/** Fixed for the life of the page. */
export const REGION = browserRegion();

/** The browser's languages, most wanted first: `navigator.languages`, or
 *  its one tag where it gives no list. */
function browserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  const list = navigator.languages;
  if (Array.isArray(list) && list.length > 0) return list;
  return typeof navigator.language === 'string' ? [navigator.language] : [];
}

/** The language a cook who never chose one reads, "System" in the picker:
 *  the first of the browser's languages the app offers, or English
 *  (`systemLanguage` in core). Fixed for the life of the page, as the
 *  browser's languages are until it reloads it. */
export const SYSTEM_LANGUAGE = systemLanguage(browserLanguages());

/** The language the page's address asks for (`linkedLanguage`), or null.
 *  The app takes it as the cook's pick, once, at boot (app.ts). */
export const LINK_LANGUAGE = typeof location === 'undefined' ? null : linkedLanguage(location.search, LANGUAGE_TAGS);

let forcedFormatLocale: string | null = null;

/**
 * The locale numbers and times are written in: the UI's language, in the
 * browser's region - `en-GB` for an English page in Britain, `en-DE` for one
 * in Germany, which writes "2,4". A browser does not report a 12/24-hour
 * preference of its own, so the region's convention stands.
 */
export function formatLocale(): string {
  return forcedFormatLocale ?? formattingLocale(activeLocale(), REGION, null);
}

/** Pin the formatting locale, or `null` to derive it again. For tests: it is
 *  how a test proves Czech formatting end to end with no Czech words. */
export function forceFormatLocale(tag: string | null): void {
  forcedFormatLocale = tag;
}

/** A message, rendered: a key of the catalogue, with exactly its arguments. */
export function t<K extends CopyKey>(key: K, ...args: CopyArgsOf<K>): string {
  return render(catalogue(), key, args[0] ?? {}, formatLocale());
}

/** A message whose key core chose from several, rendered with every argument
 *  any of them takes: the compiler cannot know which key comes, so which of
 *  the arguments it uses is held by the tests. */
export function tChosen(key: CopyKey, args: CopyArgs): string {
  return render(catalogue(), key, args, formatLocale());
}

/** What core returned, rendered, with any arguments only the app can supply. */
export function tRef(ref: CopyRef, extra: CopyArgs = {}): string {
  return renderRef(catalogue(), ref, extra, formatLocale());
}

/** A wall-clock time, in this browser's time zone and the formatting
 *  locale's clock: "3:05 PM", "15:05". Not the countdown, which is a
 *  duration and is built as m:ss everywhere. */
export function timeOfDay(ms: number): string {
  const d = new Date(ms);
  const seconds = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  return formatTimeOfDay(formatLocale(), seconds, false);
}

/** Fill every `data-copy` element in the document, and say which language the
 *  document is in: `en`, or `en-x-1750` for the English of 1750, whose
 *  private-use subtag BCP 47 allows in `lang`.
 *
 *  A text with a long s (the 1750 title, and only that: LANGUAGE.md section
 *  6) is drawn with it and named without it, because a screen reader
 *  announces the letter and search does not match it. */
export function applyCopy(doc: Document): void {
  doc.documentElement.lang = activeLocale();
  for (const node of Array.from(doc.querySelectorAll<HTMLElement>('[data-copy]'))) {
    // A key read from the page, which copy.test.ts holds to the catalogue.
    const key = node.dataset['copy'] as CopyKey | undefined;
    if (key === undefined) continue;
    const text = t(key);
    if (node.hasAttribute('data-copy-links')) fillWithLinks(node, text);
    else node.textContent = text;
    if (text.includes(LONG_S)) {
      node.setAttribute('aria-label', withoutLongS(text));
      node.dataset['copyLabel'] = '';
    } else if (node.dataset['copyLabel'] !== undefined) {
      node.removeAttribute('aria-label');
      delete node.dataset['copyLabel'];
    }
  }
}

const LONG_S = '\u017f';

/** A text as it is read aloud: every long s an s. */
function withoutLongS(text: string): string {
  return text.split(LONG_S).join('s');
}

/** A catalogue text whose `[label](https://…)` pieces become links, and
 *  everything else plain text. Only https links are made, and every one opens
 *  in a new tab without the opener; anything else stays as the literal text.
 *  No HTML from the catalogue is ever parsed. */
function fillWithLinks(node: HTMLElement, text: string): void {
  node.textContent = '';
  const link = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;
  let at = 0;
  for (const m of text.matchAll(link)) {
    const start = m.index ?? 0;
    if (start > at) node.append(text.slice(at, start));
    const a = node.ownerDocument.createElement('a');
    a.href = m[2];
    a.textContent = m[1];
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    node.append(a);
    at = start + m[0].length;
  }
  if (at < text.length) node.append(text.slice(at));
}
