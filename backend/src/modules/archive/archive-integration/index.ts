import { archiveIntegrationWorkflowInputProcessor } from "./archive-integration.workflow-input.js";
import { archiveDispatchProcessor } from "./dispatch/dispatch.processor.js";
import {
    archiveChildCompletionReportedProcessor,
    archiveNotifyProcessor,
} from "./notify/notify.processor.js";
import { archiveStorageProcessor } from "./storage/storage.processor.js";
import { archiveTranscodeProcessor } from "./transcode/transcode.processor.js";
import { archiveUncompressProcessor } from "./uncompress/uncompress.processor.js";

import { machine } from "./workflow/archive-integration.machine.js";
import { WORKFLOW_TYPE } from "./workflow/archive-integration.type.js";

export {
    ARCHIVE_DISPATCH,
    ArchiveDispatchEvent,
} from "./dispatch/dispatch.processor.js";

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
