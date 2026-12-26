import { useNavigate } from "react-router-dom";
import authClient from "./lib/auth-client";

export default function Home() {
  const { data: session } = authClient.useSession();
  const navigate = useNavigate();
  return (
    <div>
      {session?.user.name && <div>Cześć {session?.user?.name}</div>}
      {session?.user && (
        <button
          type="button"
          onClick={async () => {
            await authClient.signOut();
          }}
        >
          wyloguj sie
        </button>
      )}
      {!session?.user && (
        <button
          onClick={() => {
            navigate("/auth");
          }}
          type="button"
        >
          Zaloguj się
        </button>
      )}
      <button
        onClick={() => {
          navigate("/listing/add");
        }}
        type="button"
      >
        Dodaj ogłoszenie
      </button>
    </div>
  );
}
