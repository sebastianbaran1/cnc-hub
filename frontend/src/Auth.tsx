import AuthForm from "./components/AuthForm";
import authClient from "./lib/auth-client";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";

export default function Auth() {
  const { data: session, isPending } = authClient.useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (session?.user) {
      navigate("/", { replace: true });
    }
  }, [session, navigate]);

  if (isPending || session?.user) {
    return null;
  }

  return <AuthForm allowContractor initialMode="login" />;
}
