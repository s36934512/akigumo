import type { ListArchiveQuery } from "../../contracts/query/list-archive.js";
import type { ArchiveCursorPosition } from "./cursor.js";

export type ArchiveStructureQuery = Omit<
    ListArchiveQuery,
    "type" | "cursor"
> & {
    after: ArchiveCursorPosition | null;
    includeTotal: boolean;
};
