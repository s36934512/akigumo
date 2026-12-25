import {
    ontologyEquivalenceReadRouter,
    ontologyEquivalenceUpdateRouter,
} from "./api/handler.js";
import { equivalenceProcessor } from "./core/processor.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";
export const capability = {
    workflows: [{ workflowType: WORKFLOW_TYPE, machine }],
    processors: [equivalenceProcessor],
    routes: [ontologyEquivalenceUpdateRouter, ontologyEquivalenceReadRouter],
};
