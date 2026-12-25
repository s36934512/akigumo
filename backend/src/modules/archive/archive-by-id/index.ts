import {
    handleArchiveById,
    handleBatchArchiveById,
} from "./archive-by-id.handler.js";

export const capability = {
    routes: [handleArchiveById, handleBatchArchiveById],
};
