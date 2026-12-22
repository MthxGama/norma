"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function formatAuthError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("rate limit")) {
    return "Limite de envio de e-mails do plano gratuito do Supabase atingido (2/hora). Aguarde alguns minutos ou entre usando a aba E-mail e Senha.";
  }
  if (lower.includes("code verifier")) {
    return "Abra o link mágico no mesmo navegador e perfil onde você solicitou o acesso (ou use a aba E-mail e Senha).";
  }
  if (lower.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos.";
  }
  if (raw === "auth_callback_failed") {
    return "Link de acesso inválido ou expirado. Solicite um novo link no mesmo navegador ou entre com E-mail e Senha.";
  }
  return raw;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/app";
  const callbackError = searchParams.get("error");

  const [mode, setMode] = useState<"magic" | "password">("password");
  const [passwordAction, setPasswordAction] = useState<"signin" | "signup">(
    "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [step, setStep] = useState<"email" | "verify">("email");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    callbackError ? formatAuthError(callbackError) : null,
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/app";

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (error) {
        setErrorMsg(formatAuthError(error.message));
        return;
      }

      setStep("verify");
      setInfoMsg(
        "Link mágico enviado! Clique no link no seu e-mail usando este mesmo navegador (ou informe o código de 6 dígitos se habilitado).",
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? formatAuthError(err.message) : "Erro ao enviar link.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otpToken.trim(),
        type: "email",
      });

      if (error) {
        setErrorMsg("Código inválido ou expirado. Tente novamente.");
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao verificar código OTP.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const normalizedEmail = email.trim().toLowerCase();

      if (passwordAction === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) {
          setErrorMsg(formatAuthError(error.message));
          return;
        }
        router.push(safeNext);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          },
        });
        if (error) {
          setErrorMsg(formatAuthError(error.message));
          return;
        }
        if (data.session) {
          router.push(safeNext);
          router.refresh();
          return;
        }
        setInfoMsg(
          "Conta criada! Confirme o e-mail recebido para liberar o acesso.",
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? formatAuthError(err.message) : "Erro ao autenticar.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6">
      {/* Seletor de método */}
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-full bg-surface-muted p-1">
        <button
          type="button"
          onClick={() => {
            setMode("password");
            setErrorMsg(null);
          }}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            mode === "password"
              ? "bg-navy text-white"
              : "text-navy/70 hover:text-navy"
          }`}
        >
          E-mail e Senha
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("magic");
            setErrorMsg(null);
          }}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            mode === "magic"
              ? "bg-navy text-white"
              : "text-navy/70 hover:text-navy"
          }`}
        >
          Link Mágico / OTP
        </button>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-[16px] bg-navy p-4 text-xs font-medium text-lime">
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="mb-4 rounded-[16px] bg-lime/35 p-4 text-xs font-medium text-navy">
          {infoMsg}
        </div>
      )}

      {mode === "password" ? (
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email-pw"
              className="block text-xs font-semibold text-navy/75"
            >
              E-mail
            </label>
            <input
              id="email-pw"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@empresa.com.br"
              className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy outline-none focus:border-denim focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-navy/75"
            >
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy outline-none focus:border-denim focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-between rounded-full bg-navy py-2 pr-2 pl-6 text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.02] disabled:opacity-50"
          >
            <span>
              {loading
                ? "Autenticando..."
                : passwordAction === "signin"
                  ? "Entrar na Área do Cliente"
                  : "Criar conta e entrar"}
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime text-navy">
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setPasswordAction((prev) =>
                prev === "signin" ? "signup" : "signin",
              )
            }
            className="w-full text-center text-xs font-semibold text-denim underline underline-offset-4 hover:text-navy"
          >
            {passwordAction === "signin"
              ? "Ainda não tem senha? Criar conta"
              : "Já possui conta? Entrar"}
          </button>
        </form>
      ) : step === "email" ? (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-navy/75"
            >
              E-mail de acesso
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@empresa.com.br"
              className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy outline-none focus:border-denim focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-between rounded-full bg-navy py-2 pr-2 pl-6 text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.02] disabled:opacity-50"
          >
            <span>{loading ? "Enviando..." : "Enviar link mágico / código"}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime text-navy">
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
            </span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <label
              htmlFor="otp"
              className="block text-xs font-semibold text-navy/75"
            >
              Código OTP (6 dígitos, opcional)
            </label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              required
              maxLength={6}
              value={otpToken}
              onChange={(e) => setOtpToken(e.target.value)}
              placeholder="000000"
              className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] text-navy tabular-nums outline-none focus:border-denim focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-lime px-6 py-3.5 text-sm font-semibold text-navy transition-all duration-200 hover:scale-[1.02] hover:bg-accent-hover disabled:opacity-50"
          >
            {loading ? "Validando..." : "Confirmar código e entrar"}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("email");
              setOtpToken("");
              setInfoMsg(null);
            }}
            className="w-full text-center text-xs font-semibold text-denim underline underline-offset-4 hover:text-navy"
          >
            Usar outro e-mail
          </button>
        </form>
      )}
    </div>
  );
}
