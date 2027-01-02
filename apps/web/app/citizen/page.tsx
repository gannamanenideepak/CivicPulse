"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent } from "react";
import { LanguageSwitch } from "../components/language-switch";
import { apiFetch } from "../lib/api";
import { signOut, useProtected } from "../lib/use-protected";
import { useLanguage } from "../providers";

type City = { slug: string; name_en: string; name_te: string; boundary_verified: boolean };

export default function CitizenPage() {
  const t = useTranslations("citizen");
  const common = useTranslations("common");
  const { language } = useLanguage();
  const { user, loading } = useProtected("citizen");
  const [cities, setCities] = useState<City[]>([]);
  const [error, setError] = useState(false);
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (!user) return;
    apiFetch("/catalog")
      .then(async (response) => {
        if (!response.ok) throw new Error("Catalog unavailable");
        const result = (await response.json()) as { cities: City[] };
        setCities(result.cities);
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
        <p className="subtitle">{t("welcome", { email: user.email })}</p>
        <p>{t("intro")}</p>
        <Link className="primary-button action-link" href="/">{t("newReport")}</Link>
        <Link className="text-link" href="/citizen/report">{t("resumeReport")}</Link>
        <form className="auth-form" onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const code = reference.trim().toUpperCase();
          if (/^CP-\d{6,}$/.test(code)) window.location.assign(`/citizen/complaints/${code}`);
        }}>
          <label htmlFor="reference">{t("findReport")}</label>
          <input id="reference" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="CP-000001" maxLength={30} />
          <button className="map-consent-button" type="submit">{t("openReport")}</button>
        </form>
        <h2>{t("cities")}</h2>
        {error && <p role="alert">{t("catalogError")}</p>}
        <ul className="city-list">
          {cities.map((city) => (
            <li key={city.slug}>
              <strong>{language === "te" ? city.name_te : city.name_en}</strong>
              {!city.boundary_verified && <span>{t("unverified")}</span>}
            </li>
          ))}
        </ul>
        <button className="link-button" type="button" onClick={signOut}>{common("signOut")}</button>
      </section>
    </main>
  );
}
