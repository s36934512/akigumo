import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveReorderEvent } from "../archive-reorder.workflow-input.js";
import type { MachineEvents } from "./archive-reorder.workflow-schema.js";

export const machineActions = {
    handleReorderSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveReorderEvent.SUCCEEDED);

        return event.data;
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
