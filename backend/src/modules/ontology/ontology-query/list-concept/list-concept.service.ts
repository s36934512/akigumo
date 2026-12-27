import { findConceptList } from "./list-concept.repository.js";
import type { ListConceptQuery } from "./list-concept.schema.js";

export async function listConcept(query: ListConceptQuery) {
    const { conceptList, total } = await findConceptList(query);

    const totalPage = Math.ceil(total / query.pageSize);

    return {
        conceptList,
        pagination: {
            page: query.page,
            pageSize: query.pageSize,
            total,
            totalPage,
            hasNextPage: query.page < totalPage,
        },
    };
}
