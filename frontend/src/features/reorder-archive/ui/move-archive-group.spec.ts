import { moveArchiveGroup } from "./move-archive-group";

const originalList = ["a", "b", "c", "d", "e", "f"];

it.each([
    { selected: "", from: 1, to: 4, expected: "acdebf" },
    { selected: "db", from: 4, to: 1, expected: "aebcdf" },
    { selected: "bc", from: 1, to: 5, expected: "adefbc" },
    { selected: "cb", from: 2, to: 0, expected: "bcadef" },
    { selected: "db", from: 1, to: 4, expected: "acebdf" },
    { selected: "db", from: 3, to: 2, expected: "abdcef" },
    { selected: "fca", from: 5, to: 0, expected: "acfbde" },
    { selected: "fca", from: 0, to: 5, expected: "bdeacf" },
])(
    "moves $selected from $from to $to in placement order",
    ({ selected, from, to, expected }) => {
        const selectedSet = new Set(selected);
        expect(moveArchiveGroup(originalList, selectedSet, from, to)).toEqual([
            ...expected,
        ]);
        expect(originalList.join("")).toBe("abcdef");
        expect([...selectedSet].join("")).toBe(selected);
    },
);

it.each([
    [-1, 1],
    [0, 6],
    [1, 1],
    [1, 2],
    [2, 1],
    [1.5, 2],
    [NaN, 0],
])("ignores invalid or unchanged drops %i to %i", (from, to) => {
    expect(moveArchiveGroup(originalList, new Set(["b", "c"]), from, to)).toBe(
        originalList,
    );
});

it("refuses partial moves if a selected ID is absent", () => {
    expect(moveArchiveGroup(originalList, new Set(["a", "gone"]), 0, 4)).toBe(
        originalList,
    );
});
