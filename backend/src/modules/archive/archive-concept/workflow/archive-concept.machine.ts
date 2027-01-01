import { assign, setup } from "xstate";

import { GraphOperationSuccessResultsSchema } from "#app/contracts/index.js";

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
    actions: {
        receiveRequest: assign(machineActions.receiveRequest),
        prepareCreation: assign(machineActions.prepareCreation),
        prepareGraphSync: assign(machineActions.prepareGraphSync),
        clearNextIntent: assign({ nextIntent: null }),
        handleFailure: assign(machineActions.handleFailure),
    },
}).createMachine({
    id: "archiveConcept",
    initial: "RECEIVING_REQUEST",
    context: {
        error: null,
        nextIntent: null,
        request: null,
    },
    on: {
        GRAPH_INTENT_CREATED_SUCCEEDED: {
            actions: "clearNextIntent",
        },
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    states: {
        RECEIVING_REQUEST: {
            on: {
                ARCHIVE_CONCEPT_SUCCEEDED: [
                    {
                        guard: ({ event }) => event.data.itemList.length > 0,
                        target: "CREATING_CONCEPTS",
                        actions: "receiveRequest",
                    },
                    {
                        target: "SYNCING_GRAPH",
                        actions: "receiveRequest",
                    },
                ],
            },
        },
        CREATING_CONCEPTS: {
            entry: "prepareCreation",
            on: {
                GRAPH_OPERATION_RESULT_SUCCEEDED: {
                    guard: ({ event }) =>
                        GraphOperationSuccessResultsSchema.safeParse(event.data)
                            .success,
                    target: "SYNCING_GRAPH",
                },
            },
        },
        SYNCING_GRAPH: {
            entry: "prepareGraphSync",
            on: {
                GRAPH_OPERATION_RESULT_SUCCEEDED: {
                    guard: ({ event }) =>
                        GraphOperationSuccessResultsSchema.safeParse(event.data)
                            .success,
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
