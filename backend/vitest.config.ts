import { devNull } from "node:os";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const suite = process.env.AK_TEST_SUITE;
const runId = process.env.TEST_RUN_ID;
if (suite && (!runId || !/^[a-f0-9-]{36}$/.test(runId) || process.cwd() !== "/suite/backend")) {
    throw new Error("Service tests require the disposable Compose runner");
}
const projectList = (suite === "all" ? ["unit", "integration", "e2e"] : [suite ?? "unit"]).map(
    (name) => ({
        extends: true as const,
        test: {
            name,
            include: [`test/${name}/**/*.spec.ts`],
            ...(name !== "unit" && {
                setupFiles: ["test/support/services.ts"],
                env: {
                    DATABASE_URL: `postgresql://tester:${runId}@test-pg:5432/akigumo_test`,
                    NEO4J_URL: "bolt://test-graph:7687",
                    AK_TEST_PROJECT: name,
                    NEO4J_PASSWORD: runId!,
                    REDIS_URL: "redis://test-stream:6379",
                    REDIS_CACHE_URL: "redis://test-cache:6379",
                    MEILI_HOST: "http://test-search:7700",
                    MEILI_MASTER_KEY: runId!,
                },
            }),
        },
    }),
);

export default defineConfig({
    envDir: false,
    resolve: {
        // The package imports point to dist for production. Test the TypeScript sources.
        alias: {
            "#app": resolve(import.meta.dirname, "src"),
            "#generated": resolve(import.meta.dirname, "src/generated"),
        },
    },
    test: {
        environment: "node",
        projects: projectList,
        fileParallelism: !suite,
        testTimeout: suite ? 60000 : 5000,
        hookTimeout: 30000,
        restoreMocks: true,
        env: {
            NODE_ENV: "test",
            DOTENV_CONFIG_PATH: devNull,
            DATABASE_URL: "postgresql://test:test@postgres.invalid/akigumo_test",
            NEO4J_URL: "bolt://neo4j.invalid:7687",
            NEO4J_USERNAME: "neo4j",
            NEO4J_PASSWORD: "test-only",
            REDIS_URL: "redis://redis.invalid:6379",
            REDIS_CACHE_URL: "redis://cache.invalid:6379",
            MEILI_HOST: "http://meili.invalid:7700",
            MEILI_MASTER_KEY: "test-only",
            ARCHIVE_QUERY_CURSOR_SECRET: "akigumo-unit-test-only-cursor-secret",
            STORAGE_PATH: resolve(import.meta.dirname, "test-results/storage"),
            TMP_PATH: resolve(import.meta.dirname, "test-results/tmp"),
        },
        coverage: {
            provider: "v8",
            reportsDirectory: "coverage",
            reportOnFailure: true,
            reporter: ["text-summary", "html", "json-summary"],
            include: ["src/**/*.ts"],
            exclude: ["**/generated/**", "**/*.d.ts", "**/*.test.ts", "**/*.spec.ts"],
        },
    },
});
