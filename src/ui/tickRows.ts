/**
 * Whether the doneness words under the slider take one row or two, from
 * where they sit and how wide they are drawn. The page measures; this
 * decides, so the rule is tested without a browser.
 */

/** The room, px, every word keeps from its neighbour in one row. Closer
 *  than this the words read as one, and the row breaks in two. */
export const TICK_GAP_PX = 6;

/** The words' layout: each word's centre, and whether they take two rows,
 *  the first, third and fifth word over the second and fourth. */
export interface TickLayout {
  centres: number[];
  twoRows: boolean;
}

/** Each word centred on its level (`centres`, px) unless that would carry
 *  it past an end of the slider (`left`, `right`), where it is held inside;
 *  then one row when every word clears its neighbour by `gap`, otherwise
 *  two, where each word has the room between every other level. */
export function tickLayout(
  centres: number[], widths: number[], left: number, right: number, gap: number,
): TickLayout {
  const held: number[] = [];
  for (let i = 0; i < centres.length; i += 1) {
    const half = widths[i] / 2;
    held.push(Math.max(left + half, Math.min(right - half, centres[i])));
  }
  let twoRows = false;
  for (let i = 1; i < held.length; i += 1) {
    const room = (held[i] - widths[i] / 2) - (held[i - 1] + widths[i - 1] / 2);
    if (room < gap) twoRows = true;
  }
  return { centres: held, twoRows: twoRows };
}
