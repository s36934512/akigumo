import {
    archiveByIdBatchRouter,
    archiveByIdRouter,
} from "./archive-by-id.handler.js";

export const capability = {
    routes: [archiveByIdBatchRouter, archiveByIdRouter],
};
