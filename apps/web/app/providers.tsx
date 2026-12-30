"use client";

import { NextIntlClientProvider } from "next-intl";
import { createContext, useContext, useEffect, useState } from "react";
import en from "../messages/en.json";
import te from "../messages/te.json";

type Language = "en" | "te";
type LanguageContextValue = { language: Language; setLanguage: (value: Language) => void };
const LanguageContext = createContext<LanguageContextValue | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("civicpulse-language");
    if (saved === "te") setLanguage("te");
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    window.localStorage.setItem("civicpulse-language", language);
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      <NextIntlClientProvider locale={language} timeZone="Asia/Kolkata" messages={language === "en" ? en : te}>
        {children}
      </NextIntlClientProvider>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("Language provider is missing");
  return context;
}
