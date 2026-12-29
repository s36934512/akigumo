import { assertEvent } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/graph-sync.processor.js";
import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveCreateEvent } from "../archive-create.workflow-input.js";
import type { MachineEvents } from "./archive-create.workflow-schema.js";

export const machineActions = {
    handleCreateSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveCreateEvent.SUCCEEDED);

        return {
            nextIntent: createSyncIntentOutbox("archive-create", event.data),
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
