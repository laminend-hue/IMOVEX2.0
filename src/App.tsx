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

  if (SITE_PAUSED && currentView !== 'admin_dashboard') {
    return (
      <div className="min-h-screen w-full bg-[#faf9f7] dark:bg-black text-black dark:text-white flex flex-col items-center justify-center px-6 py-12 text-center transition-colors">
        <div className="max-w-lg w-full bg-white dark:bg-neutral-950 border border-black/15 dark:border-white/20 rounded-sm p-8 sm:p-12 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.14)]">
          <div className="w-16 h-16 mx-auto mb-6 rounded-sm overflow-hidden border border-black/15 dark:border-white/20">
            <img src="/assets/brand/logo.jpg" alt="IMOVEX" className="w-full h-full object-cover" />
          </div>

          <div className="text-[10px] font-mono uppercase tracking-[0.24em] text-neutral-500 dark:text-neutral-400 mb-3">
            IMOVEX · DAKAR · SÉNÉGAL
          </div>

          <h1 className="font-luxury text-3xl sm:text-4xl font-semibold tracking-tight text-black dark:text-white">
            Site momentanément en pause
          </h1>

          <div className="w-16 h-px bg-black/20 dark:bg-white/25 mx-auto my-5" />

          <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            La plateforme <strong>IMOVEX</strong> est temporairement mise en pause pour maintenance et amélioration de nos services. Nous revenons très bientôt.
          </p>

          <div className="mt-8 pt-6 border-t border-black/10 dark:border-white/12 text-xs font-mono text-neutral-500 dark:text-neutral-400 space-y-1">
            <div>Contact officiel : <a href="mailto:contact@imovex.site" className="text-black dark:text-white underline underline-offset-4">contact@imovex.site</a></div>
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
