import { Worker, Job } from "bullmq";
import { createRedisConnection } from "../config/redis.js";
import prisma from "../config/db.js";

//to-do handling many categories, scales etc. for one listing, currently only one of each is handled
const worker = new Worker(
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

worker.on("completed", (job) => {
  console.log(`${job.id} has completed!`);
});

worker.on("failed", (job, err) => {
  console.log(`${job?.id} has failed with ${err.message}`);
});

console.log("Worker started!");
