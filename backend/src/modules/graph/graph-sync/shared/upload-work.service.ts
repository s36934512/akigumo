import { v5 } from "uuid";
import type { Prisma } from "#app/generated/prisma/client.js";
import { enqueue } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";
import * as Paths from "#app/infrastructure/storage/paths.js";

// export async function ensureUploadWork(
    // tx: Prisma.TransactionClient,
    // file: { id: string; originalName: string | null },
// ) {
    // const id = v5("work", file.id);
    // const archive = await tx.archive.upsert({
        // where: { id },
        // update: {},
        // create: {
            // id,
            // name: Paths.basename(
                // file.originalName ?? "Uncompressed Archive",
                // false,
            // ),
            // type: "WORK",
        // },
    // });
    // if (archive.type !== "WORK") throw new Error("Invalid work projection");
    // await enqueue(tx, {
        // entityType: "ARCHIVE",
        // entityId: id,
        // operation: "UPSERT",
    // });
    // return archive;
// }
