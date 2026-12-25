import { archiveDeleteRouter } from "./archive-delete.handler.js";
import { archiveDeleteProcessor } from "./archive-delete.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-delete.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveDeleteProcessor],

    routes: [archiveDeleteRouter],
};
