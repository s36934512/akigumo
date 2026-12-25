import { assertEvent } from "xstate";

import { uniqueArray } from "#app/utils/array.js";
import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveNotifyBootstrapEvent } from "../notify/notify.processor.js";
import { ArchiveTranscodeEvent } from "../transcode/transcode.processor.js";
import { ArchiveUncompressEvent } from "../uncompress/uncompress.processor.js";
import { ArchiveIntegrationEvent } from "../archive-integration.workflow-input.js";
import type {
    ChildResult,
    MachineContext,
    MachineEvents,
} from "./archive-integration.workflow-schema.js";

export const actions = {
    handleBootstrapSucceeded({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveIntegrationEvent.SUCCEEDED);

        return {
            currentFileId: event.data.fileId,
            target: event.data.target,
            parentWorkflowId: event.data.parentWorkflowId,
            strategy: event.data.strategy,
            remainingUncompressDepth: event.data.remainingUncompressDepth,
        };
    },

    handleTranscodeSucceeded({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveTranscodeEvent.SUCCEEDED);

        return {
            transcodedFileId: event.data.fileId,
        };
    },

    handleUncompressSucceeded({
        context,
        event,
    }: {
        context: MachineContext;
        event: MachineEvents;
    }) {
        assertEvent(event, ArchiveUncompressEvent.SUCCEEDED);

        const extractedFileIdList = uniqueArray([
            ...context.processingProgress.extractedFileIdList,
            ...event.data.extractedFileIdList,
        ]);

        return {
            processingProgress: {
                ...context.processingProgress,
                extractedFileIdList,
            },
        };
    },

    handleChildCompletionReported({
        context,
        event,
    }: {
        context: MachineContext;
        event: MachineEvents;
    }) {
        assertEvent(event, ArchiveNotifyBootstrapEvent.SUCCEEDED);

        const { fileId, succeeded } = event.data;
        const { childResultByFileId } = context.processingProgress;

        const result: ChildResult = succeeded ? "SUCCESS" : "FAILURE";

        return {
            processingProgress: {
                ...context.processingProgress,
                childResultByFileId: {
                    ...childResultByFileId,
                    [fileId]: result,
                },
            },
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (isWorkflowFailureEvent(event)) {
            return {
                error: event.error,
            };
        }

        return {};
    },
};
