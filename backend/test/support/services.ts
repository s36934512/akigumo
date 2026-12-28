import { afterAll, beforeAll, beforeEach } from "vitest";

import { env } from "#app/config/env.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { closeDatabase, prisma } from "#app/infrastructure/database/prisma.js";

const runId = process.env.TEST_RUN_ID;
if (
    !runId ||
    env.nodeEnv !== "test" ||
    env.databaseUrl !==
        `postgresql://tester:${runId}@test-pg:5432/akigumo_test` ||
    env.neo4j.url !== "bolt://test-graph:7687" ||
    env.neo4j.password !== runId ||
    env.redis.url !== "redis://test-stream:6379" ||
    env.redis.cacheUrl !== "redis://test-cache:6379" ||
    env.meilisearch.host !== "http://test-search:7700" ||
    env.meilisearch.apiKey !== runId
) {
    throw new Error("Refusing to use services outside the test project");
}

// The application entry point installs this serializer before starting the runtime.
Object.defineProperty(BigInt.prototype, "toJSON", {
    configurable: true,
    value() {
        return this.toString();
    },
});

async function resetFixtures() {
    // Only authenticated, ephemeral databases. Preserve the worker's singleton Root.
    await prisma.$transaction([
        prisma.archiveImpression.deleteMany(),
        prisma.viewingHistory.deleteMany(),
        prisma.viewingProgress.deleteMany(),
        prisma.outbox.deleteMany(),
        prisma.workflowState.deleteMany(),
        prisma.searchSyncOutbox.deleteMany(),
        prisma.archiveDeletion.deleteMany(),
        prisma.archive.deleteMany(),
        prisma.concept.deleteMany(),
        prisma.file.deleteMany(),
    ]);
    await driver.executeQuery("MATCH (n) WHERE NOT n:Root DETACH DELETE n");
    await driver.executeQuery(
        'MERGE (root:Root {singletonKey:"ROOT"}) SET root._collectionRevision=1, root._archiveDataRevision=1',
    );
}
// Clear previous files before bootstrap starts its background consumers.
if (process.env.AK_TEST_PROJECT === "e2e") beforeAll(resetFixtures);
beforeEach(resetFixtures);

afterAll(async () => {
    await driver.close();
    if (process.env.AK_TEST_PROJECT !== "e2e") await closeDatabase();
});
