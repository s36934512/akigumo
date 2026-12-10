import { z } from "@hono/zod-openapi";

export const JsonValueSchema = z.json().openapi({
    type: ["string", "number", "boolean", "object", "array", "null"],
    description: "Arbitrary JSON value",
});
