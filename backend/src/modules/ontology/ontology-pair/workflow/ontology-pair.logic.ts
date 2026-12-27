import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { OntologyPairEvent } from "../ontology-pair.workflow-input.js";
import type { MachineEvents } from "./ontology-pair.workflow-schema.js";

export const machineActions = {
    handlePairSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, OntologyPairEvent.SUCCEEDED);

        return {
            conceptPool: event.data.conceptPool,
            pairAssociationList: event.data.pairAssociationList,
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
