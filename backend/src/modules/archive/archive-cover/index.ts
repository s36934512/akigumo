import {
    archiveCoverReadRouter,
    archiveCoverUpdateRouter,
} from "./archive-cover.handler.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-cover.machine.js";

export const capability = {
    workflows: [{ workflowType: WORKFLOW_TYPE, machine }],

    routes: [archiveCoverReadRouter, archiveCoverUpdateRouter],
};
