import { useState, useEffect } from "react";
import authClient from "./lib/auth-client";
import "./AddListing.css";
import ListingForm from "./components/ListingForm.js";
import AuthForm from "./components/AuthForm.js";
import { useNavigate } from "react-router-dom";

export default function AddListing() {
  const [showAuthForm, setShowAuthForm] = useState(false);
  const { data: session } = authClient.useSession();
  const isLoggedIn = !!session?.user;
  const isAuthFormVisible = showAuthForm && !isLoggedIn;
  const navigate = useNavigate();

  useEffect(() => {
    if (session?.user.accountType === "CONTRACTOR") {
      navigate("/", { replace: true });
    }
  }, [session, navigate]);

  return (
    <div>
      <ListingForm
        isVisible={!isAuthFormVisible}
        isLoggedIn={isLoggedIn}
        onNextStep={() => setShowAuthForm(true)}
      />

      {isAuthFormVisible && (
        <AuthForm
          onBack={() => setShowAuthForm(false)}
          initialMode={"register"}
        />
      )}
    </div>
  );
}
