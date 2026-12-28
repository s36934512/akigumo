import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { PdfViewerComponent } from "./pdf-viewer.component";

const getPage = vi.hoisted(() =>
    vi.fn(async (page: number) => ({
        pageNumber: page,
        getViewport: () => ({ width: 600, height: 800 }),
        render: () => ({ promise: Promise.resolve(), cancel: vi.fn() }),
        cleanup: vi.fn(),
    })),
);
vi.mock("pdfjs-dist/legacy/build/pdf.mjs", () => ({
    GlobalWorkerOptions: {},
    getDocument: () => ({ promise: Promise.resolve({ numPages: 5, getPage }), destroy: vi.fn() }),
}));

it("restores a zero-based PDF position, then reports the rendered final page", async () => {
    const fixture = TestBed.createComponent(PdfViewerComponent);
    const change = vi.fn();
    fixture.componentRef.setInput("name", "Book");
    fixture.componentRef.setInput("url", "/api/v1/raw/pdf");
    fixture.componentRef.setInput("initialIndex", 3);
    fixture.componentInstance.changed.subscribe(change);
    fixture.detectChanges();
    await vi.waitFor(() => expect(change).toHaveBeenCalledWith({ pageIndex: 3, completed: false }));
    expect(getPage).toHaveBeenCalledWith(4);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    host.querySelectorAll("button")[1].click();
    await vi.waitFor(() =>
        expect(change).toHaveBeenLastCalledWith({ pageIndex: 4, completed: true }),
    );
    expect(getPage).toHaveBeenLastCalledWith(5);
    fixture.destroy();
});
