import { assign, setup } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";

import { machineActions } from "./attach.logic.js";
import type {
    MachineContext,
    MachineEvents,
} from "./attach.workflow-schema.js";

export const WORKFLOW_TYPE = "ARCHIVE_ATTACH_FLOW_V1";

export const machine = setup({
    types: {
        context: {} as MachineContext,
        events: {} as MachineEvents,
    },
    guards: {
        hasArchiveToSync: ({ context }) =>
            context.childArchiveIdList !== null &&
            context.childArchiveIdList.length > 0,
    },
    actions: {
        handleAttachSuccess: assign(machineActions.handleAttachSuccess),

        handleFailure: assign(machineActions.handleFailure),

        prepareGraphSyncIntent: assign(({ context }) => {
            if (
                context.parentList === null ||
                !context.childArchiveIdList?.length
            ) {
                return { nextIntent: null };
            }

            return {
                nextIntent: createSyncIntentOutbox("archive-attach", {
                    parentList: context.parentList,
                    childArchiveIdList: context.childArchiveIdList,
                }),
            };
        }),

        clearNextIntent: assign({
            nextIntent: null,
        }),
    },
}).createMachine({
    id: "archiveAttach",
    initial: "SAVING_ARCHIVE",
    on: {
        "*": {
            target: ".FAILED",
            actions: "handleFailure",
        },
    },
    context: {
        parentList: null,
        childArchiveIdList: null,
        error: null,
        nextIntent: null,
    },
    states: {
        SAVING_ARCHIVE: {
            on: {
                ARCHIVE_ATTACH_SUCCEEDED: {
                    target: "CHECK_GRAPH_SYNC",
                    actions: "handleAttachSuccess",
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
