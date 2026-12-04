import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./logic.js";
import type { MachineContext, MachineEvents } from "./schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_REORDER_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    actions: {
        handleSaveSuccess: assign(machineActions.handleSaveSuccess),

        prepareSyncIntent: assign(({ context }) => {
            if (
                context.parent == null &&
                context.orderedArchiveIdList === null
            ) {
                return {
                    nextIntent: undefined,
                };
            }

            return {
                nextIntent: createSyncIntentOutbox("archive-reorder", {
                    parent: context.parent,
                    orderedArchiveIdList: context.orderedArchiveIdList,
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
    id: "reorderArchive",
    initial: "RECEIVING_REQUEST",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        parent: null,
        orderedArchiveIdList: null,
        error: null,
        nextIntent: null,
    },
    states: {
        RECEIVING_REQUEST: {
            on: {
                ARCHIVE_REORDER_SUCCEEDED: {
                    target: "SYNCING_GRAPH",
                    actions: ["handleSaveSuccess", "prepareSyncIntent"],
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
