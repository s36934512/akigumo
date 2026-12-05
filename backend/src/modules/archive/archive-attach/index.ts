import { handleArchiveAttach } from "./api/handler.js";
import { archiveAttachProcessor } from "./core/processor/attach.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveAttachProcessor],

    routes: [handleArchiveAttach],
};
