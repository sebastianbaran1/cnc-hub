import prisma from "../config/db.js";
import type { Request, Response } from "express";
import type { Listing } from "../generated/prisma/client.js";
import { addListingAlertJob } from "../queues/alertQueue.js";
import { createUploadPresignedUrl } from "../config/r2.js";

type UploadBody = {
  filename: string;
  fileSize: number;
  contentType: string;
};

export const getListings = async (
  req: Request<{}, unknown, {}, { cursor?: string }>,
  res: Response<
    { nextCursor: string | null; listings: Listing[] } | { error: string }
  >,
) => {
  try {
    const cursor = req.query.cursor || undefined;
    const limit = 5;

    const listings = await prisma.listing.findMany({
      take: limit,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { id: "desc" },
    });

    const lastListing = listings[listings.length - 1];
    const nextCursor =
      listings.length === limit && lastListing ? lastListing.id : null;

    res.json({ nextCursor, listings });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Błąd podczas pobierania danych" });
  }
};

export const postListing = async (req: Request, res: Response) => {
  try {
    const files = req.body.files;

    const listingData = {
      title: req.body.title,
      description: req.body.description,
      materialCategory: req.body.materialCategory,
      productionScale: req.body.productionScale,
      urgency: req.body.urgency,
      clientType: req.body.clientType,
      deliveryMethod: req.body.deliveryMethod,
      postalCode: req.body.postalCode,
      phone: req.body.phone,
      email: req.body.email,
      listingFiles: {
        create: files.map((file: any) => ({
          key: file.key,
          originalName: file.originalName,
          size: file.size,
          contentType: file.contentType || "application/octet-stream",
        })),
      },
    };

    const listing = await prisma.listing.create({ data: listingData });

    try {
      await addListingAlertJob(listing.id);
    } catch (queueError) {
      console.error(
        "Ogłoszenie zapisane, ale nie dodano do kolejki:",
        queueError,
      );
    }

    res.json({ listing });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Błąd podczas zapisywania danych" });
  }
};

export const getUploadPresignedUrl = async (
  req: Request<{}, unknown, UploadBody>,
  res: Response,
) => {
  try {
    const { filename, fileSize, contentType } = req.body;
    const result = await createUploadPresignedUrl(
      filename,
      fileSize,
      contentType,
    );
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: "Nieprawidłowy plik" });
  }
};
