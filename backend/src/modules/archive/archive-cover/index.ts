import {
    archiveCoverReadRouter,
    archiveCoverUpdateRouter,
} from "./api/handler.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

export const capability = {
    routes: [archiveCoverReadRouter, archiveCoverUpdateRouter],
    workflows: [{ workflowType: WORKFLOW_TYPE, machine }],
};
