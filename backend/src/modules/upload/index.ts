import { uploadRouter } from "./upload.handler.js";

export const tusPath = "/upload/tus";

export const capability = {
    routes: [uploadRouter],
};

export { createReceiveLifecycle } from "./receive/upload-receive.lifecycle.js";
export { recoverUploads } from "./upload-recovery.js";
