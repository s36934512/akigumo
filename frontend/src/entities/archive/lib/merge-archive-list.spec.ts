import { mergeArchiveList } from "./merge-archive-list";

it("merges overlapping pages in server order", () => {
    const item = { archive: { id: "b" } };
    const other = { archive: { id: "a" } };
    expect(
        mergeArchiveList([
            { archiveList: [item] },
            { archiveList: [item, other] },
        ]),
    ).toEqual([item, other]);
});
