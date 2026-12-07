import fs from "fs-extra";

import { driver } from "#app/infrastructure/database/neo4j.js";

import { getFileMetadata } from "./service.js";

export async function archiveRawProcessor(fileId: string) {
    const metadata = await getFileMetadata(fileId);
    const filePath = metadata?.physicalPath;

    if (!filePath || !(await fs.pathExists(filePath))) {
        return null;
    }

    return {
        filePath,
        mimeType: metadata.mimeType,
    };
}

export async function archiveDownloadProcessor(fileId: string) {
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

    const metadata = await getFileMetadata(sourceFileId);
    const filePath = metadata?.physicalPath;

    if (!filePath || !(await fs.pathExists(filePath))) {
        return null;
    }

    return {
        originalName: metadata.originalName,
        filePath,
        mimeType: metadata.mimeType,
    };
}
