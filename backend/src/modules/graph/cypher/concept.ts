import { checkCypherName, checkDistinctNames } from "./identifier.js";

export function isActiveNode(node: string) {
    return `NOT ${checkCypherName(node)}:Delete`;
}

export function matchDirectConcept(archive: string, concept: string) {
    checkDistinctNames(archive, concept);

    return `(${archive})-[:HAS_CONCEPT]->(${concept}:Concept)`;
}

export function matchStatementConcept(
    archive: string,
    statement: string,
    concept: string,
    includeKey = false,
) {
    checkDistinctNames(archive, statement, concept);

    const relationship = includeKey ? "WITH|ABOUT_KEY" : "WITH";

    return `(${archive})-[:WITH]->(${statement}:Statement)-[:${relationship}]->(${concept}:Concept)`;
}

type ConceptIdSource =
    | { id: string }
    | { parameter: string }
    | { idList: string };

export function hasArchiveConcept(
    archive: string,
    statement: string,
    concept: string,
    source: ConceptIdSource,
) {
    checkDistinctNames(archive, statement, concept);

    let idFilter: string;

    if ("idList" in source) {
        checkDistinctNames(archive, statement, concept, source.idList);

        idFilter = `${concept}.id IN ${source.idList}`;
    } else if ("id" in source) {
        checkDistinctNames(archive, statement, concept, source.id);

        idFilter = `${concept}.id = ${source.id}`;
    } else {
        idFilter = `${concept}.id = $${checkCypherName(source.parameter)}`;
    }

    return `(
        EXISTS {
            MATCH ${matchDirectConcept(archive, concept)}
            WHERE ${idFilter}
                AND ${isActiveNode(concept)}
        }
        OR EXISTS {
            MATCH ${matchStatementConcept(archive, statement, concept, true)}
            WHERE ${idFilter}
                AND ${isActiveNode(statement)}
                AND ${isActiveNode(concept)}
        }
    )`;
}
