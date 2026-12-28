import { graphOperationResultProcessor } from "./graph-result.processor.js";

export { GRAPH_OPERATION_RESULT } from "./graph-result.processor.js";

export const capability = {
    processors: [graphOperationResultProcessor],
};
