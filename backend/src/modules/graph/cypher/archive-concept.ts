import {
    isVisibleConcept,
    isVisibleStatement,
    matchDirectConcept,
    matchStatementConcept,
} from "./concept.js";
import { checkDistinctNames } from "./identifier.js";
import { isActiveNode } from "./node.js";
import { isCurrentState } from "./state.js";

export function projectArchiveConceptList(archive: string) {
    const statement = "aclStatement";
    const concept = "aclConcept";
    const conceptState = "aclConceptState";

    const key = "aclKey";
    const keyStateRelationship = "aclKeyStateRelationship";
    const keyEntityState = "aclKeyEntityState";

    const statementKey = "aclStatementKey";
    const statementKeyState = "aclStatementKeyState";
    const statementValue = "aclStatementValue";
    const statementValueState = "aclStatementValueState";

    const item = "aclItem";

    checkDistinctNames(
        archive,
        statement,
        concept,
        conceptState,
        key,
        keyStateRelationship,
        keyEntityState,
        statementKey,
        statementKeyState,
        statementValue,
        statementValueState,
        item,
    );

    return `
        COLLECT {
            MATCH ${matchStatementConcept(archive, statement, concept)}

            MATCH (${statement})-[:ABOUT_KEY]->(${key}:Concept)
                -[${keyStateRelationship}:HAS_STATE]->
                (${keyEntityState}:EntityState)

            WHERE ${isVisibleStatement(statement, {
                key: statementKey,
                keyState: statementKeyState,
                value: statementValue,
                valueState: statementValueState,
            })}
                AND ${isVisibleConcept(concept, conceptState)}
                AND ${isActiveNode(key)}
                AND ${isCurrentState(keyStateRelationship)}

            RETURN {
                conceptId: ${concept}.id,
                type: coalesce(
                    ${statement}.type,
                    ${keyEntityState}.name
                )
            } AS ${item}

            UNION

            MATCH ${matchDirectConcept(archive, concept)}

            WHERE ${isVisibleConcept(concept, conceptState)}

            RETURN {
                conceptId: ${concept}.id,
                type: null
            } AS ${item}
        }
    `;
}

export function projectArchiveConceptIdList(archive: string) {
    const statement = "acidStatement";
    const concept = "acidConcept";
    const conceptState = "acidConceptState";

    const key = "acidKey";
    const keyState = "acidKeyState";
    const value = "acidValue";
    const valueState = "acidValueState";

    const conceptId = "acidConceptId";

    checkDistinctNames(
        archive,
        statement,
        concept,
        conceptState,
        key,
        keyState,
        value,
        valueState,
        conceptId,
    );

    return `
        COLLECT {
            MATCH ${matchDirectConcept(archive, concept)}

            WHERE ${isVisibleConcept(concept, conceptState)}

            RETURN ${concept}.id AS ${conceptId}

            UNION

            MATCH ${matchStatementConcept(archive, statement, concept, true)}

            WHERE ${isVisibleConcept(concept, conceptState)}
                AND ${isVisibleStatement(statement, {
                    key,
                    keyState,
                    value,
                    valueState,
                })}

            RETURN ${concept}.id AS ${conceptId}
        }
    `;
}
