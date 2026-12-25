import {
    archiveReorderRouter,
    archiveReorderStatusRouter,
} from "./archive-reorder.handler.js";
import { archiveReorderProcessor } from "./archive-reorder.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-reorder.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveReorderProcessor],

    routes: [archiveReorderRouter, archiveReorderStatusRouter],
};
