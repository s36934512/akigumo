-- CreateEnum
CREATE TYPE "ActivitySource" AS ENUM ('EXPLORER', 'SEARCH', 'RANDOM_RECOMMENDATION', 'ONTOLOGY', 'CONTINUE_WATCHING', 'VIEWING_HISTORY');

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

