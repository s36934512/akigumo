import { conceptCreateRouter } from "./concept-create.handler.js";
import { conceptCreateWorkflowInputProcessor } from "./concept-create.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/concept-create.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [conceptCreateWorkflowInputProcessor],

    routes: [conceptCreateRouter],
};
