import { importExecutionManagementRouter } from "./execution/execution.management.handler.js";
import { executionProcessor } from "./execution/execution.processor.js";
import {
    executionMachine,
    IMPORT_EXECUTION_WORKFLOW_TYPE,
} from "./execution/workflow/execution.machine.js";
import { finishGraphProcessor } from "./graph-publish/graph-publish.processor.js";
import { importPlanManagementRouter } from "./plan.management.handler.js";

export {
    cancelImportExecution,
    createImportExecution,
    getSessionPlanSummary,
    ImportExecutionError,
    recoverImportExecutions,
    retryImportExecution,
} from "./execution/execution.service.js";
export { importPublicationTask } from "./graph-publish/index.js";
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

export const capability = {
    workflows: [
        { workflowType: IMPORT_EXECUTION_WORKFLOW_TYPE, machine: executionMachine },
    ],

    processors: [executionProcessor, finishGraphProcessor],

    routes: [importPlanManagementRouter, importExecutionManagementRouter],
};
