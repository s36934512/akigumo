import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./archive-concept-remove.logic.js";
import type { MachineContext, MachineEvents } from "./archive-concept-remove.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_CONCEPT_REMOVE_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasGraphSyncData: ({ context }) => context.request !== null,
    },
    actions: {
        handleSaveSuccess: assign(machineActions.handleSaveSuccess),

        handleFailure: assign(machineActions.handleFailure),

        clearNextIntent: assign({ nextIntent: null }),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (context.request === null) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox(
                    "concept-association-remove",
                    {
                        request: context.request,
                    },
                ),
            };
        }),
    },
}).createMachine({
    id: "archive-concept-remove",
    initial: "REMOVING_ASSOCIATION",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        error: null,
        nextIntent: null,
        request: null,
    },
    states: {
        REMOVING_ASSOCIATION: {
            on: {
                ARCHIVE_CONCEPT_REMOVE_SUCCEEDED: {
                    target: "CHECK_GRAPH_SYNC",
                    actions: "handleSaveSuccess",
                },
            },
        },

        CHECK_GRAPH_SYNC: {
            always: [
                {
                    guard: "hasGraphSyncData",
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
            type: "final",
            entry: "clearNextIntent",
        },

        FAILED: {
            type: "final",
            entry: "clearNextIntent",
        },
    },
});
