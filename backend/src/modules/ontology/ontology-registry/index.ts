import { ontologyRegistryRouter } from "./ontology-registry.handler.js";
import { ontologyRegistryProcessor } from "./ontology-registry.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/ontology-registry.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [ontologyRegistryProcessor],

    routes: [ontologyRegistryRouter],
};
