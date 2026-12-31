import { createItemRouter } from "./item/staging-item.handler.js";
import {
    createSessionRouter,
    type SessionLifecycle,
} from "./session/staging-session.handler.js";

export { sessionParams } from "./session/staging-session.schema.js";
export {
    getStagingSessionState,
    idleTimeoutMs,
    touchStagingSession,
} from "./session/staging-session.service.js";
export { cleanStagingResources } from "./staging-cleanup.js";

export {
    getActiveDerivation,
    listDerivationHistory,
    invalidateDerivation,
    publishDerivation,
} from "./staging-derivation.service.js";

export {
    getCandidateItems,
    getExtractionSource,
    getPreparationSource,
    publishItemMetadata,
} from "./item/staging-item.preparation.js";
export {
    lockStagingSession,
    lockStagingItems,
    stagingProtection,
    type ProtectionOwner,
} from "./staging-protection.service.js";
export { itemParams } from "./item/staging-item.schema.js";

export {
    getFileOrigins,
    getSourceDirectories,
    loadSourceChain,
    lockFileSources,
    requireReadyFiles,
} from "./item/staging-item.source.js";

export {
    getStagingContentState,
    requireBatchItems,
    publishItemContent,
    discardPendingContent,
    verifyDeliveredContent,
} from "./item/staging-item.content.js";

export function createStagingCapability(lifecycle: SessionLifecycle) {
    return {
        routes: [createSessionRouter(lifecycle), createItemRouter()],
    };
}

export {
    type ExtractionWorkspace,
    createExtractionDirectory,
    cleanExtractionAttempt,
    type OpenStagingContent,
} from "./staging.storage.js";
