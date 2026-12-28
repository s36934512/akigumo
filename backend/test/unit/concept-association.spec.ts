import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { createActor } from "xstate";
import { ZodError } from "zod";

import { TaskSchema } from "#app/kernel/index.js";
import { archiveConceptProcessor } from "#app/modules/archive/archive-concept/archive-concept.workflow-input.js";
import { machine as archiveMachine } from "#app/modules/archive/archive-concept/workflow/archive-concept.machine.js";
import { createGraphSyncProcessor } from "#app/modules/graph/graph-sync/index.js";
import { conceptAssociationTask } from "#app/modules/graph/graph-sync/concept-association/concept-association.task.js";
import { ontologyAssociationProcessor } from "#app/modules/ontology/ontology-association/ontology-association.workflow-input.js";
import { machine as ontologyMachine } from "#app/modules/ontology/ontology-association/workflow/ontology-association.machine.js";
import { ConceptAssociationSyncSchema } from "#app/modules/ontology/schema/index.js";

const transaction = vi.hoisted(() => ({
    concept: { createMany: vi.fn() },
    searchSyncOutbox: { createMany: vi.fn() },
}));

vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        $transaction: (run: (tx: typeof transaction) => Promise<void>) => run(transaction),
    },
}));

const targetId = randomUUID();
const id = randomUUID();
const conceptPool = [{ id, name: "Cloud" }];
const conceptIdList = [id];
const associationList = [{ targetId, conceptIdList }];

test("accepts minimal concepts and associations to existing concepts", async () => {
    for (const pool of [conceptPool, []]) {
        await expect(
            conceptAssociationTask.execute({
                conceptPool: pool,
                associationList,
            }),
        ).resolves.toMatchObject({
            payload: { taskList: associationList },
        });
    }
});

test.each([
    { associationList },
    { conceptPool },
    { conceptPool: [{ name: "Cloud" }], associationList },
    { conceptPool: [{ id }], associationList },
    { conceptPool: [{ id, name: " " }], associationList },
    { conceptPool, associationList: [{ archiveId: targetId, conceptIdList }] },
    { conceptPool, associationList: [{ conceptId: targetId, conceptIdList }] },
    { conceptPool, associationList: [{ targetId }] },
    { conceptPool, associationList: [{ targetId, conceptIdList: ["invalid"] }] },
])("rejects invalid association payload %#", async (payload) => {
    await expect(conceptAssociationTask.execute(payload)).rejects.toThrow(ZodError);
});

test.each(["Archive", "Concept"])(
    "creates a concept and syncs its %s association",
    async (target) => {
        const concept = { name: "Cloud", description: "Sky", metadata: { rank: 1 } };
        const input = { conceptIdList, newConceptList: [concept] };
        const task = TaskSchema.parse({
            payload: [
                target === "Archive"
                    ? { ...input, archiveId: targetId }
                    : { ...input, conceptId: targetId },
            ],
            metadata: { version: "1.0.0", outboxId: 1n, priority: 1, processingId: randomUUID() },
            context: {
                workflowId: randomUUID(),
                sourceOutboxId: null,
                operation:
                    target === "Archive"
                        ? archiveConceptProcessor.name
                        : ontologyAssociationProcessor.name,
            },
        });
        const result =
            target === "Archive"
                ? await archiveConceptProcessor.logic({
                      ...task,
                      payload: archiveConceptProcessor.inputSchema.parse(task.payload),
                  })
                : await ontologyAssociationProcessor.logic({
                      ...task,
                      payload: ontologyAssociationProcessor.inputSchema.parse(task.payload),
                  });
        const data = ConceptAssociationSyncSchema.parse(result);
        const createdId = data.conceptPool[0].id;
        expect(transaction.concept.createMany).toHaveBeenLastCalledWith({
            data: [{ ...concept, id: createdId }],
        });
        expect(transaction.searchSyncOutbox.createMany).toHaveBeenLastCalledWith({
            data: [{ entityType: "CONCEPT", entityId: createdId, operation: "UPSERT" }],
        });
        const taskList = [{ targetId, conceptIdList: [createdId, id] }];
        expect(result).toEqual({
            conceptPool: [{ id: createdId, name: concept.name }],
            associationList: taskList,
        });

        const actor = createActor(target === "Archive" ? archiveMachine : ontologyMachine).start();
        actor.send({
            type:
                target === "Archive"
                    ? "ARCHIVE_CONCEPT_SUCCEEDED"
                    : "ONTOLOGY_ASSOCIATION_SUCCEEDED",
            data,
        });
        const intent = actor.getSnapshot().context.nextIntent;
        expect(intent).toEqual({
            operation: "GRAPH_INTENT_CREATED",
            payload: { taskName: "concept-association", payload: result },
        });
        const publish = vi.fn();
        const processor = createGraphSyncProcessor({ publish });
        const outbox = JSON.parse(JSON.stringify(intent));
        await processor.logic({
            metadata: { ...task.metadata, outboxId: 2n, processingId: randomUUID() },
            context: { ...task.context, operation: outbox.operation, sourceOutboxId: 1n },
            payload: processor.inputSchema.parse(outbox.payload),
        });
        expect(publish).toHaveBeenCalledWith({
            version: "1.0.0",
            workflowId: task.context.workflowId,
            intentOutboxId: 2n,
            operation: "CONCEPT_ASSOCIATION",
            operationVersion: "1.0.0",
            payload: {
                conceptPool: [{ conceptId: createdId, conceptProps: { name: concept.name } }],
                taskList,
            },
        });
        actor.send({ type: "GRAPH_INTENT_CREATED_SUCCEEDED", data: undefined });
        actor.send({ type: "GRAPH_OPERATION_RESULT_SUCCEEDED", data: undefined });
        expect(actor.getSnapshot().value).toBe("SUCCESS");
    },
);
