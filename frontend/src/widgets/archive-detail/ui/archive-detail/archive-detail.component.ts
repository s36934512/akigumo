import {
    Component,
    computed,
    inject,
    input,
    output,
    signal,
    linkedSignal,
} from "@angular/core";
import { Button } from "@openng/optimus-ui/button";
import { DialogModule } from "@openng/optimus-ui/dialog";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { ProgressSpinner } from "@openng/optimus-ui/progressspinner";
import { Tab, TabList, Tabs } from "@openng/optimus-ui/tabs";
import { Tooltip } from "@openng/optimus-ui/tooltip";
import { injectQuery } from "@tanstack/angular-query";
import { ActivityApi, type ActivitySource } from "#app/entities/activity";
import { ArchiveQuery } from "#app/entities/archive";
import { EditArchiveCoverComponent } from "#app/features/edit-archive-cover";
import { UploadDropDirective, UploadPlanComponent } from "#app/features/upload-file";
import { ArchiveReaderComponent } from "#app/features/view-archive-file";

import { InteractionDialogDirective } from "#app/shared/ui/interaction-dialog";
import { OverflowTextDirective } from "#app/shared/ui/overflow-text";
import { injectArchiveConceptDialogs } from "../../lib/archive-concept-dialogs";
import { ArchiveInfoComponent } from "../archive-info/archive-info.component";

type ArchiveDetailSection = "info" | "content" | "children";

@Component({
    selector: "widget-archive-detail",
    imports: [
        InteractionDialogDirective,
        OverflowTextDirective,
        Button,
        DialogModule,
        UploadDropDirective,
        UploadPlanComponent,
        ProgressSpinner,
        Tabs,
        TabList,
        Tab,
        Tooltip,
        ArchiveInfoComponent,
        ArchiveReaderComponent,
        EditArchiveCoverComponent,
    ],
    providers: [DialogService],
    templateUrl: "./archive-detail.component.html",
    styleUrl: "./archive-detail.component.scss",
})
export class ArchiveDetailComponent {
    private readonly archiveQuery = inject(ArchiveQuery);

    readonly archiveId = input.required<string>();
    readonly back = output<void>();

    protected readonly conceptDialogs = injectArchiveConceptDialogs(this.archiveId);
    readonly resume = input(false);
    readonly source = input<ActivitySource>();
    private readonly activityApi = inject(ActivityApi);
    protected readonly activeSection = linkedSignal<ArchiveDetailSection>(() => {
        this.archiveId();
        return this.resume() ? "content" : "info";
    });
    protected readonly progressQuery = injectQuery(() => {
        const archiveId = this.archiveId();
        return {
            queryKey: ["activity", "resume", archiveId],
            enabled: this.resume(),
            retry: false,
            gcTime: 0,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
            queryFn: async () =>
                (await this.activityApi.progress({ archiveId, limit: 1 })).itemList[0] ?? null,
        };
    });
    protected readonly detailQuery = injectQuery(() => this.archiveQuery.detail(this.archiveId()));
    protected readonly archiveDetail = this.detailQuery.data;
    readonly canAttachChildren = computed(() => {
        const type = this.archive()?.type;
        return type === "COLLECTION" || type === "SERIES";
    });
    protected readonly dragging = signal(false);
    protected readonly uploadLabel = computed(() => {
        switch (this.archive()?.type) {
            case "FILE_CONTAINER":
                return "上傳新版本";
            case "WORK":
                return "新增檔案";
            default:
                return "匯入作品";
        }
    });
    protected readonly archive = computed(() => this.archiveDetail()?.archive);
}
