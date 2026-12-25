import type {
  MaterialCategory,
  ProductionScale,
  Urgency,
  ClientType,
  DeliveryMethod,
} from "../../../backend/src/generated/prisma/client.js";

type UploadedFile = {
  key: string;
  originalName: string;
  size: number;
  contentType: string;
};

type ListingFormPayload = {
  title: string;
  description: string;
  materialCategory: MaterialCategory;
  productionScale: ProductionScale;
  urgency: Urgency;
  clientType: ClientType;
  deliveryMethod: DeliveryMethod;
  postalCode: string;
  rawFiles: File[];
};

export async function uploadSingleFile(file: File): Promise<UploadedFile> {
  const presignRes = await fetch(`http://localhost:3000/api/listings/presign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      filename: file.name,
      fileSize: file.size,
      contentType: file.type,
    }),
  });

  if (!presignRes.ok) {
    const data: { error: string } = await presignRes.json();
    throw new Error(data.error);
  }

  const {
    uploadUrl,
    key,
    contentType,
  }: { uploadUrl: string; key: string; contentType: string } =
    await presignRes.json();

  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  });

  if (!uploadRes.ok) {
    throw new Error(`Nie udało się wysłać pliku: ${file.name}`);
  }

  return {
    key,
    originalName: file.name,
    size: file.size,
    contentType,
  };
}

export async function addListing({
  rawFiles,
  ...listingData
}: ListingFormPayload) {
  const uploadedFiles: UploadedFile[] = [];

  for (const file of rawFiles) {
    const uploaded = await uploadSingleFile(file);
    uploadedFiles.push(uploaded);
  }

  const response = await fetch(`http://localhost:3000/api/listings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      ...listingData,
      files: uploadedFiles,
    }),
  });

  if (!response.ok) {
    const data: { error: string } = await response.json();
    throw new Error(data.error);
  }

  return response.json();
}
