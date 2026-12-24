import prisma from "../config/db.js";
import path from "node:path";
import { auth } from "../config/auth.js";
import { fromNodeHeaders } from "better-auth/node";
import type { Request, Response } from "express";
import type { Listing } from "../generated/prisma/client.js";
import {
  addListingAlertJob,
  addListingPhotosCompression,
} from "../queues/alertQueue.js";
import {
  createUploadPresignedUrl,
  getPhoto,
  getFile,
  ALLOWED_PHOTO_EXTENSIONS,
} from "../config/r2.js";

type UploadBody = {
  filename: string;
  fileSize: number;
  contentType: string;
};

export type Media = {
  photos: {
    id: string;
    originalName: string;
    photoUrl: string;
    thumbnailUrl: string | null;
  }[];
  files: {
    id: string;
    originalName: string;
    type: string;
  }[];
};

export type listingWithMedia = Listing & {
  media: Media;
};

export const getListings = async (
  req: Request<{}, unknown, {}, { cursor?: string }>,
  res: Response<
    | { nextCursor: string | null; listingsWithMedia: listingWithMedia[] }
    | { error: string }
  >,
) => {
  try {
    const cursor = req.query.cursor || undefined;
    const limit = 5;

    const listings = await prisma.listing.findMany({
      take: limit,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { id: "asc" },
      include: { listingFiles: true },
    });

    const listingsWithMedia = await Promise.all(
      listings.map(async ({ listingFiles, ...listing }) => {
        const photos: Media["photos"] = [];
        const files: Media["files"] = [];

        for (const listingFile of listingFiles) {
          const extension = path
            .extname(listingFile.originalName)
            .toLowerCase();
          if (ALLOWED_PHOTO_EXTENSIONS.includes(extension)) {
            const photoUrl = await getPhoto(listingFile.key);
            const thumbnailUrl = listingFile.thumbnailKey
              ? await getPhoto(listingFile.thumbnailKey)
              : null;

            photos.push({
              id: listingFile.id,
              originalName: listingFile.originalName,
              photoUrl: photoUrl,
              thumbnailUrl: thumbnailUrl,
            });
          } else {
            files.push({
              id: listingFile.id,
              originalName: listingFile.originalName,
              type: extension,
            });
          }
        }

        return {
          ...listing,
          media: {
            photos,
            files,
          },
        };
      }),
    );

    const lastListing = listings[listings.length - 1];
    const nextCursor =
      listings.length === limit && lastListing ? lastListing.id : null;

    res.json({ nextCursor, listingsWithMedia });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Błąd podczas pobierania danych" });
  }
};

export const postListing = async (req: Request, res: Response) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session) {
      res.status(401).json({ error: "Sesja jest nieważna" });
      return;
    }
    if (session.user.accountType !== "CLIENT") {
      res.status(403).json({ error: "Brak uprawnień" });
      return;
    }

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
      phone: session.user.phone,
      email: session.user.email,
      userId: session.user.id,
      listingFiles: {
        create: files.map((file: any) => ({
          key: file.key,
          thumbnailKey: null,
          isProcessed: false,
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
        "Ogłoszenie zapisane, ale nie dodano do kolejki alertów:",
        queueError,
      );
    }

    try {
      await addListingPhotosCompression(listing.id);
    } catch (queueError) {
      console.error(
        "Ogłoszenie zapisane, ale nie dodano do kolejki kompresji:",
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

export const getDownloadPresignedUrlFile = async (
  req: Request<{ id: string }>,
  res: Response,
) => {
  try {
    const fileId = req.params.id;
    const file = await prisma.listingFile.findUnique({ where: { id: fileId } });
    if (!file) {
      res.status(404).json({ error: "Nie znaleziono pliku" });
      return;
    }
    const presignedUrl = await getFile(file.key);
    res.json({ presignedUrl });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Błąd podczas pobierania danych" });
  }
};
