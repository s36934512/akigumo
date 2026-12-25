import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./archive-create.logic.js";
import type {
    MachineContext,
    MachineEvents,
} from "./archive-create.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_CREATE_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    actions: {
        handleCreateSuccess: assign(machineActions.handleCreateSuccess),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (context.archiveId === null || context.parentList === null) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox("archive-create", {
                    archiveId: context.archiveId,
                    parentList: context.parentList,
                }),
            };
        }),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "archiveCreate",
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
        archiveId: null,
        parentList: null,
    },
    states: {
        RECEIVING_REQUEST: {
            on: {
                ARCHIVE_CREATE_SUCCEEDED: {
                    target: "SYNCING_GRAPH",
                    actions: ["handleCreateSuccess", "prepareGraphSyncIntent"],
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
