import { handleArchiveAttach } from "./api/handler.js";
import { archiveAttachWorkflowInputProcessor } from "./core/processor/workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveAttachWorkflowInputProcessor],

    routes: [handleArchiveAttach],
};
