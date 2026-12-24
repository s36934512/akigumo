import type { Settings } from "meilisearch";

import { meilisearchClient } from "#app/infrastructure/meilisearch/client.js";

import { conceptSearchIndex } from "./index-handle.js";

const conceptSearchIndexSettings: Settings = {
    searchableAttributes: ["name", "description"],
};

export async function initializeConceptSearchIndex(): Promise<void> {
    const task = await conceptSearchIndex.updateSettings(
        conceptSearchIndexSettings,
    );

    await meilisearchClient.tasks.waitForTask(task.taskUid);
}
