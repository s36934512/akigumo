import { checkCypherName, checkDistinctNames } from "./identifier.js";
import { isActiveNode } from "./node.js";
import { hasCurrentState } from "./state.js";

export function isVisibleConcept(concept: string, state: string) {
    checkDistinctNames(concept, state);

    return `(
        ${isActiveNode(concept)}
        AND ${hasCurrentState(concept, state)}
    )`;
}

export function isCurrentStatement(statement: string) {
    checkCypherName(statement);

    return `(
        ${isActiveNode(statement)}
        AND ${statement}.validFrom <= datetime()
        AND ${statement}.validTo IS NULL
    )`;
}

type StatementVariables = {
    key: string;
    keyState: string;
    value: string;
    valueState: string;
};

export function isVisibleStatement(
    statement: string,
    variables: StatementVariables,
) {
    const { key, keyState, value, valueState } = variables;

    checkDistinctNames(statement, key, keyState, value, valueState);

    return `(
        ${isCurrentStatement(statement)}
        AND EXISTS {
            MATCH (${statement})-[:ABOUT_KEY]->(${key}:Concept)
            WHERE ${isVisibleConcept(key, keyState)}
        }
        AND EXISTS {
            MATCH (${statement})-[:WITH]->(${value}:Concept)
            WHERE ${isVisibleConcept(value, valueState)}
        }
    )`;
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

type ConceptVariables = StatementVariables & {
    conceptState: string;
};

export function hasArchiveConcept(
    archive: string,
    statement: string,
    concept: string,
    source: ConceptIdSource,
    variables: ConceptVariables,
) {
    const { conceptState, key, keyState, value, valueState } = variables;

    const nameList = [
        archive,
        statement,
        concept,
        conceptState,
        key,
        keyState,
        value,
        valueState,
    ];

    checkDistinctNames(...nameList);

    let idFilter: string;

    if ("idList" in source) {
        checkDistinctNames(...nameList, source.idList);

        idFilter = `${concept}.id IN ${source.idList}`;
    } else if ("id" in source) {
        checkDistinctNames(...nameList, source.id);

        idFilter = `${concept}.id = ${source.id}`;
    } else {
        idFilter = `${concept}.id = $${checkCypherName(source.parameter)}`;
    }

    return `(
        EXISTS {
            MATCH ${matchDirectConcept(archive, concept)}
            WHERE ${idFilter}
                AND ${isVisibleConcept(concept, conceptState)}
        }
        OR EXISTS {
            MATCH ${matchStatementConcept(archive, statement, concept, true)}
            WHERE ${idFilter}
                AND ${isVisibleConcept(concept, conceptState)}
                AND ${isVisibleStatement(statement, variables)}
        }
    )`;
}
