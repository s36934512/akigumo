import { assertEvent } from "xstate";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/graph-sync.processor.js";
import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ConceptCreateEvent } from "../concept-create.workflow-input.js";
import type { MachineEvents } from "./concept-create.workflow-schema.js";

export const machineActions = {
    handleCreateSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ConceptCreateEvent.SUCCEEDED);

        return {
            nextIntent: createSyncIntentOutbox("concept-create", event.data),
            conceptIdList: event.data.itemList.map((item) => item.conceptId),
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
