"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { LanguageSwitch } from "../components/language-switch";
import { apiFetch, type User } from "../lib/api";

export default function LoginPage() {
  const t = useTranslations("login");
  const common = useTranslations("common");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch(mode === "login" ? "/auth/login" : "/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        setError(response.status === 409 ? t("exists") : response.status === 401 ? t("invalid") : response.status === 422 ? t("validation") : t("server"));
        return;
      }
      const user = (await response.json()) as User;
      window.location.assign(user.role === "admin" ? "/admin" : "/citizen");
    } catch {
      setError(t("server"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="hero-card auth-card">
        <div className="hero-top">
          <Link className="eyebrow" href="/">CivicPulse</Link>
          <LanguageSwitch />
        </div>
        <h1>{t("title")}</h1>
        <p className="subtitle">{t("subtitle")}</p>
        <form onSubmit={submit} className="auth-form">
          <label htmlFor="email">{t("email")}</label>
          <input id="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="password">{t("password")}</label>
          <input id="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} />
          <p className="field-hint">{t("passwordHint")}</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? common("loading") : t(mode === "login" ? "signIn" : "register")}</button>
        </form>
        <button className="link-button" type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
          {t(mode === "login" ? "switchToRegister" : "switchToLogin")}
        </button>
      </section>
    </main>
  );
}
