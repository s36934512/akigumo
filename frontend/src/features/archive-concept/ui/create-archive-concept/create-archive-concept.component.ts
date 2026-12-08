import { Component, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { InputTextModule } from "@openng/optimus-ui/inputtext";
import { z } from "zod";

export const NewConceptSchema = z.object({
    name: z.string().trim().min(1),
    description: z.string().trim().optional(),
    metadata: z.json().optional(),
});

export type NewConcept = z.infer<typeof NewConceptSchema>;

@Component({
    selector: "feature-create-archive-concept",
    standalone: true,
    imports: [FormsModule, InputTextModule],
    templateUrl: "./create-archive-concept.component.html",
})
export class CreateArchiveConceptComponent {
    readonly draftChange = output<NewConcept | null>();

    readonly name = signal("");
    readonly description = signal("");
    readonly metadataText = signal("");
    readonly metadataError = signal<string | null>(null);

    updateDraft(): void {
        const name = this.name().trim();
        const description = this.description().trim();
        const metadataText = this.metadataText().trim();

        if (!name) {
            this.metadataError.set(null);
            this.draftChange.emit(null);
            return;
        }

        let metadata: NewConcept["metadata"];

        if (metadataText) {
            try {
                const parsedMetadata: unknown = JSON.parse(metadataText);
                const result = z.json().safeParse(parsedMetadata);

                if (!result.success) {
                    this.metadataError.set("Metadata 必須是合法 JSON。");
                    this.draftChange.emit(null);
                    return;
                }

                metadata = result.data;
            } catch {
                this.metadataError.set("Metadata JSON 格式錯誤。");
                this.draftChange.emit(null);
                return;
            }
        }

        this.metadataError.set(null);

        const result = NewConceptSchema.safeParse({
            name,
            ...(description ? { description } : {}),
            ...(metadata !== undefined ? { metadata } : {}),
        });

        this.draftChange.emit(result.success ? result.data : null);
    }
}
