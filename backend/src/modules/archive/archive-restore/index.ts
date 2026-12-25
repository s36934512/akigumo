import { archiveRestoreRouter } from "./api/handler.js";
import { archiveRestoreProcessor } from "./core/processor/restore.js";
import { archiveRestoreResultProcessor } from "./core/processor/restore-result.js";
import { machine, WORKFLOW_TYPE } from "./machine/machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [archiveRestoreProcessor, archiveRestoreResultProcessor],

    routes: [archiveRestoreRouter],
};
