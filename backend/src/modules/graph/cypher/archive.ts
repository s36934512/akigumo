import { checkCypherName, checkDistinctNames } from "./identifier.js";
import { isActiveNode } from "./node.js";
import { isActiveRelationship, isDeletedRelationship } from "./relationship.js";

const rootKey = '"ROOT"';

export function matchRoot(node: string) {
    return `MATCH (${checkCypherName(node)}:Root {
        singletonKey: ${rootKey}
    })`;
}

export function hasRootLabel(node: string) {
    return `${checkCypherName(node)}:Root`;
}

export function isRoot(node: string) {
    return `(
        ${hasRootLabel(node)}
        AND ${node}.singletonKey = ${rootKey}
    )`;
}

export function getArchiveTypeExpression(node: string) {
    checkCypherName(node);

    return `CASE
        WHEN ${node}:FileContainer THEN 'FILE_CONTAINER'
        ELSE 'ARCHIVE'
    END`;
}

export function isArchiveParent(parent: string) {
    checkCypherName(parent);

    return `(
        ${isRoot(parent)}
        OR (${parent}:Archive AND NOT ${parent}:FileContainer)
    )`;
}

export function isActiveContains(edge: string) {
    return isActiveRelationship(edge);
}

export function isDeletedContains(edge: string) {
    return isDeletedRelationship(edge);
}

export function isActivePlacement(parent: string, edge: string) {
    checkDistinctNames(parent, edge);

    return `(
        ${isArchiveParent(parent)}
        AND ${isActiveContains(edge)}
    )`;
}

export function isDeletedPlacement(parent: string, edge: string) {
    checkDistinctNames(parent, edge);

    return `(
        ${isArchiveParent(parent)}
        AND ${isDeletedContains(edge)}
    )`;
}

export function hasArchivePlacement(
    archive: string,
    parent: string,
    edge: string,
    state: "active" | "deleted" = "active",
) {
    checkDistinctNames(archive, parent, edge);

    const condition =
        state === "active"
            ? isActivePlacement(parent, edge)
            : isDeletedPlacement(parent, edge);

    return `EXISTS {
        MATCH (${parent})-[${edge}:CONTAINS]->(${archive})
        WHERE ${condition}
    }`;
}

export function isVisibleArchive(
    archive: string,
    parent: string,
    edge: string,
) {
    checkDistinctNames(archive, parent, edge);

    return `(
        ${isActiveNode(archive)}
        AND ${hasArchivePlacement(archive, parent, edge)}
    )`;
}
