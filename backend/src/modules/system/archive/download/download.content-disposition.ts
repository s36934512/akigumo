function sanitizeFilename(filename: string): string {
    const name = Array.from(filename)
        .filter((char) => {
            const code = char.charCodeAt(0);

            return code >= 0x20 && code !== 0x7f;
        })
        .join("")
        .replace(/[\uD800-\uDFFF]/gu, "\uFFFD")
        .replace(/[/\\]/g, "_")
        .trim();

    if (!name || name === "." || name === "..") {
        return "download";
    }

    return name;
}

export function createContentDisposition(
    filename: string,
    disposition: "attachment" | "inline" = "attachment",
): string {
    const safeFilename = sanitizeFilename(filename);

    const fallbackName = safeFilename
        .replace(/[^\x20-\x7E]/g, "_")
        .replace(/["\\%]/g, "_");

    const encodedName = encodeURIComponent(safeFilename).replace(
        /['()*]/g,
        (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
    );

    return `${disposition}; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`;
}
