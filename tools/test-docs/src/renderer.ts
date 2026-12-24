import { type fieldList, fieldMap, type Snippet, type Spec } from "./schema.ts";

function quoteText(value: string) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("|", "&#124;")
        .replaceAll("\n", " ");
}
function renderCode(value: string, language = "ts") {
    const fence = "`".repeat(
        Math.max(
            3,
            ...Array.from(
                value.matchAll(/`+/g),
                (match) => match[0].length + 1,
            ),
        ),
    );
    return [fence + language, value, fence].join("\n");
}
function renderPosition(item: Omit<Snippet, "expression">) {
    return `${item.filePath}#L${item.line} 列 ${item.column}`;
}
function renderSnippetList(list: Snippet[]) {
    return list.length
        ? renderCode(
              list
                  .map((item) => `// L${item.line}\n${item.expression}`)
                  .join("\n"),
          )
        : "未靜態辨識";
}
const statusMap = {
    complete: "已完成",
    pending: "待分析",
    stale: "已過期",
    invalid: "補充格式錯誤",
};
function summarizeSpec(spec: Spec) {
    const countList = Object.keys(statusMap).map(
        (status) =>
            spec.testList.filter((test) => test.analysisStatus === status)
                .length,
    );
    const issueCount =
        spec.warningList.length +
        spec.testList.reduce((sum, item) => sum + item.unresolved.length, 0);
    return [
        spec.testList.length,
        countList[0],
        countList[1] + countList[3],
        countList[2],
        issueCount,
    ];
}
export function renderManual(spec: Spec) {
    const outputList = [
        `# ${quoteText(spec.filePath)}`,
        "## 檔案概覽",
        "案例／已完成／待分析／過期／未解析項目　" +
            summarizeSpec(spec).join(" / "),
        "以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。",
    ];
    const hookMap = new Map<string, Snippet>();
    const suiteSet = new Set<string>();
    for (const item of spec.testList) {
        suiteSet.add(item.suitePath.join(" › ") || "檔案層級");
        for (const hook of item.hooks)
            hookMap.set(`${hook.line}-${hook.column}`, hook);
    }
    outputList.push(
        `套件　${[...suiteSet].map(quoteText).join("、")}`,
        "### 匯入與環境依賴",
        renderCode(
            (spec.testList[0]?.dependencies ?? [])
                .map(
                    (item) =>
                        item.expression +
                        (item.target ? ` // ${item.target}` : ""),
                )
                .join("\n"),
        ),
        "### 共用前置與清理",
        renderSnippetList([...hookMap.values()]),
    );
    for (const issue of spec.warningList)
        outputList.push(
            `⚠ ${issue.reason}　${renderPosition(issue)}`,
            renderCode(issue.expression),
        );
    for (const item of spec.testList) {
        const semantic = item.semantic;
        const renderField = (key: (typeof fieldList)[number]) =>
            `**${fieldMap[key]}**　${semantic?.[key] ?? "待補充"}`;
        outputList.push(
            `<!-- sourceHash ${item.sourceHash} -->`,
            `<a id="case-${item.testId}"></a>`,
            `## ${quoteText([...item.suitePath, item.testName].join(" › "))}`,
            [
                statusMap[item.analysisStatus],
                renderPosition(item.sourceLocation),
                ...item.modifiers,
            ].join(" · "),
            "靜態擷取（static）　適用 hooks " +
                (item.hooks.map((value) => `L${value.line}`).join("、") ||
                    "未辨識"),
            "語意來源　" +
                (semantic
                    ? `${semantic.origin} · ${semantic.evidence.join("、")}`
                    : "待補充"),
            renderField("purpose"),
            renderField("preconditions"),
            "### 靜態測資與常數初始值",
            item.data.length
                ? renderCode(
                      JSON.stringify(
                          item.data.map((value) => ({
                              name: value.name,
                              line: value.line,
                              value: value.value,
                          })),
                          null,
                          2,
                      ),
                      "json",
                  )
                : "未靜態辨識",
            renderField("dataExplanation"),
            "共用 fixture 與 helper　" +
                (item.fixtures.map((value) => `L${value.line}`).join("、") ||
                    "未辨識"),
            "### Mock 設定",
            renderSnippetList(item.mocks),
            renderField("steps"),
            renderField("expectedResults"),
            "### Assertions 實際驗證的條件",
            renderSnippetList(item.assertions),
            renderField("businessRules"),
            renderField("limitations"),
            "### 尚未解析的資訊",
        );
        if (!item.unresolved.length) outputList.push("無已知解析警告");
        for (const issue of item.unresolved)
            outputList.push(
                `- L${issue.line}　${quoteText(issue.reason)}`,
                renderCode(issue.expression),
            );
    }
    return `${outputList.join("\n\n")}\n`;
}

export function renderIndexRow(spec: Spec) {
    const link = encodeURI(`${spec.filePath}.md`).replaceAll("#", "%23");
    const reviewList = spec.testList.flatMap((item) =>
        item.analysisStatus === "complete" && !item.unresolved.length
            ? []
            : [
                  "[L" +
                      item.sourceLocation.line +
                      " " +
                      statusMap[item.analysisStatus] +
                      (item.unresolved.length ? " ⚠" : "") +
                      "](" +
                      link +
                      "#case-" +
                      item.testId +
                      ")",
              ],
    );
    return (
        "| [" +
        quoteText(spec.filePath) +
        "](" +
        link +
        ") | " +
        summarizeSpec(spec).join(" | ") +
        " | " +
        reviewList.join(" · ") +
        " |"
    );
}

export function renderIndex(rowMap: Map<string, string>) {
    return `${[
        "# Vitest 測試手冊",
        "每個參數化宣告計一次。⚠ 表示仍有靜態解析限制。格式錯誤列入待分析。",
        ...["frontend", "backend"].flatMap((project) => [
            `## ${project}`,
            [
                "| 檔案 | 案例 | 完成 | 待分析 | 過期 | 未解析項目 | 審查案例 |",
                "|---|---:|---:|---:|---:|---:|---|",
                ...[...rowMap.keys()]
                    .sort()
                    .filter((file) => file.startsWith(`${project}/`))
                    .map((file) => rowMap.get(file)),
            ].join("\n"),
        ]),
    ].join("\n\n")}\n`;
}
