import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { extractSpec } from "../src/extractor.ts";
import { type Analysis, fieldList, type TestIR } from "../src/schema.ts";
import { createDependencyResolver } from "../src/source.ts";
import { runWorkflow } from "../src/workflow.ts";

let root: string;
const file = "backend/test/unit/demo.spec.ts";
const manual = `docs/tests/${file}.md`;
const fixture = "backend/test/helper.ts";
const source = `import {test,it,describe,expect,vi} from 'vitest'
import {createUser} from '../helper.js'
const role = 'reader'
const table = [{role,id:-1}, null] as const
vi.mock('db')
beforeAll(()=>setup())
describe('users',()=>{
  beforeEach(()=>vi.resetAllMocks())
  describe('permissions',()=>{
    // coverage
    test.only.each(table)('role %j', row=>{
      const fn=vi.fn().mockResolvedValue(row)
      vi.spyOn(api,'get').mockReturnValue(0)
      expect(createUser(row)).not.toBeNull()
    })
  })
  afterEach(()=>reset())
})
it.skip('local',()=>expect(true).toBe(true))
it.todo("later")
afterAll(()=>cleanup())`;

function writeSource(path: string, value: string) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), value);
}
function readSource(path: string) {
    return readFileSync(join(root, path), "utf8");
}
function extractSource(value = source) {
    return extractSpec(file, value, createDependencyResolver(root));
}
function runCommand(command: string, filter = {}) {
    let output: unknown;
    const code = runWorkflow(root, command, filter, (value) => {
        output = value;
    });
    return { code, output };
}
function getJob() {
    const [job] = runCommand("pending", { name: "role" }).output as {
        template: Analysis;
        analysisPath: string;
        objective: TestIR;
    }[];
    return job;
}
function saveAnalysis() {
    const job = getJob();
    Object.assign(
        job.template.semantic,
        Object.fromEntries(fieldList.map((key) => [key, "說明"])),
        { evidence: ["expect(createUser(row))"] },
    );
    writeSource(
        `tools/test-docs/${job.analysisPath}`,
        JSON.stringify(job.template),
    );
    return job;
}
beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "test-docs-"));
    writeSource(file, source);
    writeSource(fixture, "export function createUser(row){return row}");
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it("extracts declarations, nested scopes, literals, mocks and assertions", () => {
    const [item, local, todo] = extractSource().testList;
    expect(item.suitePath).toEqual(["users", "permissions"]);
    expect(item.modifiers).toEqual(["only", "each"]);
    expect(item.data[0].value).toEqual([{ role: "reader", id: -1 }, null]);
    expect(item.dependencies[1].target).toBe(fixture);
    expect(item.mocks.map((mock) => mock.expression)).toEqual(
        expect.arrayContaining([
            "vi.fn()",
            "vi.mock('db')",
            "vi.spyOn(api,'get').mockReturnValue(0)",
            "vi.fn().mockResolvedValue(row)",
        ]),
    );
    expect(item.assertions.map((assertion) => assertion.expression)).toEqual([
        "expect(createUser(row)).not.toBeNull()",
    ]);
    expect(item.comments[0].expression).toBe("// coverage");
    expect(item.hooks).toHaveLength(4);
    expect(local.hooks).toHaveLength(2);
    expect(local.modifiers).toEqual(["skip"]);
    expect(todo.callback).toBeNull();
    expect(todo.modifiers).toEqual(["todo"]);
});

it("preserves dynamic expressions, positions and unsupported syntax without evaluation", () => {
    const spec = extractSource(
        "test.each(unknown())('x',()=>{const x=throwError()}); it.custom('a',fn); describe('suite',register)",
    );
    expect(spec.testList[0].unresolved).toEqual(
        expect.arrayContaining([
            expect.objectContaining({ expression: "unknown()", line: 1 }),
            expect.objectContaining({ expression: "throwError()" }),
        ]),
    );
    expect(spec.testList[1].unresolved.length).toBeGreaterThan(0);
    expect(spec.warningList[0].expression).toContain("register");
    expect(extractSource("it(").warningList.length).toBeGreaterThan(0);
});

it("keeps IDs and normalized hashes stable across formatting and unrelated edits", () => {
    const first = extractSource().testList[0];
    for (const value of [
        `\n\n${source.replace("row=>", "row => ")}`,
        source.replace("toBe(true)", "toBe(false)"),
    ]) {
        expect(extractSource(value).testList[0]).toMatchObject({
            testId: first.testId,
            sourceHash: first.sourceHash,
        });
    }
    for (const value of ["reader", "resetAllMocks", "toBeNull"]) {
        const next = extractSource(source.replace(value, `${value}Changed`))
            .testList[0];
        expect(next.testId).toBe(first.testId);
        expect(next.sourceHash).not.toBe(first.sourceHash);
    }
});

it("reuses valid analysis and detects stale direct helpers without rendering stale semantics", () => {
    saveAnalysis();
    expect(runCommand("validate").code).toBe(0);
    expect(runCommand("pending", { name: "role" }).output).toEqual([]);
    runCommand("update");
    expect(readSource(manual)).toContain("**測試目的**　說明");
    writeSource(fixture, "export function createUser(row){return null}");
    expect(getJob().objective.analysisStatus).toBe("stale");
    expect(runCommand("validate").code).toBe(1);
    expect(runCommand("update").output).toMatchObject({
        changeMap: { changed: 1, unchanged: 2 },
    });
    expect(readSource(manual)).not.toContain("**測試目的**　說明");
    expect(runCommand("check").code).toBe(1);
});

it("rejects mismatched IDs, invalid JSON, empty evidence and unknown fields", () => {
    const { analysisPath, template } = saveAnalysis();
    for (const value of [
        "{",
        JSON.stringify({ ...template, testId: "0".repeat(64) }),
        JSON.stringify({
            ...template,
            semantic: { ...template.semantic, evidence: [] },
        }),
        JSON.stringify({ ...template, wrong: true }),
    ]) {
        writeSource(`tools/test-docs/${analysisPath}`, value);
        expect(runCommand("validate").code).toBe(1);
        expect(getJob().objective.analysisStatus).toBe("invalid");
    }
});

it("renders deterministic scoped manuals, checks drift and removes deleted data", () => {
    writeSource("frontend/src/demo.spec.ts", "it('client',()=>{})");
    expect(runCommand("update").output).toMatchObject({
        changeMap: { added: 4 },
    });
    const index = readSource("docs/tests/index.md");
    const original = readSource(manual);
    expect(original).toContain("設計上的預期行為");
    expect(original).toContain("Assertions 實際驗證");
    expect(runCommand("update", { project: "backend" }).output).toMatchObject({
        changeMap: { unchanged: 3 },
    });
    expect(readSource(manual)).toBe(original);
    expect(readSource("docs/tests/index.md")).toBe(index);
    expect(runCommand("check").code).toBe(0);
    writeSource(manual, "broken");
    expect(runCommand("check").code).toBe(1);
    writeSource(file, source.replace('it.todo("later")', ""));
    expect(runCommand("update").output).toMatchObject({
        changeMap: { deleted: 1 },
    });
    rmSync(join(root, file));
    expect(runCommand("update").output).toMatchObject({
        changeMap: { deleted: 2 },
    });
    expect(existsSync(join(root, manual))).toBe(false);
    expect(existsSync(join(root, `tools/test-docs/.cache/${file}.json`))).toBe(
        false,
    );
    expect(readSource("docs/tests/index.md")).not.toContain(file);
});

it("tracks extended test fixtures without counting the extension as a case", () => {
    const value =
        "import {test as base} from 'vitest'; const custom=base.extend({user:42}); custom('check',({user})=>expect(user).toBe(42))";
    const spec = extractSource(value);
    expect(spec.testList).toHaveLength(1);
    expect(spec.testList[0].fixtures[0].expression).toContain("base.extend");
    expect(
        extractSource(value.replace("user:42", "user:43")).testList[0]
            .sourceHash,
    ).not.toBe(spec.testList[0].sourceHash);
});

it("preserves incomplete manual evidence and flags orphaned supplements", () => {
    const job = saveAnalysis();
    const path = `tools/test-docs/${job.analysisPath}`;
    writeSource(
        path,
        JSON.stringify({
            ...job.template,
            semantic: { origin: "manual", purpose: "已確認", evidence: ["L4"] },
        }),
    );
    expect(getJob().template.semantic.purpose).toBe("已確認");
    writeSource(file, "it('other',()=>{})");
    expect(runCommand("validate").code).toBe(1);
    expect(existsSync(join(root, path))).toBe(true);
});
