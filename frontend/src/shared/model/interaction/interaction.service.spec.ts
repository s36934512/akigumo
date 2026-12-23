import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { parseShortcut } from "./bindings";
import { injectInteraction, InteractionService } from "./interaction.service";
import { InteractionStore } from "./interaction.store";

function press(key: string, init: KeyboardEventInit = {}, target: EventTarget = document) {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
}

function rightClick(target: EventTarget) {
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
    target.dispatchEvent(event);
    return event.defaultPrevented;
}

afterEach(() => localStorage.removeItem("akigumo.interaction"));

it("normalizes modifier order, Ctrl/Command, Space and question mark, reserving browser keys", () => {
    expect(parseShortcut(press("a", { ctrlKey: true }))).toBe("Mod+A");
    expect(parseShortcut(press("A", { metaKey: true }))).toBe("Mod+A");
    expect(parseShortcut(press("ArrowRight", { altKey: true }))).toBe("Alt+ArrowRight");
    expect(parseShortcut(press("?", { shiftKey: true }))).toBe("?");
    expect(parseShortcut(press("/", { shiftKey: true }))).toBe("?");
    expect(parseShortcut(press(" "))).toBe("Space");
    for (const key of ["t", "w", "r", "l", "c", "v"]) {
        expect(parseShortcut(press(key, { ctrlKey: true }))).toBeNull();
    }
});

it("cancels exactly one active layer by priority and opening order, without history fallback", () => {
    const service = TestBed.inject(InteractionService);
    const log: string[] = [];
    const navigate = vi.fn();
    service.register({ kind: "global", handlers: { NAVIGATE_BACK: navigate } });
    for (const kind of ["panel", "selection", "dragging", "preview", "modal"] as const) {
        const release = service.register({
            kind,
            handlers: {
                CANCEL_CURRENT_ACTION: () => {
                    log.push(kind);
                    release();
                },
            },
        });
    }
    const event = press("Escape");
    document.dispatchEvent(event);
    expect(log).toEqual(["dragging"]);
    for (let i = 0; i < 4; i++) press("Escape");
    expect(log).toEqual(["dragging", "modal", "preview", "selection", "panel"]);
    expect(press("Escape").defaultPrevented).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
    press("ArrowLeft", { altKey: true });
    press("ArrowLeft", { altKey: true, repeat: true });
    expect(navigate).toHaveBeenCalledTimes(1);
});

it("only consumes handled right clicks or explicit NONE, and respects changed bindings immediately", () => {
    const service = TestBed.inject(InteractionService);
    const store = TestBed.inject(InteractionStore);
    const back = vi.fn();
    const cancel = vi.fn();
    service.register({
        kind: "global",
        handlers: { NAVIGATE_BACK: back, CANCEL_CURRENT_ACTION: cancel },
    });
    const item = document.body.appendChild(document.createElement("div"));
    item.dataset["interaction"] = "item";
    try {
        expect(rightClick(item)).toBe(false);
        store.setMouse("item", "NONE");
        expect(rightClick(item)).toBe(true);
        store.setMouse("item", "NAVIGATE_BACK");
        item.dispatchEvent(new MouseEvent("pointerdown", { button: 2, bubbles: true }));
        expect(rightClick(item)).toBe(true);
        expect(back).toHaveBeenCalledTimes(1);
        expect(cancel).not.toHaveBeenCalled();
        item.dataset["interaction"] = "preview";
        expect(rightClick(item)).toBe(true);
        expect(cancel).toHaveBeenCalledTimes(1);
        store.setMouse("preview", "NATIVE");
        expect(rightClick(item)).toBe(false);
    } finally {
        item.remove();
    }
});

it("leaves editing, composing, player, graph and shadow DOM controls alone", () => {
    const handler = vi.fn();
    TestBed.inject(InteractionService).register({
        kind: "collection",
        handlers: { DELETE_SELECTION: handler, CANCEL_CURRENT_ACTION: handler },
    });
    TestBed.inject(InteractionStore).setMouse("other", "NONE");
    for (const tag of [
        "input",
        "textarea",
        "select",
        "div",
        "video",
        "audio",
        "model-viewer",
        "section",
    ]) {
        const host = document.body.appendChild(document.createElement(tag));
        if (tag === "div") host.setAttribute("contenteditable", "true");
        if (tag === "section") host.dataset["interaction"] = "graph";
        const target =
            tag === "model-viewer"
                ? host.attachShadow({ mode: "open" }).appendChild(document.createElement("canvas"))
                : host;
        try {
            expect(press("Delete", { composed: true }, target).defaultPrevented).toBe(false);
            expect(rightClick(host)).toBe(false);
        } finally {
            host.remove();
        }
    }
    press("Delete", { isComposing: true });
    press("Delete", { keyCode: 229 });
    press("Delete", { repeat: true });
    press("Delete", { shiftKey: true });
    expect(handler).not.toHaveBeenCalled();
    press("Delete");
    expect(handler).toHaveBeenCalledTimes(1);
});

it("permits disjoint bindings, rejects overlapping ones and resolves the active scope", () => {
    const store = TestBed.inject(InteractionStore);
    const service = TestBed.inject(InteractionService);
    expect(store.setShortcut("DELETE_SELECTION", "ArrowLeft")).toBeNull();
    expect(store.setShortcut("SHOW_SHORTCUTS", "ArrowLeft")).toContain("衝突");
    expect(store.setShortcut("TOGGLE_PREVIEW", "ArrowLeft")).toContain("衝突");
    const remove = vi.fn();
    const previous = vi.fn();
    service.register({ kind: "collection", handlers: { DELETE_SELECTION: remove } });
    const close = service.register({ kind: "preview", handlers: { PREVIOUS_FILE: previous } });
    press("ArrowLeft");
    close();
    press("ArrowLeft");
    expect(remove).toHaveBeenCalledTimes(1);
    expect(previous).toHaveBeenCalledTimes(1);
});

it("validates versioned settings, merges defaults and persists clearing and reset", () => {
    const key = "akigumo.interaction";
    for (const invalid of ["{", '{"version":2,"keyboard":{"DELETE_SELECTION":null}}']) {
        localStorage.setItem(key, invalid);
        expect(new InteractionStore().config().keyboard.DELETE_SELECTION).toBe("Delete");
    }
    localStorage.setItem(
        key,
        JSON.stringify({
            version: 1,
            keyboard: { DELETE_SELECTION: "Mod+W", SELECT_ALL: "Shift+A" },
            mouse: { media: "bad", other: "NONE" },
        }),
    );
    const store = new InteractionStore();
    expect(store.config().keyboard.DELETE_SELECTION).toBe("Delete");
    expect(store.config().keyboard.SELECT_ALL).toBe("Shift+A");
    expect(store.config().mouse.media).toBe("NATIVE");
    store.setShortcut("CANCEL_CURRENT_ACTION", null);
    store.setMouse("item", "NAVIGATE_BACK");
    expect(new InteractionStore().config()).toEqual(store.config());
    store.resetAll();
    const config = new InteractionStore().config();
    expect(config.keyboard.CANCEL_CURRENT_ACTION).toBe("Escape");
    expect(config.mouse.other).toBe("NATIVE");
    expect(config.mouse.item).toBe("CONTEXT_MENU");
});

@Component({ template: "" })
class TestLayer {
    readonly cancel = vi.fn();
    constructor() {
        injectInteraction({ kind: "modal", handlers: { CANCEL_CURRENT_ACTION: this.cancel } });
    }
}

it("removes component registrations on destruction and isolates non-dismissible dialogs", () => {
    const service = TestBed.inject(InteractionService);
    const remove = vi.fn();
    service.register({ kind: "collection", handlers: { DELETE_SELECTION: remove } });
    const fixture = TestBed.createComponent(TestLayer);
    press("Delete");
    press("Escape");
    expect(remove).not.toHaveBeenCalled();
    fixture.destroy();
    press("Escape");
    press("Delete");
    expect(fixture.componentInstance.cancel).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
});

it("keeps dirty layers protected on route changes and beforeunload until released", () => {
    const service = TestBed.inject(InteractionService);
    const canLeave = vi.fn(() => false);
    const release = service.register({ kind: "panel", handlers: {}, dirty: () => true, canLeave });
    expect(service.canLeave()).toBe(false);
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    expect(canLeave).toHaveBeenCalledOnce();
    release();
    expect(service.canLeave()).toBe(true);
});
