"use client";

import { useLanguage } from "../providers";

export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="language-switch" aria-label="Website language">
      <button type="button" aria-label="English" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>English</button>
      <button type="button" aria-label="తెలుగు" aria-pressed={language === "te"} onClick={() => setLanguage("te")}>తెలుగు</button>
    </div>
  );
}
