import { z } from "zod";
import { Prisma } from "#app/generated/prisma/client.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { hydrateArchiveList } from "#app/modules/archive/archive-query/list-archive/list-archive.service.js";
import type { ArchiveParent } from "#app/modules/archive/schema/index.js";
import { candidateQuery } from "./recommendation-random.cypher.js";
import type { Recommendation } from "./recommendation-random.schema.js";

const CandidateSchema = z.object({
    id: z.uuid(),
    placement: z.object({
        parentId: z.uuid().nullable(),
        position: z.string(),
    }),
    currentFileId: z.uuid().nullable(),
});
type Candidate = z.output<typeof CandidateSchema>;

function getActivityCondition(mode: Recommendation["mode"], cutoff: Date) {
    switch (mode) {
        case "RANDOM":
            return Prisma.empty;
        case "NEVER_IMPRESSED":
            return Prisma.sql`AND NOT EXISTS (SELECT FROM archive_impression WHERE archive_id=a.id)`;
        case "NEVER_VIEWED":
            return Prisma.sql`AND NOT EXISTS (SELECT FROM viewing_progress WHERE archive_id=a.id)`;
        case "STALE_IMPRESSION":
            return Prisma.sql`AND (SELECT max(occurred_at) FROM archive_impression WHERE archive_id=a.id)<${cutoff}`;
        case "STALE_VIEW":
            return Prisma.sql`AND EXISTS (SELECT FROM viewing_progress WHERE archive_id=a.id AND last_viewed_at<${cutoff})`;
    }
}

export async function recommendRandom({
    scope,
    mode,
    limit,
    days,
}: Recommendation) {
    const condition = getActivityCondition(
        mode,
        new Date(Date.now() - days * 86400000),
    );
    const sampleList: Candidate[] = [];
    const batchList: Candidate[] = [];
    let count = 0;
    // Reservoir sampling gives every eligible archive the same chance without loading full models.
    async function sampleBatch() {
        if (!batchList.length) return;
        const idList = batchList.map((item) => Prisma.sql`${item.id}::uuid`);
        const eligibleList = await prisma.$queryRaw<
            { id: string }[]
        >`SELECT a.id FROM archive a WHERE a.id IN (${Prisma.join(idList)}) ${condition}`;
        const eligibleSet = new Set(eligibleList.map((item) => item.id));
        for (const item of batchList) {
            if (!eligibleSet.has(item.id)) continue;
            count++;
            if (count <= limit) sampleList.push(item);
            else {
                const slot = Math.floor(Math.random() * count);
                if (slot < limit) sampleList[slot] = item;
            }
        }
        batchList.length = 0;
    }
    const session = driver.session({ database: "neo4j", fetchSize: 512 });
    try {
        const result = session.run(candidateQuery, {
            collectionId: scope.type === "COLLECTION" ? scope.id : null,
            conceptId: scope.type === "CONCEPT" ? scope.id : null,
        });
        for await (const row of result) {
            batchList.push(CandidateSchema.parse(row.toObject()));
            if (batchList.length === 512) await sampleBatch();
        }
        await sampleBatch();
    } finally {
        await session.close();
    }
    for (let i = sampleList.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [sampleList[i], sampleList[j]] = [sampleList[j], sampleList[i]];
    }
    const structureList = sampleList.map(({ id, placement, currentFileId }) => {
        const parent: ArchiveParent = placement.parentId
            ? { type: "ARCHIVE", archiveId: placement.parentId }
            : { type: "ROOT" };
        return {
            id,
            parent,
            currentFileId,
            position: placement.position,
            deletedAt: null,
            deletionId: null,
        };
    });
    return {
        archiveList: await hydrateArchiveList(structureList, {
            currentFile: true,
            conceptList: false,
            conceptCount: false,
        }),
    };
}
