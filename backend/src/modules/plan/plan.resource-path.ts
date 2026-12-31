export function isResourcePath(path: string) {
    return (
        !/[\\\p{Cc}]/u.test(path) &&
        !/^[A-Za-z]:/.test(path) &&
        path
            .split("/")
            .every((part) => /\S/.test(part) && part !== "." && part !== "..")
    );
}

// Check every ancestor against the complete snapshot, regardless of insertion order.
export function findResourcePathConflict(
    entryMap: ReadonlyMap<string, string>,
) {
    for (const path of entryMap.keys()) {
        for (
            let index = path.indexOf("/");
            index >= 0;
            index = path.indexOf("/", index + 1)
        ) {
            const ancestor = path.slice(0, index);

            if (entryMap.has(ancestor)) {
                return { ancestor, path };
            }
        }
    }
}
