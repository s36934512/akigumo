import { assign, setup } from "xstate";
import { GraphOperationSuccessResultsSchema } from "#app/contracts/index.js";
import { machineActions } from "./archive-concept-pair.logic.js";
import type {
    MachineContext,
    MachineEvents,
} from "./archive-concept-pair.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_CONCEPT_PAIR_FLOW_V1";
export const machine = setup({
    types: { context: {} as MachineContext, events: {} as MachineEvents },
    actions: {
        receiveRequest: assign(machineActions.receiveRequest),
        prepareCreation: assign(machineActions.prepareCreation),
        prepareGraphSync: assign(machineActions.prepareGraphSync),
        prepareSearch: assign(machineActions.prepareSearch),
        clearNextIntent: assign({ nextIntent: null }),
        handleFailure: assign(machineActions.handleFailure),
    },
}).createMachine({
    id: "archiveConceptPair",
    initial: "RECEIVING_REQUEST",
    context: { error: null, nextIntent: null, request: null },
    on: {
        GRAPH_INTENT_CREATED_SUCCEEDED: { actions: "clearNextIntent" },
        "*": { target: ".FAILED", actions: "handleFailure" },
    },
    states: {
        RECEIVING_REQUEST: {
            on: {
                ARCHIVE_CONCEPT_PAIR_SUCCEEDED: [
                    {
                        guard: ({ event }) => event.data.itemList.length > 0,
                        target: "CREATING_CONCEPTS",
                        actions: "receiveRequest",
                    },
                    { target: "SYNCING_GRAPH", actions: "receiveRequest" },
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
                    target: "QUEUEING_SEARCH",
                },
            },
        },
        QUEUEING_SEARCH: {
            entry: "prepareSearch",
            on: { ARCHIVE_CONCEPT_PAIR_SEARCH_SUCCEEDED: "SUCCESS" },
        },
        SUCCESS: { entry: "clearNextIntent", type: "final" },
        FAILED: { entry: "clearNextIntent", type: "final" },
    },
});
