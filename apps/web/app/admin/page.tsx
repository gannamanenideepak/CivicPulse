"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LanguageSwitch } from "../components/language-switch";
import { apiFetch } from "../lib/api";
import { signOut, useProtected } from "../lib/use-protected";

type Summary = { citizens: number; cities: number; demo_wards: number; demo_bins: number; complaints: number };

export default function AdminPage() {
  const t = useTranslations("admin");
  const common = useTranslations("common");
  const { user, loading } = useProtected("admin");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!user) return;
    apiFetch("/admin/summary")
      .then(async (response) => {
        if (!response.ok) throw new Error("Summary unavailable");
        setSummary((await response.json()) as Summary);
      })
      .catch(() => setError(true));
  }, [user]);

  if (loading || !user) return <main className="page-shell"><p>{common("loading")}</p></main>;

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div className="hero-top">
          <Link className="eyebrow" href="/">CivicPulse</Link>
          <LanguageSwitch />
        </div>
        <h1>{t("title")}</h1>
        <p className="subtitle">{t("intro")}</p>
        {error && <p role="alert">{t("summaryError")}</p>}
        {summary && (
          <div className="stats-grid">
            {([
              ["citizens", summary.citizens],
              ["cities", summary.cities],
              ["demoWards", summary.demo_wards],
              ["demoBins", summary.demo_bins],
              ["complaints", summary.complaints],
            ] as const).map(([key, value]) => (
              <div className="stat" key={key}><strong>{value}</strong><span>{t(key)}</span></div>
            ))}
          </div>
        )}
        <p className="field-hint">{t("dataNote")}</p>
        <button className="link-button" type="button" onClick={signOut}>{common("signOut")}</button>
      </section>
    </main>
  );
}
