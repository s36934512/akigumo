import type { PostApiV1OntologyQueryBody } from "#app/shared/api/model";

export const conceptQueryKey = ["concept"] as const;

export const conceptListQueryKey = (query: PostApiV1OntologyQueryBody) =>
    [...conceptQueryKey, "list", query] as const;

export const conceptRelationshipQueryKey = (conceptId: string) =>
    [...conceptQueryKey, "relationship", conceptId] as const;

export const conceptInfiniteListQueryKey = (
    query: Omit<PostApiV1OntologyQueryBody, "page">,
) => [...conceptQueryKey, "infinite-list", query] as const;

export const conceptRootQueryKey = [...conceptQueryKey, "root"] as const;

export const conceptNeighborsQueryKey = (conceptId: string) =>
    [...conceptQueryKey, "neighbors", conceptId] as const;
