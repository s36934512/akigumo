import {
    archiveUploadIntentRouter,
    archiveUploadPlanRouter,
} from "./api/handler.js";
import { archiveUploadFinishedProcessor } from "./core/processor/upload-finished.js";
import { archiveUploadIntentWorkflowInputProcessor } from "./core/processor/workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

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
