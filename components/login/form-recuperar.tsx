"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cambiarContrasena } from "@/lib/acciones-servidor";

function BotonVerPassword({
  visible,
  nombre,
  onToggle,
}: {
  visible: boolean;
  nombre: string;
  onToggle: () => void;
}) {
  const Icono = visible ? EyeOff : Eye;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`${visible ? "Ocultar" : "Mostrar"} ${nombre}`}
      aria-pressed={visible}
      className="flex size-10 items-center justify-center rounded-panel text-fg-subtle transition-colors duration-200 hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/80"
    >
      <Icono className="size-4" aria-hidden />
    </button>
  );
}

export function FormRecuperar({
  errorInicial,
}: {
  errorInicial: string | null;
}) {
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [errorFormulario, setErrorFormulario] = useState("");
  const [loading, setLoading] = useState(false);
  const [verNueva, setVerNueva] = useState(false);
  const [verConfirmacion, setVerConfirmacion] = useState(false);
  const { addToast } = useToast();
  const router = useRouter();

  const valido = contrasena.length >= 8 && contrasena === confirmacion;

  const errorConfirmacion =
    contrasena !== "" && confirmacion !== "" && !valido
      ? contrasena.length < 8
        ? "La contraseña debe tener al menos 8 caracteres."
        : "Las contraseñas no coinciden."
      : undefined;

  const handleSubmit = async (evento: FormEvent) => {
    evento.preventDefault();
    if (loading || !valido) return;

    setErrorFormulario("");
    setLoading(true);

    try {
      const resultado = await cambiarContrasena(contrasena);
      if (!resultado.ok) {
        setErrorFormulario(resultado.error);
        return;
      }

      addToast(
        "Contraseña actualizada. Ya puedes iniciar sesión.",
        "success"
      );
      router.push("/login");
    } catch {
      setErrorFormulario(
        "No pudimos guardar la contraseña. Inténtalo de nuevo."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full overflow-hidden border-line/90 bg-surface-raised shadow-lift">
      <CardHeader className="items-start gap-1.5 px-5 pb-3 pt-4 text-left sm:px-6 sm:pb-4 sm:pt-6">
        <p className="text-eyebrow uppercase text-brand">Recuperación</p>
        <h2 className="text-[1.375rem] font-semibold tracking-tight text-fg sm:text-2xl">
          {errorInicial
            ? "El enlace no es válido"
            : "Elige una nueva contraseña"}
        </h2>
        <CardDescription className="max-w-[36ch] text-pretty">
          {errorInicial
            ? "Pide un enlace nuevo desde el inicio de sesión."
            : "Mínimo 8 caracteres. La usaremos la próxima vez que entres."}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5 pb-4 sm:px-6 sm:pb-5">
        {errorInicial ? (
          <Alert
            variant="danger"
            title="No pudimos restablecer la contraseña"
          >
            {errorInicial}
          </Alert>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            aria-busy={loading || undefined}
            className="space-y-3.5 sm:space-y-4"
          >
            {errorFormulario && (
              <div className="auth-message">
                <Alert
                  variant="danger"
                  title="No pudimos restablecer la contraseña"
                >
                  {errorFormulario}
                </Alert>
              </div>
            )}

            <FormField
              label="Nueva contraseña"
              hint="Mínimo 8 caracteres."
              required
              className="auth-field"
            >
              <Input
                type={verNueva ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                value={contrasena}
                onChange={(evento) => {
                  setContrasena(evento.target.value);
                  if (errorFormulario) setErrorFormulario("");
                }}
                minLength={8}
                className="auth-input h-11"
                trailingAction={
                  <BotonVerPassword
                    visible={verNueva}
                    nombre="nueva contraseña"
                    onToggle={() => setVerNueva((valor) => !valor)}
                  />
                }
                required
              />
            </FormField>

            <FormField
              label="Confirma la contraseña"
              error={errorConfirmacion}
              required
              className="auth-field"
            >
              <Input
                type={verConfirmacion ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirmacion}
                onChange={(evento) => setConfirmacion(evento.target.value)}
                minLength={8}
                invalid={Boolean(errorConfirmacion)}
                className="auth-input h-11"
                trailingAction={
                  <BotonVerPassword
                    visible={verConfirmacion}
                    nombre="confirmación de contraseña"
                    onToggle={() => setVerConfirmacion((valor) => !valor)}
                  />
                }
                required
              />
            </FormField>

            <Button
              type="submit"
              size="lg"
              loading={loading}
              disabled={!valido}
              className="w-full"
            >
              {loading ? "Guardando contraseña…" : "Guardar contraseña"}
            </Button>
          </form>
        )}
      </CardContent>

      <CardFooter className="justify-center px-5 pb-4 pt-0 sm:px-6 sm:pb-5 sm:pt-1">
        <Link
          href="/login"
          className="inline-flex min-h-10 items-center justify-center rounded-panel px-2 text-sm font-medium text-brand transition-colors duration-200 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/80 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
        >
          Volver al inicio de sesión
        </Link>
      </CardFooter>
    </Card>
  );
}
