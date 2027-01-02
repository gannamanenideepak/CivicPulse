"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent } from "react";
import { LanguageSwitch } from "../../components/language-switch";
import { apiFetch } from "../../lib/api";
import { useProtected } from "../../lib/use-protected";

type PendingPoint = { lat: number; lon: number; demo_city: string | null; city: string; ward: string };
type Submitted = { id: string; reference_code: string; is_demo: boolean };

async function encodeImage(file: File): Promise<{ image_base64: string; image_mime: string }> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error("photo");
  }
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error("photo"); }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("photo");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob || blob.size > 5 * 1024 * 1024) throw new Error("photo");
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("photo"));
    reader.readAsDataURL(blob);
  });
  return { image_base64: dataUrl.split(",")[1], image_mime: "image/jpeg" };
}

export default function ReportPage() {
  const t = useTranslations("report");
  const common = useTranslations("common");
  const { user, loading } = useProtected("citizen");
  const [point, setPoint] = useState<PendingPoint | null>(null);
  const [category, setCategory] = useState("other");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<Submitted | null>(null);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("civicpulse-report-point");
      if (!stored) return;
      const parsed = JSON.parse(stored) as PendingPoint;
      if (Number.isFinite(parsed.lat) && Number.isFinite(parsed.lon) && parsed.city && parsed.ward) setPoint(parsed);
    } catch { /* Invalid browser state requires a fresh location confirmation. */ }
  }, []);
  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!point || (!file && !description.trim())) { setError(t("needEvidence")); return; }
    setReviewing(true);
  }

  async function submit() {
    if (!point || busy) return;
    setBusy(true);
    setError("");
    try {
      const image = file ? await encodeImage(file) : {};
      const response = await apiFetch("/complaints", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...point, category, description: description.trim(), ...image }),
      });
      if (!response.ok) {
        setError(response.status === 403 || response.status === 409 ? t("coverageError") : t("submitError"));
        return;
      }
      const result = (await response.json()) as Submitted;
      setSubmitted(result);
      sessionStorage.removeItem("civicpulse-report-point");
    } catch (caught) {
      setError(caught instanceof Error && caught.message === "photo" ? t("photoError") : t("submitError"));
    } finally { setBusy(false); }
  }

  if (loading || !user) return <main className="page-shell"><p>{common("loading")}</p></main>;
  return <main className="page-shell"><section className="hero-card report-card">
    <div className="hero-top"><Link className="eyebrow" href="/">CivicPulse</Link><LanguageSwitch /></div>
    {submitted ? <>
      <h1>{t("success")}</h1>
      <p className="reference-code">{submitted.reference_code}</p>
      {submitted.is_demo && <p className="demo-banner">{t("demoWarning")}</p>}
      <p>{t("saved")}</p>
      <Link className="primary-button action-link" href={`/citizen/complaints/${submitted.reference_code}`}>{t("view")}</Link>
    </> : !point ? <>
      <h1>{t("title")}</h1><p>{t("missingLocation")}</p>
      <Link className="primary-button action-link" href="/">{t("chooseLocation")}</Link>
    </> : <>
      <h1>{reviewing ? t("reviewTitle") : t("title")}</h1>
      {point.demo_city && <p className="demo-banner">{t("demoWarning")}</p>}
      <p className="field-hint">{t("location", { city: point.city, ward: point.ward })}</p>
      {!reviewing ? <form className="auth-form" onSubmit={review}>
        <label htmlFor="category">{t("category")}</label>
        <select id="category" value={category} onChange={(event) => setCategory(event.target.value)}>
          {(["other", "garbage", "full_bin", "road", "drainage", "streetlight"] as const).map((value) =>
            <option key={value} value={value}>{t(`categories.${value}`)}</option>)}
        </select>
        <label htmlFor="photo">{t("photo")}</label>
        <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        {preview && <img className="photo-preview" src={preview} alt={t("previewAlt")} />}
        <label htmlFor="description">{t("description")}</label>
        <textarea id="description" maxLength={2000} rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder={t("descriptionHint")} />
        <p className="field-hint">{t("optionalHint")}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit">{t("review")}</button>
      </form> : <div className="review-panel">
        <p><strong>{t("category")}:</strong> {t(`categories.${category}`)}</p>
        <p><strong>{t("description")}:</strong> {description || t("none")}</p>
        {preview && <img className="photo-preview" src={preview} alt={t("previewAlt")} />}
        <p>{t("confirmLocation")}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions"><button type="button" className="map-consent-button" onClick={() => setReviewing(false)}>{t("edit")}</button>
          <button type="button" className="primary-button" disabled={busy} onClick={() => void submit()}>{busy ? common("loading") : t("submit")}</button></div>
      </div>}
    </>}
  </section></main>;
}
