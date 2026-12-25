import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";
import { ARCHIVE_RESTORE_RESULT } from "../archive-restore.result-processor.js";
import { machineActions } from "./archive-restore.logic.js";
import type { MachineContext, MachineEvents } from "./archive-restore.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_RESTORE_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasArchiveToSync: ({ context }) =>
            context.restoreCommandList !== null &&
            context.restoreCommandList.length > 0,
    },
    actions: {
        handleRestoreSuccess: assign(machineActions.handleRestoreSuccess),

        handleRestoreResultSuccess: assign(
            machineActions.handleRestoreResultSuccess,
        ),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (!context.restoreCommandList?.length) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox(
                    "archive-restore",
                    context.restoreCommandList,
                ),
            };
        }),

        prepareRestoreResultIntent: assign(({ context }) => {
            if (!context.restoreResult?.length) {
                return { nextIntent: null };
            }

            return {
                nextIntent: {
                    operation: ARCHIVE_RESTORE_RESULT,
                    payload: context.restoreResult,
                },
            };
        }),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "archiveRestore",
    initial: "RESTORING_ARCHIVE",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        error: null,
        nextIntent: null,
        restoreCommandList: null,
        restoreResult: null,
    },
    states: {
        RESTORING_ARCHIVE: {
            on: {
                ARCHIVE_RESTORE_SUCCEEDED: {
                    target: "CHECK_GRAPH_SYNC",
                    actions: "handleRestoreSuccess",
                },
            },
        },

        CHECK_GRAPH_SYNC: {
            always: [
                {
                    guard: "hasArchiveToSync",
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
                    target: "UPDATING_PRISMA",
                    actions: [
                        "handleRestoreResultSuccess",
                        "prepareRestoreResultIntent",
                    ],
                },
            },
        },

        UPDATING_PRISMA: {
            on: {
                ARCHIVE_RESTORE_RESULT_SUCCEEDED: {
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
