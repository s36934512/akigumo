import type { ManagedTransaction } from "neo4j-driver";

import { uniqueArray } from "#app/utils/array.js";

import { resolveEquivalentConceptMap } from "./read.service.js";

export type ConceptFilter = {
    and?: string[];
    or?: string[];
    not?: string[];
};

export type ConceptConditionMap = {
    and: string[][];
    or: string[][];
    not: string[][];
};

export async function expandConceptFilter(
    tx: ManagedTransaction,
    conceptFilter: ConceptFilter | undefined,
    includeEquivalent: boolean,
): Promise<ConceptConditionMap> {
    const and = conceptFilter?.and ?? [];
    const or = conceptFilter?.or ?? [];
    const not = conceptFilter?.not ?? [];

    const seedList = uniqueArray([...and, ...or, ...not]);

    const memberMap =
        includeEquivalent && seedList.length > 0
            ? await resolveEquivalentConceptMap(seedList, tx)
            : null;

    const expand = (id: string): string[] =>
        [...(memberMap?.get(id) ?? [id])].sort();

    return {
        and: and.map(expand),
        or: or.map(expand),
        not: not.map(expand),
    };
}
