import { Worker, Job } from "bullmq";
import { createRedisConnection } from "../config/redis.js";
import prisma from "../config/db.js";
import {
  ALLOWED_PHOTO_EXTENSIONS,
  downloadPhoto,
  getPhoto,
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
      select: { listingFiles: { select: { key: true, originalName: true } } },
    });

    if (!listing) {
      return;
    }

    const photosKeys = listing.listingFiles
      .filter((file) => {
        const extension = path.extname(file.originalName).toLowerCase();
        return ALLOWED_PHOTO_EXTENSIONS.includes(extension);
      })
      .map((file) => file.key);

    for (const photoKey of photosKeys) {
      const photoData = await downloadPhoto(photoKey);
      const metadata = await sharp(photoData).metadata();
      console.log(metadata);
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
