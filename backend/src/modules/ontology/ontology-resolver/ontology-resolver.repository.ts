import { findConceptList } from "../ontology-query/list-concept/list-concept.repository.js";
export async function findConcept(conceptIdList: string[]) {
    if (!conceptIdList.length) return [];
    return (
        await findConceptList({
            conceptIdList,
            search: "",
            page: 1,
            pageSize: conceptIdList.length,
            sort: [],
        })
    ).conceptList;
}
