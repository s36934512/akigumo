import { ontologyPairTask } from "./concept-pair/concept-pair.task.js";
import type { GraphSyncTask } from "./graph-sync.task.js";
import { archiveAttachTask } from "./archive-attach/archive-attach.task.js";
import { archiveCoverTask } from "./archive-cover/archive-cover.task.js";
import { archiveCreateTask } from "./archive-create/archive-create.task.js";
import { archiveDeleteTask } from "./archive-delete/archive-delete.task.js";
import { archiveReorderTask } from "./archive-reorder/archive-reorder.task.js";
import { archiveRestoreTask } from "./archive-restore/archive-restore.task.js";
import { conceptAssociationTask } from "../../archive/archive-concept/archive-concept.workflow-input.js";
import { conceptCreateTask } from "./concept-create/concept-create.task.js";
import { conceptDeleteTask } from "./concept-delete/concept-delete.task.js";
import {
    archiveEditTask,
    conceptEditTask,
} from "./concept-edit/concept-edit.task.js";
import { conceptEquivalenceTask } from "./concept-equivalence/concept-equivalence.task.js";
import { conceptPairTask } from "../../archive/archive-concept-pair/archive-concept-pair.workflow-input.js";
import type { GraphRefinementQueue } from "./graph-refinement-queue.port.js";
import { createProcessor } from "./graph-sync.processor.js";

const taskList = [
    archiveCoverTask,
    archiveAttachTask,
    archiveCreateTask,
    archiveDeleteTask,
    archiveReorderTask,
    archiveRestoreTask,
    conceptAssociationTask,
    conceptDeleteTask,
    conceptEquivalenceTask,
    ontologyPairTask,
    conceptPairTask,
    conceptCreateTask,
    archiveEditTask,
    conceptEditTask,
];

export function createGraphSyncProcessor(
    graphRefinementQueue: GraphRefinementQueue,
    additionalTaskList: GraphSyncTask[],
) {
    const taskMap = new Map<string, GraphSyncTask["execute"]>();
    for (const task of [...taskList, ...additionalTaskList]) {
        if (taskMap.has(task.name))
            throw new Error("Duplicate graph task: " + task.name);
        taskMap.set(task.name, task.execute);
    }
    return createProcessor(graphRefinementQueue, async (taskName, payload) => {
        const execute = taskMap.get(taskName);
        if (!execute) {
            throw new Error(`Task ${taskName} not found`);
        }

        return execute(payload);
    });
}

export { createSyncIntentOutbox } from "./graph-sync.processor.js";
