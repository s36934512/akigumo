import { archiveConceptProcessor } from "./archive-concept.workflow-input.js";
import { archiveConceptAssociateRouter } from "./associate/associate.handler.js";
import { archiveConceptBatchRouter } from "./batch/batch.handler.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-concept.machine.js";

export { conceptAssociationTask } from "./archive-concept.workflow-input.js";

export const capability = {
    workflows: [{ workflowType: WORKFLOW_TYPE, machine }],

    processors: [archiveConceptProcessor],

    routes: [archiveConceptAssociateRouter, archiveConceptBatchRouter],
};
