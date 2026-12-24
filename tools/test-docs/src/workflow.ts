import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    unlinkSync,
    writeFileSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { extractSpec } from "./extractor.ts";
import { renderIndex, renderIndexRow, renderManual } from "./renderer.ts";
import {
    analysisSchema,
    fieldList,
    specSchema,
    type TestIR,
} from "./schema.ts";
import {
    createDependencyResolver,
    hashContent,
    scanProject,
} from "./source.ts";

export const commandList = [
    "scan",
    "extract",
    "pending",
    "validate",
    "generate",
    "check",
    "update",
];
type Filter = { project?: string; file?: string; name?: string };
function readText(path: string) {
    return existsSync(path) ? readFileSync(path, "utf8") : "";
}
function writeChanged(path: string, value: string) {
    if (readText(path) === value) return;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, value);
}
function listFilePath(dir: string): string[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((item) => item.isFile())
        .map((item) =>
            relative(dir, join(item.parentPath, item.name))
                .split(sep)
                .join("/"),
        )
        .sort();
}
function getMissingFieldList(test: TestIR) {
    return fieldList.filter((key) => !test.semantic?.[key]);
}

function attachAnalysis(test: TestIR, path: string) {
    test.semantic = undefined;
    test.analysisStatus = "pending";
    if (!existsSync(path)) return;
    try {
        const analysis = analysisSchema.parse(JSON.parse(readText(path)));
        if (analysis.testId !== test.testId) throw new Error("testId 不符");
        if (analysis.sourceHash !== test.sourceHash) {
            test.analysisStatus = "stale";
            return "sourceHash 已過期";
        }
        test.semantic = analysis.semantic;
        test.analysisStatus = getMissingFieldList(test).length
            ? "pending"
            : "complete";
    } catch (error) {
        test.analysisStatus = "invalid";
        return String(error);
    }
}

// Invalidate cached extraction on parser changes, even if the spec itself is identical.
const parserHash = hashContent(
    ["source", "extractor", "schema"].map((name) =>
        readText(join(import.meta.dirname, `${name}.ts`)),
    ),
);

function loadSpec(
    root: string,
    filePath: string,
    cachePath: string,
    resolve: ReturnType<typeof createDependencyResolver>,
    save: boolean,
    matchTest: (test: TestIR) => boolean,
    name?: string,
) {
    const source = readText(join(root, filePath));
    const inputHash = hashContent([parserHash, filePath, source]);
    let previousList: TestIR[] = [];
    if (existsSync(cachePath)) {
        try {
            const cache = JSON.parse(readText(cachePath));
            const previous = specSchema.parse(cache);
            previousList = previous.testList;
            if (
                cache.inputHash === inputHash &&
                Array.isArray(cache.requestList) &&
                cache.dependencyHash ===
                    hashContent(
                        cache.requestList.map((request: string) =>
                            resolve(filePath, request),
                        ),
                    )
            ) {
                return { spec: previous, previousList };
            }
        } catch {
            /* Ignore obsolete or unreadable derived data. */
        }
    }
    const requestList: string[] = [];
    const spec = extractSpec(filePath, source, (path, request) => {
        requestList.push(request);
        return resolve(path, request);
    });
    const dependencyHash = hashContent(
        requestList.map((request) => resolve(filePath, request)),
    );
    if (save && (!name || spec.testList.some(matchTest)))
        writeChanged(
            cachePath,
            `${JSON.stringify(
                { ...spec, inputHash, requestList, dependencyHash },
                null,
                2,
            )}\n`,
        );
    return { spec, previousList };
}

export function runWorkflow(
    root: string,
    command: string,
    filter: Filter = {},
    print: (value: unknown) => void = console.log,
) {
    if (
        !commandList.includes(command) ||
        (filter.project && !["frontend", "backend"].includes(filter.project))
    )
        throw new Error("指令或專案名稱不正確");
    const tool = join(root, "tools/test-docs");
    const cache = join(tool, ".cache");
    const docs = join(root, "docs/tests");
    const indexPath = join(docs, "index.md");
    const isExtract = ["update", "extract"].includes(command);
    const isGenerate = ["update", "generate"].includes(command);
    const isCheck = command === "check";
    const matchFile = (path: string) =>
        (!filter.project || path.startsWith(`${filter.project}/`)) &&
        (!filter.file || path.includes(filter.file));
    const matchTest = (test: TestIR) =>
        !filter.name ||
        [...test.suitePath, test.testName].join(" › ").includes(filter.name);
    const fileList = scanProject(root).filter(matchFile);
    if (command === "scan" && !filter.name) {
        print(fileList);
        return 0;
    }
    const resolve = createDependencyResolver(root);
    const rowMap = new Map<string, string>();
    const scoped = filter.project || filter.file || filter.name;
    if (scoped)
        for (const line of readText(indexPath).split("\n")) {
            const file = line.match(
                /^\| \[((?:frontend|backend)\/.*?)\]\(/,
            )?.[1];
            if (file) rowMap.set(file, line);
        }
    if (!filter.name)
        for (const file of rowMap.keys())
            if (matchFile(file) && !fileList.includes(file))
                rowMap.delete(file);
    const errorList: string[] = [];
    const changeMap = { added: 0, changed: 0, unchanged: 0, deleted: 0 };
    const statusMap = { complete: 0, pending: 0, invalid: 0, stale: 0 };
    const resultList: unknown[] = [];
    const analysisSet = new Set<string>();
    let warningCount = 0;
    function syncDocument(path: string, value: string) {
        if (isGenerate) writeChanged(path, value);
        if (isCheck && readText(path) !== value)
            errorList.push(`${relative(root, path)} 需要重新生成`);
    }
    for (const filePath of fileList) {
        const cachePath = join(cache, `${filePath}.json`);
        const { spec, previousList } = loadSpec(
            root,
            filePath,
            cachePath,
            resolve,
            isExtract,
            matchTest,
            filter.name,
        );
        const selectedList = spec.testList.filter(matchTest);
        if (filter.name && !selectedList.length) continue;
        if (command === "scan") {
            resultList.push(filePath);
            continue;
        }

        const previousMap = new Map(
            previousList
                .filter(matchTest)
                .map((test) => [test.testId, test.sourceHash]),
        );

        warningCount += spec.warningList.length;
        if (command === "pending" && spec.warningList.length)
            resultList.push({ filePath, warningList: spec.warningList });
        for (const test of spec.testList) {
            const analysisPath = `analysis/${filePath}/${test.testId}.json`;
            analysisSet.add(analysisPath);
            const error = attachAnalysis(test, join(tool, analysisPath));
            if (!matchTest(test)) continue;
            if (error) errorList.push(`${analysisPath} ${error}`);
            const oldHash = previousMap.get(test.testId);
            previousMap.delete(test.testId);
            changeMap[
                !oldHash
                    ? "added"
                    : oldHash === test.sourceHash
                      ? "unchanged"
                      : "changed"
            ]++;
            statusMap[test.analysisStatus]++;
            if (command === "pending" && test.analysisStatus !== "complete") {
                const missingFieldList = getMissingFieldList(test);
                const { schemaVersion, testId, sourceHash } = test;
                resultList.push({
                    analysisPath,
                    missingFieldList,
                    error,
                    objective: test,
                    template: {
                        schemaVersion,
                        testId,
                        sourceHash,
                        semantic: {
                            origin: "codex",
                            evidence: [""],
                            ...test.semantic,
                            ...Object.fromEntries(
                                missingFieldList.map((key) => [key, ""]),
                            ),
                        },
                    },
                });
            }
        }
        changeMap.deleted += previousMap.size;
        if (isGenerate || isCheck) {
            rowMap.set(filePath, renderIndexRow(spec));
            syncDocument(join(docs, `${filePath}.md`), renderManual(spec));
        }
    }
    if (!filter.name) {
        for (const path of listFilePath(cache)) {
            const file = path.replace(/\.json$/, "");
            if (
                !path.endsWith(".json") ||
                !matchFile(file) ||
                fileList.includes(file)
            )
                continue;
            const fullPath = join(cache, path);
            try {
                changeMap.deleted += JSON.parse(
                    readText(fullPath),
                ).testList.length;
            } catch {
                continue;
            }
            if (isExtract) unlinkSync(fullPath);
        }
        for (const path of listFilePath(docs)) {
            const file = path.slice(0, -3);
            if (
                !/^(frontend|backend)\/.*\.(spec|test)\.[cm]?[jt]sx?\.md$/.test(
                    path,
                ) ||
                !matchFile(file) ||
                fileList.includes(file)
            )
                continue;
            if (isCheck) errorList.push(`已刪除測試 ${file}`);
            if (isGenerate) unlinkSync(join(docs, path));
            rowMap.delete(file);
        }
        for (const path of listFilePath(join(tool, "analysis"))) {
            if (
                path.endsWith(".json") &&
                matchFile(path) &&
                !analysisSet.has(`analysis/${path}`)
            )
                errorList.push(`孤立補充，請審查後移除 analysis/${path}`);
        }
    }
    if (isGenerate || isCheck) syncDocument(indexPath, renderIndex(rowMap));
    if (command === "pending" || command === "scan") print(resultList);
    else print({ changeMap, statusMap, warningCount, errorList });
    return (isCheck || command === "validate") && errorList.length ? 1 : 0;
}
