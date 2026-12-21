import type {
    ConceptDisplayItem,
    ConceptRelationshipResponse,
} from "#app/entities/concept";

export interface ConceptStatement {
    id: string;
    subject: ConceptDisplayItem;
    key: ConceptDisplayItem;
    valueList: ConceptDisplayItem[];
}

export function getConceptStatementList(
    response: ConceptRelationshipResponse,
    conceptId: string,
) {
    const conceptMap = new Map(
        response.conceptList.map((item) => [item.id, item.name ?? item.id]),
    );
    const getConcept = (id: string) => ({ id, name: conceptMap.get(id) ?? id });

    return response.statementList.flatMap(
        ({ id, subject, keyConceptId, valueList }) => {
            if (
                subject.entityType !== "CONCEPT" ||
                !keyConceptId ||
                !valueList.length ||
                valueList.some((value) => value.entityType !== "CONCEPT")
            )
                return [];

            const roleList: string[] = [];
            if (subject.id === conceptId) roleList.push("SUBJECT");
            if (valueList.some((value) => value.id === conceptId))
                roleList.push("VALUE");
            if (keyConceptId === conceptId) roleList.push("KEY");

            return [
                {
                    id,
                    roleList,
                    subject: getConcept(subject.id),
                    key: getConcept(keyConceptId),
                    valueList: valueList.map((value) => getConcept(value.id)),
                },
            ];
        },
    );
}
