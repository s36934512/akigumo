import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

import {
    type EntityReference,
    type OntologyRelationship,
    RelationshipSchema,
    StatementSchema,
} from "../api/schema.js";
import { cypherQuery } from "./cypher.js";

const ConceptStructureSchema = z.object({
    conceptId: z.uuid(),
    statementList: StatementSchema.array(),
    relationshipList: RelationshipSchema.array(),
    archiveIdList: z.uuid().array(),
});

type ConceptStructure = z.infer<typeof ConceptStructureSchema>;

type OntologyEntityReference = {
    conceptIdList: string[];
    archiveIdList: string[];
};

/**
 * Retrieve the complete graph structure of a Concept.
 */
export async function getConceptStructure(
    input: OntologyRelationship,
): Promise<ConceptStructure> {
    const { conceptId } = input;

    const { records: recordList } = await driver.executeQuery(
        cypherQuery,
        { conceptId },
        { database: "neo4j" },
    );

    if (recordList.length === 0) {
        return {
            conceptId,
            statementList: [],
            relationshipList: [],
            archiveIdList: [],
        };
    }

    if (recordList.length !== 1) {
        throw new Error(
            `Expected one Concept structure record, received ${recordList.length}.`,
        );
    }

    return ConceptStructureSchema.parse({
        conceptId: recordList[0].get("conceptId"),
        statementList: recordList[0].get("statementList"),
        relationshipList: recordList[0].get("relationshipList"),
        archiveIdList: recordList[0].get("archiveIdList"),
    });
}

/**
 * Collect all unique Entity references from a Concept structure.
 */
export function collectOntologyEntityReference(
    conceptStructure: ConceptStructure,
): OntologyEntityReference {
    const conceptIdSet = new Set<string>([conceptStructure.conceptId]);
    const archiveIdSet = new Set<string>(conceptStructure.archiveIdList);

    function collectEntity(reference: EntityReference) {
        if (reference.entityType === "CONCEPT") {
            conceptIdSet.add(reference.id);
            return;
        }

        archiveIdSet.add(reference.id);
    }

    for (const statement of conceptStructure.statementList) {
        collectEntity(statement.subject);

        // Statement Value only references Concept.
        for (const value of statement.valueList) {
            conceptIdSet.add(value.id);
        }

        if (statement.keyConceptId) {
            conceptIdSet.add(statement.keyConceptId);
        }
    }

    for (const relationship of conceptStructure.relationshipList) {
        collectEntity(relationship.source);
        collectEntity(relationship.target);
    }

    return {
        conceptIdList: Array.from(conceptIdSet),
        archiveIdList: Array.from(archiveIdSet),
    };
}

/**
 * Find Domain Entities using collected Entity references.
 */
export async function findOntologyEntity(reference: OntologyEntityReference) {
    const [conceptList, archiveList] = await Promise.all([
        prisma.concept.findMany({
            where: {
                id: {
                    in: reference.conceptIdList,
                },
            },
        }),

        prisma.archive.findMany({
            where: {
                id: {
                    in: reference.archiveIdList,
                },
            },
        }),
    ]);

    return {
        conceptList,
        archiveList,
    };
}
