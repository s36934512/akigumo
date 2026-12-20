import { expect, test } from "vitest";

import { env } from "#app/config/env.js";

test("unit tests use isolated service addresses", () => {
    expect(env.nodeEnv).toBe("test");

    const serviceUrlList = [
        env.databaseUrl,
        env.neo4j.url,
        env.redis.url,
        env.redis.cacheUrl,
        env.meilisearch.host,
    ];
    for (const serviceUrl of serviceUrlList) {
        expect(new URL(serviceUrl).hostname).toMatch(/\.invalid$/);
    }
});
