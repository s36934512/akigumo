import type { ListArchiveQuery } from "../../contracts/query/list-archive.js";

export type ArchiveStructureQuery = Pick<
    ListArchiveQuery,
    "scope" | "showDeleted" | "archiveType" | "include"
>;
