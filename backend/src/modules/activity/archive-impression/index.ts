import { recordImpressionBatchRouter } from "./batch/batch.handler.js";
import { listImpressionRouter } from "./list/list.handler.js";
export const capability = {
    routes: [recordImpressionBatchRouter, listImpressionRouter],
};
