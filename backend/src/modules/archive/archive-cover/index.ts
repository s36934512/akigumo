import { archiveCoverReadRouter } from "./read/read.handler.js";
import { archiveCoverUpdateRouter } from "./update/update.handler.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-cover.machine.js";

export const capability = {
    routes: [archiveCoverReadRouter, archiveCoverUpdateRouter],
    workflows: [{ workflowType: WORKFLOW_TYPE, machine }],
};
