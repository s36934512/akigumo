import type { ElementsDefinition } from "cytoscape";

import type {
    ConceptNeighborData,
    ConceptRelationshipResponse,
    RelationshipEntityReference,
} from "#app/entities/concept";

interface EntityData {
    id: string;
    name?: string;
}

function getNodeId(
    entityType: RelationshipEntityReference["entityType"],
    id: string,
): string {
    return `${entityType}:${id}`;
}

export function toRelationshipElements(
    response: ConceptRelationshipResponse,
): ElementsDefinition {
    const entityMap = new Map<string, EntityData>();

    for (const concept of response.conceptList) {
        const id = concept.id;

        if (typeof id !== "string") continue;

        entityMap.set(getNodeId("CONCEPT", id), concept);
    }

    for (const archive of response.archiveList) {
        const id = archive.id;

        if (typeof id !== "string") continue;

        entityMap.set(getNodeId("ARCHIVE", id), archive);
    }

    const nodeMap = new Map<string, ElementsDefinition["nodes"][number]>();

    const edgeMap = new Map<string, ElementsDefinition["edges"][number]>();

    function addNode(reference: RelationshipEntityReference) {
        const nodeId = getNodeId(reference.entityType, reference.id);

        if (nodeMap.has(nodeId)) return nodeId;

        const entity = entityMap.get(nodeId);

        const name = entity?.name ?? reference.id;

        nodeMap.set(nodeId, {
            data: {
                id: nodeId,
                entityId: reference.id,
                entityType: reference.entityType,
                name: String(name),
            },
        });

        return nodeId;
    }

    for (const concept of response.conceptList)
        addNode({ entityType: "CONCEPT", id: concept.id });
    for (const archive of response.archiveList)
        addNode({ entityType: "ARCHIVE", id: archive.id });

    // 1. Statement：Subject → Value
    for (const statement of response.statementList) {
        const source = addNode(statement.subject);

        for (const value of statement.valueList) {
            const target = addNode(value);

            const id = `statement:${statement.id}:${target}`;

            edgeMap.set(id, {
                data: {
                    id,
                    source,
                    target,
                    label: statement.keyConceptId
                        ? (entityMap.get(
                              getNodeId("CONCEPT", statement.keyConceptId),
                          )?.name ?? statement.type)
                        : statement.type,
                    edgeType: "STATEMENT",
                    statementId: statement.id,
                    keyConceptId: statement.keyConceptId,
                },
            });
        }
    }

    // 2. Direct Relationship：保留原始方向
    for (const relationship of response.relationshipList) {
        const source = addNode(relationship.source);
        const target = addNode(relationship.target);

        const id = `relationship:${relationship.id}`;

        edgeMap.set(id, {
            data: {
                id,
                source,
                target,
                label:
                    relationship.type === "EQUIVALENT_TO"
                        ? "≡"
                        : relationship.type,
                edgeType:
                    relationship.type === "EQUIVALENT_TO"
                        ? "EQUIVALENT"
                        : "DIRECT",
                relationshipId: relationship.id,
                properties: relationship.propertyMap,
            },
        });
    }

    return {
        nodes: Array.from(nodeMap.values()),
        edges: Array.from(edgeMap.values()),
    };
}

export function mapResolverToElements(
    nodeList: ConceptNeighborData["nodeList"],
    statementList: ConceptNeighborData["statementList"],
): ElementsDefinition {
    const nodeMap = new Map<string, ElementsDefinition["nodes"][number]>();
    const edgeMap = new Map<string, ElementsDefinition["edges"][number]>();
    for (const concept of nodeList) {
        const id = getNodeId("CONCEPT", concept.id);
        nodeMap.set(id, {
            data: {
                id,
                entityId: concept.id,
                entityType: "CONCEPT",
                name: concept.name,
            },
        });
    }
    for (const statement of statementList) {
        const statementId = `STATEMENT:${statement.statementId}`;
        const key = statement.participantList.find(
            (item) => item.role === "KEY",
        );
        const keyNode = key && nodeMap.get(getNodeId("CONCEPT", key.conceptId));
        nodeMap.set(statementId, {
            data: {
                id: statementId,
                entityType: "STATEMENT",
                name: keyNode?.data["name"] ?? statement.statementType,
                keyConceptId: key?.conceptId,
            },
        });
        for (const participant of statement.participantList) {
            const conceptId = getNodeId("CONCEPT", participant.conceptId);
            if (!nodeMap.has(conceptId)) continue;
            const id = `${statementId}:${participant.role}:${conceptId}`;
            edgeMap.set(id, {
                data: {
                    id,
                    source:
                        participant.role === "SUBJECT"
                            ? conceptId
                            : statementId,
                    target:
                        participant.role === "SUBJECT"
                            ? statementId
                            : conceptId,
                    label: participant.role,
                    edgeType: "PARTICIPANT",
                },
            });
        }
    }
    return { nodes: [...nodeMap.values()], edges: [...edgeMap.values()] };
}
