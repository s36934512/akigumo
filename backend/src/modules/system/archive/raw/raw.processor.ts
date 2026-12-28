import fs from "fs-extra";

import { getFileMetadata } from "../shared/file.service.js";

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
