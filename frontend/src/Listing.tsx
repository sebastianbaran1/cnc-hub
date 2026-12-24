import { useMutation, useQuery } from "@tanstack/react-query";
import type {
  MaterialCategory,
  ProductionScale,
  Urgency,
  ClientType,
  DeliveryMethod,
} from "../../backend/src/generated/prisma/client.js";
import { useRef } from "react";

type FetchCategoriesResponse = {
  materialCategories: MaterialCategory[];
  productionScales: ProductionScale[];
  urgencies: Urgency[];
  clientTypes: ClientType[];
  deliveryMethods: DeliveryMethod[];
};

type CategoryComponentType = {
  name: string;
  item: string[];
};

type UploadedFile = {
  key: string;
  originalName: string;
  size: number;
  contentType: string;
};

type ListingFormPayload = {
  title: string;
  id: string;
  description: string;
  materialCategory: MaterialCategory;
  productionScale: ProductionScale;
  urgency: Urgency;
  clientType: ClientType;
  deliveryMethod: DeliveryMethod;
  postalCode: string;
  phone: string;
  email: string;
  rawFiles: File[];
};

async function fetchCategories(): Promise<FetchCategoriesResponse> {
  const response = await fetch(`http://localhost:3000/api/alert`);

  if (!response.ok) {
    const data: { error: string } = await response.json();
    throw new Error(data.error);
  }

  return response.json();
}

async function uploadSingleFile(file: File): Promise<UploadedFile> {
  const presignRes = await fetch(`http://localhost:3000/api/listings/presign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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

async function addListing({ rawFiles, ...listingData }: ListingFormPayload) {
  const uploadedFiles: UploadedFile[] = [];

  for (const file of rawFiles) {
    const uploaded = await uploadSingleFile(file);
    uploadedFiles.push(uploaded);
  }

  const response = await fetch(`http://localhost:3000/api/listings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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

function CategoryComponent({ name, item }: CategoryComponentType) {
  return (
    <fieldset style={{ border: "0px" }}>
      {item.map((item1, index) => (
        <div key={index}>
          <input
            type="radio"
            name={name}
            value={item1}
            id={`${name}-${index}`}
          />
          <label htmlFor={`${name}-${index}`}>{item1}</label>
        </div>
      ))}
    </fieldset>
  );
}

export default function Listing() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  const listingMutate = useMutation({
    mutationFn: addListing,
    onSuccess: (a) => console.log("Zapisano:", a),
  });

  const photosRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);

    const photos = (formData.getAll("photos") as File[]).filter(
      (f) => f.size > 0,
    );
    const cadFiles = (formData.getAll("cadFiles") as File[]).filter(
      (f) => f.size > 0,
    );

    if (photos.length > 4) {
      alert("Możesz dodać maksymalnie 4 zdjęcia.");
      formData.delete("photos");
      if (photosRef.current) photosRef.current.value = "";
      return;
    }

    if (cadFiles.length > 7) {
      alert("Możesz dodać maksymalnie 7 plików technicznych.");
      return;
    }

    listingMutate.mutate({
      title: formData.get("title") as string,
      id: formData.get("id") as string,
      description: formData.get("description") as string,
      materialCategory: formData.get("materialCategories") as MaterialCategory,
      productionScale: formData.get("productionScales") as ProductionScale,
      urgency: formData.get("urgencies") as Urgency,
      clientType: formData.get("clientTypes") as ClientType,
      deliveryMethod: formData.get("deliveryMethods") as DeliveryMethod,
      postalCode: formData.get("postalCode") as string,
      phone: formData.get("phone") as string,
      email: formData.get("email") as string,
      rawFiles: [...photos, ...cadFiles],
    });
  }

  if (isLoading) return <p>Ładowanie kategorii...</p>;
  if (isError) return <p>Wystąpił błąd: {error.message}</p>;

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input type="text" name="title" id="title" required />
        <label htmlFor="title">Tytuł</label>

        <input type="text" name="id" id="id" required />
        <label htmlFor="id">Id</label>

        <input type="text" name="description" id="description" required />
        <label htmlFor="description">Opis</label>

        <input type="text" name="postalCode" id="postalCode" required />
        <label htmlFor="postalCode">Kod pocztowy</label>

        <input type="tel" name="phone" id="phone" required />
        <label htmlFor="phone">Telefon</label>

        <input type="email" name="email" id="email" required />
        <label htmlFor="email">e-mail</label>

        {Object.entries(data ?? {}).map(([name, items]) => (
          <CategoryComponent name={name} item={items} key={name} />
        ))}

        <div>
          <label htmlFor="photos">Zdjęcia (max 4)</label>
          <input
            type="file"
            name="photos"
            id="photos"
            multiple
            accept="image/jpeg,image/png,image/webp"
            ref={photosRef}
          />
        </div>

        <div>
          <label htmlFor="cadFiles">Pliki CAD / PDF (max 7)</label>
          <input
            type="file"
            name="cadFiles"
            id="cadFiles"
            multiple
            accept=".step,.stp,.iges,.igs,.stl,.dxf,.dwg,.pdf,.svg"
          />
        </div>

        {listingMutate.isError && (
          <p style={{ color: "red" }}>{listingMutate.error.message}</p>
        )}

        <button type="submit" disabled={listingMutate.isPending}>
          {listingMutate.isPending ? "Wysyłanie..." : "Submit"}
        </button>
      </form>
    </div>
  );
}
