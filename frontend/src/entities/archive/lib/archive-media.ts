import type { ArchiveFileFormat } from "../model/archive.schema";

type MediaType = "image" | "video/mp4" | "video/webm" | "model" | "unsupported";

const imageExtensionSet = new Set([
    "apng",
    "avif",
    "bmp",
    "gif",
    "heic",
    "heif",
    "ico",
    "jpeg",
    "jpg",
    "jxl",
    "png",
    "svg",
    "tif",
    "tiff",
    "webp",
]);

// Grid covers only need metadata. Do not probe browser codecs or WebGL here.
export function getArchiveMediaType(format?: ArchiveFileFormat): MediaType {
    // Older API responses only supplied a file ID and used native image decoding.
    if (!format) return "image";
    const mime = format.mimeType?.split(";")[0].trim().toLowerCase();
    if (mime && mime !== "application/octet-stream") {
        if (mime.startsWith("image/")) return "image";
        if (mime === "video/mp4" || mime === "video/webm") return mime;
        if (mime === "model/gltf-binary") return "model";
        return "unsupported";
    }

    const extension = format.extensionCode?.trim().toLowerCase().replace(/^\./, "");
    if (extension && imageExtensionSet.has(extension)) return "image";
    if (extension === "mp4" || extension === "m4v") return "video/mp4";
    if (extension === "webm") return "video/webm";
    if (extension === "glb") return "model";
    return "unsupported";
}

let webGLAvailable: boolean | undefined;

function supportsWebGL() {
    if (typeof WebGL2RenderingContext === "undefined") return false;
    if (webGLAvailable === undefined) {
        // The API can exist even when hardware acceleration is unavailable.
        const context = document.createElement("canvas").getContext("webgl2");
        webGLAvailable = !!context;
        context?.getExtension("WEBGL_lose_context")?.loseContext();
    }
    return webGLAvailable;
}

export function selectMediaViewer(format?: ArchiveFileFormat) {
    const mediaType = getArchiveMediaType(format);
    const mime = format?.mimeType?.split(";")[0].trim().toLowerCase();
    const extension = format?.extensionCode?.toLowerCase().replace(/^\./, "");
    const generic = !mime || mime === "application/octet-stream";
    if (mime === "application/pdf" || (generic && extension === "pdf")) return "pdf";
    if (
        mime?.startsWith("audio/") ||
        (generic && extension && ["mp3", "m4a", "ogg", "wav", "flac"].includes(extension))
    )
        return "audio";
    switch (mediaType) {
        case "video/mp4":
        case "video/webm": {
            const mime = format?.mimeType?.trim();
            const type = mime?.toLowerCase().startsWith(mediaType) ? mime : mediaType;
            return document.createElement("video").canPlayType?.(type) ? "video" : "unsupported";
        }
        case "model":
            return supportsWebGL() ? "model" : "unsupported";
        default:
            return mediaType;
    }
}

export function getArchiveDownloadUrl(fileId: string) {
    return `/api/v1/download/${encodeURIComponent(fileId)}`;
}

export function getArchiveRawUrl(fileId: string | null, errorFileId: string | null = null) {
    if (!fileId || fileId === errorFileId) return null;
    return `/api/v1/raw/${encodeURIComponent(fileId)}`;
}
