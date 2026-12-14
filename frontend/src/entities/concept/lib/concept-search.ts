import type { Signal } from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { debounceTime, distinctUntilChanged, map } from "rxjs";

export function createConceptSearch(keyword: Signal<string>) {
    return toSignal(
        toObservable(keyword).pipe(
            map((value) => value.trim()),
            debounceTime(250),
            distinctUntilChanged(),
        ),
        { initialValue: "" },
    );
}
