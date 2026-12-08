import type { PostApiV1ArchiveConceptPairBodyItem } from "#app/shared/api/model";

type PairItem = PostApiV1ArchiveConceptPairBodyItem["pairList"][number];

export type Statement = PairItem["statement"];
export type ValueItem = PairItem["value"][number];

export interface StatementDraft {
    statement: Statement;
    label: string;
}

export interface ValueDraft {
    value: ValueItem;
    label: string;
}
