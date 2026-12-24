import { z } from "zod";

const text = z.string().trim().min(1);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const identity = {
    schemaVersion: z.literal(1),
    testId: digest,
    sourceHash: digest,
};
const location = z.object({
    filePath: text,
    line: z.number().int().positive(),
    column: z.number().int().positive(),
});
const snippet = location.extend({ expression: text });
const issue = snippet.extend({ origin: z.literal("unresolved"), reason: text });
export const fieldMap = {
    purpose: "測試目的",
    preconditions: "前置條件",
    dataExplanation: "測資說明",
    steps: "操作步驟",
    expectedResults: "設計上的預期行為",
    businessRules: "業務規則",
    limitations: "Mock 限制與未驗證事項",
};
export const fieldList = Object.keys(fieldMap) as (keyof typeof fieldMap)[];
const semantic = z
    .strictObject({
        origin: z.enum(["codex", "manual"]),
        evidence: z.array(text).min(1),
        purpose: text.optional(),
        preconditions: text.optional(),
        dataExplanation: text.optional(),
        steps: text.optional(),
        expectedResults: text.optional(),
        businessRules: text.optional(),
        limitations: text.optional(),
    })
    .refine(
        (value) => fieldList.some((key) => key in value),
        "至少補充一個欄位",
    );
export const analysisSchema = z.strictObject({ ...identity, semantic });
export type Analysis = z.infer<typeof analysisSchema>;
export const testSchema = z.object({
    ...identity,
    origin: z.literal("static"),
    filePath: text,
    suitePath: z.array(z.string()),
    testName: z.string(),
    sourceLocation: location,
    callback: snippet.nullable(),
    modifiers: z.array(text),
    dependencies: z.array(
        snippet.extend({ target: text.optional(), hash: digest.optional() }),
    ),
    hooks: z.array(snippet),
    fixtures: z.array(snippet),
    mocks: z.array(snippet),
    assertions: z.array(snippet),
    comments: z.array(snippet),
    data: z.array(snippet.extend({ name: text, value: z.json() })),
    unresolved: z.array(issue),
    semantic: semantic.optional(),
    analysisStatus: z.enum(["pending", "complete", "stale", "invalid"]),
});
export type TestIR = z.infer<typeof testSchema>;
export type Snippet = z.infer<typeof snippet>;
export type Issue = z.infer<typeof issue>;
export const specSchema = z.object({
    filePath: text,
    testList: z.array(testSchema),
    warningList: z.array(issue),
});
export type Spec = z.infer<typeof specSchema>;
