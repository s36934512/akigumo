import { archiveCreateRouter } from "./archive-create.handler.js";
import { archiveCreateWorkflowInputProcessor } from "./archive-create.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-create.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveCreateWorkflowInputProcessor],

    routes: [archiveCreateRouter],
};
