import { lstat, readdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import type { Readable } from "node:stream";
import { FileStore } from "@tus/file-store";
import type { Upload } from "@tus/server";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import type { TusLifecycle } from "./tus.types.js";

const tusId = z.uuidv4();

const metadataSchema = z.object({
    id: tusId,
});

function isFileNotFound(error: unknown) {
    return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export class TransferStore extends FileStore {
    constructor(
        directory: string,
        private readonly lifecycle: TusLifecycle,
    ) {
        super({ directory });

        this.extensions = ["creation"];
    }

    override async create(upload: Upload) {
        const stored = await super.create(upload);

        try {
            await this.lifecycle.bind(stored);

            return stored;
        } catch (error) {
            // A failed commit acknowledgement does not imply a rollback.
            if (await this.lifecycle.isBound(stored)) {
                return stored;
            }

            await this.discard(stored.id);

            throw error;
        }
    }

    override async write(readable: Readable, id: string, offset: number) {
        tusId.parse(id);

        if (!(await lstat(this.directory)).isDirectory()) {
            throw new Error("INVALID_TRANSFER_DIRECTORY");
        }

        const file = await lstat(join(this.directory, id));

        // The link may already exist even if the publication
        // transaction rolled back.
        if (!file.isFile() || file.nlink !== 1 || !(file.mode & 0o200)) {
            throw new HTTPException(409, {
                message: "傳輸內容不可再寫入",
            });
        }

        return super.write(readable, id, offset);
    }

    private async hasDirectory() {
        try {
            const directory = await lstat(this.directory);

            if (!directory.isDirectory()) {
                throw new Error("INVALID_TRANSFER_DIRECTORY");
            }

            return true;
        } catch (error) {
            if (isFileNotFound(error)) {
                return false;
            }

            throw error;
        }
    }

    async discard(id: string) {
        tusId.parse(id);

        if (!(await this.hasDirectory())) {
            return;
        }

        await rm(join(this.directory, id), {
            force: true,
        });

        await rm(join(this.directory, `${id}.json`), {
            force: true,
        });
    }

    async inspect(id: string) {
        tusId.parse(id);

        if (!(await this.hasDirectory())) {
            return null;
        }

        const filePath = join(this.directory, id);
        const metadataPath = join(this.directory, `${id}.json`);

        try {
            if (
                !(await lstat(metadataPath)).isFile() ||
                !(await lstat(filePath)).isFile()
            ) {
                return null;
            }

            // FileConfigstore masks read errors.
            // Only confirmed absence or corruption is terminal.
            const result = metadataSchema.safeParse(
                JSON.parse(await readFile(metadataPath, "utf8")),
            );

            if (!result.success || result.data.id !== id) {
                return null;
            }
        } catch (error) {
            if (error instanceof SyntaxError || isFileNotFound(error)) {
                return null;
            }

            throw error;
        }

        return this.getUpload(id);
    }

    async listIds() {
        if (!(await this.hasDirectory())) {
            return new Set<string>();
        }

        // Include half-created and half-deleted file pairs.
        const entryList = await readdir(this.directory);

        return new Set(
            entryList
                .map((name) => name.replace(/\.json$/, ""))
                .filter((id) => tusId.safeParse(id).success),
        );
    }
}
