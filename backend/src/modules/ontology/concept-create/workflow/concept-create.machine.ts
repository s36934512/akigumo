import { assign, setup } from "xstate";

import { machineActions } from "./concept-create.logic.js";
import type {
    MachineContext,
    MachineEvents,
} from "./concept-create.workflow-schema.js";

export const WORKFLOW_TYPE = "CONCEPT_CREATE_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    actions: {
        handleCreateSuccess: assign(machineActions.handleCreateSuccess),

        handleFailure: assign(machineActions.handleFailure),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "conceptCreate",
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
        conceptIdList: null,
    },
    states: {
        RECEIVING_REQUEST: {
            on: {
                CONCEPT_CREATE_SUCCEEDED: {
                    target: "SYNCING_GRAPH",
                    actions: "handleCreateSuccess",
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
