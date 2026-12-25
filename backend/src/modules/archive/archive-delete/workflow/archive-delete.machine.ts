import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./archive-delete.logic.js";
import type { MachineContext, MachineEvents } from "./archive-delete.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_DELETE_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasArchiveToSync: ({ context }) => context.deletionId !== null,
    },
    actions: {
        handleDeleteSuccess: assign(machineActions.handleDeleteSuccess),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (!context.deletionId) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox(
                    "archive-delete",
                    context.deletionId,
                ),
            };
        }),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "archiveDelete",
    initial: "SAVING_ARCHIVE",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        error: null,
        nextIntent: null,
        deletionId: null,
    },
    states: {
        SAVING_ARCHIVE: {
            on: {
                ARCHIVE_DELETE_SUCCEEDED: {
                    target: "CHECK_GRAPH_SYNC",
                    actions: "handleDeleteSuccess",
                },
            },
        },

        CHECK_GRAPH_SYNC: {
            always: [
                {
                    guard: "hasArchiveToSync",
                    target: "SYNCING_GRAPH",
                    actions: "prepareGraphSyncIntent",
                },
                {
                    target: "SUCCESS",
                },
            ],
        },

        SYNCING_GRAPH: {
            on: {
                GRAPH_INTENT_CREATED_SUCCEEDED: {
                    actions: "clearNextIntent",
                },

                GRAPH_OPERATION_RESULT_SUCCEEDED: {
                    target: "SUCCESS",
                },
            },
        },

        SUCCESS: {
            entry: "clearNextIntent",
            type: "final",
        },

        FAILED: {
            entry: "clearNextIntent",
            type: "final",
        },
    },
});
