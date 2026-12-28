import {
    GRAPH_OPERATION,
    type GraphOperation,
} from "./graph-sync.contract.js";

export function buildGraphOperation<T extends GraphOperation>(
    operation: T,
    payload: unknown,
) {
    return {
        taskType: operation,
        operationVersion: GRAPH_OPERATION[operation],
        payload,
    };
}
