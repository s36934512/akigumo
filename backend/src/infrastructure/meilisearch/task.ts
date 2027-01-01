import { meilisearchClient } from "./client.js";

export async function waitForSearchTask(taskUid: number): Promise<void> {
    const task = await meilisearchClient.tasks.waitForTask(taskUid);

    if (task.status !== "succeeded") {
        throw new Error(
            `Meilisearch task ${taskUid} ${task.status}: ${
                task.error?.message ?? "Unknown error"
            }`,
        );
    }
}
