import { checkDistinctNames } from "./identifier.js";
import { isCurrentRelationship } from "./relationship.js";

export function isCurrentState(relationship: string) {
    return isCurrentRelationship(relationship);
}

export function hasCurrentState(node: string, relationship: string) {
    checkDistinctNames(node, relationship);

    return `EXISTS {
        MATCH (${node})-[${relationship}:HAS_STATE]->(:EntityState)
        WHERE ${isCurrentState(relationship)}
    }`;
}
