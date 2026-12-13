import {
    archiveChildCompletionReportedProcessor,
    archiveDispatchProcessor,
    archiveIntegrationWorkflowInputProcessor,
    archiveNotifyProcessor,
    archiveStorageProcessor,
    archiveTranscodeProcessor,
    archiveUncompressProcessor,
} from "./core/processor/index.js";

import { machine } from "./machine/machine.js";
import { WORKFLOW_TYPE } from "./workflow.js";

export {
    ARCHIVE_DISPATCH,
    ArchiveDispatchEvent,
} from "./core/processor/dispatch.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [
        archiveDispatchProcessor,
        archiveNotifyProcessor,
        archiveChildCompletionReportedProcessor,
        archiveStorageProcessor,
        archiveTranscodeProcessor,
        archiveUncompressProcessor,
        archiveIntegrationWorkflowInputProcessor,
    ],
};
