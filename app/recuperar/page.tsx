import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { AuthContainer } from "@/components/login/auth-container";
import { AuthIntro } from "@/components/login/auth-intro";
import { FormRecuperar } from "@/components/login/form-recuperar";

export const metadata: Metadata = {
  title: "Nueva contraseña · Fynz",
  description:
    "Elige una contraseña nueva y vuelve a tu Disponible Real en Fynz.",
};

export default async function Recuperar({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  if (!code) {
    redirect("/login");
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  return (
    <AuthContainer
      intro={
        <AuthIntro
          eyebrow={error ? "Enlace caducado" : "Nueva contraseña"}
          title={
            error ? "Pide un enlace nuevo." : "Vuelve a tu Disponible Real."
          }
          description={
            error
              ? "Los enlaces de recuperación caducan. Vuelve al inicio de sesión y solicita otro."
              : "Elige una contraseña nueva y sigue donde lo dejaste. No cambia nada de lo que ya registraste."
          }
        />
      }
    >
      <FormRecuperar
        errorInicial={
          error
            ? "El enlace expiró o no es válido. Solicita uno nuevo desde el inicio de sesión."
            : null
        }
      />
    </AuthContainer>
  );
}
