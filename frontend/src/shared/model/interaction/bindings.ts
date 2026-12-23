export const scopeLabelMap = {
    global: "全域",
    collection: "集合",
    preview: "預覽",
    both: "集合與預覽",
} as const;

export const shortcutMap = {
    CANCEL_CURRENT_ACTION: { label: "取消當前操作", scope: "global", key: "Escape" },
    PREVIOUS_FILE: { label: "上一個檔案", scope: "preview", key: "ArrowLeft" },
    NEXT_FILE: { label: "下一個檔案", scope: "preview", key: "ArrowRight" },
    NAVIGATE_BACK: { label: "返回上一頁", scope: "global", key: "Alt+ArrowLeft" },
    NAVIGATE_FORWARD: { label: "前往下一頁", scope: "global", key: "Alt+ArrowRight" },
    SELECT_ALL: { label: "選取已載入項目", scope: "collection", key: "Mod+A" },
    DELETE_SELECTION: { label: "移至垃圾桶（需確認）", scope: "collection", key: "Delete" },
    RENAME_ARCHIVE: { label: "重新命名（尚無儲存功能）", scope: "collection", key: "F2" },
    TOGGLE_PREVIEW: { label: "開關快速預覽", scope: "both", key: "Space" },
    OPEN_SEARCH: { label: "全域搜尋", scope: "global", key: "Mod+K" },
    SHOW_SHORTCUTS: { label: "顯示快捷鍵說明", scope: "global", key: "?" },
} as const;

export const mouseActionMap = {
    CONTEXT_MENU: "情境選單",
    CANCEL_CURRENT_ACTION: "取消當前操作",
    NAVIGATE_BACK: "返回上一頁",
    NATIVE: "保留原生行為",
    NONE: "停用右鍵選單",
} as const;

export const mouseContextMap = {
    item: { label: "Archive 項目", action: "CONTEXT_MENU" },
    collection: { label: "集合背景", action: "CONTEXT_MENU" },
    preview: { label: "Archive 預覽", action: "CANCEL_CURRENT_ACTION" },
    selection: { label: "選取模式", action: "CONTEXT_MENU" },
    dragging: { label: "拖曳中", action: "CANCEL_CURRENT_ACTION" },
    graph: { label: "Ontology Graph", action: "NATIVE" },
    model: { label: "3D 預覽", action: "NATIVE" },
    media: { label: "影音播放器", action: "NATIVE" },
    other: { label: "其他區域", action: "NATIVE" },
} as const;

export type ShortcutAction = keyof typeof shortcutMap;
export type MouseAction = keyof typeof mouseActionMap;
export type MouseContext = keyof typeof mouseContextMap;
export type InteractionAction =
    ShortcutAction | "CONTEXT_MENU" | "TOGGLE_SELECTION" | "SELECT_RANGE";
export type ShortcutMap = Record<ShortcutAction, string | null>;
export const shortcutList = Object.keys(shortcutMap) as ShortcutAction[];
export const mouseContextList = Object.keys(mouseContextMap) as MouseContext[];
export const mouseActionList = Object.keys(mouseActionMap) as MouseAction[];

// Mod is the platform-independent Ctrl / Command accelerator. Keep browser
// commands out of both the recorder and persisted configuration.
export function isShortcutValid(key: string): boolean {
    if (
        !/^(Mod\+)?(Alt\+)?(Shift\+)?([A-Z0-9]|Arrow(Left|Right|Up|Down)|Escape|Delete|Space|Enter|F[2389]|[?/])$/.test(
            key,
        )
    )
        return false;
    if (/Shift\+[?/]$/.test(key)) return false;
    if (key.startsWith("Alt+")) return !/^Alt\+(Shift\+)?(Space|Escape|Enter|D|F|E)$/.test(key);
    if (!key.startsWith("Mod+")) return true;

    // Single accelerator letters mostly belong to the OS, browser or text editing.
    if (key === "Mod+A" || key === "Mod+K") return true;
    return /^Mod\+(Alt\+(Shift\+)?[A-Z]|(Shift\+)?(F[289]|[?/]))$/.test(key);
}

export function parseShortcut(event: KeyboardEvent): string | null {
    if ((event.ctrlKey && event.metaKey) || event.getModifierState("AltGraph")) return null;
    const key =
        event.key === " "
            ? "Space"
            : event.key === "/" && event.shiftKey
              ? "?"
              : event.key.length === 1
                ? event.key.toUpperCase()
                : event.key;
    const chord =
        (event.ctrlKey || event.metaKey ? "Mod+" : "") +
        (event.altKey ? "Alt+" : "") +
        (event.shiftKey && key !== "?" ? "Shift+" : "") +
        key;
    return isShortcutValid(chord) ? chord : null;
}

export function matchesScope(action: ShortcutAction, scope: "collection" | "preview") {
    const required = shortcutMap[action].scope;
    return required === "global" || required === "both" || required === scope;
}

export function findConflict(map: ShortcutMap, action: ShortcutAction, key: string) {
    return shortcutList.find((other) => {
        if (action === other || map[other] !== key) return false;
        return (
            (matchesScope(action, "collection") && matchesScope(other, "collection")) ||
            (matchesScope(action, "preview") && matchesScope(other, "preview"))
        );
    });
}
