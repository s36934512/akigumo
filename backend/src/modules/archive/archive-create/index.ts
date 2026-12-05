import { handleArchiveCreate } from "./api/handler.js";
import { archiveCreateProcessor } from "./core/processor/create.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveCreateProcessor],

    routes: [handleArchiveCreate],
};
