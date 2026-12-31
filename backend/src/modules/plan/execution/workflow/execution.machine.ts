import { assign, createMachine } from "xstate";
import { z } from "zod";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import {
    finishOperation,
    finishSchema,
    publicationKeySchema,
    publicationResultSchema,
    stepOperation,
    stepResultSchema,
} from "../execution.schema.js";

export const executionWorkflowType = "IMPORT_EXECUTION";

const resultEvent = z.object({
    type: z.literal(`${stepOperation}_SUCCEEDED`),
    data: stepResultSchema,
});
const finishEvent = z.object({ data: stepResultSchema });
const graphEvent = z.object({
    data: z.object({
        execution: z.object({ records: z.tuple([publicationResultSchema]) }),
    }),
});

type ExecutionContext = {
    nextIntent: { operation: string; payload: unknown } | null;
    publication?: z.infer<typeof publicationKeySchema>;
    error: string | null;
};

function finishGraph(context: ExecutionContext, event: unknown) {
    const key = publicationKeySchema.parse(context.publication);
    const parsed = graphEvent.safeParse(event);
    const result = parsed.success
        ? parsed.data.data.execution.records[0]
        : null;
    const failure = z
        .object({
            error: z.object({
                message: z.string(),
            }),
        })
        .safeParse(event);
    const outcome =
        result?.operationId === key.operationId
            ? { status: "SUCCEEDED", result }
            : {
                  status: "FAILED",
                  error: failure.success
                      ? failure.data.error.message
                      : "INVALID_GRAPH_RESULT",
              };
    return {
        operation: finishOperation,
        payload: finishSchema.parse({ ...key, outcome }),
    };
}

const initialContext: ExecutionContext = { nextIntent: null, error: null };

export const executionMachine = createMachine({
    id: "importExecution",
    initial: "RUNNING",
    context: initialContext,
    // An intent acknowledgement may arrive after the Python result. Never emit the previous intent again.
    on: {
        GRAPH_INTENT_CREATED_SUCCEEDED: {
            actions: assign({ nextIntent: null }),
        },
    },
    states: {
        RUNNING: {
            on: {
                [`${stepOperation}_SUCCEEDED`]: [
                    {
                        guard: ({ event }) =>
                            resultEvent.parse(event).data.status === "PUBLISH",
                        target: "PUBLISHING",
                        actions: assign(({ event }) => {
                            const result = resultEvent.parse(event).data;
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
                            resultEvent.parse(event).data.status === "CONTINUE",
                        actions: assign(({ event }) => {
                            const result = resultEvent.parse(event).data;
                            if (result.status !== "CONTINUE") {
                                throw new Error("Invalid execution step");
                            }
                            return {
                                nextIntent: {
                                    operation: stepOperation,
                                    payload: result.next,
                                },
                            };
                        }),
                    },
                    {
                        guard: ({ event }) =>
                            resultEvent.parse(event).data.status ===
                            "SUCCEEDED",
                        target: "SUCCEEDED",
                    },
                    {
                        guard: ({ event }) =>
                            resultEvent.parse(event).data.status ===
                            "CANCELLED",
                        target: "CANCELLED",
                    },
                    {
                        target: "FAILED",
                        actions: assign(({ event }) => {
                            const result = resultEvent.parse(event).data;
                            return {
                                error:
                                    result.status === "FAILED"
                                        ? result.error
                                        : "INVALID_RESULT",
                            };
                        }),
                    },
                ],
                [`${stepOperation}_FAILED`]: {
                    target: "FAILED",
                    actions: assign({ error: "STEP_FAILED" }),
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
                nextIntent: ({ context, event }) => finishGraph(context, event),
            }),
            on: {
                [`${finishOperation}_SUCCEEDED`]: [
                    {
                        guard: ({ event }) =>
                            finishEvent.parse(event).data.status === "CONTINUE",
                        target: "RUNNING",
                        actions: assign(({ event }) => {
                            const result = finishEvent.parse(event).data;
                            if (result.status !== "CONTINUE") {
                                throw new Error("Invalid graph continuation");
                            }
                            return {
                                nextIntent: {
                                    operation: stepOperation,
                                    payload: result.next,
                                },
                            };
                        }),
                    },
                    {
                        guard: ({ event }) =>
                            finishEvent.parse(event).data.status ===
                            "SUCCEEDED",
                        target: "SUCCEEDED",
                    },
                    {
                        guard: ({ event }) =>
                            finishEvent.parse(event).data.status ===
                            "CANCELLED",
                        target: "CANCELLED",
                    },
                    {
                        target: "FAILED",
                        actions: assign({ error: "GRAPH_PUBLICATION_FAILED" }),
                    },
                ],
                [`${finishOperation}_FAILED`]: {
                    target: "FAILED",
                    actions: assign({ error: "GRAPH_RESULT_FAILED" }),
                },
            },
        },
        FAILED: { type: "final", entry: assign({ nextIntent: null }) },
        SUCCEEDED: { type: "final", entry: assign({ nextIntent: null }) },
        CANCELLED: { type: "final", entry: assign({ nextIntent: null }) },
    },
});
