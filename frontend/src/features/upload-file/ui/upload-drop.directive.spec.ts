import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import Uppy from "@uppy/core";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveIntentBody } from "#app/shared/api/model";
import { UploadFileService } from "../model/upload-file.service";
import { UploadDropDirective } from "./upload-drop.directive";

@Component({
    imports: [UploadDropDirective],
    template:
        '<div featuresUploadDrop [featuresUploadDropDisabled]="disabled()"></div>',
})
class UploadHost {
    readonly disabled = signal(false);
}

function renderDropTarget() {
    const createIntent = vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() });
    const addFile = vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued");
    TestBed.configureTestingModule({
        providers: [
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveIntent: createIntent },
            },
        ],
    });
    const fixture = TestBed.createComponent(UploadHost);
    fixture.detectChanges();
    const target = fixture.debugElement.query(
        By.directive(UploadDropDirective),
    );
    const file = new File(["image"], "cover.png", { type: "image/png" });
    const drop = () => {
        const entry = {
            isFile: true,
            fullPath: "/book/cover.png",
            file: (resolve: FileCallback) => resolve(file),
        };
        const dataTransfer = {
            types: ["Files"],
            items: [{ webkitGetAsEntry: () => entry }],
        };
        target.nativeElement.dispatchEvent(
            Object.assign(new Event("drop"), { dataTransfer }),
        );
    };
    return {
        fixture,
        drop,
        createIntent,
        addFile,
        file,
        service: target.injector.get(UploadFileService),
    };
}

afterEach(() => vi.restoreAllMocks());

it("ignores disabled drops and queues the file with its accepted intent id", async () => {
    const { fixture, drop, createIntent, addFile, file } = renderDropTarget();
    const directive = fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective);
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    expect(directive.disabled()).toBe(true);
    drop();
    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    expect(directive.disabled()).toBe(false);
    drop();
    await vi.waitFor(() => expect(addFile).toHaveBeenCalledTimes(1));
    expect(createIntent).toHaveBeenCalledTimes(1);
    const { parent, fileList } = createIntent.mock.calls[0][0];
    expect(parent).toEqual({ type: "ROOT" });
    expect(fileList[0].metadata).toEqual({ path: "book/cover.png" });
    expect(addFile).toHaveBeenCalledWith(
        expect.objectContaining({
            data: file,
            meta: { planId: expect.any(String), fileId: fileList[0].id },
        }),
    );
});

it("preserves folder paths and skips queued uploads when the drop target is destroyed", async () => {
    const { fixture, createIntent, addFile, service, file } =
        renderDropTarget();
    Object.defineProperty(file, "webkitRelativePath", {
        value: "folder/cover.png",
    });
    const fileList = Object.assign([file], {
        item: (index: number) => (index === 0 ? file : null),
    });
    const pending = service.addFilesFromFolderInput(fileList);
    expect(createIntent.mock.calls[0][0].fileList[0].metadata).toEqual({
        path: "folder/cover.png",
    });
    fixture.destroy();
    await pending;
    expect(addFile).not.toHaveBeenCalled();
});

it("keeps dragging active across nested targets and rejects disabled and non-file drags", () => {
    const { fixture, createIntent } = renderDropTarget();
    const target = fixture.debugElement.query(
        By.directive(UploadDropDirective),
    );
    const dragging = vi.fn();
    target.injector.get(UploadDropDirective).draggingChange.subscribe(dragging);
    const drag = (type: string, format = "Files") => {
        const event = Object.assign(new Event(type, { cancelable: true }), {
            dataTransfer: { types: [format], dropEffect: "" },
        });
        target.nativeElement.dispatchEvent(event);
        return event;
    };

    expect(drag("dragenter", "text/plain").defaultPrevented).toBe(false);
    expect(drag("dragenter").defaultPrevented).toBe(true);
    drag("dragenter");
    expect(drag("dragover").dataTransfer.dropEffect).toBe("copy");
    drag("dragleave");
    expect(dragging.mock.calls).toEqual([[true]]);
    drag("dragleave");
    drag("dragenter");
    drag("drop");
    expect(dragging.mock.calls).toEqual([[true], [false], [true], [false]]);

    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    drag("dragenter");
    expect(drag("dragover").dataTransfer.dropEffect).toBe("none");
    expect(dragging).toHaveBeenCalledTimes(4);
    expect(createIntent).not.toHaveBeenCalled();
});

@Component({
    imports: [UploadDropDirective],
    template: `<main featuresUploadDrop [featuresUploadTarget]="work">
        <section featuresUploadDrop [featuresUploadDelegate]="true"></section>
    </main>`,
})
class NestedUploadHost {
    readonly work = { id: crypto.randomUUID(), type: "WORK" } as const;
}

it("delegates child drops to the detail once and keeps the archive choice scoped to the work", async () => {
    const createIntent = vi
        .fn()
        .mockResolvedValue({ planId: crypto.randomUUID() });
    vi.spyOn(Uppy.prototype, "addFile").mockReturnValue("queued");
    TestBed.configureTestingModule({
        providers: [
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveIntent: createIntent },
            },
        ],
    });
    const fixture = TestBed.createComponent(NestedUploadHost);
    fixture.detectChanges();
    const detail = fixture.debugElement
        .query(By.css("main"))
        .injector.get(UploadDropDirective);
    const entry = {
        isFile: true,
        fullPath: "/test.zip",
        file: (resolve: FileCallback) => resolve(new File(["zip"], "test.zip")),
    };
    fixture.nativeElement.querySelector("section").dispatchEvent(
        Object.assign(new Event("drop", { bubbles: true }), {
            dataTransfer: {
                types: ["Files"],
                items: [{ webkitGetAsEntry: () => entry }],
            },
        }),
    );
    await vi.waitFor(() =>
        expect(detail.service.pending()?.canExtract).toBe(true),
    );
    expect(createIntent).not.toHaveBeenCalled();
    detail.confirmCompression("KEEP");
    expect(createIntent).toHaveBeenCalledOnce();
    expect(createIntent.mock.calls[0][0]).toMatchObject({
        parent: {
            type: "ARCHIVE",
            archiveId: fixture.componentInstance.work.id,
        },
        operation: "APPEND_FILES",
        compression: "KEEP",
    });
});

it("rejects a cancelled file drop and accepts the next gesture", async () => {
    const { fixture, drop, createIntent } = renderDropTarget();
    const target = fixture.debugElement.query(By.directive(UploadDropDirective));
    const enter = () => target.nativeElement.dispatchEvent(
        Object.assign(new Event("dragenter"), { dataTransfer: { types: ["Files"] } }),
    );
    enter();
    const event = new MouseEvent("contextmenu", { button: 2, bubbles: true, cancelable: true });
    target.nativeElement.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    drop();
    enter();
    drop();
    await vi.waitFor(() => expect(createIntent).toHaveBeenCalledOnce());
});
