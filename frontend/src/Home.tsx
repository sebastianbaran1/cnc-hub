import { useNavigate } from "react-router-dom";
import authClient from "./lib/auth-client";

export default function Home() {
  const { data: session, isPending } = authClient.useSession();
  const navigate = useNavigate();
  return (
    <div>
      {!isPending && <div>Cześć {session?.user?.name}</div>}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          const email = String(formData.get("email"));
          const password = String(formData.get("password"));
          await authClient.signIn.email({ email, password });
        }}
      >
        <input type="email" name="email" id="email" required />
        <label htmlFor="email">email</label>
        <input type="password" name="password" id="password" required />
        <label htmlFor="password">haslo</label>
        <button type="submit">zaloguj sie</button>
      </form>
      <button
        type="button"
        onClick={async () => {
          await authClient.signOut();
        }}
      >
        wyloguj sie
      </button>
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
