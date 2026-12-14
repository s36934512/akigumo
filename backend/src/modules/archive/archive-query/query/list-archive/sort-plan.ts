import type { ListArchiveQuery } from "../../contracts/query/list-archive.js";

import type { ArchiveCursorDirection } from "./cursor.js";

type ArchiveSortInput = ListArchiveQuery["sort"];
type ArchiveSortField = ArchiveSortInput[number]["field"];
type ArchiveSortDirection = ArchiveSortInput[number]["direction"];

type ArchiveSortPlanField = ArchiveSortField | "id";

type ArchiveSortValueType = "STRING" | "DATETIME";

type ArchiveSortDefinition = {
    expression: string;
    valueType: ArchiveSortValueType;
};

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
 */
const SORT_DEFINITION_MAP = {
    position: {
        expression: "r.position",
        valueType: "STRING",
    },
    name: {
        expression: "i.name",
        valueType: "STRING",
    },
    createdAt: {
        expression: "i.sourceCreatedAt",
        valueType: "DATETIME",
    },
    updatedAt: {
        expression: "coalesce(i.sourceUpdatedAt, i.sourceCreatedAt)",
        valueType: "DATETIME",
    },
} as const satisfies Record<ArchiveSortField, ArchiveSortDefinition>;

function getCursorValueExpression(
    valueType: ArchiveSortValueType,
    parameterName: string,
): string {
    switch (valueType) {
        case "STRING":
            return `$${parameterName}`;

        case "DATETIME":
            return `datetime($${parameterName})`;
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
 * 追加 id ASC，確保排序具有唯一性。
 */
export function createArchiveSortPlan(
    sortList: ArchiveSortInput,
    direction: ArchiveCursorDirection,
): ArchiveSortPlan {
    const sortPlanList: ArchiveSortPlanItem[] = sortList.map((sort, index) => {
        const definition = SORT_DEFINITION_MAP[sort.field];

        return {
            field: sort.field,
            direction: sort.direction,
            expression: definition.expression,
            parameterExpression: getCursorValueExpression(
                definition.valueType,
                `cursorValue${index}`,
            ),
        };
    });

    sortPlanList.push({
        field: "id",
        direction: "asc",
        expression: "i.id",
        parameterExpression: "$cursorId",
    });

    if (direction === "PREVIOUS") {
        for (const item of sortPlanList) {
            item.direction = item.direction === "asc" ? "desc" : "asc";
        }
    }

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
        .map((item) => item.expression);

    return {
        sortPlanList,
        orderByClause,
        cursorPredicate,
        cursorProjectionList,
    };
}
