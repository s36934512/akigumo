export function createContentDisposition(
    filename: string,
    disposition: "attachment" | "inline" = "attachment",
): string {
    const safeFilename = filename.replace(/[\r\n]/g, "");

    const fallbackName = safeFilename
        .replace(/[^\x20-\x7E]/g, "_")
        .replace(/["\\]/g, "_");

    const encodedName = encodeURIComponent(safeFilename).replace(
        /['()*]/g,
        (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
    );

    return `${disposition}; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`;
}
