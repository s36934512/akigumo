import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";

import { MediaViewerComponent } from "./media-viewer.component";

vi.mock("@google/model-viewer", () => {
    class ModelElement extends HTMLElement {
        static mapURLs = vi.fn();
        availableAnimations = ["Walk"];
        paused = true;
        pause = vi.fn();
        play = vi.fn();
        resetTurntableRotation = vi.fn();
        jumpCameraToGoal = vi.fn();
    }
    customElements.define("model-viewer", ModelElement);
    return { ModelViewerElement: ModelElement };
});

afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

function renderViewer() {
    const fixture = TestBed.createComponent(MediaViewerComponent);
    const host: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput("name", "preview");
    fixture.componentRef.setInput("compact", true);
    const showFile = async (url: string, mimeType: string) => {
        fixture.componentRef.setInput("url", url);
        fixture.componentRef.setInput("format", {
            mimeType,
            extensionCode: null,
        });
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };
    return { fixture, host, showFile };
}

it("falls back on decode errors and resets the error for the next file", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("maybe");
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    const { host, fixture, showFile } = renderViewer();
    await showFile("/clip", "video/mp4");
    const video = host.querySelector("video");
    const speed = host.querySelector("select");
    if (!video || !speed) throw new Error("Missing player or speed control");
    expect(video.controls).toBe(true);
    speed.value = "1.5";
    speed.dispatchEvent(new Event("change"));
    expect(video.playbackRate).toBe(1.5);
    video.dispatchEvent(new Event("error"));
    fixture.detectChanges();
    expect(host.textContent).toContain("請下載原始檔案");
    expect(video.hasAttribute("src")).toBe(false);
    await showFile("/photo", "image/png");
    expect(host.querySelector("img")?.getAttribute("src")).toBe("/photo");
});

function enableWebGL() {
    vi.stubGlobal(
        "WebGL2RenderingContext",
        class {
            getExtension() {
                return null;
            }
        },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
        new WebGL2RenderingContext(),
    );
}

it("releases GLB resources on model replacement and aborts a pending download on close", async () => {
    enableWebGL();
    const header = new Uint32Array([0x46546c67, 2, 12]);
    const response = { ok: true, blob: async () => new Blob([header]) };
    const fetchFile = vi
        .fn()
        .mockResolvedValueOnce(response)
        .mockImplementationOnce(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchFile);
    const revoke = vi.fn();
    vi.stubGlobal(
        "URL",
        Object.assign(class extends URL {}, {
            createObjectURL: () => "blob:test",
            revokeObjectURL: revoke,
        }),
    );
    const { fixture, showFile, host } = renderViewer();
    await showFile("/first", "model/gltf-binary");
    const model = host.querySelector("model-viewer");
    if (!model) throw new Error("Missing GLB viewer");
    await vi.waitFor(() => expect(model.src).toBe("blob:test"));
    model.dispatchEvent(new Event("load"));
    fixture.detectChanges();
    const buttonList = host.querySelectorAll("button");
    buttonList[2].click();
    expect(model.play).toHaveBeenCalledOnce();
    buttonList[1].click();
    fixture.detectChanges();
    expect(model.autoRotate).toBe(true);
    buttonList[0].click();
    expect(model.jumpCameraToGoal).toHaveBeenCalledOnce();

    await showFile("/second", "model/gltf-binary");
    expect(host.querySelector("model-viewer")).not.toBe(model);
    expect(model.pause).toHaveBeenCalledOnce();
    expect(model.src).toBeNull();
    expect(model.autoRotate).toBe(false);
    expect(revoke).toHaveBeenCalledWith("blob:test");
    const signal = fetchFile.mock.calls[1][1].signal;
    expect(signal.aborted).toBe(false);
    fixture.destroy();
    expect(signal.aborted).toBe(true);
});

it("rejects invalid GLB content without handing it to the renderer", async () => {
    enableWebGL();
    vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
            ok: true,
            blob: async () => new Blob(["invalid"]),
        }),
    );
    const { fixture, host, showFile } = renderViewer();
    await showFile("/bad", "model/gltf-binary");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("請下載原始檔案");
        expect(host.querySelector("model-viewer")).toBeNull();
    });
});

it.each(["audio/mpeg", "video/mp4"])(
    "restores %s in milliseconds without treating metadata as playback",
    async (mime) => {
        vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("probably");
        vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
        vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
        const { ActivityApi } = await import("#app/entities/activity");
        const save = vi.fn(async () => ({ count: 1 }));
        TestBed.configureTestingModule({
            providers: [{ provide: ActivityApi, useValue: { save } }],
        });
        const { fixture, host, showFile } = renderViewer();
        fixture.componentRef.setInput("target", { fileId: "file", archiveId: "archive" });
        fixture.componentRef.setInput("saved", {
            fileId: "file",
            positionMs: 12345,
            pageIndex: null,
            completed: false,
        });
        await showFile("/file", mime);
        const media = host.querySelector<HTMLMediaElement>("audio,video");
        if (!media) throw new Error("Missing player");
        Object.defineProperty(media, "duration", { value: 60 });
        media.dispatchEvent(new Event("loadedmetadata"));
        expect(media.currentTime).toEqual(12.345);
        expect(save).not.toHaveBeenCalled();
        Object.defineProperty(media, "paused", { value: false });
        media.dispatchEvent(new Event("play"));
        media.currentTime = 18.5;
        media.dispatchEvent(new Event("pause"));
        expect(save).toHaveBeenLastCalledWith(
            expect.objectContaining({ positionMs: 18500, pageIndex: null }),
        );
        media.dispatchEvent(new Event("ended"));
        expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ completed: true }));
        fixture.destroy();
        expect(save).toHaveBeenLastCalledWith(
            expect.objectContaining({ ended: true, completed: true }),
        );
    },
);
