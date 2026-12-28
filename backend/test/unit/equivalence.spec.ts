import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { createActor } from "xstate";
import { conceptEquivalenceTask } from "#app/modules/graph/graph-sync/concept-equivalence/concept-equivalence.task.js";
import { machine } from "#app/modules/ontology/ontology-equivalence/workflow/ontology-equivalence.machine.js";

test.each(["add", "remove"] as const)(
    "queues a single graph operation for %s",
    async (action) => {
        const sourceId = randomUUID();
        const data = {
            action,
            itemList: [
                { sourceId, targetId: randomUUID() },
                { sourceId, targetId: randomUUID() },
            ],
        };
        const actor = createActor(machine).start();
        actor.send({ type: "ONTOLOGY_EQUIVALENCE_SUCCEEDED", data });
        expect(actor.getSnapshot().context.nextIntent).toMatchObject({
            payload: {
                taskName: "concept-equivalence",
                payload: data,
            },
        });
        expect(await conceptEquivalenceTask.execute(data)).toMatchObject({
            taskType: "CONCEPT_EQUIVALENCE",
            payload: data,
        });
        actor.send({ type: "GRAPH_INTENT_CREATED_SUCCEEDED", data: undefined });
        actor.send({
            type: "GRAPH_OPERATION_RESULT_SUCCEEDED",
            data: undefined,
        });
        expect(actor.getSnapshot().value).toBe("SUCCESS");
        await expect(
            conceptEquivalenceTask.execute({
                action,
                itemList: [{ sourceId, targetId: sourceId }],
            }),
        ).rejects.toThrow();
    },
);
