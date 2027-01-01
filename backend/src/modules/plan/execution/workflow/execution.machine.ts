import { assign, createMachine } from "xstate";
import { z } from "zod";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import {
    finishSchema,
    IMPORT_EXECUTION_STEP,
    IMPORT_GRAPH_FINISH,
    publicationKeySchema,
    publicationResultSchema,
    stepResultSchema,
} from "../execution.schema.js";

export const IMPORT_EXECUTION_WORKFLOW_TYPE = "IMPORT_EXECUTION";

const stepResultEventSchema = z.object({
    type: z.literal(`${IMPORT_EXECUTION_STEP}_SUCCEEDED`),
    data: stepResultSchema,
});

const finishResultEventSchema = z.object({
    data: stepResultSchema,
});

const graphResultEventSchema = z.object({
    data: z.object({
        execution: z.object({
            records: z.tuple([publicationResultSchema]),
        }),
    }),
});

const graphFailureEventSchema = z.object({
    error: z.object({
        message: z.string(),
    }),
});

type ExecutionContext = {
    nextIntent: {
        operation: string;
        payload: unknown;
    } | null;
    publication?: z.infer<typeof publicationKeySchema>;
    error: string | null;
};

const initialContext: ExecutionContext = {
    nextIntent: null,
    error: null,
};

function createGraphFinishIntent(context: ExecutionContext, event: unknown) {
    const key = publicationKeySchema.parse(context.publication);

    const parsedResult = graphResultEventSchema.safeParse(event);

    const result = parsedResult.success
        ? parsedResult.data.data.execution.records[0]
        : null;

    const parsedFailure = graphFailureEventSchema.safeParse(event);

    const outcome =
        result?.operationId === key.operationId
            ? {
                  status: "SUCCEEDED",
                  result,
              }
            : {
                  status: "FAILED",
                  error: parsedFailure.success
                      ? parsedFailure.data.error.message
                      : "INVALID_GRAPH_RESULT",
              };

    return {
        operation: IMPORT_GRAPH_FINISH,
        payload: finishSchema.parse({
            ...key,
            outcome,
        }),
    };
}

export const executionMachine = createMachine({
    id: "importExecution",

    initial: "RUNNING",

    context: initialContext,

    // An intent acknowledgement may arrive after the Python
    // result. Never emit the previous intent again.
    on: {
        GRAPH_INTENT_CREATED_SUCCEEDED: {
            actions: assign({
                nextIntent: null,
            }),
        },
    },

    states: {
        RUNNING: {
            on: {
                [`${IMPORT_EXECUTION_STEP}_SUCCEEDED`]: [
                    {
                        guard: ({ event }) =>
                            stepResultEventSchema.parse(event).data.status ===
                            "PUBLISH",

                        target: "PUBLISHING",

                        actions: assign(({ event }) => {
                            const result =
                                stepResultEventSchema.parse(event).data;

                            if (result.status !== "PUBLISH") {
                                throw new Error("Invalid publication");
                            }

                            return {
                                publication: result.key,
                                nextIntent: createSyncIntentOutbox(
                                    "upload-publish",
                                    result.key,
                                ),
                            };
                        }),
                    },
                    {
                        guard: ({ event }) =>
                            stepResultEventSchema.parse(event).data.status ===
                            "CONTINUE",

                        actions: assign(({ event }) => {
                            const result =
                                stepResultEventSchema.parse(event).data;

                            if (result.status !== "CONTINUE") {
                                throw new Error("Invalid execution step");
                            }

                            return {
                                nextIntent: {
                                    operation: IMPORT_EXECUTION_STEP,
                                    payload: result.next,
                                },
                            };
                        }),
                    },
                    {
                        guard: ({ event }) =>
                            stepResultEventSchema.parse(event).data.status ===
                            "SUCCEEDED",

                        target: "SUCCEEDED",
                    },
                    {
                        guard: ({ event }) =>
                            stepResultEventSchema.parse(event).data.status ===
                            "CANCELLED",

                        target: "CANCELLED",
                    },
                    {
                        target: "FAILED",

                        actions: assign(({ event }) => {
                            const result =
                                stepResultEventSchema.parse(event).data;

                            return {
                                error:
                                    result.status === "FAILED"
                                        ? result.error
                                        : "INVALID_RESULT",
                            };
                        }),
                    },
                ],

                [`${IMPORT_EXECUTION_STEP}_FAILED`]: {
                    target: "FAILED",

                    actions: assign({
                        error: "STEP_FAILED",
                    }),
                },
            },
        },

        PUBLISHING: {
            on: {
                GRAPH_OPERATION_RESULT_SUCCEEDED: "FINISHING",
                GRAPH_OPERATION_RESULT_FAILED: "FINISHING",
                GRAPH_INTENT_CREATED_FAILED: "FINISHING",
            },
        },

        FINISHING: {
            entry: assign({
                nextIntent: ({ context, event }) =>
                    createGraphFinishIntent(context, event),
            }),

            on: {
                [`${IMPORT_GRAPH_FINISH}_SUCCEEDED`]: [
                    {
                        guard: ({ event }) =>
                            finishResultEventSchema.parse(event).data.status ===
                            "CONTINUE",

                        target: "RUNNING",

                        actions: assign(({ event }) => {
                            const result =
                                finishResultEventSchema.parse(event).data;

                            if (result.status !== "CONTINUE") {
                                throw new Error("Invalid graph continuation");
                            }

                            return {
                                nextIntent: {
                                    operation: IMPORT_EXECUTION_STEP,
                                    payload: result.next,
                                },
                            };
                        }),
                    },
                    {
                        guard: ({ event }) =>
                            finishResultEventSchema.parse(event).data.status ===
                            "SUCCEEDED",

                        target: "SUCCEEDED",
                    },
                    {
                        guard: ({ event }) =>
                            finishResultEventSchema.parse(event).data.status ===
                            "CANCELLED",

                        target: "CANCELLED",
                    },
                    {
                        target: "FAILED",

                        actions: assign({
                            error: "GRAPH_PUBLICATION_FAILED",
                        }),
                    },
                ],

                [`${IMPORT_GRAPH_FINISH}_FAILED`]: {
                    target: "FAILED",

                    actions: assign({
                        error: "GRAPH_RESULT_FAILED",
                    }),
                },
            },
        },

        FAILED: {
            type: "final",
            entry: assign({
                nextIntent: null,
            }),
        },

        SUCCEEDED: {
            type: "final",
            entry: assign({
                nextIntent: null,
            }),
        },

        CANCELLED: {
            type: "final",
            entry: assign({
                nextIntent: null,
            }),
        },
    },
});
