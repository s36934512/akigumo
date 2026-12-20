import {
    calculateAssociationDiff,
    calculateIntersections,
    applyAssociationChanges,
    getRegionTarget,
    planAssociationChanges,
} from "./association";

it.each([1, 2, 3])(
    "partitions all exact regions for %i concepts, including empty zones",
    (count) => {
        const idList = ["A", "B", "C"].slice(0, count);
        const draft = new Map(
            Array.from(
                { length: 2 ** count },
                (_, index) =>
                    [
                        String(index),
                        new Set(["D", ...idList.filter((_, i) => index & (1 << i))]),
                    ] as const,
            ),
        );
        const regionList = calculateIntersections(draft, idList);
        expect(regionList).toHaveLength(2 ** count);
        expect(regionList.flatMap((set) => [...set])).toEqual([...draft.keys()]);
        expect(regionList.every((set) => set.size === 1)).toBe(true);
        draft.delete("0");
        expect(calculateIntersections(draft, idList)[0].size).toBe(0);
    },
);

it("adds, replaces and clears only participating memberships, then derives the final diff", () => {
    const draft = new Map([["one", new Set(["A", "C", "D"])]]);
    function drop(mask: number, mode: "add" | "replace") {
        const target = getRegionTarget(["A", "B", "C"], mask, mode);
        return applyAssociationChanges(draft, planAssociationChanges(draft, ["one"], target));
    }
    const added = drop(3, "add");
    expect(added.get("one")).toEqual(new Set(["A", "B", "C", "D"]));
    expect(calculateIntersections(added, ["A", "B", "C"])[7].has("one")).toBe(true);
    expect(drop(0, "add")).toEqual(draft);
    expect(drop(0, "replace").get("one")).toEqual(new Set(["D"]));
    const replaced = drop(3, "replace");
    expect(replaced.get("one")).toEqual(new Set(["A", "B", "D"]));
    const changeList = calculateAssociationDiff(draft, replaced);
    expect(changeList).toEqual([
        { archiveId: "one", addConceptIdList: ["B"], removeConceptIdList: ["C"] },
    ]);
    expect(applyAssociationChanges(replaced, changeList, true)).toEqual(draft);
});
