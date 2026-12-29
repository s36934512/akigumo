-- CreateEnum
CREATE TYPE "ActivitySource" AS ENUM ('EXPLORER', 'SEARCH', 'RANDOM_RECOMMENDATION', 'ONTOLOGY', 'CONTINUE_WATCHING', 'VIEWING_HISTORY');

-- CreateEnum
CREATE TYPE "ArchiveDeletionResolution" AS ENUM ('RESTORED', 'PERMANENTLY_DELETED');

-- CreateEnum
CREATE TYPE "ArchiveParentType" AS ENUM ('ROOT', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "SearchSyncEntityType" AS ENUM ('ARCHIVE', 'CONCEPT');

-- CreateEnum
CREATE TYPE "SearchSyncOperation" AS ENUM ('UPSERT', 'DELETE');

-- CreateTable
CREATE TABLE "viewing_progress" (
    "archive_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "file_id" UUID NOT NULL,
    "page_index" INTEGER,
    "position_ms" INTEGER,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "first_viewed_at" TIMESTAMP(3) NOT NULL,
    "last_viewed_at" TIMESTAMP(3) NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "viewing_progress_pkey" PRIMARY KEY ("archive_id")
);

-- CreateTable
CREATE TABLE "viewing_history" (
    "id" UUID NOT NULL,
    "archive_id" UUID NOT NULL,
    "source" "ActivitySource",
    "started_at" TIMESTAMP(3) NOT NULL,
    "last_active_at" TIMESTAMP(3) NOT NULL,
    "ended_at" TIMESTAMP(3),
    "sequence" INTEGER NOT NULL,
    "file_id" UUID NOT NULL,
    "page_index" INTEGER,
    "position_ms" INTEGER,
    "completed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "viewing_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archive_impression" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "archive_id" UUID NOT NULL,
    "source" "ActivitySource" NOT NULL,
    "context" VARCHAR(400) NOT NULL,
    "session_id" UUID NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "archive_impression_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArchiveDeletion" (
    "id" UUID NOT NULL,
    "parentType" "ArchiveParentType" NOT NULL,
    "parentId" UUID,
    "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "restoredAt" TIMESTAMP(3),
    "permanentlyDeletedAt" TIMESTAMP(3),

    CONSTRAINT "ArchiveDeletion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArchiveDeletionItem" (
    "deletionId" UUID NOT NULL,
    "archiveId" UUID NOT NULL,
    "resolvedAt" TIMESTAMP(3),
    "resolution" "ArchiveDeletionResolution",

    CONSTRAINT "ArchiveDeletionItem_pkey" PRIMARY KEY ("deletionId","archiveId")
);

-- CreateTable
CREATE TABLE "entity_state" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "name" TEXT NOT NULL,
    "description" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entity_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "original_name" TEXT,
    "system_name" TEXT,
    "physical_path" TEXT,
    "extension_code" TEXT,
    "mime_type" TEXT,
    "size" BIGINT,
    "checksum" TEXT,
    "metadata" JSONB,
    "is_original" BOOLEAN NOT NULL DEFAULT false,
    "created_by_workflow_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "last_scanned_at" TIMESTAMP(3),

    CONSTRAINT "file_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox" (
    "id" BIGSERIAL NOT NULL,
    "workflow_id" UUID,
    "source_outbox_id" BIGINT,
    "operation" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 10,
    "payload" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "scheduled_at" TIMESTAMP(3),
    "processing_started_at" TIMESTAMP(3),
    "processing_id" UUID,
    "workflow_result_processed_at" TIMESTAMP(3),

    CONSTRAINT "outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_state" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workflow_type" TEXT NOT NULL,
    "correlation_id" UUID,
    "status" TEXT NOT NULL,
    "data" JSONB,
    "snapshot" JSONB,
    "last_error" TEXT,
    "schema_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workflow_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_sync_outbox" (
    "id" BIGSERIAL NOT NULL,
    "entity_type" "SearchSyncEntityType" NOT NULL,
    "entity_id" UUID NOT NULL,
    "operation" "SearchSyncOperation" NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "scheduled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "processing_started_at" TIMESTAMP(3),
    "processing_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "search_sync_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "viewing_progress_last_viewed_at_archive_id_idx" ON "viewing_progress"("last_viewed_at", "archive_id");

-- CreateIndex
CREATE INDEX "viewing_history_last_active_at_id_idx" ON "viewing_history"("last_active_at", "id");

-- CreateIndex
CREATE INDEX "viewing_history_archive_id_last_active_at_id_idx" ON "viewing_history"("archive_id", "last_active_at", "id");

-- CreateIndex
CREATE INDEX "archive_impression_occurred_at_id_idx" ON "archive_impression"("occurred_at", "id");

-- CreateIndex
CREATE INDEX "archive_impression_archive_id_occurred_at_id_idx" ON "archive_impression"("archive_id", "occurred_at", "id");

-- CreateIndex
CREATE INDEX "archive_impression_source_occurred_at_id_idx" ON "archive_impression"("source", "occurred_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "archive_impression_session_id_source_context_archive_id_key" ON "archive_impression"("session_id", "source", "context", "archive_id");

-- CreateIndex
CREATE INDEX "ArchiveDeletionItem_archiveId_idx" ON "ArchiveDeletionItem"("archiveId");

-- CreateIndex
CREATE INDEX "file_extension_code_idx" ON "file"("extension_code");

-- CreateIndex
CREATE INDEX "file_mime_type_idx" ON "file"("mime_type");

-- CreateIndex
CREATE INDEX "file_checksum_idx" ON "file"("checksum");

-- CreateIndex
CREATE INDEX "file_created_by_workflow_id_idx" ON "file"("created_by_workflow_id");

-- CreateIndex
CREATE UNIQUE INDEX "outbox_source_outbox_id_key" ON "outbox"("source_outbox_id");

-- CreateIndex
CREATE INDEX "outbox_status_scheduled_at_created_at_idx" ON "outbox"("status", "scheduled_at", "created_at");

-- CreateIndex
CREATE INDEX "outbox_workflow_id_idx" ON "outbox"("workflow_id");

-- CreateIndex
CREATE INDEX "workflow_state_correlation_id_idx" ON "workflow_state"("correlation_id");

-- CreateIndex
CREATE INDEX "search_sync_outbox_status_scheduled_at_created_at_idx" ON "search_sync_outbox"("status", "scheduled_at", "created_at");

-- CreateIndex
CREATE INDEX "search_sync_outbox_entity_type_entity_id_created_at_idx" ON "search_sync_outbox"("entity_type", "entity_id", "created_at");

-- AddForeignKey
ALTER TABLE "ArchiveDeletionItem" ADD CONSTRAINT "ArchiveDeletionItem_deletionId_fkey" FOREIGN KEY ("deletionId") REFERENCES "ArchiveDeletion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
