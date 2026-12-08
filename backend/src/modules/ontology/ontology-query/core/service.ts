import type { ListConceptQuery } from "../query/list-concept/schema.js";
import { listConcept } from "../query/list-concept/service.js";

export async function queryConcept(query: ListConceptQuery) {
    return await listConcept(query);
}
