import { archiveDownloadRouter } from "./download/download.handler.js";
import { archiveRawRouter } from "./raw/raw.handler.js";

export const capability = {
    routes: [archiveRawRouter, archiveDownloadRouter],
};
