import React, { useState } from 'react';
import { 
  Shield, Building2, User, Search, LogOut, 
  ExternalLink, ArrowLeft, ChevronDown, Check, Link2 
} from 'lucide-react';
import { useApp } from '../../lib/store/appStore.tsx';
import { useThemeLanguage } from '../../lib/i18n/ThemeLanguageContext.tsx';
import { ThemeLanguageSwitcher } from './ThemeLanguageSwitcher.tsx';
import { ImovexLogo } from '../common/ImovexLogo.tsx';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string, params?: any) => void;
  onOpenTenantAuth: () => void;
}

export const Header: React.FC<HeaderProps> = ({ currentView, onNavigate, onOpenTenantAuth }) => {
  const {
    tenantProfile,
  } = useApp();
  const { t, theme, isRTL } = useThemeLanguage();

  const [proDropdownOpen, setProDropdownOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  const copyDirectLink = (path: string, label: string) => {
    const fullUrl = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(fullUrl);
    setCopiedLink(label);
    setTimeout(() => setCopiedLink(null), 2500);
  };

  const isProView = currentView === 'agency_dashboard' || currentView === 'admin_dashboard';

  return (
    <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-black/10 dark:border-white/12 transition-colors">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4 min-w-0">
          
          {/* Zone 1: Logo & Titre (1 seul logo) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <button
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2 sm:gap-2.5 group text-left cursor-pointer focus:outline-none shrink-0"
            >
              <ImovexLogo size="sm" className="sm:w-10 sm:h-10 sm:rounded-sm group-hover:scale-105 transition-transform" />
              <div className="flex flex-col">
                <span className="font-luxury text-xl sm:text-2xl font-semibold tracking-tight text-black dark:text-white group-hover:opacity-80 transition-opacity leading-none">
                  {t('brandName')}
                </span>
                <span className="text-[9px] font-mono uppercase tracking-[0.2em] font-medium text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {t('dakarSenegal')}
                </span>
              </div>
            </button>

            {/* Badge de vue actuelle si portail spécifique */}
            {currentView === 'admin_dashboard' && (
              <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-300 text-[11px] font-bold">
                <Shield className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>{t('navAdminPortal')}</span>
              </span>
            )}

            {currentView === 'agency_dashboard' && (
              <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
                <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{t('navAgencyPortal')}</span>
              </span>
            )}
          </div>

          {/* Zone 2: Navigation principale publique */}
          <nav className="hidden md:flex items-center gap-6 text-xs uppercase tracking-[0.12em] font-semibold text-neutral-500 dark:text-neutral-400">
            <button
              onClick={() => onNavigate('home')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                currentView === 'home'
                  ? 'border-black dark:border-white text-black dark:text-white font-bold'
                  : 'border-transparent hover:text-black dark:hover:text-white'
              }`}
            >
              {t('navHome')}
            </button>
            <button
              onClick={() => onNavigate('search')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                currentView === 'search'
                  ? 'border-black dark:border-white text-black dark:text-white font-bold'
                  : 'border-transparent hover:text-black dark:hover:text-white'
              }`}
            >
              {t('navExplore')}
            </button>

            {/* Si l'utilisateur est sur un portail pro, bouton retour direct au site public */}
            {isProView && (
              <button
                onClick={() => onNavigate('search')}
                className="text-xs font-semibold text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 bg-slate-100 dark:bg-neutral-900 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className={`w-3.5 h-3.5 ${isRTL ? 'rotate-180' : ''}`} />
                <span>{t('navBackToPublic')}</span>
              </button>
            )}
          </nav>

          {/* Zone 3: Commandes Droite (Langues, Thème Blanc/Noir, Locataire, Portails Pro) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            
            {/* SÉLECTEUR DE THÈME (NOIR/BLANC) & LANGUE (FR/EN/AR/ES) */}
            <ThemeLanguageSwitcher />

            {/* 1. CONNEXION DIRECTE LOCATAIRE (sur tablette/desktop; sur mobile via barre inférieure) */}
            {tenantProfile ? (
              <button
                onClick={onOpenTenantAuth}
                className="hidden sm:inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 rounded-xl transition-all shadow-2xs cursor-pointer"
                title={t('tenantTabProfile')}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="max-w-[100px] sm:max-w-[140px] truncate">
                  {tenantProfile.fullName.split(' ')[0]}
                </span>
              </button>
            ) : (
              <button
                onClick={onOpenTenantAuth}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-black dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl transition-colors cursor-pointer"
                title={t('tenantModalTitle')}
              >
                <User className="w-3.5 h-3.5 text-black dark:text-white" />
                <span>{t('navTenantLogin')}</span>
              </button>
            )}

            {/* 2. LIENS DIRECTS PORTAILS PAR LIEN */}
            <div className="relative">
              <button
                onClick={() => setProDropdownOpen(!proDropdownOpen)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  isProView 
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600 shadow-xs' 
                    : 'bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-200 border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800'
                }`}
                title={t('proPortalsMenu')}
              >
                <span className="hidden sm:inline">{t('navProPortals')}</span>
                <span className="sm:hidden">Pro</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {proDropdownOpen && (
                <div 
                  className={`absolute mt-2 w-[calc(100vw-1.5rem)] max-w-72 rounded-2xl shadow-xl border p-2 z-50 animate-in fade-in zoom-in-95 duration-150 ${
                    isRTL ? 'left-0' : 'right-0'
                  } ${
                    theme === 'dark'
                      ? 'bg-slate-900 border-slate-700 text-slate-100 shadow-black/80'
                      : 'bg-white border-slate-200 text-slate-900 shadow-slate-300/50'
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-neutral-800">
                    {t('proPortalsDirectTitle')}
                  </div>

                  {/* Lien Espace Agence */}
                  <div className="p-1">
                    <div className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-neutral-900 transition-colors">
                      <button
                        onClick={() => {
                          setProDropdownOpen(false);
                          onNavigate('agency_dashboard');
                        }}
                        className="flex items-center gap-2 text-left flex-1 cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {t('navAgencyPortal')}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-neutral-400 font-mono">
                            {t('proAgencyPath')}
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => copyDirectLink('/espace-agence', 'agence')}
                        title={t('navCopyDirectLink')}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors cursor-pointer"
                      >
                        {copiedLink === 'agence' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Link2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {copiedLink && (
                    <div className="text-[10px] text-center py-1 text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-50 dark:bg-emerald-950/60 rounded-lg mx-1 mt-1">
                      {t('directLinkCopied')}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick CTA */}
            <button
              onClick={() => {
                if (currentView === 'agency_dashboard') {
                  onNavigate('agency_dashboard', { openCreateModal: true });
                } else {
                  onNavigate('search');
                }
              }}
              className="hidden xl:inline-flex px-3 py-1.5 text-xs font-bold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-2xs items-center gap-1.5"
            >
              {currentView === 'agency_dashboard' ? (
                <>
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{t('navPublishListing')}</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  <span>{t('navFindRental')}</span>
                </>
              )}
            </button>

          </div>

        </div>
      </div>
    </header>
  );
};
