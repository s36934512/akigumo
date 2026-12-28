import type { Settings } from "meilisearch";

import { meilisearchClient } from "#app/infrastructure/meilisearch/client.js";

import { archiveSearchIndex } from "./archive-index.handle.js";

const archiveSearchIndexSettings: Settings = {
    searchableAttributes: ["name", "description"],
    filterableAttributes: ["type"],
};

export async function initializeArchiveSearchIndex(): Promise<void> {
    const task = await archiveSearchIndex.updateSettings(
        archiveSearchIndexSettings,
    );

    await meilisearchClient.tasks.waitForTask(task.taskUid);
}
