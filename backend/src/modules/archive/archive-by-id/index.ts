import { handleBatchArchiveById } from "./api/batch-handler.js";
import { handleArchiveById } from "./api/handler.js";

export const capability = {
    routes: [handleArchiveById, handleBatchArchiveById],
};
