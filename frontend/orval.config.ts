import { defineConfig } from "orval";

export default defineConfig({
    api: {
        input: {
            target: "http://localhost:3000/api/v1/doc",
        },
        output: {
            mode: "tags-split",
            target: "./src/shared/api/generated.ts",
            schemas: "./src/shared/api/model",
            client: "angular",
            mock: false,
            override: {
                mutator: {
                    path: "./src/shared/api/angular-http.ts",
                    name: "angularHttp",
                },
            },
        },
    },

    apiZod: {
        input: {
            target: "http://localhost:3000/api/v1/doc",
        },
        output: {
            mode: "tags-split",
            target: "./src/shared/api/generated-zod",
            client: "zod",
            schemas: {
                path: "./src/shared/api/generated-zod/model",
                type: "zod",
                splitByTags: true,
            },
            override: {
                zod: {
                    generateReusableSchemas: true,
                    version: 4,
                },
            },
        },
    },
});
