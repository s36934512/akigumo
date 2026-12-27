import type { ListConceptQuery } from "./list-concept/list-concept.schema.js";
import { listConcept } from "./list-concept/list-concept.service.js";

export async function queryConcept(query: ListConceptQuery) {
    return await listConcept(query);
}
