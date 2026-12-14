import { Queue } from "bullmq";
import { createRedisConnection } from "../config/redis.js";

export const alertQueue = new Queue("alerts", {
  connection: createRedisConnection(),
});
export const compressionQueue = new Queue("compression", {
  connection: createRedisConnection(),
});

export async function addListingAlertJob(listingId: string) {
  await alertQueue.add("listingAlert", { listingId });
  console.log("kolejka dodano ogloszenie", listingId);
}
export async function addListingPhotosCompression(listingId: string) {
  await compressionQueue.add("listingPhotos", { listingId });
  console.log("kolejka dodano zdjecie", listingId);
}
