import { Worker, Job } from "bullmq";
import { createRedisConnection } from "../config/redis.js";
import prisma from "../config/db.js";
import { randomUUID } from "node:crypto";
import {
  ALLOWED_PHOTO_EXTENSIONS,
  ALLOWED_PHOTO_FORMATS,
  deletePhoto,
  downloadPhoto,
  uploadPhoto,
} from "../config/r2.js";
import sharp from "sharp";
import path from "node:path";

//to-do handling many categories, scales etc. for one listing, currently only one of each is handled
const workerAlerts = new Worker(
  "alerts",
  async (job: Job<{ listingId: string }>) => {
    const listingId = job.data.listingId;
    const listingSettings = await prisma.listing.findUnique({
      where: { id: listingId },
    });

    if (!listingSettings) {
      return;
    }

    const companiesList = await prisma.company.findMany({
      where: {
        alertSettings: {
          materialCategories: { has: listingSettings.materialCategory },
          productionScales: { has: listingSettings.productionScale },
          urgencies: { has: listingSettings.urgency },
          clientTypes: { has: listingSettings.clientType },
          deliveryMethods: { has: listingSettings.deliveryMethod },
        },
      },
    });

    console.log("znaleziono firme", companiesList);

    for (const company of companiesList) {
      await prisma.alert.create({
        data: {
          companyId: company.id,
          listingId: listingSettings.id,
        },
      });
    }
  },
  {
    connection: createRedisConnection(),
  },
);

const workerCompression = new Worker(
  "compression",
  async (job: Job<{ listingId: string }>) => {
    const listingId = job.data.listingId;
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: {
        listingFiles: {
          where: { isProcessed: false },
          select: { key: true, originalName: true },
        },
      },
    });

    if (!listing) {
      return;
    }

    const photosData = listing.listingFiles.filter((file) => {
      const extension = path.extname(file.originalName).toLowerCase();
      return ALLOWED_PHOTO_EXTENSIONS.includes(extension);
    });

    for (const { key, originalName } of photosData) {
      try {
        const photoData = await downloadPhoto(key);
        const image = sharp(photoData).autoOrient().webp({ quality: 80 });
        const format = (await image.metadata()).format;
        if (!ALLOWED_PHOTO_FORMATS.includes(format)) {
          await prisma.listingFile.delete({ where: { key } });
          await deletePhoto(key);
          throw new Error("Bledny format danych");
        }

        const [
          { data: mainPhoto, info: mainPhotoInfo },
          { data: thumbnailPhoto },
        ] = await Promise.all([
          image
            .clone()
            .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
            .toBuffer({ resolveWithObject: true }),
          image
            .clone()
            .resize(600, 600, { fit: "inside", withoutEnlargement: true })
            .toBuffer({ resolveWithObject: true }),
        ]);

        const mainKey = `listings/${randomUUID()}.webp`;
        const thumbnailKey = `listings/thumbnails/${randomUUID()}.webp`;

        await Promise.all([
          uploadPhoto(mainKey, mainPhoto, "image/webp"),
          uploadPhoto(thumbnailKey, thumbnailPhoto, "image/webp"),
        ]);

        await prisma.listingFile.update({
          where: { key, isProcessed: false },
          data: {
            key: mainKey,
            thumbnailKey,
            isProcessed: true,
            size: mainPhotoInfo.size,
            contentType: "image/webp",
          },
        });

        await deletePhoto(key);
      } catch (error) {
        console.error(`Błąd przetwarzania zdjęcia ${key}`, error);
      }
    }
  },
  {
    connection: createRedisConnection(),
  },
);

workerAlerts.on("completed", (job) => {
  console.log(`${job.id} has completed!`);
});

workerAlerts.on("failed", (job, err) => {
  console.log(`${job?.id} has failed with ${err.message}`);
});

workerCompression.on("completed", (job) => {
  console.log(`${job.id} has completed!`);
});

workerCompression.on("failed", (job, err) => {
  console.log(`${job?.id} has failed with ${err.message}`);
});

console.log("Worker started!");
