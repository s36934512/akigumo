import { TestBed } from "@angular/core/testing";
import { MessageService } from "@openng/optimus-ui/api";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import { DeleteArchiveDialogComponent } from "./delete-archive-dialog.component";

function renderDialog(idList: string[]) {
    const close = vi.fn();
    const add = vi.fn();
    const remove = vi.fn();
    const client = new QueryClient();
    client.setQueryData(archiveQueryKey, "current");
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => client),
            {
                provide: DefaultService,
                useValue: { deleteApiV1Archive: remove },
            },
            { provide: MessageService, useValue: { add } },
            { provide: DynamicDialogRef, useValue: { close } },
        ],
    });
    const fixture = TestBed.createComponent(DeleteArchiveDialogComponent);
    fixture.componentRef.setInput("parent", { type: "ROOT" });
    fixture.componentRef.setInput("archiveIdList", idList);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const [cancel, confirm] = host.querySelectorAll("button");
    return { fixture, client, close, add, remove, cancel, confirm };
}

it("prevents empty deletion and lets the user cancel without submitting", () => {
    const { close, remove, confirm, cancel } = renderDialog([]);
    expect(confirm.disabled).toBe(true);
    confirm.click();
    cancel.click();
    expect(remove).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledExactlyOnceWith();
});

it("locks a pending batch, keeps the dialog on failure and invalidates only after retry succeeds", async () => {
    const { fixture, client, remove, add, close, cancel, confirm } =
        renderDialog(["a", "b"]);
    let fail!: (error: Error) => void;
    remove
        .mockReturnValueOnce(
            new Promise((_, reject) => {
                fail = reject;
            }),
        )
        .mockResolvedValueOnce({});
    confirm.click();
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(cancel.disabled && confirm.disabled).toBe(true);
        expect(remove).toHaveBeenCalledOnce();
    });
    confirm.click();
    expect(remove).toHaveBeenCalledExactlyOnceWith({
        parent: { type: "ROOT" },
        archiveIdList: ["a", "b"],
    });

    fail(new Error("offline"));
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(add).toHaveBeenCalledWith(
            expect.objectContaining({ severity: "error" }),
        );
        expect(confirm.disabled).toBe(false);
    });
    expect(close).not.toHaveBeenCalled();
    expect(client.getQueryState(archiveQueryKey)?.isInvalidated).toBe(false);

    confirm.click();
    await vi.waitFor(() =>
        expect(close).toHaveBeenCalledExactlyOnceWith({ deleted: true }),
    );
    expect(remove).toHaveBeenCalledTimes(2);
    expect(client.getQueryState(archiveQueryKey)?.isInvalidated).toBe(true);
    expect(add).toHaveBeenLastCalledWith(
        expect.objectContaining({
            severity: "success",
            detail: expect.stringContaining("2 筆"),
        }),
    );
});
