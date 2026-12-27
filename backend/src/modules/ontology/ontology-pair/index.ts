import { ontologyPairRouter } from "./ontology-pair.handler.js";
import { ontologyPairProcessor } from "./ontology-pair.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/ontology-pair.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [ontologyPairProcessor],

    routes: [ontologyPairRouter],
};
