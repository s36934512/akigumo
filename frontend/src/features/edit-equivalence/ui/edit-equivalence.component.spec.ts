import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api";
import { buildStar } from "../mutation/equivalence.mutation";
import { EditEquivalenceComponent } from "./edit-equivalence.component";

it("creates a stable star without a clique", () => {
    expect(buildStar(["c", "b", "a", "b"])).toEqual([
        { sourceId: "a", targetId: "b" },
        { sourceId: "a", targetId: "c" },
    ]);
});

it("previews a merge and only offers direct removal", async () => {
    const client = new QueryClient();
    const submit = vi.fn().mockResolvedValue({});
    const preview = vi.spyOn(window, "confirm").mockReturnValue(true);
    const api = {
        postApiV1OntologyEquivalence: submit,
        getApiV1OntologyEquivalence: async ({
            conceptId,
        }: {
            conceptId: string;
        }) => ({
            conceptId,
            groupId: "group",
            memberList: [
                { id: "b", direct: true, name: "Beta" },
                { id: "c", direct: false, name: "Gamma" },
            ],
        }),
    };
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => client),
            { provide: DefaultService, useValue: api },
        ],
    });
    const fixture = TestBed.createComponent(EditEquivalenceComponent);
    const host: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput(
        "selection",
        new Map([
            ["z", "Z"],
            ["a", "A"],
        ]),
    );
    fixture.detectChanges();
    host.querySelector("button")?.click();
    await vi.waitFor(() =>
        expect(submit).toHaveBeenCalledWith({
            action: "add",
            itemList: [{ sourceId: "a", targetId: "z" }],
        }),
    );
    expect(preview).toHaveBeenCalledWith(expect.stringContaining("Beta"));
    fixture.componentRef.setInput("conceptId", "a");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("Gamma");
    });
    const buttonList = host.querySelectorAll<HTMLButtonElement>(
        'button[aria-label^="解除"]',
    );
    expect(buttonList.length).toBe(1);
    buttonList[0].click();
    await vi.waitFor(() =>
        expect(submit).toHaveBeenCalledWith({
            action: "remove",
            itemList: [{ sourceId: "a", targetId: "b" }],
        }),
    );
    preview.mockRestore();
    fixture.destroy();
    client.clear();
});
