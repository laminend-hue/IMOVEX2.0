import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AppProvider, useApp } from './lib/store/appStore.tsx';
import { ThemeLanguageProvider } from './lib/i18n/ThemeLanguageContext.tsx';
import { Header } from './components/layout/Header.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { LegalModal } from './components/layout/LegalModal.tsx';
import { HomeView } from './components/home/HomeView.tsx';
import { MobileNavBar } from './components/layout/MobileNavBar.tsx';
import { TenantAuthModal } from './components/auth/TenantAuthModal.tsx';
import { ImovexLoader } from './components/common/ImovexLogo.tsx';
import { LuxuryIntroOverlay } from './components/common/LuxuryIntroOverlay.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { Listing } from './types/database.ts';

// Mettre à false pour réactiver le site public IMOVEX
const SITE_PAUSED = true;
const REOPEN_TARGET_MS = new Date('2027-01-15T00:00:00Z').getTime();

function getCountdownParts(targetMs: number) {
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, finished: diff === 0 };
}

// Lazy-loaded views — only downloaded when actually visited
const SearchResultsView = lazy(() =>
  import('./components/listings/SearchResultsView.tsx').then((m) => ({ default: m.SearchResultsView }))
);
const ListingDetailView = lazy(() =>
  import('./components/listings/ListingDetailView.tsx').then((m) => ({ default: m.ListingDetailView }))
);
const ConfirmationView = lazy(() =>
  import('./components/listings/ConfirmationView.tsx').then((m) => ({ default: m.ConfirmationView }))
);
const AgencyDashboardView = lazy(() =>
  import('./components/agency/AgencyDashboardView.tsx').then((m) => ({ default: m.AgencyDashboardView }))
);
const AdminDashboardView = lazy(() =>
  import('./components/admin/AdminDashboardView.tsx').then((m) => ({ default: m.AdminDashboardView }))
);

const ViewLoader = () => (
  <ImovexLoader message="Chargement…" submessage="Préparation de la vue" />
);


function getInitialViewFromUrl(): string {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const hash = window.location.hash.toLowerCase();
  const search = new URLSearchParams(window.location.search);
  const portal = search.get('portal') || search.get('view');

  if (
    path === '/admin' || 
    path.startsWith('/admin') || 
    hash === '#admin' || 
    hash.startsWith('#/admin') || 
    hash.startsWith('#admin') || 
    portal === 'admin' || 
    portal === 'admin_dashboard'
  ) {
    return 'admin_dashboard';
  }
  if (
    path === '/espace-agence' || 
    path.startsWith('/espace-agence') || 
    path === '/agence' || 
    path.startsWith('/agence') || 
    hash === '#agence' || 
    hash === '#espace-agence' || 
    hash.startsWith('#/agence') || 
    hash.startsWith('#/espace-agence') || 
    portal === 'agence' || 
    portal === 'agency' || 
    portal === 'agency_dashboard'
  ) {
    return 'agency_dashboard';
  }
  if (path === '/recherche' || path === '/search' || hash === '#search' || hash.startsWith('#/search') || portal === 'search') {
    return 'search';
  }
  if (path.startsWith('/annonce/') || portal === 'listing_detail') {
    return 'listing_detail';
  }
  return 'home';
}

function getRequestedListingKeyFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path.toLowerCase().startsWith('/annonce/')) {
    return decodeURIComponent(path.slice('/annonce/'.length));
  }
  const search = new URLSearchParams(window.location.search);
  return search.get('id');
}

function MainApp() {
  const { listings, incrementListingViews, isFirestoreSyncing, trackSiteVisit } = useApp();

  const [currentView, setCurrentView] = useState<string>(getInitialViewFromUrl);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [lastRequestId, setLastRequestId] = useState<string>('');
  const [legalModalType, setLegalModalType] = useState<'mentions' | 'cgu' | 'confidentialite' | null>(null);
  const [isTenantAuthModalOpen, setIsTenantAuthModalOpen] = useState(false);
  const [countdown, setCountdown] = useState(() => getCountdownParts(REOPEN_TARGET_MS));

  useEffect(() => {
    if (!SITE_PAUSED) return;
    const timer = window.setInterval(() => {
      setCountdown(getCountdownParts(REOPEN_TARGET_MS));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Search initial parameters
  const [searchParams, setSearchParams] = useState<{
    neighborhoodSlug: string;
    propertyType: string;
    maxRent: number | '';
  }>({
    neighborhoodSlug: '',
    propertyType: 'all',
    maxRent: '',
  });

  const [openAgencyCreateModal, setOpenAgencyCreateModal] = useState(false);

  // Synchronize browser history and popstate for direct link support
  useEffect(() => {
    const handleUrlChange = () => {
      const v = getInitialViewFromUrl();
      setCurrentView(v);
      if (v === 'listing_detail') {
        const key = getRequestedListingKeyFromUrl();
        if (key && listings.length > 0) {
          const found = listings.find((l) => l.id === key || l.slug === key) || null;
          setSelectedListing(found);
        }
      }
    };
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, [listings]);

  // Résoudre automatiquement un bien ouvert par lien direct (/annonce/<slug> ou ?view=listing_detail&id=...)
  useEffect(() => {
    if (currentView !== 'listing_detail' || listings.length === 0) return;
    const key = getRequestedListingKeyFromUrl();
    if (!key) return;
    if (!selectedListing || (selectedListing.id !== key && selectedListing.slug !== key)) {
      const found = listings.find((l) => l.id === key || l.slug === key);
      if (found) {
        setSelectedListing(found);
        incrementListingViews(found.id);
      }
    }
  }, [currentView, listings, selectedListing]);

  // Scroll to top on navigation
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentView, selectedListing]);

  // Bot de comptage des visiteurs réels (hors panneau admin)
  useEffect(() => {
    if (currentView !== 'admin_dashboard' && currentView !== 'listing_detail') {
      const path = window.location.pathname || '/';
      void trackSiteVisit(path);
    }
  }, [currentView, trackSiteVisit]);

  const handleNavigate = (view: string, params?: any) => {
    setCurrentView(view);
    if (params?.openCreateModal) {
      setOpenAgencyCreateModal(true);
    } else {
      setOpenAgencyCreateModal(false);
    }

    // Update browser URL path so that direct links can be copied/shared
    let targetPath = '/';
    if (view === 'admin_dashboard') targetPath = '/admin';
    else if (view === 'agency_dashboard') targetPath = '/espace-agence';
    else if (view === 'search') targetPath = '/recherche';
    else if (view === 'confirmation') targetPath = '/confirmation';

    if (window.location.pathname !== targetPath) {
      try {
        window.history.pushState({ view }, '', targetPath);
      } catch {
        // Fallback for strict iframe permissions
        if (view === 'admin_dashboard') window.location.hash = 'admin';
        else if (view === 'agency_dashboard') window.location.hash = 'espace-agence';
      }
    }
  };

  const handleHeroSearch = (params: { neighborhoodSlug: string; propertyType: string; maxRent: number | '' }) => {
    setSearchParams(params);
    handleNavigate('search');
  };

  const handleSelectListing = (listing: Listing) => {
    setSelectedListing(listing);
    incrementListingViews(listing.id);
    setCurrentView('listing_detail');
    const targetPath = `/annonce/${encodeURIComponent(listing.slug || listing.id)}`;
    if (window.location.pathname !== targetPath) {
      try {
        window.history.pushState({ view: 'listing_detail', id: listing.id }, '', targetPath);
      } catch {
        // ignore
      }
    }
  };

  const handleRequestSuccess = (requestId: string) => {
    setLastRequestId(requestId);
    handleNavigate('confirmation');
  };

  if (SITE_PAUSED && currentView !== 'admin_dashboard' && currentView !== 'agency_dashboard') {
    const units = [
      { label: 'Jours', value: countdown.days },
      { label: 'Heures', value: countdown.hours },
      { label: 'Minutes', value: countdown.minutes },
      { label: 'Secondes', value: countdown.seconds },
    ];

    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[#faf9f7] dark:bg-black text-black dark:text-white flex flex-col items-center justify-center px-4 sm:px-6 py-10 text-center transition-colors imovex-grid-bg">
        {/* Halo futuriste sobre en arrière-plan */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full bg-radial from-black/[0.045] via-transparent to-transparent dark:from-white/[0.07] dark:via-transparent dark:to-transparent blur-2xl"
        />

        <div className="relative z-10 max-w-xl w-full bg-white/85 dark:bg-neutral-950/85 backdrop-blur-md border border-black/12 dark:border-white/15 rounded-sm p-6 sm:p-11 shadow-[0_32px_80px_-28px_rgba(0,0,0,0.16)] dark:shadow-[0_32px_80px_-28px_rgba(255,255,255,0.08)] animate-boing-pop">
          {/* Repères architecturaux futuristes aux 4 coins */}
          <span aria-hidden="true" className="absolute top-2.5 left-2.5 w-2.5 h-2.5 border-t border-l border-black/30 dark:border-white/35" />
          <span aria-hidden="true" className="absolute top-2.5 right-2.5 w-2.5 h-2.5 border-t border-r border-black/30 dark:border-white/35" />
          <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 w-2.5 h-2.5 border-b border-l border-black/30 dark:border-white/35" />
          <span aria-hidden="true" className="absolute bottom-2.5 right-2.5 w-2.5 h-2.5 border-b border-r border-black/30 dark:border-white/35" />

          {/* Logo IMOVEX qui vole avec anneau orbital sobre */}
          <div className="relative w-28 h-28 mx-auto mb-5 flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-dashed border-black/20 dark:border-white/25 animate-slow-orbit"
            />
            <div className="relative w-18 h-18 rounded-xl overflow-hidden border border-black/15 dark:border-white/25 shadow-[0_18px_35px_-12px_rgba(0,0,0,0.35)] dark:shadow-[0_18px_35px_-12px_rgba(255,255,255,0.18)] animate-float-logo bg-black">
              <img src="/assets/brand/logo.jpg" alt="IMOVEX" className="w-full h-full object-cover" />
            </div>
            <div
              aria-hidden="true"
              className="absolute -bottom-1 w-12 h-1.5 rounded-full bg-black dark:bg-white blur-[3px] animate-float-shadow"
            />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-black/12 dark:border-white/15 bg-white/80 dark:bg-black/60 text-[10px] font-mono uppercase tracking-[0.22em] text-neutral-600 dark:text-neutral-300 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-black dark:bg-white animate-pulse" />
            <span>IMOVEX · DAKAR · 15 JANVIER 2027</span>
          </div>

          <h1 className="font-luxury text-3xl sm:text-5xl font-semibold tracking-tight text-black dark:text-white leading-[1.05]">
            Bientôt l&apos;ouverture
          </h1>

          <p className="mt-3.5 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-md mx-auto">
            La nouvelle expérience de location immobilière à Dakar se prépare. Rendez-vous le <strong>15 janvier 2027</strong>.
          </p>

          {/* Chronomètre futuriste sobre */}
          <div className="mt-7 grid grid-cols-4 border border-black/12 dark:border-white/15 divide-x divide-black/10 dark:divide-white/12 bg-[#faf9f7]/80 dark:bg-black/70 rounded-sm overflow-hidden">
            {units.map((unit) => (
              <div key={unit.label} className="py-4 px-1 sm:px-3 transition-colors hover:bg-white dark:hover:bg-neutral-900/70">
                <div className="font-display text-2xl sm:text-4xl font-bold text-black dark:text-white tabular-nums leading-none">
                  {String(unit.value).padStart(2, '0')}
                </div>
                <div className="mt-2 text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>

          {/* Espace pré-inscription Agences Immobilières */}
          <div className="mt-6 p-4 sm:p-5 rounded-sm border border-black/12 dark:border-white/15 bg-white/70 dark:bg-black/60 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400 font-semibold">
                Espace Partenaires · Agences
              </div>
              <p className="mt-1 text-xs text-neutral-700 dark:text-neutral-200 leading-relaxed">
                Rejoignez le réseau IMOVEX dès maintenant (20 000 FCFA/mois · 0 % commission).
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('agency_dashboard')}
              className="boing-btn shrink-0 px-4 py-2.5 rounded-sm bg-black text-white dark:bg-white dark:text-black text-[10px] font-mono font-bold uppercase tracking-[0.16em] cursor-pointer text-center"
            >
              Inscrire mon agence →
            </button>
          </div>

          <div className="mt-7 pt-5 border-t border-black/8 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
            <span>L&apos;art d&apos;habiter Dakar</span>
            <a href="mailto:contact@imovex.site" className="text-black dark:text-white hover:underline underline-offset-4">
              contact@imovex.site
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col bg-white dark:bg-black text-black dark:text-white font-sans transition-colors">
      {currentView === 'home' && <LuxuryIntroOverlay />}
      
      {/* Barre de navigation Top Bar avec connexion directe locataire & liens directs */}
      <Header 
        currentView={currentView} 
        onNavigate={handleNavigate} 
        onOpenTenantAuth={() => setIsTenantAuthModalOpen(true)}
      />

      {/* Contenu principal selon la vue active */}
      <main className="flex-1 pb-24 lg:pb-0">
        {currentView === 'home' && (
          <HomeView
            onSearch={handleHeroSearch}
            onSelectListing={handleSelectListing}
            onExploreAll={() => handleNavigate('search')}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'search' && (
          <Suspense fallback={<ViewLoader />}>
            <SearchResultsView
              initialNeighborhoodSlug={searchParams.neighborhoodSlug}
              initialType={searchParams.propertyType}
              initialMaxRent={searchParams.maxRent}
              onSelectListing={handleSelectListing}
            />
          </Suspense>
        )}

        {currentView === 'listing_detail' && (
          selectedListing ? (
            <Suspense fallback={<ViewLoader />}>
              <ListingDetailView
                listing={selectedListing}
                onBack={() => handleNavigate('search')}
                onRequestSuccess={handleRequestSuccess}
              />
            </Suspense>
          ) : (
            <ImovexLoader message="Chargement du logement..." submessage="Préparation de la fiche et des photos" />
          )
        )}

        {currentView === 'confirmation' && (
          <Suspense fallback={<ViewLoader />}>
            <ConfirmationView
              requestId={lastRequestId}
              onExploreMore={() => handleNavigate('search')}
            />
          </Suspense>
        )}

        {currentView === 'agency_dashboard' && (
          <Suspense fallback={<ViewLoader />}>
            <AgencyDashboardView
              onOpenCreateModal={openAgencyCreateModal}
              onNavigate={handleNavigate}
            />
          </Suspense>
        )}

        {currentView === 'admin_dashboard' && (
          <Suspense fallback={<ViewLoader />}>
            <AdminDashboardView
              onNavigate={handleNavigate}
            />
          </Suspense>
        )}
      </main>


      {/* Footer avec conformité sénégalaise et liens d'accès direct */}
      <Footer 
        onOpenLegal={(type) => setLegalModalType(type)} 
        onNavigate={handleNavigate}
        onOpenTenantAuth={() => setIsTenantAuthModalOpen(true)}
      />

      {/* Barre de navigation inférieure dédiée aux smartphones & tablettes */}
      <MobileNavBar
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenTenantAuth={() => setIsTenantAuthModalOpen(true)}
      />

      {/* Modale de connexion directe locataire (sans redirection externe) */}
      <TenantAuthModal
        isOpen={isTenantAuthModalOpen}
        onClose={() => setIsTenantAuthModalOpen(false)}
        onNavigateToSearch={() => handleNavigate('search')}
        onOpenPrivacy={() => setLegalModalType('confidentialite')}
      />

      {/* Modale d'informations légales & CDP */}
      <LegalModal type={legalModalType} onClose={() => setLegalModalType(null)} />

    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeLanguageProvider>
        <AppProvider>
          <MainApp />
          <Analytics />
        </AppProvider>
      </ThemeLanguageProvider>
    </ErrorBoundary>
  );
}
