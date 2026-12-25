import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveAttachEvent } from "../attach.workflow-input.js";
import type { MachineEvents } from "./attach.workflow-schema.js";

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
