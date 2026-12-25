import { archiveConceptPairRouter } from "./archive-concept-pair.handler.js";
import { archiveConceptPairWorkflowInputProcessor } from "./archive-concept-pair.workflow-input.js";
import {
    machine,
    WORKFLOW_TYPE,
} from "./workflow/archive-concept-pair.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveConceptPairWorkflowInputProcessor],

    routes: [archiveConceptPairRouter],
};
