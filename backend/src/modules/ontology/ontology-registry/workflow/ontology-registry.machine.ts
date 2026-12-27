import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./ontology-registry.logic.js";
import type { MachineContext, MachineEvents } from "./ontology-registry.workflow-schema.js";

export const WORKFLOW_TYPE = "ONTOLOGY_REGISTRY_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasConceptToSync: ({ context }) =>
            context.conceptIdList !== null && context.conceptIdList.length > 0,
    },
    actions: {
        handleRegistrySuccess: assign(machineActions.handleRegistrySuccess),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (!context.conceptIdList?.length) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox(
                    "concept-registry",
                    context.conceptIdList,
                ),
            };
        }),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "ontologyRegistry",
    initial: "CREATING_CONCEPT",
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
        CREATING_CONCEPT: {
            on: {
                ONTOLOGY_REGISTRY_SUCCEEDED: {
                    target: "CHECK_GRAPH_SYNC",
                    actions: "handleRegistrySuccess",
                },
            },
        },

        CHECK_GRAPH_SYNC: {
            always: [
                {
                    guard: "hasConceptToSync",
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
