import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
  requestChecksumCalculation: "WHEN_REQUIRED",
});

export const ALLOWED_EXTENSIONS = [
  ".step",
  ".stp",
  ".iges",
  ".igs",
  ".dxf",
  ".dwg",
  ".stl",
  ".svg",
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
];

export const ALLOWED_PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
export const ALLOWED_PHOTO_FORMATS = ["jpeg", "png", "webp"];
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

export async function createUploadPresignedUrl(
  filename: string,
  fileSize: number,
  contentType?: string,
) {
  const extension = path.extname(filename).toLowerCase();
  if (
    !(
      ALLOWED_EXTENSIONS.includes(extension) &&
      fileSize > 0 &&
      fileSize <= MAX_FILE_SIZE
    )
  ) {
    throw new Error("Nieprawidlowy plik lub rozmiar");
  }

  const safeType = contentType || "application/octet-stream";
  const key = `listings/${randomUUID()}${extension}`;

  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: key,
    ContentType: safeType,
    ContentLength: fileSize,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 600 });

  return { uploadUrl, key, contentType: safeType };
}

export async function getPhoto(photoKey: string) {
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: photoKey,
  });
  return getSignedUrl(s3, command, { expiresIn: 3600 });
}

export async function getFile(fileKey: string) {
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: fileKey,
  });
  return getSignedUrl(s3, command, { expiresIn: 300 });
}

export async function downloadPhoto(photoKey: string) {
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: photoKey,
  });
  const response = await s3.send(command);
  if (!response.Body) {
    throw new Error("Blad pobierania zdjecia");
  }
  const data = await response.Body.transformToByteArray();
  return data;
}

export async function uploadPhoto(
  photoKey: string,
  photoData: Buffer<ArrayBuffer>,
  contentType: string,
) {
  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: photoKey,
    Body: photoData,
    ContentType: contentType,
  });
  const response = await s3.send(command);

  return response;
}

export async function deletePhoto(photoKey: string) {
  const command = new DeleteObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: photoKey,
  });
  const response = await s3.send(command);

  return response;
}
