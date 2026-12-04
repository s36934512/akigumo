import { handleArchiveReorder } from "./api/handler.js";
import { archiveReorderProcessor } from "./core/processor/reorder.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveReorderProcessor],

    routes: [handleArchiveReorder],
};
