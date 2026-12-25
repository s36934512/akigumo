import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveDispatchEvent } from "../../archive-integration/index.js";
import { ArchiveUploadFinishedEvent } from "../finished/finished.processor.js";
import { ArchiveUploadIntentEvent } from "../intent/intent.workflow-input.js";
import type { MachineContext, MachineEvents } from "./archive-upload.workflow-schema.js";

export const actions = {
    handleIntentSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveUploadIntentEvent.SUCCEEDED);

        return {
            parent: event.data.parent,
            planId: event.data.planId,
            ...(event.data.planId
                ? {
                      processingProgress: {
                          uploadedIdList: event.data.fileIdList,
                          pendingDispatchIdList: event.data.fileIdList,
                          dispatchedIdList: [] as string[],
                      },
                  }
                : {}),
            target: event.data.target,
            fileList: Array.from(new Set(event.data.fileIdList)),
        };
    },

    markFileUploaded({
        context,
        event,
    }: {
        context: MachineContext;
        event: MachineEvents;
    }) {
        assertEvent(event, ArchiveUploadFinishedEvent.SUCCEEDED);

        const fileId = event.data.fileId;

        if (!context.fileList.includes(fileId)) {
            return context;
        }

        const { uploadedIdList, pendingDispatchIdList } =
            context.processingProgress;

        if (uploadedIdList.includes(fileId)) return context;

        return {
            processingProgress: {
                ...context.processingProgress,
                uploadedIdList: [...uploadedIdList, fileId],
                pendingDispatchIdList: [...pendingDispatchIdList, fileId],
            },
        };
    },

    handleDispatchSuccess({
        context,
        event,
    }: {
        context: MachineContext;
        event: MachineEvents;
    }) {
        assertEvent(event, ArchiveDispatchEvent.SUCCEEDED);

        const dispatchedIdSet = new Set(
            context.processingProgress.dispatchedIdList,
        );

        for (const fileId of event.data.fileIdList) {
            dispatchedIdSet.add(fileId);
        }

        return {
            processingProgress: {
                ...context.processingProgress,
                dispatchedIdList: Array.from(dispatchedIdSet),
            },
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
