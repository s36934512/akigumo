import { archiveConceptRemoveBatchRouter } from "./batch/batch.handler.js";
import { archiveConceptRemoveRouter } from "./remove/remove.handler.js";
import { archiveConceptRemoveWorkflowInputProcessor } from "./archive-concept-remove.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-concept-remove.machine.js";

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
