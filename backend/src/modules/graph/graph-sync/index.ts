import {
    createProcessor,
    GRAPH_INTENT_CREATED,
} from "./graph-sync.processor.js";
import type { GraphRefinementQueue } from "./graph-refinement-queue.port.js";
import { archiveAttachTask } from "./archive-attach/archive-attach.task.js";
import { archiveCoverTask } from "./archive-cover/archive-cover.task.js";
import { archiveCreateTask } from "./archive-create/archive-create.task.js";
import { archiveDeleteTask } from "./archive-delete/archive-delete.task.js";
import { archiveReorderTask } from "./archive-reorder/archive-reorder.task.js";
import { archiveRestoreTask } from "./archive-restore/archive-restore.task.js";
import { archiveTranscodeTask } from "./archive-transcode/archive-transcode.task.js";
import { archiveUncompressTask } from "./archive-uncompress/archive-uncompress.task.js";
import { conceptAssociationTask } from "./concept-association/concept-association.task.js";
import { conceptAssociationRemoveTask } from "./concept-association-remove/concept-association-remove.task.js";
import { conceptDeleteTask } from "./concept-delete/concept-delete.task.js";
import { conceptEquivalenceTask } from "./concept-equivalence/concept-equivalence.task.js";
import { conceptPairTask } from "./concept-pair/concept-pair.task.js";
import { conceptRegistryTask } from "./concept-registry/concept-registry.task.js";
import { fileRegistryTask } from "./file-registry/file-registry.task.js";

const taskList = [
    archiveCoverTask,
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
    conceptEquivalenceTask,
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

export function createSyncIntentOutbox<T>(taskName: string, payload: T) {
    return {
        operation: GRAPH_INTENT_CREATED,
        payload: {
            taskName,
            payload,
        },
    };
}
