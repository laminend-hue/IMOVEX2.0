import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Globe, Check, ChevronDown } from 'lucide-react';
import { useThemeLanguage } from '../../lib/i18n/ThemeLanguageContext.tsx';
import { Language } from '../../lib/i18n/translations.ts';

const LANGUAGES: { code: Language; name: string; nativeName: string; flag: string }[] = [
  { code: 'fr', name: 'Français', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'ar', name: 'Arabe', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'es', name: 'Espagnol', nativeName: 'Español', flag: '🇪🇸' },
];

export const ThemeLanguageSwitcher: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { language, setLanguage, theme, toggleTheme, t, isRTL } = useThemeLanguage();
  const [isLangOpen, setIsLangOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close language dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLangObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      
      {/* 1. SÉLECTEUR DE COULEUR (BLANC / NOIR) */}
      <button
        onClick={toggleTheme}
        className={`boing-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border text-[11px] font-mono uppercase tracking-[0.12em] font-medium cursor-pointer ${
          theme === 'dark'
            ? 'bg-black hover:bg-neutral-900 text-white border-white/20'
            : 'bg-white hover:bg-[#faf9f7] text-black border-black/15'
        }`}
        title={theme === 'dark' ? `${t('themeWhite')} (Mode Clair)` : `${t('themeBlack')} (Mode Sombre)`}
        aria-label={t('themeToggle')}
      >
        {theme === 'dark' ? (
          <>
            <Moon className="w-3.5 h-3.5 text-white" />
            {!compact && <span className="hidden sm:inline">{t('themeBlack')}</span>}
          </>
        ) : (
          <>
            <Sun className="w-3.5 h-3.5 text-black" />
            {!compact && <span className="hidden sm:inline">{t('themeWhite')}</span>}
          </>
        )}
      </button>

      {/* 2. SÉLECTEUR DE LANGUE (FR, EN, AR, ES) */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsLangOpen(!isLangOpen)}
          className={`boing-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border text-[11px] font-mono uppercase tracking-[0.12em] font-medium cursor-pointer ${
            theme === 'dark'
              ? 'bg-black hover:bg-neutral-900 text-white border-white/20'
              : 'bg-white hover:bg-[#faf9f7] text-black border-black/15'
          }`}
          title={t('languageSelect')}
          aria-haspopup="true"
          aria-expanded={isLangOpen}
        >
          <Globe className="w-3.5 h-3.5 opacity-80" />
          <span className="font-semibold">
            {currentLangObj.code}
          </span>
          <ChevronDown className="w-3 h-3 opacity-55" />
        </button>

        {isLangOpen && (
          <div
            className={`absolute mt-2 w-48 rounded-sm shadow-xl border p-1.5 z-50 animate-boing-pop ${
              isRTL ? 'left-0' : 'right-0'
            } ${
              theme === 'dark'
                ? 'bg-black border-white/20 text-white shadow-black/80'
                : 'bg-white border-black/15 text-black shadow-black/10'
            }`}
          >
            <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em] text-neutral-400">
              {t('languageSelect')}
            </div>

            <div className="space-y-0.5 mt-1">
              {LANGUAGES.map((lang) => {
                const isSelected = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code);
                      setIsLangOpen(false);
                    }}
                    className={`boing-btn w-full flex items-center justify-between px-2.5 py-2 rounded-sm text-xs font-medium cursor-pointer text-left ${
                      isSelected
                        ? theme === 'dark'
                          ? 'bg-white text-black font-semibold'
                          : 'bg-black text-white font-semibold'
                        : theme === 'dark'
                        ? 'hover:bg-neutral-900 text-neutral-300'
                        : 'hover:bg-[#faf9f7] text-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase opacity-70 w-5">{lang.code}</span>
                      <div className="flex flex-col">
                        <span className="leading-tight">{lang.nativeName}</span>
                        {lang.name !== lang.nativeName && (
                          <span className={`text-[10px] ${theme === 'dark' ? 'text-slate-400' : 'text-slate-400'}`}>
                            {lang.name}
                          </span>
                        )}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
