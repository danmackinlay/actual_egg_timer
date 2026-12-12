/**
 * Help's Acknowledgements, from help-acknowledgements.json, which iOS
 * bundles too. A name, and where it links, is data, the same in every
 * language; what each one gave is a key, which `applyCopy` fills like any
 * other `data-copy`. Bundled into the page, so nothing is fetched for it.
 */

import THANKS from '../../help-acknowledgements.json' with { type: 'json' };

import { LANGUAGES } from '../core/copy.ts';
import { t } from './copy.ts';

interface Entry { name: string; url?: string; key?: string; language?: string }

/** Build the three lists once, before the words are first drawn: a `<dt>`
 *  for each name, linked in a new tab where it has an address, and a `<dd>`
 *  for what it gave. */
export function fillThanks(doc: Document): void {
  const groups: [string, readonly Entry[]][] = [
    ['thanksPeople', THANKS.people], ['thanksScience', THANKS.science], ['thanksSoftware', THANKS.software],
  ];
  for (const [id, entries] of groups) {
    const list = doc.getElementById(id);
    if (list === null || list.childElementCount > 0) continue;
    for (const entry of entries) {
      const dt = doc.createElement('dt');
      if (entry.url === undefined) dt.textContent = entry.name;
      else {
        const a = doc.createElement('a');
        a.href = entry.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = entry.name;
        dt.append(a);
      }
      const dd = doc.createElement('dd');
      if (entry.key !== undefined) dd.dataset['copy'] = entry.key;
      if (entry.language !== undefined) dd.dataset['thanksLanguage'] = entry.language;
      list.append(dt, dd);
    }
  }
}

/** Who checked which translation, in the words now active: the language by
 *  its own name, as the language menu has it. Again after a change of
 *  language, since `applyCopy` fills only what names a bare key. */
export function labelThanks(doc: Document): void {
  for (const dd of Array.from(doc.querySelectorAll<HTMLElement>('[data-thanks-language]'))) {
    const language = LANGUAGES.find((l) => l.tag === dd.dataset['thanksLanguage']);
    if (language !== undefined) dd.textContent = t('help.thanks.checked', { language: t(language.name) });
  }
}
