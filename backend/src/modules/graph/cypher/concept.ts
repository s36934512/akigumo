import { checkCypherName, checkDistinctNames } from "./identifier.js";

export function isVisibleNode(node: string) {
    return `($showDeleted OR NOT ${checkCypherName(node)}:Delete)`;
}

export function isCurrentStatement(statement: string) {
    return `(${checkCypherName(statement)}.validTo IS NULL AND ${isVisibleNode(statement)})`;
}

export function matchDirectConcept(archive: string, concept: string) {
    checkDistinctNames(archive, concept);
    return `(${archive})-[:HAS_CONCEPT]->(${concept}:Concept)`;
}

// Detail projections also accept unlabeled intermediates and only follow values.
export function matchValueConcept(
    archive: string,
    statement: string,
    concept: string,
) {
    checkDistinctNames(archive, statement, concept);
    return `(${archive})-[:WITH]->(${statement})-[:WITH]->(${concept}:Concept)`;
}

// Filtering accepts both keys and values, and requires a Statement label.
// Only list filters honor $showDeleted. Other callers always exclude deleted nodes.
export function hasArchiveConcept(
    archive: string,
    statement: string,
    concept: string,
    source: { id: string } | { parameter: string } | { idList: string },
) {
    let idFilter: string;
    if ("idList" in source) {
        checkDistinctNames(archive, statement, concept, source.idList);
        idFilter = `${concept}.id IN ${source.idList}`;
    } else if ("id" in source) {
        checkDistinctNames(archive, statement, concept, source.id);
        idFilter = `${concept}.id = ${source.id}`;
    } else {
        checkDistinctNames(archive, statement, concept);
        idFilter = `${concept}.id = $${checkCypherName(source.parameter)}`;
    }
    const direct = `NOT ${concept}:Delete`;
    const indirect = `NOT ${statement}:Delete AND ${direct}`;
    const visible = (condition: string) =>
        "idList" in source ? `($showDeleted OR (${condition}))` : condition;
    return `(EXISTS {
        MATCH ${matchDirectConcept(archive, concept)}
        WHERE ${idFilter} AND ${visible(direct)}
    } OR EXISTS {
        MATCH (${archive})-[:WITH]->(${statement}:Statement)-[:WITH|ABOUT_KEY]->(${concept}:Concept)
        WHERE ${idFilter} AND ${visible(indirect)}
    })`;
}
