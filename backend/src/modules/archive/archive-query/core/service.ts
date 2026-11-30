import type { ArchiveQuery } from "../api/schema.js";
import { listArchive } from "../query/list-archive/service.js";

export async function queryArchive(query: ArchiveQuery) {
    return await listArchive(query);
}
