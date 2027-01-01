import { checkCypherName } from "./identifier.js";

export function isActiveNode(node: string) {
    return `NOT ${checkCypherName(node)}:Delete`;
}
