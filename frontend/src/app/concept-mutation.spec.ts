import { provideHttpClient } from "@angular/common/http";
import {
    HttpTestingController,
    provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { injectAddArchiveConceptMutation } from "#app/features/add-archive-concept";
import { injectAddArchiveConceptPairMutation } from "#app/features/add-archive-concept-pair";
import { injectCreateConceptMutation } from "#app/features/create-concept";
import { injectDeleteConceptMutation } from "#app/features/delete-concept";
import { injectEditConceptMutation } from "#app/features/edit-concept";
import { injectRemoveArchiveConceptMutation } from "#app/features/remove-archive-concept";

const archiveId = "00000000-0000-4000-8000-000000000001";
const id = "00000000-0000-4000-8000-000000000002";
const workflowId = "00000000-0000-4000-8000-000000000003";
const draft = { name: "title", metadata: { items: [false, null, 0] } };

beforeEach(() => {
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            provideTanStackQuery(() => new QueryClient()),
        ],
    });
});
afterEach(() => TestBed.inject(HttpTestingController).verify());

function acceptRequest(path: string, body: unknown, method = "POST") {
    const request = TestBed.inject(HttpTestingController).expectOne({
        url: `/api/v1/${path}`,
        method,
    });
    expect(request.request.body).toEqual(body);
    request.flush({ workflowId }, { status: 202, statusText: "Accepted" });
}

it("submits registry metadata without marking the cache complete at acceptance", async () => {
    const client = TestBed.inject(QueryClient);
    client.setQueryData(["concept", "list"], []);
    const mutation = TestBed.runInInjectionContext(injectCreateConceptMutation);
    const result = mutation.mutateAsync([draft]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    acceptRequest("ontology/registry", [draft]);
    await expect(result).resolves.toEqual({ workflowId });
    expect(client.getQueryState(["concept", "list"])?.isInvalidated).toBe(
        false,
    );
});

it("sends editor, delete and archive association bodies to their own endpoints", async () => {
    const edit = TestBed.runInInjectionContext(
        injectEditConceptMutation,
    ).mutateAsync({ ...draft, id });
    const deletion = TestBed.runInInjectionContext(
        injectDeleteConceptMutation,
    ).mutateAsync({
        conceptIdList: [id],
    });
    const input = [{ archiveId, conceptIdList: [id], newConceptList: [draft] }];
    const add = TestBed.runInInjectionContext(
        injectAddArchiveConceptMutation,
    ).mutateAsync(input);
    const pairList = [
        {
            targetId: archiveId,
            pairList: [{ statement: { name: "key" }, value: [{ id }, draft] }],
        },
    ];
    const pair = TestBed.runInInjectionContext(
        injectAddArchiveConceptPairMutation,
    ).mutateAsync(pairList);
    const remove = TestBed.runInInjectionContext(
        injectRemoveArchiveConceptMutation,
    ).mutateAsync({
        archiveId,
        conceptIdList: [id],
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    acceptRequest("ontology/editor", { ...draft, id });
    acceptRequest("ontology", { conceptIdList: [id] }, "DELETE");
    acceptRequest("archive/concept", input);
    acceptRequest("archive/concept-pair", pairList);
    acceptRequest("archive/concept-remove", { archiveId, conceptIdList: [id] });
    for (const response of [edit, deletion, add, pair, remove])
        await expect(response).resolves.toEqual({ workflowId });
});
