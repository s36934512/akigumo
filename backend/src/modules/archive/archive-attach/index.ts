import {
    archiveAttachRouter,
    archiveAttachStatusRouter,
} from "./attach/attach.handler.js";
import { archiveAttachWorkflowInputProcessor } from "./attach/attach.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./attach/workflow/attach.machine.js";
import { archiveAttachCandidatesRouter } from "./candidates/candidates.handler.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveAttachWorkflowInputProcessor],

    routes: [
        archiveAttachRouter,
        archiveAttachStatusRouter,
        archiveAttachCandidatesRouter,
    ],
};
