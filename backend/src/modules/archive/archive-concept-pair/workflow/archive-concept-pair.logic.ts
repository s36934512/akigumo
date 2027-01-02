import { assertEvent } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";
import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import {
    ArchiveConceptPairEvent,
    conceptPairTask,
    searchProcessor,
} from "../archive-concept-pair.workflow-input.js";
import type {
    MachineContext,
    MachineEvents,
} from "./archive-concept-pair.workflow-schema.js";

function requireRequest(context: MachineContext) {
    if (!context.request) {
        throw new Error("Missing concept pair request");
    }

    return context.request;
}

export const machineActions = {
    receiveRequest({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveConceptPairEvent.SUCCEEDED);

        return {
            request: event.data,
        };
    },

    prepareCreation({ context }: { context: MachineContext }) {
        const request = requireRequest(context);

        return {
            nextIntent: createSyncIntentOutbox("concept-create", {
                itemList: request.itemList,
            }),
        };
    },

    prepareGraphSync({ context }: { context: MachineContext }) {
        const request = requireRequest(context);

        return {
            nextIntent: createSyncIntentOutbox(
                conceptPairTask.name,
                request.graph,
            ),
        };
    },

    prepareSearch({ context }: { context: MachineContext }) {
        const request = requireRequest(context);

        return {
            nextIntent: {
                operation: searchProcessor.name,
                payload: {
                    archiveIdList: request.graph.taskList.map(
                        (item) => item.targetId,
                    ),
                },
            },
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        return isWorkflowFailureEvent(event) ? { error: event.error } : {};
    },
};
