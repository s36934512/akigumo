import type { Settings } from "meilisearch";

import { waitForSearchTask } from "#app/infrastructure/meilisearch/task.js";

import { conceptSearchIndex } from "./ontology-index.handle.js";

const conceptSearchIndexSettings: Settings = {
    searchableAttributes: ["name", "description"],
};

export async function initializeConceptSearchIndex(): Promise<void> {
    const task = await conceptSearchIndex.updateSettings(
        conceptSearchIndexSettings,
    );

    await waitForSearchTask(task.taskUid);
}
