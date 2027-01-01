import { assertEvent } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";
import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import {
    ArchiveConceptEvent,
    conceptAssociationTask,
} from "../archive-concept.workflow-input.js";
import type {
    MachineContext,
    MachineEvents,
} from "./archive-concept.workflow-schema.js";

export const machineActions = {
    receiveRequest({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveConceptEvent.SUCCEEDED);

        return { request: event.data };
    },

    prepareCreation({ context }: { context: MachineContext }) {
        if (!context.request) {
            throw new Error("Missing concept request");
        }

        return {
            nextIntent: createSyncIntentOutbox("concept-create", {
                itemList: context.request.itemList,
            }),
        };
    },

    prepareGraphSync({ context }: { context: MachineContext }) {
        if (!context.request) {
            throw new Error("Missing concept request");
        }

        return {
            nextIntent: createSyncIntentOutbox(
                conceptAssociationTask.name,
                context.request.graph,
            ),
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        return {
            error: isWorkflowFailureEvent(event)
                ? event.error
                : `Unexpected workflow event: ${event}`,
        };
    },
};
