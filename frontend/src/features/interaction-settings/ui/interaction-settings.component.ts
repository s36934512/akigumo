import { Component, inject, output, signal } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DialogModule } from "@openng/optimus-ui/dialog";
import {
    InteractionStore,
    mouseActionList,
    mouseActionMap,
    mouseContextList,
    mouseContextMap,
    parseShortcut,
    scopeLabelMap,
    shortcutList,
    shortcutMap,
    type ShortcutAction,
} from "#app/shared/model/interaction";
import { InteractionDialogDirective } from "#app/shared/ui/interaction-dialog";

@Component({
    selector: "feature-interaction-settings",
    imports: [ButtonModule, DialogModule, InteractionDialogDirective],
    templateUrl: "./interaction-settings.component.html",
})
export class InteractionSettingsComponent {
    readonly closed = output<void>();
    protected readonly store = inject(InteractionStore);
    protected readonly scopeLabelMap = scopeLabelMap;
    protected readonly shortcutList = shortcutList;
    protected readonly shortcutMap = shortcutMap;
    protected readonly mouseActionList = mouseActionList;
    protected readonly mouseActionMap = mouseActionMap;
    protected readonly mouseContextList = mouseContextList;
    protected readonly mouseContextMap = mouseContextMap;
    protected readonly recording = signal<ShortcutAction | null>(null);
    protected readonly error = signal<string | null>(null);

    protected recordShortcut(event: KeyboardEvent, action: ShortcutAction) {
        if (this.recording() !== action || event.key === "Tab") return;
        event.stopPropagation();
        if (
            event.isComposing ||
            event.keyCode === 229 ||
            event.repeat ||
            ["Control", "Shift", "Meta", "Alt"].includes(event.key)
        )
            return;
        const key = parseShortcut(event);
        if (!key) {
            this.error.set("此按鍵組合保留給系統或尚未支援，請改用其他按鍵。");
            return;
        }
        event.preventDefault();
        this.updateShortcut(action, key);
    }

    protected updateShortcut(action: ShortcutAction, key: string | null) {
        this.error.set(this.store.setShortcut(action, key));
        if (!this.error()) this.recording.set(null);
    }
}
