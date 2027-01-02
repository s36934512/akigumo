import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./ontology-pair.logic.js";
import type {
    MachineContext,
    MachineEvents,
} from "./ontology-pair.workflow-schema.js";

export const WORKFLOW_TYPE = "ONTOLOGY_PAIR_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasPairToSync: ({ context }) =>
            context.conceptPool !== null &&
            context.pairAssociationList !== null &&
            context.pairAssociationList.length > 0,
    },
    actions: {
        handlePairSuccess: assign(machineActions.handlePairSuccess),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (
                context.conceptPool === null ||
                context.pairAssociationList === null ||
                context.pairAssociationList.length === 0
            ) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox("ontology-pair", {
                    conceptPool: context.conceptPool,
                    pairAssociationList: context.pairAssociationList.map(
                        (task) => ({ ...task, targetType: "CONCEPT" }),
                    ),
                }),
            };
        }),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "ontologyPair",
    initial: "INDEXING",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        error: null,
        nextIntent: null,
        conceptPool: null,
        pairAssociationList: null,
    },
    states: {
        INDEXING: {
            on: {
                ONTOLOGY_PAIR_SUCCEEDED: {
                    target: "CHECK_GRAPH_SYNC",
                    actions: "handlePairSuccess",
                },
            },
        },

        CHECK_GRAPH_SYNC: {
            always: [
                {
                    guard: "hasPairToSync",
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
