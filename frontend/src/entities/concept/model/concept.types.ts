import type {
    PostApiV1OntologyRelationship200Output,
    PostApiV1OntologyResolver200Output,
} from "#app/shared/api/generated-zod/model";

export type ConceptNeighborData = Extract<
    PostApiV1OntologyResolver200Output,
    { operation: "NEIGHBORS" }
>["data"];

export type ConceptRelationshipResponse =
    PostApiV1OntologyRelationship200Output;
export type RelationshipEntityReference =
    ConceptRelationshipResponse["relationshipList"][number]["source"];
