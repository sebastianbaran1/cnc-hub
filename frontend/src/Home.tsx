import { useNavigate } from "react-router-dom";
import authClient from "./lib/auth-client";
import "./Home.css";
export default function Home() {
  const { data: session } = authClient.useSession();
  const navigate = useNavigate();
  const isContractor = session?.user.accountType === "CONTRACTOR";
  return (
    <div className="home">
      {session?.user.name && <div>Cześć {session?.user?.name}</div>}
      {session?.user && (
        <button
          type="button"
          onClick={async () => {
            await authClient.signOut();
          }}
        >
          Wyloguj sie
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
      {!isContractor && (
        <button
          onClick={() => {
            navigate("/listing/add");
          }}
          type="button"
        >
          Dodaj ogłoszenie
        </button>
      )}
      {isContractor && (
        <button
          onClick={() => {
            navigate("/listings");
          }}
          type="button"
        >
          Zobacz ogłoszenia
        </button>
      )}
    </div>
  );
}
