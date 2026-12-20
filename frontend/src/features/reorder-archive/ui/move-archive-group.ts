import { moveItemInArray } from "@angular/cdk/drag-drop";

export function moveArchiveGroup(
    orderedList: string[],
    selectedSet: ReadonlySet<string>,
    previousIndex: number,
    currentIndex: number,
): string[] {
    const valid = (index: number) =>
        Number.isInteger(index) && index >= 0 && index < orderedList.length;
    if (
        !valid(previousIndex) ||
        !valid(currentIndex) ||
        previousIndex === currentIndex
    )
        return orderedList;

    if (
        !selectedSet.has(orderedList[previousIndex]) ||
        selectedSet.size === 1
    ) {
        const nextList = [...orderedList];
        moveItemInArray(nextList, previousIndex, currentIndex);
        return nextList;
    }

    // CDK places one placeholder before the target going up, after it going down.
    // Count only stationary items on the near side of that boundary.
    const boundary = currentIndex + Number(previousIndex < currentIndex);
    const movingList: string[] = [];
    const remainingList: string[] = [];
    let insertionIndex = 0;
    orderedList.forEach((id, index) => {
        if (selectedSet.has(id)) movingList.push(id);
        else {
            if (index < boundary) insertionIndex++;
            remainingList.push(id);
        }
    });
    if (movingList.length !== selectedSet.size) return orderedList;
    const nextList = [
        ...remainingList.slice(0, insertionIndex),
        ...movingList,
        ...remainingList.slice(insertionIndex),
    ];
    return nextList.every((id, index) => orderedList[index] === id)
        ? orderedList
        : nextList;
}
