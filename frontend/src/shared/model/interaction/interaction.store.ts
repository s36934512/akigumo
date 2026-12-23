import { Service, signal } from "@angular/core";
import {
    findConflict,
    isShortcutValid,
    mouseContextList,
    mouseActionList,
    mouseContextMap,
    shortcutList,
    shortcutMap,
    type MouseAction,
    type MouseContext,
    type ShortcutAction,
    type ShortcutMap,
} from "./bindings";

const storageKey = "akigumo.interaction";
interface BindingConfig {
    version: 1;
    keyboard: ShortcutMap;
    mouse: Record<MouseContext, MouseAction>;
}

function getDefaults(): BindingConfig {
    const keyboard = {} as ShortcutMap;
    const mouse = {} as BindingConfig["mouse"];
    for (const action of shortcutList) keyboard[action] = shortcutMap[action].key;
    for (const context of mouseContextList) mouse[context] = mouseContextMap[context].action;
    return { version: 1, keyboard, mouse };
}

function loadConfig(): BindingConfig {
    const config = getDefaults();
    try {
        const saved: Partial<BindingConfig> | null = JSON.parse(
            localStorage.getItem(storageKey) ?? "null",
        );
        if (saved?.version !== config.version) return config;
        for (const context of mouseContextList) {
            const action = saved.mouse?.[context];
            if (action && mouseActionList.includes(action)) config.mouse[context] = action;
        }
        for (const action of shortcutList) {
            const key = saved.keyboard?.[action];
            if (key === null || (typeof key === "string" && isShortcutValid(key)))
                config.keyboard[action] = key;
        }
        // Check the merged map so swaps survive a reload.
        for (const action of shortcutList) {
            const key = config.keyboard[action];
            if (key && findConflict(config.keyboard, action, key)) {
                config.keyboard = getDefaults().keyboard;
                break;
            }
        }
    } catch {
        // Storage may be unavailable or contain malformed JSON.
    }
    return config;
}

@Service()
export class InteractionStore {
    private readonly state = signal(loadConfig());
    readonly config = this.state.asReadonly();
    readonly storageError = signal(false);

    setShortcut(action: ShortcutAction, key: string | null): string | null {
        const config = this.config();
        if (key !== null) {
            if (!isShortcutValid(key)) return "此按鍵組合保留給系統或尚未支援。";
            const conflict = findConflict(config.keyboard, action, key);
            if (conflict) return "與「" + shortcutMap[conflict].label + "」衝突，請先清除該綁定。";
        }
        this.saveConfig({ ...config, keyboard: { ...config.keyboard, [action]: key } });
        return null;
    }

    setMouse(context: MouseContext, action: string) {
        const config = this.config();
        const binding = mouseActionList.find((item) => item === action);
        if (binding) this.saveConfig({ ...config, mouse: { ...config.mouse, [context]: binding } });
    }

    resetAll() {
        this.saveConfig(getDefaults());
    }

    private saveConfig(config: BindingConfig) {
        this.state.set(config);
        try {
            localStorage.setItem(storageKey, JSON.stringify(config));
            this.storageError.set(false);
        } catch {
            this.storageError.set(true);
        }
    }
}
