import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Info, LoaderCircle, MessagesSquare, PlayCircle, Shapes } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { FieldError } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLogin, useSession, useSignup } from "@/hooks/use-data";
import { DEMO_ACCOUNT } from "@/mocks/catalog";
import { ServiceError } from "@/services";

type Mode = "login" | "signup";
type Field = "name" | "email" | "password";

function safeRedirect(value: string | undefined) {
  // Only allow in-app paths, never another site.
  if (value && value.startsWith("/") && !value.startsWith("//")) return value;
  return "/dashboard";
}

function validate(mode: Mode, values: Record<Field, string>) {
  const errors: Partial<Record<Field, string>> = {};
  if (mode === "signup" && values.name.trim().length < 2) errors.name = "Tell us your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter an email address like name@example.com.";
  }
  if (!values.password) errors.password = "Enter your password.";
  else if (mode === "signup" && values.password.length < 8) {
    errors.password = "Use at least 8 characters for your password.";
  }
  return errors;
}

export function AuthPage({ mode, redirect }: { mode: Mode; redirect?: string | undefined }) {
  const navigate = useNavigate();
  const session = useSession();
  const login = useLogin();
  const signup = useSignup();
  const pending = login.isPending || signup.isPending;
  const id = useId();
  const [values, setValues] = useState<Record<Field, string>>({
    name: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const target = safeRedirect(redirect);

  // Already signed in when arriving here: go straight to the workspace. A sign-in made on this
  // page navigates from its own success handler, so it must not trigger a second navigation.
  const justSignedIn = login.isPending || login.isSuccess || signup.isPending || signup.isSuccess;
  useEffect(() => {
    if (session.data && !justSignedIn) void navigate({ to: target, replace: true });
  }, [session.data, justSignedIn, navigate, target]);

  const update = (field: Field, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = validate(mode, values);
    setErrors(found);
    setFormError(null);
    const first = (Object.keys(found) as Field[])[0];
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    const onError = (error: Error) => {
      if (error instanceof ServiceError && error.field) {
        setErrors({ [error.field]: error.message });
        document.getElementById(`${id}-${error.field}`)?.focus();
      } else {
        setFormError(error.message);
      }
    };
    const onSuccess = (result: { name: string }) => {
      toast.success(
        mode === "login" ? `Welcome back, ${result.name.split(" ")[0]}` : "Your account is ready",
      );
      void navigate({ to: target });
    };
    if (mode === "login") {
      login.mutate(
        { email: values.email.trim(), password: values.password },
        { onSuccess, onError },
      );
    } else {
      signup.mutate(
        { name: values.name.trim(), email: values.email.trim(), password: values.password },
        { onSuccess, onError },
      );
    }
  };

  const fillDemo = () => {
    setValues((current) => ({
      ...current,
      email: DEMO_ACCOUNT.email,
      password: DEMO_ACCOUNT.password,
    }));
    setErrors({});
    setFormError(null);
  };

  const describedBy = (field: Field) => (errors[field] ? `${id}-${field}-error` : undefined);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-3">
          <Brand to="/" />
          <ThemeToggle />
        </div>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "login"
              ? "Log in to open your workflows."
              : "Start building agent workflows in minutes. No credit card."}
          </p>

          {mode === "login" ? (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-sm">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Demo account</p>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  {DEMO_ACCOUNT.email} · {DEMO_ACCOUNT.password}
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={fillDemo}>
                Fill it in
              </Button>
            </div>
          ) : null}

          <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
            {formError ? (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
              >
                {formError}
              </p>
            ) : null}
            {mode === "signup" ? (
              <div>
                <Label htmlFor={`${id}-name`}>Your name</Label>
                <Input
                  id={`${id}-name`}
                  className="mt-1.5 h-11"
                  autoComplete="name"
                  value={values.name}
                  onChange={(event) => update("name", event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={describedBy("name")}
                />
                <FieldError id={`${id}-name-error`}>{errors.name}</FieldError>
              </div>
            ) : null}
            <div>
              <Label htmlFor={`${id}-email`}>Email</Label>
              <Input
                id={`${id}-email`}
                type="email"
                className="mt-1.5 h-11"
                autoComplete="email"
                placeholder="name@example.com"
                value={values.email}
                onChange={(event) => update("email", event.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={describedBy("email")}
              />
              <FieldError id={`${id}-email-error`}>{errors.email}</FieldError>
            </div>
            <div>
              <Label htmlFor={`${id}-password`}>Password</Label>
              <div className="relative mt-1.5">
                <Input
                  id={`${id}-password`}
                  type={showPassword ? "text" : "password"}
                  className="h-11 pr-11"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={values.password}
                  onChange={(event) => update("password", event.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    describedBy("password") ??
                    (mode === "signup" ? `${id}-password-hint` : undefined)
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {mode === "signup" && !errors.password ? (
                <p id={`${id}-password-hint`} className="mt-1.5 text-xs text-muted-foreground">
                  At least 8 characters.
                </p>
              ) : null}
              <FieldError id={`${id}-password-error`}>{errors.password}</FieldError>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={pending}>
              {pending ? <LoaderCircle className="animate-spin" /> : null}
              {mode === "login"
                ? pending
                  ? "Logging in…"
                  : "Log in"
                : pending
                  ? "Creating account…"
                  : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "login" ? "New to Sedata.AI? " : "Already have an account? "}
            <Link
              to={mode === "login" ? "/signup" : "/login"}
              search={redirect ? { redirect } : {}}
              className="font-semibold text-primary hover:underline"
            >
              {mode === "login" ? "Create an account" : "Log in"}
            </Link>
          </p>
        </main>
        <p className="text-center text-xs text-muted-foreground">
          Demo only — accounts are stored in this browser and passwords are never saved.
        </p>
      </div>

      <aside className="relative hidden overflow-hidden bg-auth-panel text-auth-panel-foreground lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div
          className="pointer-events-none absolute -right-24 top-10 size-96 rounded-full bg-primary/50 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-10 size-72 rounded-full bg-coral/30 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-md">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
            A clear view of every agent, every step.
          </h2>
          <ul className="mt-8 space-y-5">
            {[
              {
                icon: MessagesSquare,
                title: "Describe the task",
                text: "Plain words in, a workflow out.",
              },
              {
                icon: Shapes,
                title: "Shape it visually",
                text: "Drag steps, connect apps, set the rules.",
              },
              {
                icon: PlayCircle,
                title: "Watch it run",
                text: "See each handoff and the final result live.",
              },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-auth-panel-foreground/10 ring-1 ring-auth-panel-foreground/15">
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold">{item.title}</span>
                  <span className="text-sm text-auth-panel-foreground/65">{item.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
