import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { ViewArchiveFileComponent } from "./view-archive-file.component";

const destroy = vi.hoisted(() => vi.fn());
vi.mock("@fancyapps/ui/dist/panzoom", () => ({
    Panzoom: () => ({
        init: () => ({
            on: vi.fn(),
            off: vi.fn(),
            destroy,
            getContainer: () => null,
            getContent: () => null,
        }),
    }),
}));

it("resets zoom, preview errors and download when the file changes", async () => {
    const fixture = TestBed.createComponent(ViewArchiveFileComponent);
    const host: HTMLElement = fixture.nativeElement;
    async function setFile(id: string | null) {
        fixture.componentRef.setInput("fileId", id);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }
    fixture.componentRef.setInput("name", "photo");
    await setFile("a/b");
    expect(host.querySelector("a")?.getAttribute("href")).toBe(
        "/api/v1/download/a%2Fb",
    );
    const image = host.querySelector("img");
    expect(image?.getAttribute("src")).toBe("/api/v1/raw/a%2Fb");
    image?.dispatchEvent(new Event("load"));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(host.querySelector("feature-archive-minimap")).toBeTruthy();

    await setFile("next");
    expect(destroy).toHaveBeenCalledOnce();
    expect(host.querySelector("feature-archive-minimap")).toBeNull();
    host.querySelector("img")?.dispatchEvent(new Event("error"));
    fixture.detectChanges();
    expect(host.textContent).toContain("此檔案無法作為圖片預覽");
    await setFile("another");
    expect(host.querySelector("img")?.getAttribute("src")).toBe(
        "/api/v1/raw/another",
    );
    await setFile(null);
    expect(host.querySelector("a")).toBeNull();
    expect(host.textContent).toContain("此 Archive 尚無檔案");
});
