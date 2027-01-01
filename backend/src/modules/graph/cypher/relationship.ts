import { checkCypherName } from "./identifier.js";

export function isCurrentRelationship(relationship: string) {
    return `${checkCypherName(relationship)}.validToRevision IS NULL`;
}

export function isActiveRelationship(relationship: string) {
    return `(
        ${isCurrentRelationship(relationship)}
        AND ${relationship}.deletedAt IS NULL
    )`;
}

export function isDeletedRelationship(relationship: string) {
    return `(
        ${isCurrentRelationship(relationship)}
        AND ${relationship}.deletedAt IS NOT NULL
    )`;
}
