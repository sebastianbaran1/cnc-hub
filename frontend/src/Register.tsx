import authClient from "./lib/auth-client";

export default function Register() {
  async function handleRegister(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = String(formData.get("name"));
    const phone = String(formData.get("phone"));
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));
    const accountType = formData.get("accountType") as "CLIENT" | "CONTRACTOR";

    const { data, error } = await authClient.signUp.email({
      phone,
      name,
      email,
      password,
      accountType,
    });

    console.log({ data, error });
  }
  return (
    <div>
      <form onSubmit={handleRegister}>
        <input type="text" name="name" id="name" required />
        <label htmlFor="name">Imie</label>

        <input type="phone" name="phone" id="phone" required />
        <label htmlFor="phone">Telefon</label>

        <input type="email" name="email" id="email" required />
        <label htmlFor="email">email</label>

        <input type="password" name="password" id="password" required />
        <label htmlFor="password">Haslo</label>

        <input
          type="radio"
          name="accountType"
          id="accountTypeClient"
          value="CLIENT"
        />
        <label htmlFor="accountTypeClient">Klient</label>

        <input
          type="radio"
          name="accountType"
          id="accountTypeContractor"
          value="CONTRACTOR"
        />
        <label htmlFor="accountTypeContractor">Kontraktor</label>
        <button type="submit">utworz</button>
      </form>
    </div>
  );
}
