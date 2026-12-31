-- CreateEnum
CREATE TYPE "ActivitySource" AS ENUM ('EXPLORER', 'SEARCH', 'RANDOM_RECOMMENDATION', 'ONTOLOGY', 'CONTINUE_WATCHING', 'VIEWING_HISTORY');

-- CreateEnum
CREATE TYPE "ArchiveDeletionResolution" AS ENUM ('RESTORED', 'PERMANENTLY_DELETED');

-- CreateEnum
CREATE TYPE "ArchiveParentType" AS ENUM ('ROOT', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "FileProvenanceType" AS ENUM ('UPLOAD', 'EXTRACTION');

-- CreateEnum
CREATE TYPE "FileStorageStatus" AS ENUM ('AVAILABLE', 'MISSING', 'PURGED');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ImportPlanStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ImportExecutionStatus" AS ENUM ('PENDING', 'RUNNING', 'FAILED', 'SUCCEEDED', 'CANCEL_REQUESTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SearchSyncEntityType" AS ENUM ('ARCHIVE', 'CONCEPT');

-- CreateEnum
CREATE TYPE "SearchSyncOperation" AS ENUM ('UPSERT', 'DELETE');

-- CreateEnum
CREATE TYPE "StagingSessionStatus" AS ENUM ('OPEN', 'CLOSED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "StagingItemType" AS ENUM ('FILE', 'DIRECTORY');

-- CreateEnum
CREATE TYPE "StagingItemOrigin" AS ENUM ('UPLOAD', 'EXTRACTION');

-- CreateEnum
CREATE TYPE "StagingItemStatus" AS ENUM ('PENDING', 'AVAILABLE', 'READY', 'REMOVED');

-- CreateEnum
CREATE TYPE "StagingDerivationType" AS ENUM ('EXTRACTION');

-- CreateEnum
CREATE TYPE "StagingProtectionOwnerType" AS ENUM ('UPLOAD', 'PREPARATION', 'EXECUTION');

-- CreateEnum
CREATE TYPE "UploadTransferStatus" AS ENUM ('PENDING', 'RECEIVING', 'COMPLETED', 'FAILED', 'CANCELLED');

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
CREATE TABLE "file_provenance" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "type" "FileProvenanceType" NOT NULL,
    "file_id" UUID NOT NULL,
    "source_file_id" UUID,
    "original_path" TEXT NOT NULL,
    "reused" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_provenance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_variant" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "file_id" UUID NOT NULL,
    "variant_key" TEXT NOT NULL,
    "physical_path" TEXT NOT NULL,
    "extension_code" TEXT,
    "mime_type" TEXT,
    "size" BIGINT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_accessed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_variant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "physical_path" TEXT NOT NULL,
    "extension_code" TEXT,
    "mime_type" TEXT,
    "size" BIGINT NOT NULL,
    "checksum" TEXT NOT NULL,
    "metadata" JSONB,
    "storage_status" "FileStorageStatus" NOT NULL DEFAULT 'AVAILABLE',
    "purged_at" TIMESTAMP(3),
    "last_scanned_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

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
CREATE TABLE "import_plan" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "session_id" UUID NOT NULL,
    "status" "ImportPlanStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "confirmed_at" TIMESTAMP(3),

    CONSTRAINT "import_plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_execution" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "session_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "workflow_id" UUID NOT NULL,
    "status" "ImportExecutionStatus" NOT NULL DEFAULT 'PENDING',
    "compiled_plan" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "import_execution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_execution_file" (
    "session_id" UUID NOT NULL,
    "execution_id" UUID NOT NULL,
    "operation_id" UUID NOT NULL,
    "staging_item_id" UUID NOT NULL,
    "file_id" UUID NOT NULL,

    CONSTRAINT "import_execution_file_pkey" PRIMARY KEY ("execution_id","staging_item_id")
);

-- CreateTable
CREATE TABLE "resource_manifest" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_manifest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_entry" (
    "manifest_id" UUID NOT NULL,
    "path" TEXT NOT NULL,
    "file_id" UUID NOT NULL,

    CONSTRAINT "resource_entry_pkey" PRIMARY KEY ("manifest_id","path")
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

-- CreateTable
CREATE TABLE "staging_session" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "status" "StagingSessionStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "closed_at" TIMESTAMP(3),
    "cleaned_at" TIMESTAMP(3),

    CONSTRAINT "staging_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staging_item" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "session_id" UUID NOT NULL,
    "parent_id" UUID,
    "derivation_id" UUID,
    "type" "StagingItemType" NOT NULL,
    "origin" "StagingItemOrigin" NOT NULL,
    "status" "StagingItemStatus" NOT NULL DEFAULT 'PENDING',
    "name" TEXT NOT NULL,
    "physical_path" TEXT,
    "extension_code" TEXT,
    "mime_type" TEXT,
    "size" BIGINT,
    "checksum" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "removed_at" TIMESTAMP(3),
    "cleaned_at" TIMESTAMP(3),

    CONSTRAINT "staging_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staging_derivation" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "session_id" UUID NOT NULL,
    "source_item_id" UUID NOT NULL,
    "type" "StagingDerivationType" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "invalidated_at" TIMESTAMP(3),
    "cleaned_at" TIMESTAMP(3),

    CONSTRAINT "staging_derivation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staging_protection" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "session_id" UUID NOT NULL,
    "item_id" UUID,
    "owner_type" "StagingProtectionOwnerType" NOT NULL,
    "owner_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "released_at" TIMESTAMP(3),

    CONSTRAINT "staging_protection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_batch" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "session_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "upload_batch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_batch_item" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "session_id" UUID NOT NULL,
    "batch_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "upload_batch_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_transfer" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "batch_item_id" UUID NOT NULL,
    "tus_id" TEXT,
    "status" "UploadTransferStatus" NOT NULL DEFAULT 'PENDING',
    "last_error" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "cleaned_at" TIMESTAMP(3),

    CONSTRAINT "upload_transfer_pkey" PRIMARY KEY ("id")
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
CREATE INDEX "file_provenance_file_id_idx" ON "file_provenance"("file_id");

-- CreateIndex
CREATE INDEX "file_provenance_source_file_id_idx" ON "file_provenance"("source_file_id");

-- CreateIndex
CREATE UNIQUE INDEX "file_variant_physical_path_key" ON "file_variant"("physical_path");

-- CreateIndex
CREATE INDEX "file_variant_last_accessed_at_idx" ON "file_variant"("last_accessed_at");

-- CreateIndex
CREATE UNIQUE INDEX "file_variant_file_id_variant_key_key" ON "file_variant"("file_id", "variant_key");

-- CreateIndex
CREATE UNIQUE INDEX "file_physical_path_key" ON "file"("physical_path");

-- CreateIndex
CREATE INDEX "file_checksum_size_idx" ON "file"("checksum", "size");

-- CreateIndex
CREATE INDEX "file_storage_status_idx" ON "file"("storage_status");

-- CreateIndex
CREATE UNIQUE INDEX "outbox_source_outbox_id_key" ON "outbox"("source_outbox_id");

-- CreateIndex
CREATE INDEX "outbox_status_scheduled_at_created_at_idx" ON "outbox"("status", "scheduled_at", "created_at");

-- CreateIndex
CREATE INDEX "outbox_workflow_id_idx" ON "outbox"("workflow_id");

-- CreateIndex
CREATE INDEX "workflow_state_correlation_id_idx" ON "workflow_state"("correlation_id");

-- CreateIndex
CREATE INDEX "import_plan_session_id_status_idx" ON "import_plan"("session_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "import_plan_session_id_id_key" ON "import_plan"("session_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "import_execution_plan_id_key" ON "import_execution"("plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "import_execution_workflow_id_key" ON "import_execution"("workflow_id");

-- CreateIndex
CREATE UNIQUE INDEX "import_execution_session_id_plan_id_key" ON "import_execution"("session_id", "plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "import_execution_session_id_id_key" ON "import_execution"("session_id", "id");

-- CreateIndex
CREATE INDEX "import_execution_file_staging_item_id_idx" ON "import_execution_file"("staging_item_id");

-- CreateIndex
CREATE INDEX "import_execution_file_file_id_idx" ON "import_execution_file"("file_id");

-- CreateIndex
CREATE INDEX "resource_entry_file_id_idx" ON "resource_entry"("file_id");

-- CreateIndex
CREATE INDEX "search_sync_outbox_status_scheduled_at_created_at_idx" ON "search_sync_outbox"("status", "scheduled_at", "created_at");

-- CreateIndex
CREATE INDEX "search_sync_outbox_entity_type_entity_id_created_at_idx" ON "search_sync_outbox"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "staging_session_status_expires_at_idx" ON "staging_session"("status", "expires_at");

-- CreateIndex
CREATE INDEX "staging_session_status_cleaned_at_idx" ON "staging_session"("status", "cleaned_at");

-- CreateIndex
CREATE UNIQUE INDEX "staging_item_physical_path_key" ON "staging_item"("physical_path");

-- CreateIndex
CREATE INDEX "staging_item_session_id_parent_id_idx" ON "staging_item"("session_id", "parent_id");

-- CreateIndex
CREATE INDEX "staging_item_session_id_status_idx" ON "staging_item"("session_id", "status");

-- CreateIndex
CREATE INDEX "staging_item_session_id_derivation_id_idx" ON "staging_item"("session_id", "derivation_id");

-- CreateIndex
CREATE INDEX "staging_item_status_cleaned_at_idx" ON "staging_item"("status", "cleaned_at");

-- CreateIndex
CREATE UNIQUE INDEX "staging_item_session_id_id_key" ON "staging_item"("session_id", "id");

-- CreateIndex
CREATE INDEX "staging_derivation_source_item_id_type_idx" ON "staging_derivation"("source_item_id", "type");

-- CreateIndex
CREATE INDEX "staging_derivation_session_id_invalidated_at_idx" ON "staging_derivation"("session_id", "invalidated_at");

-- CreateIndex
CREATE INDEX "staging_derivation_cleaned_at_invalidated_at_idx" ON "staging_derivation"("cleaned_at", "invalidated_at");

-- CreateIndex
CREATE UNIQUE INDEX "staging_derivation_session_id_id_key" ON "staging_derivation"("session_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "staging_derivation_active_source_type_key" ON "staging_derivation"("session_id", "source_item_id", "type") WHERE (invalidated_at IS NULL);

-- CreateIndex
CREATE INDEX "staging_protection_session_id_released_at_idx" ON "staging_protection"("session_id", "released_at");

-- CreateIndex
CREATE INDEX "staging_protection_item_id_released_at_idx" ON "staging_protection"("item_id", "released_at");

-- CreateIndex
CREATE INDEX "staging_protection_owner_type_owner_id_released_at_idx" ON "staging_protection"("owner_type", "owner_id", "released_at");

-- CreateIndex
CREATE UNIQUE INDEX "staging_protection_active_session_key" ON "staging_protection"("session_id", "owner_type", "owner_id") WHERE (item_id IS NULL AND released_at IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "staging_protection_active_item_key" ON "staging_protection"("session_id", "item_id", "owner_type", "owner_id") WHERE (item_id IS NOT NULL AND released_at IS NULL);

-- CreateIndex
CREATE INDEX "upload_batch_session_id_idx" ON "upload_batch"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "upload_batch_session_id_id_key" ON "upload_batch"("session_id", "id");

-- CreateIndex
CREATE INDEX "upload_batch_item_item_id_idx" ON "upload_batch_item"("item_id");

-- CreateIndex
CREATE UNIQUE INDEX "upload_batch_item_batch_id_item_id_key" ON "upload_batch_item"("batch_id", "item_id");

-- CreateIndex
CREATE UNIQUE INDEX "upload_transfer_tus_id_key" ON "upload_transfer"("tus_id");

-- CreateIndex
CREATE INDEX "upload_transfer_batch_item_id_status_idx" ON "upload_transfer"("batch_item_id", "status");

-- CreateIndex
CREATE INDEX "upload_transfer_status_cleaned_at_idx" ON "upload_transfer"("status", "cleaned_at");

-- CreateIndex
CREATE UNIQUE INDEX "upload_transfer_active_batch_item_key" ON "upload_transfer"("batch_item_id") WHERE (status = ANY (ARRAY['PENDING'::"UploadTransferStatus", 'RECEIVING'::"UploadTransferStatus"]));

-- AddForeignKey
ALTER TABLE "ArchiveDeletionItem" ADD CONSTRAINT "ArchiveDeletionItem_deletionId_fkey" FOREIGN KEY ("deletionId") REFERENCES "ArchiveDeletion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_provenance" ADD CONSTRAINT "file_provenance_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_provenance" ADD CONSTRAINT "file_provenance_source_file_id_fkey" FOREIGN KEY ("source_file_id") REFERENCES "file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_variant" ADD CONSTRAINT "file_variant_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "file"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_plan" ADD CONSTRAINT "import_plan_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "staging_session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_execution" ADD CONSTRAINT "import_execution_session_id_plan_id_fkey" FOREIGN KEY ("session_id", "plan_id") REFERENCES "import_plan"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_execution_file" ADD CONSTRAINT "import_execution_file_session_id_execution_id_fkey" FOREIGN KEY ("session_id", "execution_id") REFERENCES "import_execution"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_execution_file" ADD CONSTRAINT "import_execution_file_session_id_staging_item_id_fkey" FOREIGN KEY ("session_id", "staging_item_id") REFERENCES "staging_item"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_execution_file" ADD CONSTRAINT "import_execution_file_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_entry" ADD CONSTRAINT "resource_entry_manifest_id_fkey" FOREIGN KEY ("manifest_id") REFERENCES "resource_manifest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_entry" ADD CONSTRAINT "resource_entry_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staging_item" ADD CONSTRAINT "staging_item_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "staging_session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staging_item" ADD CONSTRAINT "staging_item_session_id_parent_id_fkey" FOREIGN KEY ("session_id", "parent_id") REFERENCES "staging_item"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staging_item" ADD CONSTRAINT "staging_item_session_id_derivation_id_fkey" FOREIGN KEY ("session_id", "derivation_id") REFERENCES "staging_derivation"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staging_derivation" ADD CONSTRAINT "staging_derivation_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "staging_session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staging_derivation" ADD CONSTRAINT "staging_derivation_session_id_source_item_id_fkey" FOREIGN KEY ("session_id", "source_item_id") REFERENCES "staging_item"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staging_protection" ADD CONSTRAINT "staging_protection_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "staging_session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staging_protection" ADD CONSTRAINT "staging_protection_session_id_item_id_fkey" FOREIGN KEY ("session_id", "item_id") REFERENCES "staging_item"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_batch" ADD CONSTRAINT "upload_batch_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "staging_session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_batch_item" ADD CONSTRAINT "upload_batch_item_session_id_batch_id_fkey" FOREIGN KEY ("session_id", "batch_id") REFERENCES "upload_batch"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_batch_item" ADD CONSTRAINT "upload_batch_item_session_id_item_id_fkey" FOREIGN KEY ("session_id", "item_id") REFERENCES "staging_item"("session_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_transfer" ADD CONSTRAINT "upload_transfer_batch_item_id_fkey" FOREIGN KEY ("batch_item_id") REFERENCES "upload_batch_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
