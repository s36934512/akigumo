import { handleArchiveDownload, handleArchiveRaw } from "./api/handler.js";

export const capability = {
    routes: [handleArchiveRaw, handleArchiveDownload],
};
