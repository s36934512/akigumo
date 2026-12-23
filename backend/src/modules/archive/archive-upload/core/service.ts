import { prisma } from "#app/infrastructure/database/prisma.js";

export async function updateFileAndIntegrationRequest({
    fileId,
    originalFilePath,
}: {
    fileId: string;
    originalFilePath: string;
}) {
    await prisma.file.updateMany({
        where: {
            id: fileId,
            physicalPath: null,
        },
        data: {
            physicalPath: originalFilePath,
        },
    });
}
