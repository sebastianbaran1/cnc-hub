import { useState } from "react";
import authClient from "../lib/auth-client.js";
import { authErrorMessages } from "../lib/auth-errors";
import "./AuthForm.css";
type Mode = "login" | "register";

type AuthFormProps = {
  onBack?: () => void;
  allowContractor?: boolean;
  initialMode: Mode;
};

export default function AuthForm({
  onBack,
  allowContractor,
  initialMode,
}: AuthFormProps) {
  const [isRegistering, setIsRegistering] = useState(
    initialMode === "register",
  );
  const [authError, setAuthError] = useState("");

  const toggleAccount = () => {
    setIsRegistering((prev) => !prev);
    setAuthError("");
  };
  async function handleAuth(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    try {
      let result;

      if (isRegistering) {
        const accountType =
          form.get("accountType") === "CONTRACTOR" ? "CONTRACTOR" : "CLIENT";
        const name = String(form.get("username"));
        const phone = String(form.get("phone"));

        result = await authClient.signUp.email({
          name,
          accountType,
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
      <div onChange={() => setAuthError("")} className="step2">
        {onBack && (
          <button type="button" onClick={onBack}>
            Wróć
          </button>
        )}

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
            {allowContractor && (
              <>
                <input
                  type="radio"
                  name="accountType"
                  id="accountTypeCLIENT"
                  value="CLIENT"
                  defaultChecked
                />
                <label htmlFor="accountTypeCLIENT">Klient</label>
                <input
                  type="radio"
                  name="accountType"
                  id="accountTypeCONTRACTOR"
                  value="CONTRACTOR"
                />
                <label htmlFor="accountTypeCONTRACTOR">Kontraktor</label>
              </>
            )}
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
