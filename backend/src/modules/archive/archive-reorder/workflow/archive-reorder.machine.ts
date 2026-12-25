import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./archive-reorder.logic.js";
import type { MachineContext, MachineEvents } from "./archive-reorder.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_REORDER_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    actions: {
        handleReorderSuccess: assign(machineActions.handleReorderSuccess),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (
                context.parent === null ||
                context.orderedArchiveIdList === null
            ) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox("archive-reorder", {
                    parent: context.parent,
                    expectedCollectionRevision: context.expectedCollectionRevision,
                    orderedArchiveIdList: context.orderedArchiveIdList,
                }),
            };
        }),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "archiveReorder",
    initial: "RECEIVING_REQUEST",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        error: null,
        nextIntent: null,
        parent: null,
        orderedArchiveIdList: null,
    },
    states: {
        RECEIVING_REQUEST: {
            on: {
                ARCHIVE_REORDER_SUCCEEDED: {
                    target: "SYNCING_GRAPH",
                    actions: ["handleReorderSuccess", "prepareGraphSyncIntent"],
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
