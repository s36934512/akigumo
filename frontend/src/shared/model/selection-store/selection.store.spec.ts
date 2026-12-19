import { SelectionStore } from "./selection.store";

describe("SelectionStore", () => {
    it("keeps the single target in sync when toggling between zero, one and multiple selections", () => {
        const store = new SelectionStore();
        expect(store.hasSelection()).toBe(false);
        expect(store.singleSelectedId()).toBeNull();

        store.select("first");
        store.select("first");
        expect(store.selectedCount()).toBe(1);
        expect(store.singleSelectedId()).toBe("first");

        store.toggleSelect("second");
        expect(store.hasSelection()).toBe(true);
        expect(store.hasExactlyOneSelected()).toBe(false);
        expect(store.singleSelectedId()).toBeNull();
        expect(store.selectedIdList()).toEqual(["first", "second"]);

        store.toggleSelect("first");
        store.deselect("missing");
        expect(store.isSelected("first")).toBe(false);
        expect(store.singleSelectedId()).toBe("second");

        store.deselect("second");
        expect(store.selectedCount()).toBe(0);
        expect(store.hasSelection()).toBe(false);
    });

    it("replaces a batch in insertion order without mutating prior snapshots or the caller's list", () => {
        const store = new SelectionStore();
        store.select("old");
        const previousSet = store.selectedIdSet();
        const idList = ["b", "a", "b"];

        store.setSelected(idList);
        idList.push("external");
        const batchSet = store.selectedIdSet();
        expect(store.selectedIdList()).toEqual(["b", "a"]);
        expect(previousSet).toEqual(new Set(["old"]));

        store.clearSelection();
        expect(batchSet).toEqual(new Set(["b", "a"]));
        expect(store.selectedIdList()).toEqual([]);
        expect(store.singleSelectedId()).toBeNull();
    });
});
