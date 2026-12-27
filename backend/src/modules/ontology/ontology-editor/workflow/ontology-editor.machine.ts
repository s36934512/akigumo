import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./ontology-editor.logic.js";
import type { MachineContext, MachineEvents } from "./ontology-editor.workflow-schema.js";

export const WORKFLOW_TYPE = "ONTOLOGY_EDITOR_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasGraphSyncData: ({ context }) =>
            context.conceptIdList !== null && context.conceptIdList.length > 0,
    },
    actions: {
        handleEditSuccess: assign(machineActions.handleEditSuccess),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            const conceptIdList = context.conceptIdList;

            if (!conceptIdList?.length) {
                return { nextIntent: undefined };
            }

            return {
                nextIntent: createSyncIntentOutbox(
                    "concept-registry",
                    conceptIdList,
                ),
            };
        }),

        clearNextIntent: assign({ nextIntent: undefined }),
    },
}).createMachine({
    id: "ontologyEditor",
    initial: "SAVING_CONCEPT",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        error: null,
        nextIntent: null,
        conceptIdList: null,
    },
    states: {
        SAVING_CONCEPT: {
            on: {
                ONTOLOGY_EDITOR_SUCCEEDED: {
                    target: "CHECKING_GRAPH_SYNC",
                    actions: "handleEditSuccess",
                },
            },
        },

        CHECKING_GRAPH_SYNC: {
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
            entry: "clearNextIntent",
            type: "final",
        },

        FAILED: {
            entry: "clearNextIntent",
            type: "final",
        },
    },
});
