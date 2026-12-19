import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api";
import { EditArchiveCoverComponent } from "./edit-archive-cover.component";

it("edits an ordered FileContainer group locally and submits an empty list for automatic covers", async () => {
    const archiveId = "10000000-0000-4000-8000-000000000000";
    const candidateList = ["A", "B", "C"].map((name, index) => ({
        name,
        containerId: archiveId.slice(0, -1) + (index + 1),
        fileId: archiveId.slice(0, -1) + (index + 4),
    }));
    const read = vi
        .fn()
        .mockResolvedValue({
            candidateList,
            custom: false,
            coverList: [candidateList[0]],
        });
    const save = vi.fn().mockResolvedValue({ workflowId: archiveId });
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => new QueryClient()),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveCover: read,
                    postApiV1ArchiveCoverUpdate: save,
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(EditArchiveCoverComponent);
    fixture.componentRef.setInput("archiveId", archiveId);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    function click(text: string) {
        const button = Array.from(host.querySelectorAll("button")).find(
            (item) => item.textContent?.trim() === text,
        );
        if (!button || button.disabled) throw new Error(text);
        button.click();
        fixture.detectChanges();
    }
    expect(read).not.toHaveBeenCalled();
    click("設定封面");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelectorAll("[aria-pressed]")).toHaveLength(3);
    });
    expect(read).toHaveBeenCalledWith({ archiveId, includeCandidates: true });
    click("A");
    click("B");
    fixture.debugElement
        .query(By.css("ol"))
        .triggerEventHandler("cdkDropListDropped", {
            previousIndex: 1,
            currentIndex: 0,
        });
    fixture.detectChanges();
    expect(save).not.toHaveBeenCalled();
    click("儲存封面");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelector('[role="status"]')).toBeTruthy();
    });
    expect(save).toHaveBeenCalledWith({
        archiveId,
        orderedContainerIdList: [
            candidateList[1].containerId,
            candidateList[0].containerId,
        ],
    });
    click("設定封面");
    click("恢復自動封面");
    click("儲存封面");
    await vi.waitFor(() =>
        expect(save).toHaveBeenLastCalledWith({
            archiveId,
            orderedContainerIdList: [],
        }),
    );
});
