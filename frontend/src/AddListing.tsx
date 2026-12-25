import { useState } from "react";
import authClient from "./lib/auth-client";
import "./AddListing.css";
import ListingForm from "./components/ListingForm.js";
import AuthForm from "./components/AuthForm.js";

export default function AddListing() {
  const [showAuthForm, setShowAuthForm] = useState(false);
  const { data: session } = authClient.useSession();
  const isLoggedIn = !!session?.user;
  const isAuthFormVisible = showAuthForm && !isLoggedIn;

  return (
    <div>
      <ListingForm
        isVisible={!isAuthFormVisible}
        isLoggedIn={isLoggedIn}
        onNextStep={() => setShowAuthForm(true)}
      />

      {isAuthFormVisible && <AuthForm onBack={() => setShowAuthForm(false)} />}
    </div>
  );
}
