import { createHash } from "node:crypto";

import { canonicalizeValue } from "./object.js";

export function createValueHash(value: unknown): string {
    return createHash("sha256")
        .update(JSON.stringify(canonicalizeValue(value)))
        .digest("hex");
}
