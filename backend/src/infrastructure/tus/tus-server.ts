import { FileStore } from "@tus/file-store";
import { Server } from "@tus/server";

import { z } from "zod";
import * as Paths from "#app/infrastructure/storage/paths.js";
import { bindTransfer } from "#app/modules/archive/archive-upload/core/plan/store.js";

import type { UploadFinishedQueue } from "../queue/port/upload-finished-queue.js";

export function createTusServer(uploadFinishedQueue: UploadFinishedQueue) {
    return new Server({
        path: "/api/v1/tus/files",
        datastore: new FileStore({
            directory: Paths.TMP_TUS,
        }),
        relativeLocation: true,

        async onUploadCreate(_req, upload) {
            const token = z.uuid().safeParse(upload.metadata?.fileId);
            const plan = z.uuid().safeParse(upload.metadata?.planId);
            if (!token.success || !plan.success)
                throw { status_code: 400, body: "Missing upload plan" };
            try {
                await bindTransfer(
                    plan.data,
                    token.data,
                    upload.id,
                    upload.size,
                    false,
                );
            } catch {
                throw { status_code: 409, body: "Invalid upload plan or file" };
            }
            return {};
        },
        async onUploadFinish(_req, upload) {
            const fileId = upload.metadata?.fileId;

            if (!fileId) {
                throw new Error("TUS upload is missing fileId metadata");
            }

            if (upload.metadata?.planId) {
                await bindTransfer(
                    upload.metadata.planId,
                    fileId,
                    upload.id,
                    upload.size,
                    true,
                );
                return {};
            }
            // Allow already-started transfers from the previous release to drain.
            await uploadFinishedQueue.add({
                fileId,
                uploadId: upload.id,
            });

            return {};
        },
    });
}
