/// Whether the doneness words under the slider take one row or two, from
/// where they sit and how wide they are drawn: the screen measures, this
/// decides, as the web's `tickLayout` (src/ui/tickRows.ts) does.

/// The room, pt, every word keeps from its neighbour in one row. Closer
/// than this the words read as one, and the row breaks in two.
public let tickGapPt: Double = 6

/// The words' layout: each word's centre, and whether they take two rows,
/// the first, third and fifth word over the second and fourth.
public struct TickLayout: Equatable, Sendable {
    public let centres: [Double]
    public let twoRows: Bool
}

/// Each word centred on its level (`centres`) unless that would carry it
/// past an end of the row (`left`, `right`), where it is held inside; then
/// one row when every word clears its neighbour by `gap`, otherwise two,
/// where each word has the room between every other level.
public func tickLayout(
    centres: [Double], widths: [Double], left: Double, right: Double, gap: Double
) -> TickLayout {
    var held: [Double] = []
    for i in centres.indices {
        let half = widths[i] / 2
        held.append(max(left + half, min(right - half, centres[i])))
    }
    var twoRows = false
    for i in held.indices.dropFirst() {
        let room = (held[i] - widths[i] / 2) - (held[i - 1] + widths[i - 1] / 2)
        if room < gap { twoRows = true }
    }
    return TickLayout(centres: held, twoRows: twoRows)
}
