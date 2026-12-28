import { capability as recordImpressionBatchCapability } from "./archive-impression/index.js";
import { capability as listHistoryCapability } from "./viewing-history/index.js";
import { capability as saveProgressCapability } from "./viewing-progress/index.js";
export const capabilityList = [
    saveProgressCapability,
    listHistoryCapability,
    recordImpressionBatchCapability,
];
