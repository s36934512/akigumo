import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { ARCHIVE_DISPATCH } from "../../archive-integration/index.js";
import { actions } from "./archive-upload.logic.js";
import type { MachineContext, MachineEvents } from "./archive-upload.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_UPLOAD_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasPendingDispatch: ({ context }) => {
            const { pendingDispatchIdList } = context.processingProgress;

            return (
                context.graphSyncCompleted && pendingDispatchIdList.length > 0
            );
        },

        areAllFilesDispatched: ({ context }) => {
            const dispatchedIdSet = new Set(
                context.processingProgress.dispatchedIdList,
            );

            return (
                context.graphSyncCompleted &&
                context.fileList.every((fileId) => dispatchedIdSet.has(fileId))
            );
        },
    },
    actions: {
        handleIntentSuccess: assign(actions.handleIntentSuccess),

        handleDispatchSuccess: assign(actions.handleDispatchSuccess),

        prepareSyncTask: assign(({ context }) => ({
            nextIntent: createSyncIntentOutbox("file-registry", {
                parent: context.parent,
                planId: context.planId,
                fileList: context.fileList.map((id) => ({
                    fileId: id,
                    archiveId: id,
                })),
            }),
        })),

        handleSyncTaskSuccess: assign({
            graphSyncCompleted: true,
        }),

        markFileUploaded: assign(actions.markFileUploaded),

        prepareDispatchIntent: assign(({ context }) => {
            const dispatchIdList = [
                ...context.processingProgress.pendingDispatchIdList,
            ];

            return {
                nextIntent: {
                    operation: ARCHIVE_DISPATCH,
                    payload: {
                        fileIdList: dispatchIdList,
                        prepared: !!context.planId,
                        ...(context.target
                            ? { target: context.target }
                            : {
                                  remainingUncompressDepth: context.planId
                                      ? 0
                                      : 3,
                              }),
                    },
                },
                processingProgress: {
                    ...context.processingProgress,
                    pendingDispatchIdList: [],
                    dispatchingIdList: dispatchIdList,
                },
            };
        }),

        clearNextIntent: assign({ nextIntent: null }),

        handleFailure: assign(actions.handleFailure),
    },
}).createMachine({
    id: "archiveUpload",
    initial: "VALIDATING_INTENT",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        parent: null,
        fileList: [],
        error: null,
        nextIntent: null,
        processingProgress: {
            uploadedIdList: [],
            pendingDispatchIdList: [],
            dispatchedIdList: [],
        },
        graphSyncCompleted: false,
    },
    states: {
        VALIDATING_INTENT: {
            on: {
                ARCHIVE_UPLOAD_INTENT_SUCCEEDED: [
                    {
                        guard: ({ event }) => !!event.data.target,
                        target: "PROCESSING_UPLOAD",
                        actions: [
                            "handleIntentSuccess",
                            "handleSyncTaskSuccess",
                        ],
                    },
                    {
                        guard: ({ event }) => event.data.fileIdList.length > 0,
                        target: "PROCESSING_UPLOAD",
                        actions: ["handleIntentSuccess", "prepareSyncTask"],
                    },
                    {
                        target: "SUCCESS",
                    },
                ],
            },
        },

        PROCESSING_UPLOAD: {
            initial: "COLLECTING",

            states: {
                COLLECTING: {
                    on: {
                        GRAPH_INTENT_CREATED_SUCCEEDED: {
                            actions: "clearNextIntent",
                        },

                        GRAPH_OPERATION_RESULT_SUCCEEDED: {
                            actions: "handleSyncTaskSuccess",
                        },

                        ARCHIVE_UPLOAD_FINISHED_SUCCEEDED: {
                            actions: "markFileUploaded",
                        },
                    },

                    always: [
                        {
                            guard: "hasPendingDispatch",
                            target: "DISPATCHING",
                            actions: "prepareDispatchIntent",
                        },
                        {
                            guard: "areAllFilesDispatched",
                            target: "#archiveUpload.SUCCESS",
                        },
                    ],
                },

                DISPATCHING: {
                    on: {
                        ARCHIVE_UPLOAD_FINISHED_SUCCEEDED: {
                            actions: ["markFileUploaded", "clearNextIntent"],
                        },

                        ARCHIVE_DISPATCH_SUCCEEDED: {
                            target: "COLLECTING",
                            actions: [
                                "handleDispatchSuccess",
                                "clearNextIntent",
                            ],
                        },
                    },
                },
            },
        },

        SUCCESS: {
            type: "final",
            entry: "clearNextIntent",
        },

        FAILED: {
            type: "final",
            entry: "clearNextIntent",
        },
    },
});
