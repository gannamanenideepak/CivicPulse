"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { LanguageSwitch } from "./components/language-switch";
import { apiFetch } from "./lib/api";
import { useLanguage } from "./providers";

const IssueMap = dynamic(() => import("./components/issue-map").then((module) => module.IssueMap), { ssr: false });

type Point = { lat: number; lon: number };
type Bin = { id: string; lat: number; lon: number; status: string; distance_m: number; is_demo: boolean };
type LocationResult = {
  coverage: "verified" | "demo" | "unsupported";
  city: string | null;
  city_name_en: string | null;
  city_name_te: string | null;
  ward: string | null;
  ward_name_en: string | null;
  ward_name_te: string | null;
  bins: Bin[];
  nearest_bin: Bin | null;
};
type Place = { area: string | null; city: string | null };

export default function HomePage() {
  const { language } = useLanguage();
  const t = useTranslations("entry");
  const [state, setState] = useState<"idle" | "waiting" | "ready" | "error">("idle");
  const [point, setPoint] = useState<Point | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [coverage, setCoverage] = useState<LocationResult | null>(null);
  const [lookupError, setLookupError] = useState(false);
  const [demoCity, setDemoCity] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [mapConsent, setMapConsent] = useState(false);
  const requestId = useRef(0);

  async function resolvePoint(nextPoint: Point, demo: string | null) {
    const id = ++requestId.current;
    setPoint(nextPoint);
    setCoverage(null);
    setLookupError(false);
    setConfirmed(false);
    try {
      const params = new URLSearchParams({ lat: String(nextPoint.lat), lon: String(nextPoint.lon) });
      if (demo) params.set("demo_city", demo);
      const response = await apiFetch(`/locations/resolve?${params}`);
      if (!response.ok) throw new Error("Location lookup failed");
      const result = (await response.json()) as LocationResult;
      if (id === requestId.current) setCoverage(result);
    } catch {
      if (id === requestId.current) setLookupError(true);
    }
  }

  function requestLocation() {
    if (!navigator.geolocation) {
      setState("error");
      return;
    }
    setState("waiting");
    setPoint(null);
    setPlace(null);
    setDemoCity(null);
    setMapConsent(false);
    setCoverage(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const current = { lat: coords.latitude, lon: coords.longitude };
        setAccuracy(coords.accuracy);
        setState("ready");
        void resolvePoint(current, null);
        try {
          const params = new URLSearchParams({ lat: String(current.lat), lon: String(current.lon), lang: language });
          const response = await fetch(`/api/place?${params}`, { cache: "no-store" });
          if (response.ok) setPlace((await response.json()) as Place);
        } catch { /* Place names are optional; coverage uses PostGIS. */ }
      },
      () => setState("error"),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  async function startDemo(city: string) {
    try {
      const response = await apiFetch(`/locations/demo?city=${encodeURIComponent(city)}`);
      if (!response.ok) throw new Error("Demo unavailable");
      const sample = (await response.json()) as Point;
      setDemoCity(city);
      setPlace(null);
      void resolvePoint(sample, city);
    } catch { setLookupError(true); }
  }

  const cityName = coverage && (language === "te" ? coverage.city_name_te : coverage.city_name_en);
  const wardName = coverage && (language === "te" ? coverage.ward_name_te : coverage.ward_name_en);
  const placeLabel = place && [place.area, place.city].filter(Boolean).join(", ");

  function continueToReport() {
    if (!point || !coverage || coverage.coverage === "unsupported" || lookupError) return;
    sessionStorage.setItem("civicpulse-report-point", JSON.stringify({ ...point, demo_city: demoCity, city: coverage.city, ward: coverage.ward }));
    window.location.assign("/citizen/report");
  }

  return (
    <main className="page-shell">
      <section className="hero-card location-card">
        <div className="hero-top"><p className="eyebrow">CivicPulse</p><LanguageSwitch /></div>
        <h1>{t("title")}</h1>
        <p className="subtitle">{t("subtitle")}</p>
        <button className="primary-button" onClick={requestLocation} disabled={state === "waiting"}>{t("button")}</button>
        <div className="location-result" role="status" aria-live="polite">
          {state === "idle" && <p>{t("permission")}</p>}
          {state === "waiting" && <p>{t("waiting")}</p>}
          {state === "error" && <p>{t("denied")}</p>}
          {state === "ready" && point && (
            <>
              {placeLabel && !demoCity && <p className="place-name">{t("near")} {placeLabel}</p>}
              <p>{t("accuracy", { metres: Math.round(accuracy ?? 0) })}</p>
              {lookupError && <p className="form-error">{t("lookupError")}</p>}
              {coverage?.coverage === "unsupported" && <p>{t("soon")}</p>}
              {coverage?.coverage === "demo" && <p className="demo-banner">{t("demoBanner")}</p>}
              {coverage?.coverage === "verified" && <p>{t("pilot")}</p>}
              {cityName && <p><strong>{t("city")}:</strong> {cityName}</p>}
              {wardName && <p><strong>{t("ward")}:</strong> {wardName}</p>}
              <p className="coverage-note">{t("mapHint")}</p>
              {!demoCity && !mapConsent && (
                <button type="button" className="map-consent-button" onClick={() => setMapConsent(true)}>{t("loadMap")}</button>
              )}
              <IssueMap key={`${demoCity ?? "live"}-${demoCity || mapConsent ? "tiles" : "blank"}`}
                point={point} bins={coverage?.bins ?? []}
                onMove={(moved) => void resolvePoint(moved, demoCity)} binLabel={t("bin")}
                mapLabel={t("mapLabel")} showTiles={Boolean(demoCity || mapConsent)} />
              {!demoCity && !mapConsent && <p className="coverage-note">{t("mapPrivacy")}</p>}
              {coverage?.nearest_bin && <p>{t("nearestBin", { metres: coverage.nearest_bin.distance_m })} {coverage.nearest_bin.is_demo && t("sampleBin")}</p>}
              <button className="primary-button" disabled={!coverage || coverage.coverage === "unsupported" || lookupError}
                onClick={() => setConfirmed(true)}>{t("confirmPin")}</button>
              {confirmed && <>
                <p className="place-name">{coverage?.coverage === "demo" ? t("demoConfirmed") : t("confirmed")}</p>
                <button className="primary-button" type="button" onClick={continueToReport}>{t("startReport")}</button>
              </>}
              {process.env.NODE_ENV === "development" && !demoCity && (
                <div className="demo-actions"><p>{t("demoIntro")}</p>
                  <button onClick={() => void startDemo("ghmc-hyderabad")}>{t("sampleHyderabad")}</button>
                  <button onClick={() => void startDemo("vijayawada")}>{t("sampleVijayawada")}</button>
                </div>
              )}
            </>
          )}
        </div>
        <Link className="text-link" href="/login">{t("account")}</Link>
      </section>
    </main>
  );
}
