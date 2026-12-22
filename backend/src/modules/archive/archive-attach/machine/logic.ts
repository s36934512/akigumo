import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveAttachEvent } from "../core/processor/workflow-input.js";
import type { MachineEvents } from "./schema.js";

export const machineActions = {
    handleAttachSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveAttachEvent.SUCCEEDED);

        return {
            parentList: event.data.parentList,
            childArchiveIdList: event.data.childArchiveIdList,
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
