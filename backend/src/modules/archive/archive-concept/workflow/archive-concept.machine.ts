import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./archive-concept.logic.js";
import type {
    MachineContext,
    MachineEvents,
} from "./archive-concept.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_CONCEPT_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasGraphSyncData: ({ context }) =>
            context.conceptPool !== null && context.associationList !== null,
    },
    actions: {
        handleAssociationSuccess: assign(
            machineActions.handleAssociationSuccess,
        ),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (
                context.conceptPool === null ||
                context.associationList === null
            ) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox("concept-association", {
                    conceptPool: context.conceptPool,
                    associationList: context.associationList,
                }),
            };
        }),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "archiveConcept",
    initial: "ASSOCIATING",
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
        associationList: null,
    },
    states: {
        ASSOCIATING: {
            on: {
                ARCHIVE_CONCEPT_SUCCEEDED: {
                    target: "CHECK_GRAPH_SYNC",
                    actions: "handleAssociationSuccess",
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
            entry: "clearNextIntent",
            type: "final",
        },

        FAILED: {
            entry: "clearNextIntent",
            type: "final",
        },
    },
});
