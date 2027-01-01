import { z } from "zod";

import type { CursorDirection } from "#app/shared/cursor/index.js";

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
    valueSchema: z.ZodType<string>;
};

type ArchiveSortPlanItem = ArchiveSortDefinition & {
    field: ArchiveSortPlanField;
    direction: ArchiveSortDirection;
    parameterExpression: string;
};

export type ArchiveSortPlan = {
    sortPlanList: ArchiveSortPlanItem[];
    orderByClause: string;
    cursorPredicate: string;
    cursorProjectionList: string[];
};

const DateTimeValueSchema = z.iso.datetime({
    offset: true,
});

/**
 * Fixed whitelist of sortable fields.
 *
 * Cypher expressions, value types, nullability and cursor value
 * validation rules are defined together.
 */
const SORT_DEFINITION_MAP = {
    position: {
        expression: "r.position",
        valueType: "STRING",
        nullable: false,
        valueSchema: z.string().min(1),
    },

    name: {
        expression: "state.name",
        valueType: "STRING",
        nullable: false,
        valueSchema: z.string(),
    },

    createdAt: {
        expression: "i.createdAt",
        valueType: "DATETIME",
        nullable: false,
        valueSchema: DateTimeValueSchema,
    },

    updatedAt: {
        expression: "state.createdAt",
        valueType: "DATETIME",
        nullable: false,
        valueSchema: DateTimeValueSchema,
    },
} as const satisfies Record<ArchiveSortField, ArchiveSortDefinition>;

const ID_SORT_DEFINITION = {
    expression: "i.id",
    valueType: "STRING",
    nullable: false,
    valueSchema: z.uuid(),
} as const satisfies ArchiveSortDefinition;

function reverseSortDirection(
    direction: ArchiveSortDirection,
): ArchiveSortDirection {
    return direction === "asc" ? "desc" : "asc";
}

function getSortDirection(
    direction: ArchiveSortDirection,
    cursorDirection: CursorDirection,
): ArchiveSortDirection {
    return cursorDirection === "PREVIOUS"
        ? reverseSortDirection(direction)
        : direction;
}

function getCursorParameterName(index: number): string {
    return `cursorValue${index}`;
}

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

function getCursorProjectionExpression(item: ArchiveSortPlanItem): string {
    switch (item.valueType) {
        case "STRING":
            return item.expression;

        case "DATETIME":
            return `toString(${item.expression})`;
    }
}

function getCursorEquality(item: ArchiveSortPlanItem): string {
    const { expression, parameterExpression: parameter, nullable } = item;

    const equality = `${expression} = ${parameter}`;

    if (!nullable) {
        return equality;
    }

    return `(
        ${equality}
        OR (
            ${expression} IS NULL
            AND ${parameter} IS NULL
        )
    )`;
}

function getCursorComparison(item: ArchiveSortPlanItem): string {
    const {
        expression,
        parameterExpression: parameter,
        direction,
        nullable,
    } = item;

    const operator = direction === "asc" ? ">" : "<";

    const comparison = `${expression} ${operator} ${parameter}`;

    if (!nullable) {
        return comparison;
    }

    // Neo4j places nulls last in ASC and first in DESC.
    const crossesNullBoundary =
        direction === "asc"
            ? `(
                ${expression} IS NULL
                AND ${parameter} IS NOT NULL
            )`
            : `(
                ${expression} IS NOT NULL
                AND ${parameter} IS NULL
            )`;

    return `(
        ${comparison}
        OR ${crossesNullBoundary}
    )`;
}

function createOrderByClause(sortPlanList: ArchiveSortPlanItem[]): string {
    return sortPlanList
        .map(
            ({ expression, direction }) =>
                `${expression} ${direction === "asc" ? "ASC" : "DESC"}`,
        )
        .join(", ");
}

function createCursorPredicate(sortPlanList: ArchiveSortPlanItem[]): string {
    const predicateList = sortPlanList.map((item, index) => {
        const equalityList = sortPlanList
            .slice(0, index)
            .map(getCursorEquality);

        const comparison = getCursorComparison(item);

        return `(${[...equalityList, comparison].join(" AND ")})`;
    });

    return `(${predicateList.join("\nOR ")})`;
}

/**
 * Creates a keyset pagination sort plan.
 *
 * Archive ID is appended as the final tie-breaker, using the
 * direction of the last user-defined sort field.
 *
 * All sort directions are reversed for PREVIOUS pagination.
 */
export function createArchiveSortPlan(
    sortList: ArchiveSortInput,
    cursorDirection: CursorDirection,
): ArchiveSortPlan {
    const lastSort = sortList[sortList.length - 1];

    if (!lastSort) {
        throw new Error("Archive sort list must not be empty");
    }

    const sortPlanList: ArchiveSortPlanItem[] = sortList.map((sort, index) => {
        const definition = SORT_DEFINITION_MAP[sort.field];

        return {
            ...definition,

            field: sort.field,

            direction: getSortDirection(sort.direction, cursorDirection),

            parameterExpression: getCursorValueExpression(
                definition.valueType,
                getCursorParameterName(index),
            ),
        };
    });

    sortPlanList.push({
        ...ID_SORT_DEFINITION,

        field: "id",

        direction: getSortDirection(lastSort.direction, cursorDirection),

        parameterExpression: "$cursorId",
    });

    return {
        sortPlanList,

        orderByClause: createOrderByClause(sortPlanList),

        cursorPredicate: createCursorPredicate(sortPlanList),

        cursorProjectionList: sortPlanList
            .slice(0, -1)
            .map(getCursorProjectionExpression),
    };
}

/**
 * Validates cursor values against the current sort plan.
 *
 * Archive ID is stored separately and validated by the cursor schema.
 */
export function isValidArchiveCursorPosition(
    sortPlan: ArchiveSortPlan,
    valueList: readonly (string | null)[],
): boolean {
    const itemList = sortPlan.sortPlanList.slice(0, -1);

    if (valueList.length !== itemList.length) {
        return false;
    }

    return itemList.every((item, index) => {
        const value = valueList[index];

        if (value === null) {
            return item.nullable;
        }

        return item.valueSchema.safeParse(value).success;
    });
}

/**
 * Creates Cypher parameters for cursor sort values.
 *
 * Archive ID is supplied separately as cursorId.
 */
export function createCursorParameterMap(
    valueList: readonly (string | null)[],
): Record<string, string | null> {
    return Object.fromEntries(
        valueList.map((value, index) => [getCursorParameterName(index), value]),
    );
}
