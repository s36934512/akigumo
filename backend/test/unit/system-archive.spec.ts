import { expect, test } from "vitest";

import { capability } from "#app/modules/system/archive/index.js";

test("raw and download each register exactly one file route", () => {
    const pathList = capability.routes.flatMap((router) => {
        const document = router.getOpenAPIDocument({
            openapi: "3.0.0",
            info: { title: "Test", version: "1" },
        });
        return Object.keys(document.paths);
    });

    expect(pathList.sort()).toEqual(["/download/{fileId}", "/raw/{fileId}"]);
});
