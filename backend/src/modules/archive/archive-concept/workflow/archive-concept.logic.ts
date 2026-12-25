import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveConceptEvent } from "../archive-concept.workflow-input.js";
import type { MachineEvents } from "./archive-concept.workflow-schema.js";

export const machineActions = {
    handleAssociationSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveConceptEvent.SUCCEEDED);

        return {
            conceptPool: event.data.conceptPool,
            associationList: event.data.associationList,
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
