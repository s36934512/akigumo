import { createItemRouter } from "./item/upload-item.handler.js";
import { createSessionRouter } from "./session/upload-session.handler.js";

export { createUploadCleanupWorker } from "./cleanup/upload-cleanup.worker.js";
export { sessionParams } from "./session/upload-session.schema.js";
export {
    getUploadSessionState,
    lockUploadSession,
    touchUploadSession,
} from "./session/upload-session.service.js";

export function createUploadCapability(
    lifecycle: Parameters<typeof createSessionRouter>[0] &
        Parameters<typeof createItemRouter>[0],
) {
    return {
        routes: [createSessionRouter(lifecycle), createItemRouter(lifecycle)],
    };
}
export {
    failAnalysis,
    getCandidateItems,
    getExtractionSource,
    getPreparationSource,
    listPendingAnalysis,
    publishAnalysis,
    publishExtraction,
    retryAnalysis,
} from "./item/upload-item.preparation.js";
export { itemParams } from "./item/upload-item.schema.js";

export {
    getFileOrigins,
    getSourceDirectories,
    loadSourceChain,
    lockFileSources,
    requireReadyFiles,
} from "./item/upload-item.source.js";

export { createReceiveLifecycle } from "./receive/upload-receive.lifecycle.js";
