import { ontologyEquivalenceReadRouter } from "./read/read.handler.js";
import { ontologyEquivalenceUpdateRouter } from "./update/update.handler.js";
import { equivalenceProcessor } from "./update/update.workflow-input.js";
import {
    machine,
    WORKFLOW_TYPE,
} from "./workflow/ontology-equivalence.machine.js";

export const capability = {
    workflows: [{ workflowType: WORKFLOW_TYPE, machine }],
    processors: [equivalenceProcessor],
    routes: [ontologyEquivalenceUpdateRouter, ontologyEquivalenceReadRouter],
};
