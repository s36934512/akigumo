import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveReorderEvent } from "../core/processor/reorder.js";
import type { MachineEvents } from "./schema.js";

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
