import fs from "fs-extra";
import { driver } from "#app/infrastructure/database/neo4j.js";
import * as service from "./service.js";

export async function archiveServeProcessor(fileId: string) {
    try {
        const metadata = await service.getFileMetadata(fileId);
        const filePath = metadata.physicalPath;

        if (!filePath || !fs.pathExistsSync(filePath)) {
            return null;
        }

        return { filePath, mimeType: metadata.mimeType };
    } catch {
        return null;
    }
}

export async function archiveDownloadProcessor(fileId: string) {
    try {
        const cypherQuery = `
            MATCH (f:File)-[:DERIVED]->(:File { id: $fileId })
            RETURN f.id AS fileId
        `;

        const { records } = await driver.executeQuery(
            cypherQuery,
            { fileId },
            { database: "neo4j" },
        );

        const sourceFileId = records[0]?.get("fileId") ?? fileId;

        const metadata = await service.getFileMetadata(sourceFileId);
        const filePath = metadata.physicalPath;

        if (!filePath || !fs.pathExistsSync(filePath)) {
            return null;
        }

        return {
            originalName: metadata.originalName,
            filePath,
            mimeType: metadata.mimeType,
        };
    } catch {
        return null;
    }
}
