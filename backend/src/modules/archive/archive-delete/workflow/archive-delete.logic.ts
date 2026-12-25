import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveDeleteEvent } from "../archive-delete.workflow-input.js";
import type { MachineEvents } from "./archive-delete.workflow-schema.js";

export const machineActions = {
    handleDeleteSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveDeleteEvent.SUCCEEDED);

        return {
            deletionId: event.data.deletionId,
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
