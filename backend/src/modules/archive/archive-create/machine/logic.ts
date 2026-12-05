import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveCreateEvent } from "../core/processor/create.js";
import type { MachineEvents } from "./schema.js";

export const machineActions = {
    handleCreateSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveCreateEvent.SUCCEEDED);

        return {
            archiveId: event.data.archiveId,
            parentList: event.data.parentList,
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
