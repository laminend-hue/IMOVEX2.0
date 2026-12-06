import React from 'react';
import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react';
import { Listing } from '../../types/database.ts';
import { useApp } from '../../lib/store/appStore.tsx';
import { useThemeLanguage } from '../../lib/i18n/ThemeLanguageContext.tsx';
import { SearchBar } from '../listings/SearchBar.tsx';
import { ListingCard } from '../listings/ListingCard.tsx';

interface HomeViewProps {
  onSearch: (params: { neighborhoodSlug: string; propertyType: string; maxRent: number | '' }) => void;
  onSelectListing: (listing: Listing) => void;
  onExploreAll: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onSearch,
  onSelectListing,
  onExploreAll,
}) => {
  const { listings, neighborhoods } = useApp();
  const { t, isRTL } = useThemeLanguage();

  // Annonces récentes disponibles uniquement (exclure loué/masqué de l'accueil)
  const recentAvailableListings = listings
    .filter((l) => l.status === 'disponible' || l.status === 'reserve')
    .slice(0, 6);

  const popularNeighborhoods = neighborhoods.filter((n) => n.isPopular).slice(0, 8);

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
            <img
              src="/assets/hero-dakar.svg"
              alt="Illustration des immeubles et du littoral de Dakar"
              className="aspect-[1.13/1] w-full rounded-2xl object-cover border border-neutral-200 dark:border-neutral-800 sm:rounded-3xl"
              fetchPriority="high"
            />
            <div className="mt-3 flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-black px-4 py-3 text-black dark:text-white">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">Dakar, Sénégal</p>
                <p className="mt-0.5 text-sm font-semibold text-black dark:text-white">Un logement à votre rythme</p>
              </div>
              <MapPin className="h-4 w-4 text-black dark:text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. ANNONCES RÉCENTES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {t('cardAvailable')}
            </div>
            <h2 className="text-2xl font-extrabold text-black dark:text-white tracking-tight mt-1">
              {t('searchTitle')}
            </h2>
          </div>

          <button
            onClick={onExploreAll}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-black dark:text-white hover:opacity-70 transition-opacity group cursor-pointer"
          >
            <span>{t('navExplore')}</span>
            <ArrowRight className={`w-4 h-4 group-hover:translate-x-0.5 transition-transform ${isRTL ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentAvailableListings.length ? recentAvailableListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onClick={() => onSelectListing(listing)}
            />
          )) : (
            <p className="col-span-full rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600 dark:border-neutral-700 dark:text-neutral-300">
              Les annonces seront affichées ici dès que les agences partenaires auront publié leurs biens.
            </p>
          )}
        </div>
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

      {/* 4. ENGAGEMENT & PRINCIPE DE FONCTIONNEMENT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-neutral-50 dark:bg-black rounded-2xl text-black dark:text-white p-6 sm:p-10 lg:p-12 border border-neutral-200 dark:border-neutral-800 transition-colors">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-black dark:text-white text-xs font-semibold px-3 py-1 rounded-md mb-4">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('dakarSenegal')}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-black dark:text-white">
              {t('detailPrivacyProtected')}
            </h2>
            
            <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-3 leading-relaxed">
              {t('detailPrivacyProtectedDesc')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-8">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <h4 className="text-sm font-bold text-black dark:text-white">{t('navExplore')}</h4>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {t('searchSearchPlaceholder')}
                </p>
              </div>

              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <h4 className="text-sm font-bold text-black dark:text-white">{t('reqModalTitle')}</h4>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {t('reqModalSubtitle')}
                </p>
              </div>

              <div className="space-y-2">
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
        </div>
      </section>

    </div>
  );
};
