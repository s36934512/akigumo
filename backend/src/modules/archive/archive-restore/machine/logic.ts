import { assertEvent } from "xstate";

import {
    GraphOperationResultEvent,
    GraphOperationSuccessResultsSchema,
} from "#app/contracts/index.js";
import { isWorkflowFailureEvent } from "#app/workflow/index.js";

import { ArchiveRestoreEvent } from "../core/processor/restore.js";
import { ArchiveRestoreResultSchema } from "../core/schema.js";
import type { MachineEvents } from "./schema.js";

export const machineActions = {
    handleRestoreSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, ArchiveRestoreEvent.SUCCEEDED);

        return {
            restoreCommandList: event.data.restoreCommandList,
        };
    },

    handleRestoreResultSuccess({ event }: { event: MachineEvents }) {
        assertEvent(event, GraphOperationResultEvent.SUCCEEDED);

        const { execution } = GraphOperationSuccessResultsSchema.parse(
            event.data,
        );
        return {
            restoreResult: ArchiveRestoreResultSchema.array()
                .min(1)
                .parse(execution.records),
        };
    },

    handleFailure({ event }: { event: MachineEvents }) {
        if (!isWorkflowFailureEvent(event)) {
            return {};
        }

        return { error: event.error };
    },
};
