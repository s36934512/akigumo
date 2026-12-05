import {
    createProcessor,
    GRAPH_INTENT_CREATED,
} from "./core/processor/sync.js";
import type { GraphRefinementQueue } from "./port/graph-refinement-queue.js";
import { archiveAttachTask } from "./task/archive-attach.js";
import { archiveCreateTask } from "./task/archive-create.js";
import { archiveDeleteTask } from "./task/archive-delete.js";
import { archiveReorderTask } from "./task/archive-reorder.js";
import { archiveRestoreTask } from "./task/archive-restore.js";
import { archiveTranscodeTask } from "./task/archive-transcode.js";
import { archiveUncompressTask } from "./task/archive-uncompress.js";
import { conceptAssociationTask } from "./task/concept-association.js";
import { conceptAssociationRemoveTask } from "./task/concept-association-remove.js";
import { conceptDeleteTask } from "./task/concept-delete.js";
import { conceptPairTask } from "./task/concept-pair.js";
import { conceptRegistryTask } from "./task/concept-registry.js";
import { fileRegistryTask } from "./task/file-registry.js";

const taskList = [
    archiveAttachTask,
    archiveCreateTask,
    archiveDeleteTask,
    archiveReorderTask,
    archiveRestoreTask,
    archiveTranscodeTask,
    archiveUncompressTask,
    conceptAssociationTask,
    conceptAssociationRemoveTask,
    conceptDeleteTask,
    conceptPairTask,
    conceptRegistryTask,
    fileRegistryTask,
];

const taskMap = new Map(taskList.map((task) => [task.name, task.execute]));

export function createGraphSyncProcessor(
    graphRefinementQueue: GraphRefinementQueue,
) {
    return createProcessor(graphRefinementQueue, async (taskName, payload) => {
        const execute = taskMap.get(taskName);
        if (!execute) {
            throw new Error(`Task ${taskName} not found`);
        }

        return execute(payload);
    });
}

export function createSyncIntentOutbox(taskName: string, payload: unknown) {
    return {
        operation: GRAPH_INTENT_CREATED,
        payload: {
            taskName,
            payload,
        },
    };
}
