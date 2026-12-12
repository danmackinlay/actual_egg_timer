import Testing
@testable import EggTimerApp

/// The doneness words under the slider, one row or two (`tickLayout`): one
/// row while every word clears its neighbour, two once any would not, and
/// the end words held inside the row in either; as test/tickRows.test.ts.
struct TickRowsTests {
    /// The levels' centres on a 335pt row: the ends at its edges, where
    /// they are held flush.
    let centres: [Double] = [0, 14 + 0.22 * 307, 14 + 0.41 * 307, 14 + 0.62 * 307, 335]

    @Test func wordsThatClearTheirNeighboursTakeOneRow() {
        let laid = tickLayout(centres: centres, widths: [34, 26, 38, 36, 28], left: 0, right: 335, gap: tickGapPt)
        #expect(!laid.twoRows)
        #expect(laid.centres == [17, centres[1], centres[2], centres[3], 321])
    }

    @Test func wordsCloserThanTheGapTakeTwoRows() {
        let laid = tickLayout(centres: centres, widths: [44, 36, 70, 30, 30], left: 0, right: 335, gap: tickGapPt)
        #expect(laid.twoRows)
    }

    @Test func exactlyTheGapIsRoomEnough() {
        #expect(!tickLayout(centres: [0, 20], widths: [10, 10], left: -100, right: 100, gap: 10).twoRows)
    }

    @Test func anEndWordHeldInsideMeetsItsNeighbour() {
        let laid = tickLayout(centres: [0, 50], widths: [60, 20], left: -17, right: 300, gap: tickGapPt)
        #expect(laid.centres[0] == 13)
        #expect(laid.twoRows)
    }
}
