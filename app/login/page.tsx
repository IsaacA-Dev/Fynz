import type { Metadata } from "next";
import { AuthContainer } from "@/components/login/auth-container";
import { AuthIntro } from "@/components/login/auth-intro";
import { LoginForm } from "@/components/login/login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión · Fynz",
  description:
    "Entra a Fynz y conoce cuánto puedes gastar hoy sin descuidar tus próximos pagos.",
};

export default function LoginPage() {
  return (
    <AuthContainer
      intro={
        <AuthIntro
          eyebrow="Disponible Real"
          title="Cuánto puedes gastar hoy, sin descuidar tus próximos pagos."
          description="Fynz resta los pagos que ya tienes por delante y te muestra cuánto queda libre, con su fecha."
        />
      }
    >
      <LoginForm />
    </AuthContainer>
  );
}
