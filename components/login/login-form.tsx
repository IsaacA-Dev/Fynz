"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  MailCheck,
  Play,
} from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";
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
import { solicitarRecuperacion } from "@/lib/acciones-servidor";
import { esEmailValido, normalizarEmail } from "@/lib/utils/email";
import { traducirErrorAuth } from "@/lib/utils/errores-auth";
import { AuthViews, type AuthView } from "./auth-views";

type ModoAuth = "login" | "registro" | "recuperar";

function PanelAuth({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <>
      <CardHeader className="items-start gap-1.5 px-5 pb-3 pt-4 text-left sm:px-6 sm:pb-4 sm:pt-6">
        <p className="text-eyebrow uppercase text-brand">{eyebrow}</p>
        <h2
          data-auth-focus
          tabIndex={-1}
          className="text-[1.375rem] font-semibold tracking-tight text-fg outline-none sm:text-2xl"
        >
          {title}
        </h2>
        <CardDescription className="max-w-[36ch] text-pretty">
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5 pb-4 sm:px-6 sm:pb-5">
        {children}
      </CardContent>

      {footer ? (
        <CardFooter className="justify-center px-5 pb-4 pt-0 sm:px-6 sm:pb-5 sm:pt-1">
          {footer}
        </CardFooter>
      ) : (
        <div className="pb-4 sm:pb-5" />
      )}
    </>
  );
}

function EnlaceModo({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex min-h-10 items-center justify-center gap-1 rounded-panel px-2 text-sm transition-colors duration-200 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/80 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised disabled:pointer-events-none disabled:opacity-60"
    >
      {children}
    </button>
  );
}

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

function FormularioCredenciales({
  modo,
  email,
  password,
  emailError,
  passwordError,
  errorFormulario,
  loading,
  verPassword,
  onEmail,
  onPassword,
  onTogglePassword,
  onSubmit,
  onRecuperar,
}: {
  modo: "login" | "registro";
  email: string;
  password: string;
  emailError: string;
  passwordError: string;
  errorFormulario: string;
  loading: boolean;
  verPassword: boolean;
  onEmail: (valor: string) => void;
  onPassword: (valor: string) => void;
  onTogglePassword: () => void;
  onSubmit: (evento: FormEvent) => void;
  onRecuperar?: () => void;
}) {
  const esLogin = modo === "login";

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-busy={loading || undefined}
      className="space-y-3.5 sm:space-y-4"
    >
      {errorFormulario && (
        <div className="auth-message">
          <Alert
            variant="danger"
            title={
              esLogin
                ? "No pudimos iniciar sesión"
                : "No pudimos crear tu cuenta"
            }
          >
            {errorFormulario}
          </Alert>
        </div>
      )}

      <FormField
        label="Correo electrónico"
        error={emailError}
        required
        className="auth-field"
      >
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="tu@email.com"
          value={email}
          onChange={(evento) => onEmail(evento.target.value)}
          invalid={Boolean(emailError)}
          className="auth-input h-11"
          required
        />
      </FormField>

      <FormField
        label="Contraseña"
        error={passwordError}
        hint={esLogin ? undefined : "Al menos 6 caracteres."}
        required
        className="auth-field"
      >
        <Input
          type={verPassword ? "text" : "password"}
          autoComplete={esLogin ? "current-password" : "new-password"}
          placeholder="••••••••"
          value={password}
          onChange={(evento) => onPassword(evento.target.value)}
          minLength={6}
          invalid={Boolean(passwordError)}
          className="auth-input h-11"
          trailingAction={
            <BotonVerPassword
              visible={verPassword}
              nombre="contraseña"
              onToggle={onTogglePassword}
            />
          }
          required
        />
      </FormField>

      {esLogin && onRecuperar && (
        <div className="-mt-2 flex justify-end sm:-mt-1">
          <button
            type="button"
            onClick={onRecuperar}
            disabled={loading}
            className="-my-1 inline-flex min-h-10 items-center rounded-panel px-1 text-xs font-medium text-fg-muted transition-colors duration-200 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/80 disabled:pointer-events-none disabled:opacity-60"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>
      )}

      <Button type="submit" size="lg" loading={loading} className="w-full">
        {loading
          ? esLogin
            ? "Iniciando sesión…"
            : "Creando cuenta…"
          : esLogin
            ? "Iniciar sesión"
            : "Crear cuenta"}
      </Button>
    </form>
  );
}

function FormularioRecuperacion({
  email,
  emailError,
  errorFormulario,
  loading,
  onEmail,
  onSubmit,
}: {
  email: string;
  emailError: string;
  errorFormulario: string;
  loading: boolean;
  onEmail: (valor: string) => void;
  onSubmit: (evento: FormEvent) => void;
}) {
  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-busy={loading || undefined}
      className="space-y-3.5 sm:space-y-4"
    >
      {errorFormulario && (
        <div className="auth-message">
          <Alert variant="danger" title="No pudimos enviar el enlace">
            {errorFormulario}
          </Alert>
        </div>
      )}

      <FormField
        label="Correo electrónico"
        error={emailError}
        required
        className="auth-field"
      >
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="tu@email.com"
          value={email}
          onChange={(evento) => onEmail(evento.target.value)}
          invalid={Boolean(emailError)}
          className="auth-input h-11"
          required
        />
      </FormField>

      <Button type="submit" size="lg" loading={loading} className="w-full">
        {loading ? "Enviando enlace…" : "Enviar enlace"}
      </Button>
    </form>
  );
}

export function LoginForm() {
  const [modo, setModo] = useState<ModoAuth>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [errorFormulario, setErrorFormulario] = useState("");
  const [loading, setLoading] = useState(false);
  const [verPassword, setVerPassword] = useState(false);
  const [recuperacionEnviada, setRecuperacionEnviada] = useState(false);
  const [registroPendiente, setRegistroPendiente] = useState(false);
  const [emailEnviado, setEmailEnviado] = useState("");

  const router = useRouter();
  const { addToast } = useToast();

  const limpiarMensajes = () => {
    setEmailError("");
    setPasswordError("");
    setErrorFormulario("");
  };

  const cambiarModo = (siguiente: ModoAuth) => {
    if (loading || siguiente === modo) return;
    setModo(siguiente);
    limpiarMensajes();
    setRecuperacionEnviada(false);
    setRegistroPendiente(false);
    setVerPassword(false);
  };

  const volverALogin = () => {
    if (loading) return;
    setModo("login");
    limpiarMensajes();
    setRecuperacionEnviada(false);
    setRegistroPendiente(false);
    setVerPassword(false);
    setEmailEnviado("");
  };

  const cambiarEmail = (valor: string) => {
    setEmail(valor);
    if (emailError) setEmailError("");
    if (errorFormulario) setErrorFormulario("");
  };

  const cambiarPassword = (valor: string) => {
    setPassword(valor);
    if (passwordError) setPasswordError("");
    if (errorFormulario) setErrorFormulario("");
  };

  const handleSubmit = async (evento: FormEvent) => {
    evento.preventDefault();
    if (loading) return;

    setErrorFormulario("");
    setEmailError("");
    setPasswordError("");

    const emailNormalizado = normalizarEmail(email);

    if (!esEmailValido(emailNormalizado)) {
      setEmailError("Escribe un correo válido, ej. nombre@dominio.com");
      return;
    }

    if (modo === "recuperar") {
      setLoading(true);
      try {
        const resultado = await solicitarRecuperacion(emailNormalizado);
        if (!resultado.ok) {
          setErrorFormulario(resultado.error);
          return;
        }
        setEmailEnviado(emailNormalizado);
        setRecuperacionEnviada(true);
      } catch {
        setErrorFormulario(
          "No pudimos enviar el enlace. Inténtalo de nuevo en un momento."
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (password.length < 6) {
      setPasswordError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setLoading(true);

    try {
      // Se instancia dentro del handler para que /login pueda prerenderizarse
      // sin necesitar las variables de Supabase en tiempo de compilación.
      const supabase = createBrowserSupabase();

      if (modo === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailNormalizado,
          password,
        });

        if (error) {
          setErrorFormulario(traducirErrorAuth(error));
          return;
        }

        addToast("Bienvenido de nuevo", "success");
        router.push("/");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: emailNormalizado,
          password,
        });

        if (error) {
          setErrorFormulario(traducirErrorAuth(error));
          return;
        }

        if (data.session) {
          addToast("Cuenta creada. Bienvenido a Fynz", "success");
          router.push("/");
          router.refresh();
          return;
        }

        setEmailEnviado(emailNormalizado);
        setPassword("");
        setRegistroPendiente(true);
      }
    } catch {
      setErrorFormulario(
        "No pudimos conectar. Revisa tu conexión e inténtalo de nuevo."
      );
    } finally {
      setLoading(false);
    }
  };

  const vistaActiva = registroPendiente
    ? "registro-pendiente"
    : recuperacionEnviada
      ? "recuperar-enviado"
      : modo;

  const vistas: AuthView[] = [
    {
      id: "login",
      content: (
        <PanelAuth
          eyebrow="Acceso"
          title="Inicia sesión"
          description="Vuelve a tu Disponible Real de hoy."
          footer={
            <EnlaceModo
              onClick={() => cambiarModo("registro")}
              disabled={loading}
            >
              <span className="text-fg-subtle">¿No tienes cuenta?</span>
              <span className="font-medium text-brand">Crea una</span>
            </EnlaceModo>
          }
        >
          <FormularioCredenciales
            modo="login"
            email={email}
            password={password}
            emailError={emailError}
            passwordError={passwordError}
            errorFormulario={errorFormulario}
            loading={loading}
            verPassword={verPassword}
            onEmail={cambiarEmail}
            onPassword={cambiarPassword}
            onTogglePassword={() => setVerPassword((valor) => !valor)}
            onSubmit={handleSubmit}
            onRecuperar={() => cambiarModo("recuperar")}
          />
        </PanelAuth>
      ),
    },
    {
      id: "registro",
      content: (
        <PanelAuth
          eyebrow="Nueva cuenta"
          title="Crea tu cuenta"
          description="En un minuto sabrás cuánto puedes gastar hoy."
          footer={
            <EnlaceModo
              onClick={() => cambiarModo("login")}
              disabled={loading}
            >
              <span className="text-fg-subtle">¿Ya tienes cuenta?</span>
              <span className="font-medium text-brand">Inicia sesión</span>
            </EnlaceModo>
          }
        >
          <FormularioCredenciales
            modo="registro"
            email={email}
            password={password}
            emailError={emailError}
            passwordError={passwordError}
            errorFormulario={errorFormulario}
            loading={loading}
            verPassword={verPassword}
            onEmail={cambiarEmail}
            onPassword={cambiarPassword}
            onTogglePassword={() => setVerPassword((valor) => !valor)}
            onSubmit={handleSubmit}
          />
        </PanelAuth>
      ),
    },
    {
      id: "recuperar",
      content: (
        <PanelAuth
          eyebrow="Recuperación"
          title="Recuperar contraseña"
          description="Escribe el correo con el que entras a Fynz y te enviaremos un enlace."
          footer={
            <EnlaceModo
              onClick={() => cambiarModo("login")}
              disabled={loading}
            >
              <span className="font-medium text-brand">
                Volver a iniciar sesión
              </span>
            </EnlaceModo>
          }
        >
          <FormularioRecuperacion
            email={email}
            emailError={emailError}
            errorFormulario={errorFormulario}
            loading={loading}
            onEmail={cambiarEmail}
            onSubmit={handleSubmit}
          />
        </PanelAuth>
      ),
    },
    {
      id: "registro-pendiente",
      content: (
        <PanelAuth
          eyebrow="Casi listo"
          title="Revisa tu correo"
          description="Confirma tu cuenta para entrar a Fynz y ver tu Disponible Real."
          footer={
            <EnlaceModo onClick={() => setRegistroPendiente(false)}>
              <span className="font-medium text-brand">Usar otro correo</span>
            </EnlaceModo>
          }
        >
          <div className="space-y-4">
            <Alert
              variant="success"
              icon={<MailCheck className="size-4" />}
              title="Enlace enviado"
            >
              Enviamos un enlace de confirmación a{" "}
              <span className="break-all font-medium text-fg">
                {emailEnviado || "tu correo"}
              </span>
              . Revisa también la carpeta de spam.
            </Alert>

            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={volverALogin}
            >
              Volver a iniciar sesión
            </Button>
          </div>
        </PanelAuth>
      ),
    },
    {
      id: "recuperar-enviado",
      content: (
        <PanelAuth
          eyebrow="Recuperación"
          title="Revisa tu correo"
          description="Si esa dirección tiene una cuenta, te enviaremos un enlace para restablecer la contraseña."
          footer={
            <EnlaceModo onClick={() => setRecuperacionEnviada(false)}>
              <span className="font-medium text-brand">Usar otro correo</span>
            </EnlaceModo>
          }
        >
          <div className="space-y-4">
            <Alert
              variant="success"
              icon={<MailCheck className="size-4" />}
              title="Solicitud recibida"
            >
              Si{" "}
              <span className="break-all font-medium text-fg">
                {emailEnviado || "tu correo"}
              </span>{" "}
              tiene una cuenta, el enlace llegará en unos minutos. Revisa también
              la carpeta de spam.
            </Alert>

            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={volverALogin}
            >
              Volver a iniciar sesión
            </Button>
          </div>
        </PanelAuth>
      ),
    },
  ];

  return (
    <Card className="w-full overflow-hidden border-line/90 bg-surface-raised shadow-lift">
      <AuthViews active={vistaActiva} views={vistas} />

      <div className="border-t border-line/80 bg-surface-muted/50 p-1.5 sm:p-2">
        <Link
          href="/demo"
          className="group flex min-h-12 items-center gap-3 rounded-panel px-2.5 py-2 transition-colors duration-200 hover:bg-brand-softer active:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/80 sm:min-h-14"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <Play className="size-3.5 translate-x-px fill-current" aria-hidden />
          </span>

          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-fg">
              Probar demo sin cuenta
            </span>
            <span className="block text-xs leading-relaxed text-fg-muted">
              El panel completo, con datos de ejemplo.
            </span>
          </span>

          <ArrowRight
            className="size-4 shrink-0 text-fg-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand group-focus-visible:translate-x-0.5"
            aria-hidden
          />
        </Link>
      </div>
    </Card>
  );
}
