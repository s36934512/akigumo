import type {
    ArchiveCursorDirection,
    ArchiveCursorPosition,
} from "./list-archive.cursor.js";
import type { ListArchiveQuery } from "./list-archive.request-schema.js";

export type ArchiveStructureQuery = Omit<
    ListArchiveQuery,
    "type" | "cursor"
> & {
    conditionMap?: Record<"and" | "or" | "not", string[][]>;
    direction: ArchiveCursorDirection;
    cursorPosition: ArchiveCursorPosition | null;
    includeTotal: boolean;
};
