import { ontologyDeleteRouter } from "./ontology-delete.handler.js";
import { ontologyDeleteProcessor } from "./ontology-delete.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/ontology-delete.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [ontologyDeleteProcessor],

    routes: [ontologyDeleteRouter],
};
