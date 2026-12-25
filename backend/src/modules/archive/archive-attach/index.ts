import { handleArchiveAttach } from "./attach/attach.handler.js";
import { archiveAttachWorkflowInputProcessor } from "./attach/attach.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./attach/workflow/attach.machine.js";

import { handleAttachCandidates } from "./candidates/candidates.handler.js";
import { candidateRoute } from "./candidates/candidates.route.js";

handleArchiveAttach.openapi(candidateRoute, handleAttachCandidates);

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
