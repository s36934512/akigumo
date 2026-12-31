import type { ArchiveCursorDirection } from "./list-archive.cursor.js";
import type { ListArchiveQuery } from "./list-archive.request-schema.js";

type ArchiveSortInput = ListArchiveQuery["sort"];
type ArchiveSortField = ArchiveSortInput[number]["field"];
type ArchiveSortDirection = ArchiveSortInput[number]["direction"];

type ArchiveSortPlanField = ArchiveSortField | "id";

type ArchiveSortValueType = "STRING" | "DATETIME";

type ArchiveSortDefinition = {
    expression: string;
    valueType: ArchiveSortValueType;
    nullable: boolean;
};

type ArchiveSortPlanItem = {
    field: ArchiveSortPlanField;
    direction: ArchiveSortDirection;
    expression: string;
    parameterExpression: string;
    nullable: boolean;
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
        nullable: false,
    },
    name: {
        expression: "state.name",
        valueType: "STRING",
        nullable: false,
    },
    createdAt: {
        expression: "i.createdAt",
        valueType: "DATETIME",
        nullable: false,
    },
    updatedAt: {
        expression: "state.createdAt",
        valueType: "DATETIME",
        nullable: false,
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

function getCursorEquality(item: ArchiveSortPlanItem): string {
    const { expression, parameterExpression: parameter } = item;
    const equality = `${expression} = ${parameter}`;

    if (!item.nullable) {
        return equality;
    }

    return `(${equality} OR (${expression} IS NULL AND ${parameter} IS NULL))`;
}

function getCursorComparison(item: ArchiveSortPlanItem): string {
    const { expression, parameterExpression: parameter, direction } = item;
    const operator = direction === "asc" ? ">" : "<";
    const comparison = `${expression} ${operator} ${parameter}`;

    if (!item.nullable) {
        return comparison;
    }

    // Neo4j places nulls last in ASC and first in DESC, including PREVIOUS.
    const crossesNullBoundary =
        direction === "asc"
            ? `${expression} IS NULL AND ${parameter} IS NOT NULL`
            : `${expression} IS NOT NULL AND ${parameter} IS NULL`;

    return `(${comparison} OR (${crossesNullBoundary}))`;
}

/**
 * 統一產生：
 * - ORDER BY
 * - Keyset Cursor Predicate
 * - Cursor 排序值投影
 *
 * 追加與最後一欄同向的 id，確保排序具有唯一性。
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
            nullable: definition.nullable,
            parameterExpression: getCursorValueExpression(
                definition.valueType,
                `cursorValue${index}`,
            ),
        };
    });

    sortPlanList.push({
        field: "id",
        direction: sortList[sortList.length - 1].direction,
        expression: "i.id",
        parameterExpression: "$cursorId",
        nullable: false,
    });

    if (direction === "PREVIOUS") {
        for (const item of sortPlanList) {
            item.direction = item.direction === "asc" ? "desc" : "asc";
        }
    }

    const orderByClause = sortPlanList
        .map(
            (item) =>
                `${item.expression} ${item.direction === "asc" ? "ASC" : "DESC"}`,
        )
        .join(", ");

    const cursorPredicate = sortPlanList
        .map((item, index) => {
            const equalityList = sortPlanList
                .slice(0, index)
                .map(getCursorEquality);

            const comparison = getCursorComparison(item);

            return `(${[...equalityList, comparison].join(" AND ")})`;
        })
        .join("\nOR ");

    const cursorProjectionList = sortPlanList
        .slice(0, -1)
        .map((item) =>
            item.field === "createdAt" || item.field === "updatedAt"
                ? `toString(${item.expression})`
                : item.expression,
        );

    return {
        sortPlanList,
        orderByClause,
        cursorPredicate,
        cursorProjectionList,
    };
}
