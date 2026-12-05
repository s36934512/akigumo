import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./logic.js";
import type { MachineContext, MachineEvents } from "./schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_ATTACH_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    actions: {
        handleSaveSuccess: assign(machineActions.handleSaveSuccess),

        prepareSyncIntent: assign(({ context }) => {
            if (context.parent == null || context.childArchiveIdList === null) {
                return {
                    nextIntent: undefined,
                };
            }

            return {
                nextIntent: createSyncIntentOutbox("archive-attach", {
                    parent: context.parent,
                    childArchiveIdList: context.childArchiveIdList,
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
    id: "attachArchive",
    initial: "RECEIVING_REQUEST",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        parent: null,
        childArchiveIdList: null,
        error: null,
        nextIntent: null,
    },
    states: {
        RECEIVING_REQUEST: {
            on: {
                ARCHIVE_ATTACH_SUCCEEDED: {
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
