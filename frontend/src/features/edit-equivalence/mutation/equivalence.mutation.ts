import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";
import { DefaultService } from "#app/shared/api";

export function buildStar(idList: string[], center?: string) {
    const orderedList = [...new Set(idList)].sort();
    const sourceId = center ?? orderedList[0];
    return orderedList
        .filter((id) => id !== sourceId)
        .map((targetId) => ({ sourceId, targetId }));
}

export function injectEquivalenceMutation() {
    const api = inject(DefaultService);
    return injectMutation(() => ({
        mutationFn: (input: {
            action: "add" | "remove";
            itemList: ReturnType<typeof buildStar>;
        }) => api.postApiV1OntologyEquivalence(input),
    }));
}
