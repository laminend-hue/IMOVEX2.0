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
      
      {/* 1. Accueil et recherche */}
      <section className="w-full max-w-full overflow-hidden bg-white dark:bg-black text-black dark:text-white border-b border-neutral-200 dark:border-neutral-800">
        <div className="mx-auto grid max-w-7xl items-center gap-6 sm:gap-8 px-3.5 pb-8 pt-6 sm:px-6 sm:pb-14 sm:pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:px-8 lg:py-20">
          <div className="relative z-10 min-w-0">
            <div className="mb-4 sm:mb-5 inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-black px-3 py-1 text-xs font-semibold text-black dark:text-neutral-200">
              <MapPin className="h-3.5 w-3.5 text-black dark:text-white" />
              <span>{t('dakarSenegal')}</span>
            </div>
            <h1 className="max-w-2xl text-2xl font-bold leading-[1.12] tracking-[-0.03em] text-black dark:text-white text-balance sm:text-4xl md:text-5xl lg:text-6xl">
              {t('heroTitle')}
            </h1>
            <p className="mt-3 sm:mt-5 max-w-xl text-sm leading-6 sm:leading-7 text-neutral-600 dark:text-neutral-300 sm:text-base">
              {t('heroSubtitle')}
            </p>

            <div className="mt-6 sm:mt-8 max-w-2xl rounded-2xl bg-white dark:bg-black p-2 text-black dark:text-white border border-neutral-300 dark:border-neutral-700 shadow-xs sm:p-3">
              <SearchBar onSearch={onSearch} />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs text-neutral-600 dark:text-neutral-300">
              <span className="font-semibold text-black dark:text-white">{t('heroPopularNeighborhoods')}</span>
              {popularNeighborhoods.slice(0, 5).map((n) => (
                <button
                  key={n.id}
                  onClick={() => onSearch({ neighborhoodSlug: n.slug, propertyType: 'all', maxRent: '' })}
                  className="rounded-full border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-black dark:text-neutral-200 transition-colors hover:border-black hover:bg-black hover:text-white dark:hover:border-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
                >
                  {n.name}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full min-w-0 max-w-[560px] lg:max-w-none">
            {featuredListing ? (
              <button
                type="button"
                onClick={() => onSelectListing(featuredListing)}
                className="group relative block w-full text-left overflow-hidden rounded-2xl sm:rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 cursor-pointer"
              >
                <img
                  src={featuredListing.photos?.[0]?.publicUrl || '/assets/hero-dakar.svg'}
                  alt={featuredListing.title}
                  className="aspect-[1.15/1] w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  fetchPriority="high"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 sm:p-6 text-white">
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-300">
                        À la une · {featuredListing.neighborhoodName}
                      </p>
                      <p className="mt-1 text-sm sm:text-base font-bold truncate">
                        {featuredListing.title}
                      </p>
                      <p className="mt-0.5 text-xs sm:text-sm font-extrabold text-white tabular-nums">
                        {formatFCFA(featuredListing.monthlyRent, true)} / mois
                      </p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white text-black px-3 py-1.5 text-xs font-bold group-hover:bg-neutral-200 transition-colors">
                      <span>Visiter</span>
                      <ArrowRight className={`w-3.5 h-3.5 ${isRTL ? 'rotate-180' : ''}`} />
                    </span>
                  </div>
                </div>
              </button>
            ) : (
              <img
                src="/assets/hero-dakar.svg"
                alt="Illustration des immeubles et du littoral de Dakar"
                className="aspect-[1.13/1] w-full rounded-2xl object-cover border border-neutral-200 dark:border-neutral-800 sm:rounded-3xl"
                fetchPriority="high"
              />
            )}
          </div>
        </div>
      </section>

      {/* 2. ANNONCES RÉCENTES AVEC FILTRES INSTANTANÉS */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {t('cardAvailable')}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white tracking-tight mt-1">
              {t('searchTitle')}
            </h2>
          </div>

          <button
            onClick={onExploreAll}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-black dark:text-white hover:opacity-70 transition-opacity group cursor-pointer"
          >
            <span>{t('navExplore')} ({availableListings.length})</span>
            <ArrowRight className={`w-4 h-4 group-hover:translate-x-0.5 transition-transform ${isRTL ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Barre ergonomique de filtres en 1 clic */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5 scrollbar-none">
          {categoryTabs.map((tab) => {
            const isActive = quickFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setQuickFilter(tab.id)}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                    : 'bg-white text-neutral-700 border-neutral-300 hover:border-black dark:bg-black dark:text-neutral-300 dark:border-neutral-700 dark:hover:border-white'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredHomeListings.length ? filteredHomeListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onClick={() => onSelectListing(listing)}
            />
          )) : (
            <p className="col-span-full rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
              Aucun bien disponible pour cette catégorie pour le moment.
            </p>
          )}
        </div>

        {availableListings.length > 0 && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={onExploreAll}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-black hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <span>Voir tout le catalogue ({availableListings.length} biens)</span>
              <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
            </button>
          </div>
        )}
      </section>

      {/* 3. QUARTIERS POPULAIRES DE DAKAR */}
      <section className="bg-white dark:bg-black/60 py-10 sm:py-12 border-y border-neutral-200 dark:border-neutral-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <div className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {t('dakarSenegal')}
            </div>
            <h2 className="text-2xl font-extrabold text-black dark:text-white tracking-tight mt-1">
              {t('heroNeighborhoodLabel')}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              {t('heroPopularNeighborhoods')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {popularNeighborhoods.map((neighborhood) => {
              const count = listings.filter(
                (l) => l.neighborhoodName.toLowerCase().includes(neighborhood.name.toLowerCase()) && l.status === 'disponible'
              ).length;

              return (
                <button
                  key={neighborhood.id}
                  onClick={() => onSearch({ neighborhoodSlug: neighborhood.slug, propertyType: 'all', maxRent: '' })}
                  className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-black hover:border-black dark:hover:border-white transition-all text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 text-black dark:text-white mb-1">
                    <MapPin className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Dakar</span>
                  </div>
                  <h3 className="text-sm font-bold text-black dark:text-white">
                    {neighborhood.name}
                  </h3>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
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
        <div className="bg-neutral-50 dark:bg-black rounded-2xl text-black dark:text-white p-5 sm:p-8 lg:p-10 border border-neutral-200 dark:border-neutral-800 transition-colors">
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-black dark:text-white text-xs font-semibold px-3 py-1 rounded-md mb-4">
                <ShieldCheck className="w-4 h-4" />
                <span>Made in Senegal · {t('dakarSenegal')}</span>
              </div>

              <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-black dark:text-white">
                IMOVEX est là pour la population — vous aider à trouver un logement, toujours.
              </h2>

              <p className="text-sm text-neutral-700 dark:text-neutral-300 mt-3 leading-relaxed">
                Conçue au Sénégal pour simplifier le quotidien des familles, étudiants et travailleurs, la plateforme IMOVEX s&apos;engage à vous accompagner à chaque étape pour trouver un logement fiable, transparent et adapté à votre budget à Dakar et partout au Sénégal.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-7">
                <div className="space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <h4 className="text-sm font-bold text-black dark:text-white">{t('navExplore')}</h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('searchSearchPlaceholder')}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <h4 className="text-sm font-bold text-black dark:text-white">{t('reqModalTitle')}</h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('reqModalSubtitle')}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm">
                    3
                  </div>
                  <h4 className="text-sm font-bold text-black dark:text-white">{t('detailAvailableNow')}</h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('confirmSuccessSubtitle')}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-neutral-950 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3 shadow-xs">
              <img
                src="/assets/brand/made-in-senegal-imovex.jpg"
                alt="Made in Senegal — IMOVEX Dakar (www.imovex.site)"
                className="w-full h-auto rounded-xl object-cover"
                loading="lazy"
              />
              <div className="pt-2.5 px-1 flex items-center justify-between text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                <span>Made in Senegal · Dakar</span>
                <span className="font-mono">imovex.site</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FAQ LOCATAIRES & DEVENIR AGENCE PARTENAIRE */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* FAQ Locataires */}
          <div className="bg-white dark:bg-black rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-black dark:text-white tracking-tight">
              Questions fréquentes — Locataires
            </h3>
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                <div className="font-bold text-black dark:text-white">Comment planifier une visite ?</div>
                <p className="text-neutral-600 dark:text-neutral-400 mt-1">
                  Ouvrez le bien de votre choix, cliquez sur « Planifier une visite » et indiquez vos coordonnées. Votre demande est immédiatement transmise pour organiser le rendez-vous.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                <div className="font-bold text-black dark:text-white">Les annonces sont-elles vérifiées ?</div>
                <p className="text-neutral-600 dark:text-neutral-400 mt-1">
                  Oui, seules les agences validées par l’administration IMOVEX peuvent publier des logements sur la plateforme.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                <div className="font-bold text-black dark:text-white">Mes données personnelles sont-elles protégées ?</div>
                <p className="text-neutral-600 dark:text-neutral-400 mt-1">
                  Vos informations sont protégées conformément à la Loi sénégalaise CDP n° 2008-12 et ne sont jamais revendues.
                </p>
              </div>
            </div>
          </div>

          {/* Devenir Agence Partenaire */}
          <div className="bg-black dark:bg-neutral-950 text-white rounded-2xl border border-neutral-800 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-[11px] font-bold uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5" />
                <span>Agences immobilières</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Publiez vos biens sur IMOVEX
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Rejoignez le réseau d’agences vérifiées à Dakar. Chaque partenaire dispose d’un espace privé sécurisé pour publier ses biens, gérer les disponibilités en temps réel et recevoir des demandes qualifiées.
              </p>
              <ul className="space-y-2 text-xs text-neutral-200 pt-2">
                <li>• Espace personnel isolé par agence</li>
                <li>• Suivi réel des vues par appartement et villa</li>
                <li>• Validation rapide de votre compte par l’administration</li>
              </ul>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('agency_dashboard')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-extrabold transition-colors cursor-pointer"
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
