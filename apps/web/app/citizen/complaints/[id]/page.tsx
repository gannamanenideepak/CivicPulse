"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LanguageSwitch } from "../../../components/language-switch";
import { apiFetch } from "../../../lib/api";
import { useProtected } from "../../../lib/use-protected";

type Complaint = { id: string; reference_code: string; category: string; description: string | null; status: string; city: string; ward: string | null; is_demo: boolean; media_id: string | null; events: { status: string; created_at: string }[] };

export default function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useProtected("citizen");
  const t = useTranslations("report");
  const common = useTranslations("common");
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!user || !id) return;
    let active = true;
    apiFetch(`/complaints/${encodeURIComponent(id)}`).then(async (response) => {
      if (!response.ok) throw new Error("unavailable");
      const result = (await response.json()) as Complaint;
      if (!active) return;
      setComplaint(result);
      if (result.media_id) {
        const media = await apiFetch(`/complaints/${result.id}/media/${result.media_id}`);
        if (media.ok && active) setPhoto(URL.createObjectURL(await media.blob()));
      }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [user, id]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  if (loading || !user) return <main className="page-shell"><p>{common("loading")}</p></main>;
  return <main className="page-shell"><section className="hero-card report-card">
    <div className="hero-top"><Link className="eyebrow" href="/citizen">CivicPulse</Link><LanguageSwitch /></div>
    <h1>{t("detailTitle")}</h1>
    {error && <p className="form-error" role="alert">{t("notFound")}</p>}
    {complaint && <>
      <p className="reference-code">{complaint.reference_code}</p>
      {complaint.is_demo && <p className="demo-banner">{t("demoWarning")}</p>}
      <p><strong>{t("status")}:</strong> {complaint.status}</p>
      <p><strong>{t("locationLabel")}:</strong> {complaint.city} / {complaint.ward}</p>
      <p><strong>{t("category")}:</strong> {t(`categories.${complaint.category}`)}</p>
      {complaint.description && <p>{complaint.description}</p>}
      {photo && <img className="photo-preview" src={photo} alt={t("previewAlt")} />}
      <h2>{t("timeline")}</h2>
      <ol>{complaint.events.map((event, index) => <li key={index}>{event.status} — {new Date(event.created_at).toLocaleString()}</li>)}</ol>
    </>}
    <Link className="text-link" href="/citizen">{common("home")}</Link>
  </section></main>;
}
