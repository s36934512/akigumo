import { handleEntityStatePrepare } from "./entity-state-prepare/entity-state-prepare.handler.js";
import { registerImportOperationHandler } from "./execution/execution.dispatch.js";
import { importExecutionManagementRouter } from "./execution/execution.management.handler.js";
import { executionProcessor } from "./execution/execution.processor.js";
import {
    executionMachine,
    executionWorkflowType,
} from "./execution/workflow/execution.machine.js";
import { handleFileOperation } from "./file-operation/file-operation.handler.js";
import { prepareGraphPublication } from "./graph-publish/graph-publish.handler.js";
import { finishGraphProcessor } from "./graph-publish/graph-publish.processor.js";
import { handleManifestOperation } from "./manifest-operation/manifest-operation.handler.js";

import { importPlanManagementRouter } from "./plan.management.handler.js";

export {
    type ImportOperationHandler,
    registerImportOperationHandler,
} from "./execution/execution.dispatch.js";
export {
    cancelImportExecution,
    createImportExecution,
    ImportExecutionError,
    recoverImportExecutions,
    retryImportExecution,
} from "./execution/execution.service.js";
export {
    type CompiledImportPlan,
    CompiledImportPlanSchema,
    type CompiledOperation,
    type OperationInput,
} from "./plan.compiled.schema.js";
export { compileImportPlan } from "./plan.compiler.js";
export {
    confirmImportPlan,
    validateImportPlanBeforeExecution,
    validateImportPlanDraft,
} from "./plan.validation.js";

registerImportOperationHandler("FILE_CREATE", handleFileOperation);
registerImportOperationHandler("FILE_REUSE", handleFileOperation);
registerImportOperationHandler("FILE_RESTORE", handleFileOperation);
registerImportOperationHandler("MANIFEST_CREATE", handleManifestOperation);
registerImportOperationHandler("MANIFEST_REUSE", handleManifestOperation);
registerImportOperationHandler("MANIFEST_PATCH", handleManifestOperation);
registerImportOperationHandler(
    "ENTITY_STATE_PREPARE",
    handleEntityStatePrepare,
);

registerImportOperationHandler("GRAPH_PUBLISH", prepareGraphPublication);

export const capability = {
    workflows: [
        { workflowType: executionWorkflowType, machine: executionMachine },
    ],

    processors: [executionProcessor, finishGraphProcessor],

    routes: [importPlanManagementRouter, importExecutionManagementRouter],
};

export { getSessionPlanSummary } from "./execution/execution.service.js";
export { importPublicationTask } from "./graph-publish/index.js";
