import { assertEvent } from "xstate";

import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { OntologyAssociationEvent } from "../ontology-association.workflow-input.js";
import type { MachineEvents } from "./ontology-association.workflow-schema.js";

export const machineActions = {
    handleAssociationSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, OntologyAssociationEvent.SUCCEEDED);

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
