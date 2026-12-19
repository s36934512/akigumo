import { handleArchiveCover } from "./api/handler.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

export const capability = {
    routes: [handleArchiveCover],
    workflows: [{ workflowType: WORKFLOW_TYPE, machine }],
};
