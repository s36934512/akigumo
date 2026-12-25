import { archiveDownloadRouter, archiveRawRouter } from "./api/handler.js";

export const capability = {
    routes: [archiveRawRouter, archiveDownloadRouter],
};
