import { checkCypherName, checkDistinctNames } from "./identifier.js";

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

export function isArchiveParent(parent: string) {
    checkCypherName(parent);

    return `(
        ${isRoot(parent)}
        OR (${parent}:Archive AND NOT ${parent}:FileContainer)
    )`;
}

export function isActiveContains(edge: string) {
    checkCypherName(edge);

    return `(
        ${edge}.validToRevision IS NULL
        AND ${edge}.deletedAt IS NULL
    )`;
}

export function isDeletedContains(edge: string) {
    checkCypherName(edge);

    return `(
        ${edge}.validToRevision IS NULL
        AND ${edge}.deletedAt IS NOT NULL
    )`;
}

export function isActivePlacement(parent: string, edge: string) {
    checkDistinctNames(parent, edge);

    return `(
        ${isArchiveParent(parent)}
        AND ${isActiveContains(edge)}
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
        state === "active" ? isActiveContains(edge) : isDeletedContains(edge);

    return `EXISTS {
        MATCH (${parent})-[${edge}:CONTAINS]->(${archive})
        WHERE ${isArchiveParent(parent)}
            AND ${condition}
    }`;
}
