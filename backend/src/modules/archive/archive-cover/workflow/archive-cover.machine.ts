import { assign, createMachine } from "xstate";

export const WORKFLOW_TYPE = "ARCHIVE_COVER_FLOW_V1";

// The first outbox entry already contains the complete graph intent.
export const machine = createMachine({
    id: "archiveCover",
    context: {
        nextIntent: null,
        error: null,
    },
    initial: "SYNCING_GRAPH",
    states: {
        SYNCING_GRAPH: {
            on: {
                GRAPH_INTENT_CREATED_SUCCEEDED: {},
                GRAPH_OPERATION_RESULT_SUCCEEDED: "SUCCESS",
                "*": {
                    target: "FAILED",
                    actions: assign({ error: ({ event }) => event.error }),
                },
            },
        },
        SUCCESS: { type: "final" },
        FAILED: { type: "final" },
    },
});
