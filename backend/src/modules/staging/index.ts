import { createItemRouter } from "./item/staging-item.handler.js";
import {
    createSessionRouter,
    type SessionLifecycle,
} from "./session/staging-session.handler.js";

export {
    discardPendingContent,
    getStagingContentState,
    publishItemContent,
    requireBatchItems,
    verifyDeliveredContent,
} from "./item/staging-item.content.js";
export {
    getCandidateItems,
    getExtractionSource,
    getPreparationSource,
    publishItemMetadata,
} from "./item/staging-item.preparation.js";
export { itemParams } from "./item/staging-item.schema.js";
export {
    getFileOrigins,
    getSourceDirectories,
    loadSourceChain,
    lockFileSources,
    requireReadyFiles,
} from "./item/staging-item.source.js";
export { sessionParams } from "./session/staging-session.schema.js";
export {
    getStagingSessionState,
    idleTimeoutMs,
    touchStagingSession,
} from "./session/staging-session.service.js";
export { cleanStagingResources } from "./staging-cleanup.js";
export {
    getActiveDerivation,
    invalidateDerivation,
    listDerivationHistory,
    publishDerivation,
} from "./staging-derivation.service.js";
export {
    lockStagingItems,
    lockStagingSession,
    type ProtectionOwner,
    stagingProtection,
} from "./staging-protection.service.js";

export function createStagingCapability(lifecycle: SessionLifecycle) {
    return {
        routes: [createSessionRouter(lifecycle), createItemRouter()],
    };
}

export {
    cleanExtractionAttempt,
    createExtractionDirectory,
    type ExtractionWorkspace,
    type OpenStagingContent,
} from "./staging.storage.js";
