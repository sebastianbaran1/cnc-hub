import { useQuery, useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { CategoryGroup } from "./CategoryGroup.js";
import { fetchCategories } from "../api/categories.js";
import { addListing } from "../api/listings.js";
import "./ListingForm.css";
import type {
  MaterialCategory,
  ProductionScale,
  Urgency,
  ClientType,
  DeliveryMethod,
} from "../../../backend/src/generated/prisma/client.js";

type ListingFormProps = {
  isVisible: boolean;
  isLoggedIn: boolean;
  onNextStep: () => void;
};

export default function ListingForm({
  isVisible,
  isLoggedIn,
  onNextStep,
}: ListingFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<HTMLInputElement>(null);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  const listingMutate = useMutation({
    mutationFn: addListing,
    onSuccess: (a) => console.log("Zapisano:", a),
  });

  function checkMediaQuantity() {
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);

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
      formData.delete("cadFiles");
      if (filesRef.current) filesRef.current.value = "";
      return;
    }
    return { photos, cadFiles, formData };
  }
  function handleNextStep() {
    if (formRef.current?.reportValidity() && checkMediaQuantity()) {
      onNextStep();
    }
  }
  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!isLoggedIn) {
      return;
    }
    const result = checkMediaQuantity();

    if (!result) {
      return;
    }

    const { photos, cadFiles, formData } = result;
    listingMutate.mutate({
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      materialCategory: formData.get("materialCategories") as MaterialCategory,
      productionScale: formData.get("productionScales") as ProductionScale,
      urgency: formData.get("urgencies") as Urgency,
      clientType: formData.get("clientTypes") as ClientType,
      deliveryMethod: formData.get("deliveryMethods") as DeliveryMethod,
      postalCode: formData.get("postalCode") as string,
      rawFiles: [...photos, ...cadFiles],
    });
  }

  if (isLoading) return <p>Ładowanie kategorii...</p>;
  if (isError) return <p>Wystąpił błąd: {error.message}</p>;
  return (
    <form ref={formRef} onSubmit={handleSubmit}>
      <div className={`step1 ${isVisible ? "" : "hidden"}`}>
        <input type="text" name="title" id="title" required />
        <label htmlFor="title">Tytuł</label>

        <input type="text" name="description" id="description" required />
        <label htmlFor="description">Opis</label>

        <input type="text" name="postalCode" id="postalCode" required />
        <label htmlFor="postalCode">Kod pocztowy</label>

        {Object.entries(data ?? {}).map(([name, items]) => (
          <CategoryGroup name={name} item={items} key={name} />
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
            ref={filesRef}
          />
        </div>
        {!isLoggedIn && (
          <button type="button" onClick={handleNextStep}>
            Dalej
          </button>
        )}
      </div>
      {isLoggedIn && (
        <button type="submit" disabled={listingMutate.isPending}>
          Wyślij ogłoszenie
        </button>
      )}
      {listingMutate.isError && (
        <p style={{ color: "red" }}>{listingMutate.error.message}</p>
      )}
    </form>
  );
}
