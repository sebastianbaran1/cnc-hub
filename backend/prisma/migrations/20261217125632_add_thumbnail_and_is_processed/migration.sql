/*
  Warnings:

  - A unique constraint covering the columns `[thumbnailKey]` on the table `ListingFile` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "ListingFile" ADD COLUMN     "isProcessed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "thumbnailKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "ListingFile_thumbnailKey_key" ON "ListingFile"("thumbnailKey");
