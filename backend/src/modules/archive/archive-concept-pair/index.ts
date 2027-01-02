import { archiveConceptPairRouter } from "./archive-concept-pair.handler.js";
import {
    searchProcessor,
    archiveConceptPairWorkflowInputProcessor,
} from "./archive-concept-pair.workflow-input.js";
import {
    machine,
    WORKFLOW_TYPE,
} from "./workflow/archive-concept-pair.machine.js";

export { conceptPairTask } from "./archive-concept-pair.workflow-input.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveConceptPairWorkflowInputProcessor, searchProcessor],

    routes: [archiveConceptPairRouter],
};
