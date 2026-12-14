export function mergeArchiveList<T extends { archive: { id: string } }>(
    pageList: readonly { archiveList: T[] }[] = [],
): T[] {
    const archiveMap = new Map<string, T>();
    for (const page of pageList) {
        for (const item of page.archiveList) {
            archiveMap.set(item.archive.id, item);
        }
    }
    return [...archiveMap.values()];
}
