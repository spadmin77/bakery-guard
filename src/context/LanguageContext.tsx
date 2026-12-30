import {useBusinessName} from "../lib/branding";
import React, { createContext, useState, useEffect } from 'react';
import type { Language } from '../translations';
import { translations } from '../translations';
import { storage } from '../lib/storage';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations['en']) => string;
}

export const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    const initLang = async () => {
      const saved = await storage.get<Language>('app_lang');
      if (saved) setLanguageState(saved);
    };
    initLang();
  }, []);

  useEffect(()=>{document.documentElement.lang=language},[language])
  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    storage.set('app_lang', lang);
  };

  const businessName = useBusinessName();
  const t = (key: keyof typeof translations['en']): string => {
    if (key==="bakeryGuard") return businessName;
    return translations[language][key] || translations['en'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};
