import type { ListArchiveQuery } from "../../contracts/query/list-archive.js";
import type {
    ArchiveCursorDirection,
    ArchiveCursorPosition,
} from "./cursor.js";

export type ArchiveStructureQuery = Omit<
    ListArchiveQuery,
    "type" | "cursor"
> & {
    conditionMap?: Record<"and" | "or" | "not", string[][]>;
    direction: ArchiveCursorDirection;
    cursorPosition: ArchiveCursorPosition | null;
    includeTotal: boolean;
};
