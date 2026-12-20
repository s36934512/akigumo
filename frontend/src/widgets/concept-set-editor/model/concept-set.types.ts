import type { PostApiV1ArchiveId200ItemOutput } from "#app/shared/api/generated-zod/model";
import type { PatchApiV1ArchiveConceptBatchBodyChangeListItem } from "#app/shared/api/model";

export type ArchiveDetail = PostApiV1ArchiveId200ItemOutput;
export type ConceptOption = { id: string; name: string };
export type AssociationChange = PatchApiV1ArchiveConceptBatchBodyChangeListItem;
export type AssociationMap = ReadonlyMap<string, ReadonlySet<string>>;
export type EditorView = "matrix" | "venn";
export type AssociationMode = "add" | "replace";
export type SubmissionState = "idle" | "sending" | "pending" | "unknown" | "failed" | "success";
