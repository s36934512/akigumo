import { assertEvent, assign, setup } from "xstate";
import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";
import { isWorkflowFailureEvent } from "#app/workflow/index.js";
import { EquivalenceEvent } from "../update/update.workflow-input.js";
import type { MachineContext, MachineEvents } from "./ontology-equivalence.workflow-schema.js";

export const WORKFLOW_TYPE = "ONTOLOGY_EQUIVALENCE_FLOW_V1";
export const machine = setup({
    types: { context: {} as MachineContext, events: {} as MachineEvents },
    actions: {
        prepare: assign(({ event }) => {
            assertEvent(event, EquivalenceEvent.SUCCEEDED);
            return {
                nextIntent: createSyncIntentOutbox(
                    "concept-equivalence",
                    event.data,
                ),
            };
        }),
        clear: assign({ nextIntent: null }),
        fail: assign(({ event }) =>
            isWorkflowFailureEvent(event) ? { error: event.error } : {},
        ),
    },
}).createMachine({
    id: "ontologyEquivalence",
    initial: "PREPARING",
    context: { error: null, nextIntent: null },
    on: { "*": { target: ".FAILED", actions: "fail" } },
    states: {
        PREPARING: {
            on: {
                ONTOLOGY_EQUIVALENCE_SUCCEEDED: {
                    target: "SYNCING_GRAPH",
                    actions: "prepare",
                },
            },
        },
        SYNCING_GRAPH: {
            on: {
                GRAPH_INTENT_CREATED_SUCCEEDED: { actions: "clear" },
                GRAPH_OPERATION_RESULT_SUCCEEDED: "SUCCESS",
            },
        },
        SUCCESS: { entry: "clear", type: "final" },
        FAILED: { entry: "clear", type: "final" },
    },
});
