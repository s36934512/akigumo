import ts from "typescript";
import {
    type Issue,
    type Snippet,
    type Spec,
    type TestIR,
    testSchema,
} from "./schema.ts";
import {
    type createDependencyResolver,
    hashContent,
    hashNode,
    parseSource,
    readLiteral,
} from "./source.ts";

function walkTree(node: ts.Node, visit: (item: ts.Node) => void) {
    visit(node);
    node.forEachChild((child) => {
        walkTree(child, visit);
    });
}

function splitCall(call: ts.CallExpression, aliasMap: Map<string, string>) {
    const modifierList: string[] = [];
    let table: ts.Node | undefined;
    let node: ts.Expression = call.expression;
    while (true) {
        if (ts.isPropertyAccessExpression(node))
            modifierList.unshift(node.name.text);
        else if (ts.isCallExpression(node)) table = node.arguments[0];
        else if (ts.isTaggedTemplateExpression(node)) {
            table = node.template;
            node = node.tag;
            continue;
        } else break;
        node = node.expression;
    }
    const name = aliasMap.get(node.getText()) ?? node.getText();
    return { name, modifierList, table };
}

const hookSet = new Set(["beforeEach", "afterEach", "beforeAll", "afterAll"]);
const suiteSet = new Set(["describe", "suite"]);
const caseSet = new Set(["test", "it"]);
const modifierSet = new Set([
    "only",
    "skip",
    "todo",
    "each",
    "for",
    "concurrent",
    "sequential",
    "fails",
    "skipIf",
    "runIf",
    "shuffle",
]);

export function extractSpec(
    filePath: string,
    source: string,
    resolve: ReturnType<typeof createDependencyResolver>,
): Spec {
    const { file, findDeclaration, diagnosticList } = parseSource(
        filePath,
        source,
    );
    const spec: Spec = { filePath, testList: [], warningList: [] };
    const aliasMap = new Map<string, string>();
    const countMap = new Map<string, number>();
    const importList: ts.ImportDeclaration[] = [];
    const getLocation = (offset: number) => {
        const pos = file.getLineAndCharacterOfPosition(offset);
        return { filePath, line: pos.line + 1, column: pos.character + 1 };
    };
    const getSnippet = (node: ts.Node): Snippet => ({
        ...getLocation(node.getStart()),
        expression: node.getText(),
    });
    const makeIssue = (node: ts.Node, reason: string): Issue => ({
        ...getSnippet(node),
        origin: "unresolved",
        reason,
    });
    for (const diagnostic of diagnosticList) {
        const start = diagnostic.start ?? 0;
        spec.warningList.push({
            ...getLocation(start),
            expression: source.slice(start, start + 100).trim() || "<EOF>",
            origin: "unresolved",
            reason: ts.flattenDiagnosticMessageText(
                diagnostic.messageText,
                " ",
            ),
        });
    }
    for (const item of file.statements) {
        if (!ts.isImportDeclaration(item)) continue;
        importList.push(item);
        const binding = item.importClause?.namedBindings;
        if (
            ts.isStringLiteral(item.moduleSpecifier) &&
            item.moduleSpecifier.text === "vitest" &&
            binding &&
            ts.isNamedImports(binding)
        ) {
            for (const member of binding.elements)
                aliasMap.set(
                    member.name.text,
                    member.propertyName?.text ?? member.name.text,
                );
        }
    }
    const dependencyList = importList.map((item) => ({
        ...getSnippet(item),
        ...resolve(filePath, (item.moduleSpecifier as ts.StringLiteral).text),
    }));
    if (/^backend\/test\/(integration|e2e)\//.test(filePath)) {
        const setup = resolve(filePath, "backend/test/support/services.ts");
        if (setup.target)
            dependencyList.push({
                filePath: setup.target,
                line: 1,
                column: 1,
                expression: "setupFiles",
                ...setup,
            });
    }
    type Scope = {
        suitePath: string[];
        sharedList: ts.Node[];
        hookList: ts.CallExpression[];
        issueList: Issue[];
        modifierList: string[];
    };

    function extractCase(call: ts.CallExpression, scope: Scope) {
        const { modifierList, table } = splitCall(call, aliasMap);
        const title = call.arguments[0];
        const literal = title && readLiteral(title, findDeclaration);
        const testName =
            typeof literal === "string"
                ? literal
                : (title?.getText() ?? call.getText());
        const key = JSON.stringify([scope.suitePath, testName]);
        const occurrence = countMap.get(key) ?? 0;
        countMap.set(key, occurrence + 1);
        const testId = hashContent([filePath, key, occurrence]);
        const callback =
            call.arguments
                .slice(1)
                .find(
                    (node) =>
                        ts.isArrowFunction(node) ||
                        ts.isFunctionExpression(node),
                ) ??
            (call.arguments.length > 1 ? call.arguments.at(-1) : undefined);
        const unresolved = [...scope.issueList];
        if (typeof literal !== "string")
            unresolved.push(makeIssue(title ?? call, "動態測試名稱"));
        if (!callback && !modifierList.includes("todo"))
            unresolved.push(makeIssue(call, "缺少或無法識別 callback"));
        if (
            callback &&
            !ts.isArrowFunction(callback) &&
            !ts.isFunctionExpression(callback)
        )
            unresolved.push(makeIssue(callback, "間接 callback，需確認實作"));
        for (const modifier of modifierList)
            if (
                !modifierSet.has(modifier) ||
                ["skipIf", "runIf"].includes(modifier)
            )
                unresolved.push(makeIssue(call, `需確認修飾條件 ${modifier}`));
        const data: TestIR["data"] = [];
        function addData(name: string, node: ts.Node) {
            const value = readLiteral(node, findDeclaration);
            if (value === undefined)
                unresolved.push(makeIssue(node, `無法靜態確認 ${name} 的值`));
            else
                data.push({
                    ...getSnippet(node),
                    name,
                    value: value as TestIR["data"][number]["value"],
                });
        }
        if (modifierList.some((name) => name === "each" || name === "for")) {
            if (table && ts.isTemplateExpression(table))
                unresolved.push(makeIssue(table, "模板參數表需人工確認"));
            else if (table) addData("參數表", table);
            else unresolved.push(makeIssue(call, "無法取得參數表"));
        }
        const rootSet = new Set<ts.Node>([
            call,
            ...scope.sharedList,
            ...scope.hookList,
        ]);
        const fixtureSet = new Set<ts.Node>();
        const importSet = new Set<ts.Node>(
            importList.filter((item) => !item.importClause),
        );
        const seenSet = new Set<ts.Node>();
        const mocks: Snippet[] = [],
            assertions: Snippet[] = [],
            comments: Snippet[] = [];
        const commentSet = new Set<number>();
        for (const root of rootSet)
            walkTree(root, (node) => {
                if (seenSet.has(node)) return;
                seenSet.add(node);
                for (const range of [
                    ...(ts.getLeadingCommentRanges(source, node.pos) ?? []),
                    ...(ts.getTrailingCommentRanges(source, node.end) ?? []),
                ]) {
                    if (!commentSet.has(range.pos))
                        comments.push({
                            ...getLocation(range.pos),
                            expression: source.slice(range.pos, range.end),
                        });
                    commentSet.add(range.pos);
                }
                if (ts.isIdentifier(node)) {
                    let decl = findDeclaration(node);
                    if (!decl) return;
                    const imported = ts.findAncestor(
                        decl,
                        ts.isImportDeclaration,
                    );
                    if (imported) {
                        importSet.add(imported);
                        return;
                    }
                    if (ts.isBindingElement(decl))
                        decl = ts.findAncestor(decl, ts.isVariableDeclaration);
                    if (
                        decl &&
                        (ts.isFunctionDeclaration(decl) ||
                            ts.isVariableDeclaration(decl) ||
                            ts.isClassDeclaration(decl)) &&
                        ![...rootSet].some(
                            (item) =>
                                item.pos <= decl.pos && item.end >= decl.end,
                        )
                    ) {
                        rootSet.add(decl);
                        fixtureSet.add(decl);
                    }
                }
                if (ts.isVariableDeclaration(node) && node.initializer) {
                    if (
                        ts.isArrowFunction(node.initializer) ||
                        ts.isFunctionExpression(node.initializer)
                    )
                        return;
                    if (node.parent.flags & ts.NodeFlags.Const)
                        addData(node.name.getText(), node.initializer);
                    else unresolved.push(makeIssue(node, "可變測資"));
                }
                if (!ts.isCallExpression(node)) return;
                if (node.expression.kind === ts.SyntaxKind.ImportKeyword)
                    unresolved.push(makeIssue(node, "動態匯入未追蹤"));
                const chain = splitCall(node, aliasMap);
                const last = chain.modifierList.at(-1) ?? "";
                if (
                    (chain.name === "vi" &&
                        /^(mock|doMock|fn|spyOn|hoisted|resetAllMocks|clearAllMocks|restoreAllMocks|stubGlobal)$/.test(
                            last,
                        )) ||
                    /^mock(Return|Resolved|Rejected|Implementation|Reset|Clear|Restore|Name)/.test(
                        last,
                    )
                )
                    mocks.push(getSnippet(node));
                if (
                    ["expect", "assert", "expectTypeOf"].includes(chain.name) &&
                    !(
                        ts.isPropertyAccessExpression(node.parent) &&
                        node.parent.expression === node
                    ) &&
                    !(
                        ts.isCallExpression(node.parent) &&
                        node.parent.expression === node
                    ) &&
                    ![
                        "any",
                        "anything",
                        "objectContaining",
                        "arrayContaining",
                        "stringMatching",
                        "stringContaining",
                        "closeTo",
                    ].includes(last)
                )
                    assertions.push(getSnippet(node));
            });
        const dependencyHashList = dependencyList.flatMap((item, index) =>
            index >= importList.length || importSet.has(importList[index])
                ? [
                      [
                          importList[index]
                              ? hashNode(importList[index])
                              : item.expression,
                          item.hash,
                      ],
                  ]
                : [],
        );
        const sourceHash = hashContent([
            [...rootSet].map(hashNode),
            dependencyHashList,
            scope.modifierList,
        ]);
        spec.testList.push(
            testSchema.parse({
                schemaVersion: 1,
                testId,
                filePath,
                suitePath: scope.suitePath,
                testName,
                sourceLocation: getLocation(call.getStart()),
                sourceHash,
                origin: "static",
                analysisStatus: "pending",
                callback: callback ? getSnippet(callback) : null,
                modifiers: [...scope.modifierList, ...modifierList],
                dependencies: dependencyList,
                hooks: scope.hookList.map(getSnippet),
                fixtures: [...fixtureSet].map(getSnippet),
                mocks,
                assertions,
                comments,
                data,
                unresolved,
            }),
        );
    }

    function visitScope(container: ts.Node, parent: Scope) {
        const scope: Scope = {
            ...parent,
            sharedList: [...parent.sharedList],
            hookList: [...parent.hookList],
        };
        const registrationList: ts.CallExpression[] = [];
        const dynamicMap = new Map<ts.CallExpression, ts.Node[]>();
        function visitRegistration(node: ts.Node) {
            if (ts.isCallExpression(node)) {
                const { name, modifierList } = splitCall(node, aliasMap);
                if (caseSet.has(name) && modifierList.at(-1) === "extend") {
                    if (
                        ts.isVariableDeclaration(node.parent) &&
                        ts.isIdentifier(node.parent.name)
                    ) {
                        aliasMap.set(node.parent.name.text, "test");
                    } else
                        spec.warningList.push(
                            makeIssue(node, "無法追蹤延伸 fixture"),
                        );
                    return;
                }
                if (hookSet.has(name)) {
                    scope.hookList.push(node);
                    return;
                }
                if (suiteSet.has(name) || caseSet.has(name)) {
                    registrationList.push(node);
                    if (
                        node !== container &&
                        node.parent !== container &&
                        node.parent.parent !== container
                    ) {
                        spec.warningList.push(
                            makeIssue(
                                node,
                                "間接或動態註冊，執行次數與作用域待確認",
                            ),
                        );
                        const contextList: ts.Node[] = [];
                        for (
                            let context = node.parent;
                            context && context !== container;
                            context = context.parent
                        ) {
                            if (
                                ts.isForOfStatement(context) ||
                                ts.isForInStatement(context) ||
                                ts.isIfStatement(context)
                            )
                                contextList.push(context.expression);
                        }
                        dynamicMap.set(node, contextList);
                    }
                    return;
                }
                if (
                    /\b(test|it|describe|suite)\b/.test(
                        node.expression.getText(),
                    )
                )
                    spec.warningList.push(
                        makeIssue(node, "無法識別的測試註冊方式"),
                    );
                if (
                    ts.isExpressionStatement(node.parent) &&
                    node.parent.parent === container
                )
                    scope.sharedList.push(node);
            }
            node.forEachChild(visitRegistration);
        }
        visitRegistration(container);
        for (const call of registrationList) {
            const { name, modifierList } = splitCall(call, aliasMap);
            const contextList = dynamicMap.get(call);
            const currentScope = contextList
                ? {
                      ...scope,
                      sharedList: [...scope.sharedList, ...contextList],
                      issueList: [
                          ...scope.issueList,
                          makeIssue(
                              call.expression,
                              "間接註冊，執行次數待確認",
                          ),
                      ],
                  }
                : scope;
            if (caseSet.has(name)) {
                extractCase(call, currentScope);
                continue;
            }
            const title = call.arguments[0];
            const literal = title && readLiteral(title, findDeclaration);
            const callback = call.arguments.find(
                (node) =>
                    ts.isArrowFunction(node) || ts.isFunctionExpression(node),
            );
            if (!callback) {
                spec.warningList.push(
                    makeIssue(call, "無法展開 suite callback"),
                );
                continue;
            }
            const issueList = [...currentScope.issueList];
            if (
                typeof literal !== "string" ||
                modifierList.some(
                    (name) =>
                        !modifierSet.has(name) ||
                        ["each", "for", "runIf", "skipIf"].includes(name),
                )
            )
                issueList.push(
                    makeIssue(
                        call.expression,
                        "動態套件或修飾，名稱與參數需確認",
                    ),
                );
            visitScope(callback.body, {
                ...scope,
                suitePath: [
                    ...scope.suitePath,
                    typeof literal === "string"
                        ? literal
                        : (title?.getText() ?? "<unknown>"),
                ],
                issueList,
                modifierList: [...scope.modifierList, ...modifierList],
                sharedList: [
                    ...currentScope.sharedList,
                    call.expression,
                    ...call.arguments.filter((item) => item !== callback),
                ],
            });
        }
    }
    visitScope(file, {
        suitePath: [],
        sharedList: [],
        hookList: [],
        issueList: [],
        modifierList: [],
    });
    if (!spec.testList.length)
        spec.warningList.push({
            ...getLocation(0),
            expression: filePath,
            origin: "unresolved",
            reason: "未找到可辨識的案例",
        });
    return spec;
}
