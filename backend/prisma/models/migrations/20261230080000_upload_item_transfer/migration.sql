ALTER TABLE "upload_item" ADD COLUMN "transfer_id" TEXT;
CREATE UNIQUE INDEX "upload_item_transfer_id_key" ON "upload_item"("transfer_id");
