export function getArchiveImageUrl(
    fileId: string | null,
    errorFileId: string | null,
): string | null {
    if (!fileId || errorFileId === fileId) {
        return null;
    }

    return `/api/v1/raw/${encodeURIComponent(fileId)}`;
}
