import { archiveUploadIntentRouter } from "./intent/intent.handler.js";
import { archiveUploadPlanRouter } from "./plan/plan.handler.js";
import { archiveUploadFinishedProcessor } from "./finished/finished.processor.js";
import { archiveUploadIntentWorkflowInputProcessor } from "./intent/intent.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-upload.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [
        archiveUploadFinishedProcessor,
        archiveUploadIntentWorkflowInputProcessor,
    ],

    routes: [archiveUploadIntentRouter, archiveUploadPlanRouter],
};
