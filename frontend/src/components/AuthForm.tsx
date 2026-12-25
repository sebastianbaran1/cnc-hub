import { useState } from "react";
import authClient from "../lib/auth-client.js";
import { authErrorMessages } from "../lib/auth-errors";

type AuthFormProps = {
  onBack: () => void;
};

export default function AuthForm({ onBack }: AuthFormProps) {
  const [isRegistering, setIsRegistering] = useState(true);
  const [authError, setAuthError] = useState("");

  const toggleAccount = () => {
    setIsRegistering((prev) => !prev);
    setAuthError("");
  };
  async function handleAuth(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = new FormData(e.currentTarget);
    const name = String(form.get("username"));
    const email = String(form.get("email"));
    const phone = String(form.get("phone"));
    const password = String(form.get("password"));
    try {
      let result;
      if (isRegistering) {
        result = await authClient.signUp.email({
          name,
          accountType: "CLIENT",
          email,
          phone,
          password,
        });
      } else {
        result = await authClient.signIn.email({
          email,
          password,
        });
      }
      if (result.error) {
        const code = result.error.code ?? "";
        setAuthError(authErrorMessages[code] ?? "Wystąpił nieoczekiwany błąd.");
      }
    } catch {
      setAuthError("Błąd połączenia z serwerem");
    }
  }

  return (
    <form onSubmit={handleAuth}>
      <div onChange={() => setAuthError("")}>
        <button type="button" onClick={onBack}>
          Wróć
        </button>

        <input type="email" name="email" id="email" required />
        <label htmlFor="email">email</label>
        <input type="password" name="password" id="password" required />
        <label htmlFor="password">haslo</label>
        {isRegistering && (
          <>
            <input type="text" name="username" id="username" required />
            <label htmlFor="username">Nazwa</label>
            <input type="tel" name="phone" id="phone" required />
            <label htmlFor="phone">telefon</label>
          </>
        )}
        <button onClick={toggleAccount} type="button">
          {isRegistering
            ? "Masz juz konto? Zaloguj się"
            : "Nie masz konta? Zarejestruj się"}
        </button>
        <button type="submit">
          {isRegistering ? "Zarejestruj się" : "Zaloguj się"}
        </button>
        {authError && <p>{authError}</p>}
      </div>
    </form>
  );
}
