import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./logic.js";
import type { MachineContext, MachineEvents } from "./schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_CREATE_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    actions: {
        handleCreateSuccess: assign(machineActions.handleCreateSuccess),

        prepareSyncIntent: assign(({ context }) => {
            if (context.archiveId === null || context.parentList === null) {
                return {
                    nextIntent: undefined,
                };
            }

            return {
                nextIntent: createSyncIntentOutbox("archive-create", {
                    archiveId: context.archiveId,
                    parentList: context.parentList,
                }),
            };
        }),

        clearNextIntent: assign({
            nextIntent: undefined,
        }),

        handleFailure: assign(({ event }) => ({
            error: "error" in event ? event.error : "Unknown error",
            nextIntent: undefined,
        })),
    },
}).createMachine({
    id: "createArchive",
    initial: "RECEIVING_REQUEST",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        archiveId: null,
        parentList: null,
        error: null,
        nextIntent: null,
    },
    states: {
        RECEIVING_REQUEST: {
            on: {
                ARCHIVE_CREATE_SUCCEEDED: {
                    target: "SYNCING_GRAPH",
                    actions: ["handleCreateSuccess", "prepareSyncIntent"],
                },
            },
        },

        SYNCING_GRAPH: {
            on: {
                GRAPH_INTENT_CREATED_SUCCEEDED: {
                    actions: "clearNextIntent",
                },
                GRAPH_OPERATION_RESULT_SUCCEEDED: {
                    target: "SUCCESS",
                    actions: "clearNextIntent",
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
