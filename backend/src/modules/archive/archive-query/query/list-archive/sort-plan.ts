import type { ListArchiveQuery } from "../../contracts/query/list-archive.js";

type ArchiveSortInput = ListArchiveQuery["sort"];
type ArchiveSortField = ArchiveSortInput[number]["field"];
type ArchiveSortDirection = ArchiveSortInput[number]["direction"];

type ArchiveSortPlanField = ArchiveSortField | "id";

export type ArchiveSortPlanItem = {
    field: ArchiveSortPlanField;
    direction: ArchiveSortDirection;
    expression: string;
    parameterExpression: string;
};

export type ArchiveSortPlan = {
    sortPlanList: ArchiveSortPlanItem[];
    orderByClause: string;
    cursorPredicate: string;
    cursorProjectionList: string[];
};

/**
 * 固定欄位白名單，不允許使用者直接提供 Cypher expression。
 *
 * sourceNameSortKey、sourceCreatedAt、sourceUpdatedAt
 * 是 PostgreSQL 資料投影到 Neo4j 的欄位。
 */
const SORT_EXPRESSION_MAP = {
    position: "r.position",
    name: "i.name",
    createdAt: "i.sourceCreatedAt",
    updatedAt: "i.sourceUpdatedAt",
} as const satisfies Record<ArchiveSortField, string>;

function getParameterExpression(
    field: ArchiveSortField,
    index: number,
): string {
    const parameter = `$cursorValue${index}`;

    switch (field) {
        case "createdAt":
        case "updatedAt":
            return `datetime(${parameter})`;

        default:
            return parameter;
    }
}

function getCursorOperator(direction: ArchiveSortDirection): ">" | "<" {
    return direction === "asc" ? ">" : "<";
}

/**
 * 統一產生：
 * - ORDER BY
 * - Keyset Cursor Predicate
 * - Cursor 排序值投影
 *
 * id 永遠追加 ASC，確保排序具有唯一性。
 */
export function createArchiveSortPlan(
    sortList: ArchiveSortInput,
): ArchiveSortPlan {
    const sortPlanList: ArchiveSortPlanItem[] = sortList.map((item, index) => ({
        field: item.field,
        direction: item.direction,
        expression: SORT_EXPRESSION_MAP[item.field],
        parameterExpression: getParameterExpression(item.field, index),
    }));

    sortPlanList.push({
        field: "id",
        direction: "asc",
        expression: "i.id",
        parameterExpression: "$cursorId",
    });

    const orderByClause = sortPlanList
        .map((item) => `${item.expression} ${item.direction.toUpperCase()}`)
        .join(", ");

    const cursorPredicate = sortPlanList
        .map((item, index) => {
            const equalityList = sortPlanList
                .slice(0, index)
                .map(
                    (previousItem) =>
                        `${previousItem.expression} = ${previousItem.parameterExpression}`,
                );

            const comparison = `${item.expression} ${getCursorOperator(item.direction)} ${item.parameterExpression}`;

            return `(${[...equalityList, comparison].join(" AND ")})`;
        })
        .join("\nOR ");

    const cursorProjectionList = sortPlanList
        .slice(0, -1)
        .map((item, index) => `${item.expression} AS cursorValue${index}`);

    return {
        sortPlanList,
        orderByClause,
        cursorPredicate,
        cursorProjectionList,
    };
}
