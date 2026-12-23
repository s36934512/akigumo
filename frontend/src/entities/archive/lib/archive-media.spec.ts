import { vi } from "vitest";
import { getArchiveMediaType, selectMediaViewer } from "./archive-media";

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

it.each([
    ["image/png", "mp4", "image"],
    [null, "WEBP", "image"],
    ["application/octet-stream", ".glb", "model"],
    ["model/gltf-binary", null, "model"],
    ["model/gltf+json", "gltf", "unsupported"],
    ["application/pdf", "glb", "unsupported"],
    ["video/quicktime", "mov", "unsupported"],
    ["audio/mp4", "mp4", "unsupported"],
    [null, "mp4", "video/mp4"],
    [" VIDEO/WEBM ", null, "video/webm"],
    [null, null, "unsupported"],
] as const)(
    "detects %s / %s without creating a player",
    (mimeType, extensionCode, expected) => {
        const create = vi.spyOn(document, "createElement");
        expect(getArchiveMediaType({ mimeType, extensionCode })).toBe(expected);
        expect(create).not.toHaveBeenCalled();
    },
);

it("checks video support with codec parameters before selecting a player", () => {
    const canPlay = vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
        .mockReturnValueOnce("maybe")
        .mockReturnValueOnce("probably")
        .mockReturnValue("");
    const mimeType = 'video/mp4; codecs="avc1.42E01E"';
    expect(selectMediaViewer({ mimeType, extensionCode: null })).toBe("video");
    expect(canPlay).toHaveBeenCalledWith(mimeType);
    expect(selectMediaViewer({ mimeType: null, extensionCode: ".WEBM" })).toBe(
        "video",
    );
    expect(canPlay).toHaveBeenLastCalledWith("video/webm");
    expect(selectMediaViewer({ mimeType, extensionCode: "mp4" })).toBe(
        "unsupported",
    );
});

it("requires WebGL 2 for GLB and preserves image decoding for older responses", () => {
    vi.stubGlobal("WebGL2RenderingContext", undefined);
    expect(selectMediaViewer({ mimeType: null, extensionCode: "glb" })).toBe(
        "unsupported",
    );
    expect(selectMediaViewer()).toBe("image");
});

it("falls back when the browser exposes WebGL but refuses to create a context", () => {
    vi.stubGlobal("WebGL2RenderingContext", class {});
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    expect(
        selectMediaViewer({
            mimeType: "model/gltf-binary",
            extensionCode: "glb",
        }),
    ).toBe("unsupported");
});
