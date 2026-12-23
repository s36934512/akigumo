import { DestroyRef, DOCUMENT, effect, inject, Service } from "@angular/core";
import {
    matchesScope,
    mouseContextList,
    parseShortcut,
    shortcutList,
    type InteractionAction,
    type MouseContext,
} from "./bindings";
import { InteractionStore } from "./interaction.store";

const priorityMap = {
    global: 0,
    collection: 1,
    selection: 2,
    panel: 2,
    preview: 3,
    modal: 4,
    dragging: 5,
} as const;

export interface InteractionContext {
    kind: keyof typeof priorityMap;
    active?: () => boolean;
    handlers: Partial<Record<InteractionAction, (event: Event) => boolean | void>>;
    canLeave?: () => boolean;
    dirty?: () => boolean;
}

function getMouseContext(path: Element[]): MouseContext {
    for (const element of path) {
        if (element.matches("video,audio")) return "media";
        if (element.matches("model-viewer")) return "model";
        const name = element.getAttribute("data-interaction");
        const context = mouseContextList.find((value) => value === name);
        if (context) return context;
    }
    return "other";
}

function consumeEvent(event: Event) {
    event.preventDefault();
    event.stopImmediatePropagation();
}

@Service()
export class InteractionService {
    private readonly store = inject(InteractionStore);
    private readonly contextSet = new Set<InteractionContext>();
    private readonly handledSet = new WeakSet<Event>();

    constructor() {
        const doc = inject(DOCUMENT);
        const controller = new AbortController();
        const options = { capture: true, signal: controller.signal };
        doc.addEventListener("keydown", (event) => this.dispatch(event), options);
        doc.addEventListener("contextmenu", (event) => this.dispatch(event), options);
        doc.addEventListener("click", (event) => this.dispatch(event), options);
        doc.defaultView?.addEventListener(
            "beforeunload",
            (event) => {
                if (this.getActiveList().some((context) => context.dirty?.()))
                    event.preventDefault();
            },
            options,
        );
        inject(DestroyRef).onDestroy(() => controller.abort());
    }

    register(context: InteractionContext) {
        this.contextSet.add(context);
        return () => this.contextSet.delete(context);
    }

    private getActiveList() {
        // Stable sort preserves newest-first order among peers.
        return [...this.contextSet]
            .reverse()
            .filter((context) => context.active?.() ?? true)
            .sort((left, right) => priorityMap[right.kind] - priorityMap[left.kind]);
    }

    canLeave(): boolean {
        return this.getActiveList().every(
            (context) => !context.dirty?.() || context.canLeave?.() === true,
        );
    }

    private dispatch(event: KeyboardEvent | MouseEvent) {
        if (event.defaultPrevented || this.handledSet.has(event)) return;
        const keyboard = event instanceof KeyboardEvent;
        const click = !keyboard && event.type === "click";
        if (
            click &&
            (event.button !== 0 ||
                event.altKey ||
                !(event.ctrlKey || event.metaKey || event.shiftKey))
        )
            return;
        if (keyboard && (event.isComposing || event.keyCode === 229 || event.key === "Process"))
            return;
        const path = event
            .composedPath()
            .filter((node): node is Element => node instanceof Element);
        if (
            path.some((node) =>
                node.matches(
                    "input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=combobox],[data-interaction-ignore]",
                ),
            )
        )
            return;
        const mouseContext = getMouseContext(path);
        const special =
            mouseContext === "media" || mouseContext === "model" || mouseContext === "graph";
        if (special && (keyboard || click)) return;
        const list = this.getActiveList();
        const top = list[0]?.kind;
        const config = this.store.config();
        let action: InteractionAction | undefined;
        if (keyboard) {
            const key = parseShortcut(event);
            if (!key) return;
            if (
                path.some((node) =>
                    node.matches("button,a,summary,[role=button],[role=tab],[role=slider]"),
                ) &&
                /^(Space|Enter|Arrow\w+)$/.test(key)
            )
                return;
            if (event.repeat) {
                // An unhandled repeat of the native history accelerator can leave the app.
                if (key === "Alt+ArrowLeft" || key === "Alt+ArrowRight") event.preventDefault();
                return;
            }
            const scope = top === "preview" ? "preview" : "collection";
            action = shortcutList.find(
                (candidate) => config.keyboard[candidate] === key && matchesScope(candidate, scope),
            );
        } else if (click) {
            if (
                path.some((node) => node.matches("button,a,summary,[role=button]")) ||
                !path.some((node) => node.hasAttribute("data-interaction-item"))
            )
                return;
            action = event.shiftKey ? "SELECT_RANGE" : "TOGGLE_SELECTION";
        } else {
            const context = !special && top === "dragging" ? "dragging" : mouseContext;
            const binding = config.mouse[context];
            if (binding === "NATIVE") return;
            if (binding === "NONE") return consumeEvent(event);
            action = binding;
        }
        if (!action) return;
        for (const context of list) {
            const handler = context.handlers[action];
            if (handler) {
                if (handler(event) !== false) {
                    this.handledSet.add(event);
                    consumeEvent(event);
                }
                return;
            }
            // A modal or active gesture owns the input even if it cannot close.
            if (
                context.kind === "modal" ||
                (context.kind === "dragging" && (keyboard || action !== "NAVIGATE_BACK"))
            ) {
                if (keyboard && event.altKey && ["ArrowLeft", "ArrowRight"].includes(event.key))
                    event.preventDefault();
                return;
            }
        }
    }
}

// Signal-backed layers enter the stack when opened, not when their host mounts.
export function injectInteraction(context: InteractionContext, opened?: () => boolean) {
    const service = inject(InteractionService);
    if (opened) {
        effect((cleanup) => {
            if (opened()) cleanup(service.register(context));
        });
    } else {
        inject(DestroyRef).onDestroy(service.register(context));
    }
}
