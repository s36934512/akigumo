import { checkDistinctNames } from "./identifier.js";

export function hasCurrentState(node: string, relationship: string) {
    checkDistinctNames(node, relationship);

    return `EXISTS {
        MATCH (${node})-[${relationship}:HAS_STATE]->(:EntityState)
        WHERE ${relationship}.validToRevision IS NULL
    }`;
}
