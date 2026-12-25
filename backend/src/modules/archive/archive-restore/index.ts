import { archiveRestoreRouter } from "./archive-restore.handler.js";
import { archiveRestoreProcessor } from "./archive-restore.workflow-input.js";
import { archiveRestoreResultProcessor } from "./archive-restore.result-processor.js";
import { machine, WORKFLOW_TYPE } from "./workflow/archive-restore.machine.js";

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
