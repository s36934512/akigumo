import { checkCypherName, checkDistinctNames } from "./identifier.js";

const rootKey = '"ROOT"';

export function matchRoot(node: string) {
    return `MATCH (${checkCypherName(node)}:Root {singletonKey: ${rootKey}})`;
}

// Classification after matching. This alone does not establish a valid parent.
export function hasRootLabel(node: string) {
    return `${checkCypherName(node)}:Root`;
}

export function isRoot(node: string) {
    return `(${hasRootLabel(node)} AND ${node}.singletonKey = ${rootKey})`;
}

export function isArchiveParent(parent: string) {
    return `(${checkCypherName(parent)}:Archive OR ${isRoot(parent)})`;
}

export function isWorkCollectionOrSeries(node: string) {
    checkCypherName(node);
    return `(${node}:Work OR ${node}:Collection OR ${node}:Series)`;
}

export function isActiveContains(edge: string) {
    return `${checkCypherName(edge)}.deletedAt IS NULL`;
}

export function isDeletedContains(edge: string) {
    return `${checkCypherName(edge)}.deletedAt IS NOT NULL`;
}

export function isVisibleContains(edge: string) {
    return `($showDeleted OR ${isActiveContains(edge)})`;
}

// For queries that already bind a placement and need its properties.
export function isActivePlacement(parent: string, edge: string) {
    checkDistinctNames(parent, edge);
    return `(${isArchiveParent(parent)} AND ${isActiveContains(edge)})`;
}

// The archive is bound outside EXISTS. Each placement is checked independently.
export function hasArchivePlacement(
    archive: string,
    parent: string,
    edge: string,
    state: "active" | "deleted" | "showDeleted" = "active",
) {
    checkDistinctNames(archive, parent, edge);
    const condition =
        state === "active"
            ? isActivePlacement(parent, edge)
            : `${isArchiveParent(parent)} AND ${state === "deleted" ? isDeletedContains(edge) : isVisibleContains(edge)}`;
    return `EXISTS {
        MATCH (${parent})-[${edge}:CONTAINS]->(${archive})
        WHERE ${condition}
    }`;
}
