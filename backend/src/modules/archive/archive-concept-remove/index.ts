import {
    archiveConceptRemoveBatchRouter,
    archiveConceptRemoveRouter,
} from "./api/handler.js";
import { archiveConceptRemoveWorkflowInputProcessor } from "./core/processor/workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveConceptRemoveWorkflowInputProcessor],

    routes: [archiveConceptRemoveRouter, archiveConceptRemoveBatchRouter],
};
