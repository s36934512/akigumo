import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";

export function listPendingAnalysis() {
    return prisma.uploadItem.findMany({
        where: { type: "FILE", status: "PREPARING", origin: "UPLOAD" },
        select: { id: true, sessionId: true },
    });
}
export function getPreparationSource(
    sessionId: string,
    itemId: string,
    status: "PREPARING" | "READY",
) {
    return prisma.uploadItem.findUniqueOrThrow({
        where: { id: itemId, sessionId, type: "FILE", status },
        select: { physicalPath: true, name: true, size: true, origin: true },
    });
}
export function getExtractionSource(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) {
    return tx.uploadItem.findFirst({
        where: { sessionId, id: itemId },
        select: { id: true, type: true, status: true, extensionCode: true },
    });
}
export function getCandidateItems(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    return tx.uploadItem.findMany({
        where: { sessionId, id: { in: itemIdList } },
        select: {
            id: true,
            type: true,
            status: true,
            checksum: true,
            size: true,
        },
        orderBy: { id: "asc" },
    });
}
type Analysis = Pick<
    PrismaTypes.UploadItemCreateManyInput,
    "extensionCode" | "mimeType" | "metadata" | "checksum"
>;
export function publishAnalysis(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
    analysis: Analysis,
) {
    return tx.uploadItem.update({
        where: { id: itemId, sessionId, status: "PREPARING" },
        data: { ...analysis, status: "READY" },
    });
}
type ExtractedItem = Pick<
    PrismaTypes.UploadItemCreateManyInput,
    "id" | "name" | "parentId" | "type" | "physicalPath" | "size"
> &
    Analysis;
export function publishExtraction(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    sourceItemId: string,
    tree: { itemList: ExtractedItem[] },
) {
    return tx.uploadItem.createMany({
        data: tree.itemList.map((item) => ({
            ...item,
            sessionId,
            sourceItemId,
            status: "READY",
            origin: "EXTRACTION",
        })),
    });
}
export function failAnalysis(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) {
    return tx.uploadItem.update({
        where: { id: itemId, sessionId, status: "PREPARING" },
        data: { status: "FAILED" },
    });
}
export function retryAnalysis(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) {
    return tx.uploadItem.update({
        where: { id: itemId, sessionId, status: "FAILED", NOT: { physicalPath: null } },
        data: { status: "PREPARING" },
    });
}
