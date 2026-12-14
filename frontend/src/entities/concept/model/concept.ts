import type { PostApiV1OntologyRelationship200Output } from "#app/shared/api/generated-zod/model";

export type ConceptRelationshipResponse =
    PostApiV1OntologyRelationship200Output;
export type RelationshipEntityReference =
    ConceptRelationshipResponse["relationshipList"][number]["source"];
