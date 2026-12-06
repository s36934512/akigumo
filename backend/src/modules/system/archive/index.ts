import { handleArchiveDownload, handleArchiveServe } from "./api/handler.js";

export const capability = {
    routes: [handleArchiveServe, handleArchiveDownload],
};
