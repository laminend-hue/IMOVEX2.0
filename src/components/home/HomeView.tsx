import React, { useState, useMemo } from 'react';
import { ArrowRight, MapPin, ShieldCheck, Building2, Home, Sparkles, BedDouble } from 'lucide-react';
import { Listing } from '../../types/database.ts';
import { useApp } from '../../lib/store/appStore.tsx';
import { useThemeLanguage } from '../../lib/i18n/ThemeLanguageContext.tsx';
import { formatFCFA } from '../../lib/utils/formatters.ts';
import { SearchBar } from '../listings/SearchBar.tsx';
import { ListingCard } from '../listings/ListingCard.tsx';

interface HomeViewProps {
  onSearch: (params: { neighborhoodSlug: string; propertyType: string; maxRent: number | '' }) => void;
  onSelectListing: (listing: Listing) => void;
  onExploreAll: () => void;
  onNavigate?: (view: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onSearch,
  onSelectListing,
  onExploreAll,
  onNavigate,
}) => {
  const { listings, neighborhoods, favoriteIds } = useApp();
  const { t, isRTL } = useThemeLanguage();
  const [quickFilter, setQuickFilter] = useState<string>('all');

  const availableListings = useMemo(
    () => listings.filter((l) => l.status === 'disponible' || l.status === 'reserve'),
    [listings]
  );

  const featuredListing = useMemo(
    () => availableListings.find((l) => l.photos?.[0]?.publicUrl) || availableListings[0] || null,
    [availableListings]
  );

  const filteredHomeListings = useMemo(() => {
    return availableListings
      .filter((l) => {
        if (quickFilter === 'all') return true;
        if (quickFilter === 'favorites') return favoriteIds.includes(l.id);
        if (quickFilter === 'furnished') return l.isFurnished;
        return l.propertyType === quickFilter;
      })
      .slice(0, 6);
  }, [availableListings, quickFilter, favoriteIds]);

  const popularNeighborhoods = neighborhoods.filter((n) => n.isPopular).slice(0, 8);

  const categoryTabs = [
    { id: 'all', label: 'Tout voir', count: availableListings.length },
    ...(favoriteIds.length > 0 ? [{ id: 'favorites', label: '♥ Favoris', count: favoriteIds.length }] : []),
    { id: 'appartement', label: t('typeApartment') },
    { id: 'villa', label: t('typeVilla') },
    { id: 'maison', label: t('typeHouse') },
    { id: 'studio', label: t('typeStudio') },
    { id: 'chambre', label: t('typeRoom') },
    { id: 'furnished', label: t('cardFurnished') },
  ];

  return (
    <div className="w-full max-w-full overflow-x-hidden space-y-10 sm:space-y-16 pb-10 sm:pb-12 transition-colors">
      
      {/* 1. Accueil noble & architectural IMOVEX */}
      <section className="w-full max-w-full overflow-hidden bg-[#faf9f7] dark:bg-black text-black dark:text-white border-b border-black/10 dark:border-white/12 imovex-grid-bg">
        {/* Bandeau d'édition supérieur */}
        <div className="border-b border-black/8 dark:border-white/10 bg-white/85 dark:bg-black/85 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
            <span className="flex items-center gap-2 font-semibold text-black dark:text-white">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-black dark:bg-white" />
              <span>IMOVEX · DAKAR</span>
            </span>
            <span className="hidden md:inline truncate tracking-[0.22em]">ALMADIES · NGOR · MERMOZ · PLATEAU · FANN · SACRÉ-CŒUR</span>
            <span className="font-semibold text-black dark:text-white shrink-0">
              {availableListings.length} RÉSIDENCES VÉRIFIÉES
            </span>
          </div>
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-8 sm:gap-10 px-3.5 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14 lg:px-8 lg:py-20">
          <div className="relative z-10 min-w-0">
            <div className="mb-5 inline-flex items-center gap-2 border border-black/15 dark:border-white/20 bg-white/90 dark:bg-neutral-950 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.2em] font-semibold text-black dark:text-white animate-luxury-rise">
              <MapPin className="h-3 w-3" />
              <span>COLLECTION IMMOBILIÈRE · {t('dakarSenegal')}</span>
            </div>
            <h1 className="font-luxury max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.02em] text-black dark:text-white text-balance sm:text-5xl md:text-6xl lg:text-[4.15rem] animate-luxury-rise">
              {t('heroTitle')}
            </h1>
            <p className="mt-4 sm:mt-6 max-w-xl text-sm leading-7 text-neutral-600 dark:text-neutral-300 sm:text-base animate-luxury-rise-delay-1">
              {t('heroSubtitle')}
            </p>

            <div className="mt-7 sm:mt-9 max-w-2xl rounded-sm bg-white dark:bg-neutral-950 p-2.5 text-black dark:text-white border border-black/15 dark:border-white/20 shadow-[0_24px_50px_-22px_rgba(0,0,0,0.16)] dark:shadow-[0_24px_50px_-22px_rgba(255,255,255,0.08)] sm:p-3 animate-luxury-rise-delay-2">
              <SearchBar onSearch={onSearch} />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300 animate-luxury-rise-delay-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] font-semibold text-neutral-500 dark:text-neutral-400 mr-1">
                {t('heroPopularNeighborhoods')}
              </span>
              {popularNeighborhoods.slice(0, 5).map((n) => (
                <button
                  key={n.id}
                  onClick={() => onSearch({ neighborhoodSlug: n.slug, propertyType: 'all', maxRent: '' })}
                  className="rounded-sm border border-black/15 dark:border-white/20 bg-white/90 dark:bg-neutral-950 px-3 py-1.5 text-xs font-medium text-black dark:text-white transition-all hover:border-black hover:bg-black hover:text-white dark:hover:border-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
                >
                  {n.name}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full min-w-0 max-w-[560px] lg:max-w-none animate-luxury-scale">
            {featuredListing ? (
              <button
                type="button"
                onClick={() => onSelectListing(featuredListing)}
                className="group relative block w-full text-left overflow-hidden rounded-sm border border-black/15 dark:border-white/20 bg-white dark:bg-neutral-950 shadow-[0_30px_65px_-25px_rgba(0,0,0,0.22)] dark:shadow-[0_30px_65px_-25px_rgba(255,255,255,0.08)] cursor-pointer transition-all duration-500 hover:-translate-y-1"
              >
                <div className="px-4 py-3 border-b border-black/10 dark:border-white/12 bg-[#faf9f7] dark:bg-black flex items-center justify-between gap-3 text-[10px] font-mono uppercase tracking-[0.18em]">
                  <span className="font-semibold text-black dark:text-white truncate">
                    N° 01 · SÉLECTION PRIVÉE · {featuredListing.neighborhoodName}
                  </span>
                  <span className="text-neutral-500 dark:text-neutral-400 shrink-0">
                    {featuredListing.propertyType}
                  </span>
                </div>
                <div className="relative overflow-hidden bg-neutral-100 dark:bg-neutral-900">
                  <img
                    src={featuredListing.photos?.[0]?.publicUrl || '/assets/hero-dakar.svg'}
                    alt={featuredListing.title}
                    className="aspect-[1.2/1] w-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                    fetchPriority="high"
                  />
                </div>
                <div className="p-4 sm:p-5 border-t border-black/10 dark:border-white/12 bg-white dark:bg-neutral-950 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-luxury text-lg sm:text-xl font-semibold text-black dark:text-white truncate">
                      {featuredListing.title}
                    </p>
                    <p className="mt-0.5 font-display text-sm sm:text-base font-bold text-black dark:text-white tabular-nums">
                      {formatFCFA(featuredListing.monthlyRent, true)} <span className="text-xs font-normal text-neutral-500">/ mois</span>
                    </p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1.5 rounded-sm bg-black dark:bg-white text-white dark:text-black px-4 py-2.5 text-[10px] font-mono font-bold uppercase tracking-[0.16em] group-hover:opacity-85 transition-opacity">
                    <span>Découvrir</span>
                    <ArrowRight className={`w-3.5 h-3.5 ${isRTL ? 'rotate-180' : ''}`} />
                  </span>
                </div>
              </button>
            ) : (
              <img
                src="/assets/hero-dakar.svg"
                alt="Illustration des immeubles et du littoral de Dakar"
                className="aspect-[1.13/1] w-full rounded-sm object-cover border border-black/15 dark:border-white/20 shadow-[0_30px_65px_-25px_rgba(0,0,0,0.2)]"
                fetchPriority="high"
              />
            )}
          </div>
        </div>
      </section>

      {/* 2. ANNONCES RÉCENTES AVEC FILTRES INSTANTANÉS */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-black/10 dark:border-white/12">
          <div>
            <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
              01 // {t('cardAvailable')}
            </div>
            <h2 className="font-luxury text-3xl sm:text-4xl font-semibold text-black dark:text-white tracking-tight mt-1">
              {t('searchTitle')}
            </h2>
          </div>

          <button
            onClick={onExploreAll}
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-black dark:text-white hover:opacity-70 transition-opacity group cursor-pointer"
          >
            <span>{t('navExplore')} ({availableListings.length})</span>
            <ArrowRight className={`w-4 h-4 group-hover:translate-x-0.5 transition-transform ${isRTL ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Barre ergonomique de filtres en 1 clic */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
          {categoryTabs.map((tab) => {
            const isActive = quickFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setQuickFilter(tab.id)}
                className={`shrink-0 px-3.5 py-2 rounded-sm text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                    : 'bg-white text-neutral-700 border-black/20 hover:border-black dark:bg-black dark:text-neutral-300 dark:border-white/20 dark:hover:border-white'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredHomeListings.length ? filteredHomeListings.map((listing, idx) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              index={idx}
              onClick={() => onSelectListing(listing)}
            />
          )) : (
            <p className="col-span-full rounded-sm border border-dashed border-black/30 p-8 text-center text-sm text-neutral-600 dark:border-white/30 dark:text-neutral-300">
              Aucun bien disponible pour cette catégorie pour le moment.
            </p>
          )}
        </div>

        {availableListings.length > 0 && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={onExploreAll}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-sm bg-black hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 text-white text-xs sm:text-sm font-bold uppercase tracking-wider shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.25)] transition-colors cursor-pointer"
            >
              <span>Voir tout le catalogue ({availableListings.length} biens)</span>
              <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
            </button>
          </div>
        )}
      </section>

      {/* 3. MATRICE DES QUARTIERS POPULAIRES DE DAKAR */}
      <section className="bg-[#faf9f7] dark:bg-black py-12 sm:py-16 border-y border-black/10 dark:border-white/12 transition-colors">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div>
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
                02 // {t('dakarSenegal')}
              </div>
              <h2 className="font-luxury text-3xl sm:text-4xl font-semibold text-black dark:text-white tracking-tight mt-1">
                {t('heroNeighborhoodLabel')}
              </h2>
            </div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
              {t('heroPopularNeighborhoods')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-l border-black/12 dark:border-white/15 bg-white dark:bg-neutral-950">
            {popularNeighborhoods.map((neighborhood, idx) => {
              const count = listings.filter(
                (l) => l.neighborhoodName.toLowerCase().includes(neighborhood.name.toLowerCase()) && l.status === 'disponible'
              ).length;

              return (
                <button
                  key={neighborhood.id}
                  onClick={() => onSearch({ neighborhoodSlug: neighborhood.slug, propertyType: 'all', maxRent: '' })}
                  className="p-4 sm:p-5 border-r border-b border-black/12 dark:border-white/15 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors duration-300 text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-400 dark:text-neutral-500 group-hover:text-neutral-300 dark:group-hover:text-neutral-600 mb-3">
                    <span>{String(idx + 1).padStart(2, '0')}</span>
                    <ArrowRight className={`w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform ${isRTL ? 'rotate-180' : ''}`} />
                  </div>
                  <h3 className="font-luxury text-lg sm:text-xl font-semibold text-black dark:text-white group-hover:text-white dark:group-hover:text-black">
                    {neighborhood.name}
                  </h3>
                  <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-300 dark:group-hover:text-neutral-600 mt-1">
                    {count > 0 ? `${count} ${t('heroPropertiesAvailable')}` : t('heroOnDemand')}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. ENGAGEMENT CITOYEN & PRINCIPE DE FONCTIONNEMENT */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-neutral-950 rounded-sm text-black dark:text-white p-6 sm:p-10 lg:p-12 border border-black/15 dark:border-white/15 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_60px_-24px_rgba(255,255,255,0.06)] transition-colors">
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-black dark:bg-white text-white dark:text-black text-[10px] font-mono uppercase tracking-[0.18em] font-semibold px-3 py-1.5 rounded-sm mb-5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>03 // Made in Senegal · {t('dakarSenegal')}</span>
              </div>

              <h2 className="font-luxury text-2xl sm:text-4xl font-semibold tracking-tight text-black dark:text-white leading-tight">
                IMOVEX est là pour la population — vous aider à trouver un logement, toujours.
              </h2>

              <p className="text-sm text-neutral-700 dark:text-neutral-300 mt-3 leading-relaxed">
                Conçue au Sénégal pour simplifier le quotidien des familles, étudiants et travailleurs, la plateforme IMOVEX s&apos;engage à vous accompagner à chaque étape pour trouver un logement fiable, transparent et adapté à votre budget à Dakar et partout au Sénégal.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-7 border-t border-black/15 dark:border-white/15 pt-6">
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold uppercase tracking-widest text-black dark:text-white">
                    [01]
                  </div>
                  <h4 className="font-display text-sm font-bold text-black dark:text-white">{t('navExplore')}</h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('searchSearchPlaceholder')}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold uppercase tracking-widest text-black dark:text-white">
                    [02]
                  </div>
                  <h4 className="font-display text-sm font-bold text-black dark:text-white">{t('reqModalTitle')}</h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('reqModalSubtitle')}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold uppercase tracking-widest text-black dark:text-white">
                    [03]
                  </div>
                  <h4 className="font-display text-sm font-bold text-black dark:text-white">{t('detailAvailableNow')}</h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('confirmSuccessSubtitle')}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-neutral-950 rounded-sm border border-black/20 dark:border-white/20 p-3">
              <img
                src="/assets/brand/made-in-senegal-imovex.jpg"
                alt="Made in Senegal — IMOVEX Dakar (www.imovex.site)"
                className="w-full h-auto rounded-sm object-cover"
                loading="lazy"
              />
              <div className="pt-2.5 px-1 flex items-center justify-between text-[11px] font-mono font-bold text-neutral-700 dark:text-neutral-300">
                <span>MADE IN SENEGAL · DAKAR</span>
                <span>IMOVEX.SITE</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FAQ LOCATAIRES & DEVENIR AGENCE PARTENAIRE */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* FAQ Locataires */}
          <div className="bg-white dark:bg-black rounded-sm border border-black/20 dark:border-white/20 p-6 space-y-4">
            <div className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
              04 // INFORMATIONS
            </div>
            <h3 className="font-display text-xl font-bold text-black dark:text-white tracking-tight">
              Questions fréquentes — Locataires
            </h3>
            <div className="divide-y divide-black/10 dark:divide-white/15 border-t border-black/10 dark:border-white/15 text-xs leading-relaxed">
              <div className="py-3.5">
                <div className="font-bold text-black dark:text-white">Comment planifier une visite ?</div>
                <p className="text-neutral-600 dark:text-neutral-400 mt-1">
                  Ouvrez le bien de votre choix, cliquez sur « Planifier une visite » et indiquez vos coordonnées. Votre demande est immédiatement transmise pour organiser le rendez-vous.
                </p>
              </div>
              <div className="py-3.5">
                <div className="font-bold text-black dark:text-white">Les annonces sont-elles vérifiées ?</div>
                <p className="text-neutral-600 dark:text-neutral-400 mt-1">
                  Oui, seules les agences validées par l’administration IMOVEX peuvent publier des logements sur la plateforme.
                </p>
              </div>
              <div className="pt-3.5">
                <div className="font-bold text-black dark:text-white">Mes données personnelles sont-elles protégées ?</div>
                <p className="text-neutral-600 dark:text-neutral-400 mt-1">
                  Vos informations sont protégées conformément à la Loi sénégalaise CDP n° 2008-12 et ne sont jamais revendues.
                </p>
              </div>
            </div>
          </div>

          {/* Devenir Agence Partenaire */}
          <div className="bg-black dark:bg-neutral-950 text-white rounded-sm border border-black dark:border-white/30 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm border border-white/25 text-white text-[10px] font-mono font-bold uppercase tracking-[0.16em]">
                <Building2 className="w-3.5 h-3.5" />
                <span>05 // Agences immobilières</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Publiez vos biens sur IMOVEX
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Rejoignez le réseau d’agences vérifiées à Dakar. Chaque partenaire dispose d’un espace privé sécurisé pour publier ses biens, gérer les disponibilités en temps réel et recevoir des demandes qualifiées.
              </p>
              <ul className="space-y-2 text-xs font-mono text-neutral-200 pt-2">
                <li>[01] Espace personnel isolé par agence</li>
                <li>[02] Suivi réel des vues par appartement et villa</li>
                <li>[03] Validation rapide par l’administration</li>
              </ul>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('agency_dashboard')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-sm bg-white hover:bg-neutral-200 text-black text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <span>Accéder à l’Espace Agence</span>
                <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
