import { useMutation, useQuery } from "@tanstack/react-query";
import type {
  MaterialCategory,
  ProductionScale,
  Urgency,
  ClientType,
  DeliveryMethod,
  AccountType,
} from "../../backend/src/generated/prisma/client.js";
import { useState, useRef } from "react";
import authClient from "./lib/auth-client";
import "./AddListing.css";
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
  description: string;
  materialCategory: MaterialCategory;
  productionScale: ProductionScale;
  urgency: Urgency;
  clientType: ClientType;
  deliveryMethod: DeliveryMethod;
  postalCode: string;
  rawFiles: File[];
};

type AuthCredentials = {
  username: string;
  email: string;
  phone: string;
  password: string;
  accountType: AccountType;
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

async function addListing({ rawFiles, ...listingData }: ListingFormPayload) {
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
            required
          />
          <label htmlFor={`${name}-${index}`}>{item1}</label>
        </div>
      ))}
    </fieldset>
  );
}

export default function AddListing() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  const listingMutate = useMutation({
    mutationFn: addListing,
    onSuccess: (a) => console.log("Zapisano:", a),
  });

  const photosRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [hasAccount, setHasAccount] = useState(true);
  const toggleAccount = () => {
    setHasAccount((prev) => !prev);
  };
  const [step, setStep] = useState(1);
  const [authCredentials, setAuthCredentials] = useState<AuthCredentials>({
    username: "",
    email: "",
    phone: "",
    password: "",
    accountType: "CLIENT",
  });
  const { data: session } = authClient.useSession();

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!session?.user) {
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
      setStep(2);
    }
  }

  if (isLoading) return <p>Ładowanie kategorii...</p>;
  if (isError) return <p>Wystąpił błąd: {error.message}</p>;

  return (
    <div>
      <form onSubmit={handleSubmit} ref={formRef}>
        <div className={`step1 ${step === 1 ? "" : "hidden"}`}>
          <input type="text" name="title" id="title" required />
          <label htmlFor="title">Tytuł</label>

          <input type="text" name="description" id="description" required />
          <label htmlFor="description">Opis</label>

          <input type="text" name="postalCode" id="postalCode" required />
          <label htmlFor="postalCode">Kod pocztowy</label>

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
              ref={filesRef}
            />
          </div>
          {!session?.user && (
            <button type="button" onClick={handleNextStep}>
              Dalej
            </button>
          )}
        </div>

        {!session?.user && step === 2 && (
          <div>
            <button type="button" onClick={() => setStep(1)}>
              Wróć
            </button>

            {hasAccount && (
              <>
                <input
                  type="text"
                  name="username"
                  id="username"
                  value={authCredentials.username}
                  onChange={(e) =>
                    setAuthCredentials({
                      ...authCredentials,
                      username: e.target.value,
                    })
                  }
                  required
                />
                <label htmlFor="username">Nazwa</label>
                <input
                  type="tel"
                  name="phone"
                  id="phone"
                  value={authCredentials.phone}
                  onChange={(e) =>
                    setAuthCredentials({
                      ...authCredentials,
                      phone: e.target.value,
                    })
                  }
                  required
                />
                <label htmlFor="phone">telefon</label>
              </>
            )}
            <input
              type="email"
              name="email"
              id="email"
              value={authCredentials.email}
              onChange={(e) =>
                setAuthCredentials({
                  ...authCredentials,
                  email: e.target.value,
                })
              }
              required
            />
            <label htmlFor="email">email</label>
            <input
              type="password"
              name="password"
              id="password"
              value={authCredentials.password}
              onChange={(e) =>
                setAuthCredentials({
                  ...authCredentials,
                  password: e.target.value,
                })
              }
              required
            />
            <label htmlFor="password">haslo</label>

            {hasAccount && (
              <>
                <button onClick={toggleAccount} type="button">
                  Masz juz konto? Zaloguj się
                </button>
                <button
                  type="button"
                  onClick={() => {
                    authClient.signUp.email({
                      name: authCredentials.username,
                      accountType: "CLIENT",
                      email: authCredentials.email,
                      phone: authCredentials.phone,
                      password: authCredentials.password,
                    });
                  }}
                >
                  Zarejestruj się
                </button>
              </>
            )}
            {!hasAccount && (
              <>
                <button onClick={toggleAccount} type="button">
                  Nie masz konta? Zarejestruj się
                </button>
                <button
                  type="button"
                  onClick={() => {
                    authClient.signIn.email({
                      email: authCredentials.email,
                      password: authCredentials.password,
                    });
                  }}
                >
                  Zaloguj się
                </button>
              </>
            )}
          </div>
        )}
        {listingMutate.isError && (
          <p style={{ color: "red" }}>{listingMutate.error.message}</p>
        )}
        {((session?.user && step === 1) || step === 2) && (
          <button type="submit" disabled={listingMutate.isPending}>
            {listingMutate.isPending ? "Wysyłanie..." : "Wyślij ogłoszenie"}
          </button>
        )}
      </form>
    </div>
  );
}
