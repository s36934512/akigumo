import { handleEntityStatePrepare } from "../entity-state-prepare/entity-state-prepare.handler.js";
import { handleFileOperation } from "../file-operation/file-operation.handler.js";
import { prepareGraphPublication } from "../graph-publish/graph-publish.handler.js";
import { handleManifestOperation } from "../manifest-operation/manifest-operation.handler.js";

import type { CompiledOperation } from "../plan.compiled.schema.js";
import type { ImportOperationHandler } from "./execution.types.js";

export const handlerMap = {
    FILE_CREATE: handleFileOperation,
    FILE_REUSE: handleFileOperation,
    FILE_RESTORE: handleFileOperation,

    MANIFEST_CREATE: handleManifestOperation,
    MANIFEST_REUSE: handleManifestOperation,
    MANIFEST_PATCH: handleManifestOperation,

    ENTITY_STATE_PREPARE: handleEntityStatePrepare,

    GRAPH_PUBLISH: prepareGraphPublication,
} satisfies Record<CompiledOperation["type"], ImportOperationHandler>;
