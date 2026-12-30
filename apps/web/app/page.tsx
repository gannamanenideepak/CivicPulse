"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LanguageSwitch } from "./components/language-switch";
import { useLanguage } from "./providers";

type Place = { area: string | null; city: string | null };
type LocationError = "unsupported" | "denied" | "unavailable" | "notConfigured";

function isPilotCity(city: string | null) {
  return city !== null && /hyderabad|హైదరాబాద్|vijayawada|విజయవాడ/i.test(city);
}

export default function HomePage() {
  const { language } = useLanguage();
  const t = useTranslations("entry");
  const [state, setState] = useState<"idle" | "waiting" | "naming" | "ready" | "error">("idle");
  const [place, setPlace] = useState<Place | null>(null);
  const [error, setError] = useState<LocationError | null>(null);

  function requestLocation() {
    if (!navigator.geolocation) {
      setError("unsupported");
      setState("error");
      return;
    }
    setPlace(null);
    setError(null);
    setState("waiting");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        setState("naming");
        try {
          const params = new URLSearchParams({
            lat: String(coords.latitude),
            lon: String(coords.longitude),
            lang: language,
          });
          const response = await fetch(`/api/place?${params}`, { cache: "no-store" });
          if (response.status === 503) {
            setError("notConfigured");
            setState("error");
            return;
          }
          if (!response.ok) throw new Error("Place lookup failed");
          const result = (await response.json()) as Place;
          if (!result.area && !result.city) throw new Error("No place name");
          setPlace(result);
          setState("ready");
        } catch {
          setError("unavailable");
          setState("error");
        }
      },
      () => {
        setError("denied");
        setState("error");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  const placeLabel = place && [place.area, place.city].filter(Boolean).join(", ");

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div className="hero-top">
          <p className="eyebrow">CivicPulse</p>
          <LanguageSwitch />
        </div>
        <h1>{t("title")}</h1>
        <p className="subtitle">{t("subtitle")}</p>
        <button className="primary-button" onClick={requestLocation} disabled={state === "waiting" || state === "naming"}>
          {t("button")}
        </button>
        <div className="location-result" role="status" aria-live="polite">
          {state === "idle" && <p>{t("permission")}</p>}
          {state === "waiting" && <p>{t("waiting")}</p>}
          {state === "naming" && <p>{t("naming")}</p>}
          {state === "error" && error && <p>{t(error)}</p>}
          {state === "ready" && place && (
            <>
              <p className="place-name">{t("near")} {placeLabel}</p>
              <p>{isPilotCity(place.city) ? t("pilot") : t("soon")}</p>
              <p className="coverage-note">{t("coverage")}</p>
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{t("attribution")}</a>
            </>
          )}
        </div>
        <Link className="text-link" href="/login">{t("account")}</Link>
      </section>
    </main>
  );
}
