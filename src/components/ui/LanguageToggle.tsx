import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { vibrateShort } from '../../lib/haptics';

export const LanguageToggle: React.FC = () => {
  const { language, setLanguage } = useLanguage();

  const cycleLanguage = () => {
    const langs: ('en' | 'am' | 'om')[] = ['en', 'am', 'om'];
    const nextIndex = (langs.indexOf(language) + 1) % langs.length;
    setLanguage(langs[nextIndex]);
  };

  return (
    <button type="button" aria-label="Language"
      onClick={() => { vibrateShort(); cycleLanguage(); }}
      className="group flex items-center gap-1 sm:gap-2 bg-primary/10 hover:bg-primary/20 dark:bg-primary/20 dark:hover:bg-primary/30 px-2 py-1 sm:px-3 sm:py-2 rounded-full border border-primary/20 transition-all active:scale-95 focus:outline-none"
    >
      <div className="flex items-center gap-1 sm:gap-2">
        <span className="material-symbols-outlined text-primary text-[16px] sm:text-[18px]">language</span>
        <span className="text-xs sm:text-sm font-black text-primary uppercase">
          {language === 'am' ? 'AM' : language === 'om' ? 'OR' : 'EN'}
        </span>
      </div>
    </button>
  );
};
