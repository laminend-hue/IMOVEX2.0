import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  where,
} from 'firebase/firestore';
import { User, createUserWithEmailAndPassword, deleteUser, sendEmailVerification, signInWithEmailAndPassword } from 'firebase/auth';
import { Agency, Listing, ListingPhoto, ListingStatus, Neighborhood, RentalRequest, RequestStatus } from '../../types/database.ts';
import { INITIAL_NEIGHBORHOODS } from '../data/initialData.ts';
import { generateListingSlug } from '../utils/slugify.ts';
import { validateRentalRequest } from '../utils/validation.ts';
import { sanitizeImageUrl } from '../utils/sanitize.ts';
import {
  db,
  auth,
  initAuth,
  signInWithGoogle,
  signOutGoogle,
  handleFirestoreError,
  OperationType,
} from '../firebase.ts';
import { sendVisitEmailViaGmail, ADMIN_EMAIL } from '../email.ts';
import { supabase } from '../supabase.ts';


export type UserRole = 'tenant' | 'agency' | 'admin';

export interface TenantAccount {
  id: string;
  email: string | null;
  fullName: string;
  firstName?: string | null;
  lastName?: string | null;
  phone: string | null;
  provider: string;
  loginCount: number;
  firstLoginAt: string;
  lastLoginAt: string;
}

export interface TenantProfile {
  fullName: string;
  phone: string;
  email?: string;
  connectedAt?: string;
}

interface AppContextType {
  // Current user & role
  currentUser: User | null;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  activeAgency: Agency | null;
  setActiveAgencyId: (agencyId: string | null) => void;
  adminEmail: string;
  isGoogleAuthenticated: boolean;
  loginWithGoogle: () => Promise<void>;
  logoutUser: () => Promise<void>;

  // Direct In-App Tenant Auth (no external links)
  tenantProfile: TenantProfile | null;
  loginTenantDirect: (profile: { fullName: string; phone: string; email?: string }) => void;
  loginTenantWithGoogle: () => Promise<boolean>;
  logoutTenant: () => void;

  // Direct Admin Portal Auth
  isAdminAuthenticated: boolean;
  adminToken: string | null;
  loginAdminWithCredentials: (username: string, password: string) => Promise<boolean | { success: boolean; error?: string }>;
  loginAdminWithGoogle: () => Promise<boolean>;
  logoutAdmin: () => void;
  refreshAdminOverview: () => Promise<void>;
  listTenantAccounts: () => Promise<{ success: boolean; tenants?: TenantAccount[]; code?: string }>;
  trackSiteVisit: (path: string, listingId?: string) => Promise<void>;
  getAnalyticsReport: () => Promise<any>;

  // Direct Agency Portal Auth
  isAgencyAuthenticated: boolean;
  loginAgency: (email: string, password: string) => Promise<boolean | { success: boolean; error?: string }>;
  logoutAgency: () => void;

  // Data
  neighborhoods: Neighborhood[];
  listings: Listing[];
  agencies: Agency[];
  requests: RentalRequest[];
  isFirestoreSyncing: boolean;

  // Favoris locataire
  favoriteIds: string[];
  toggleFavorite: (listingId: string) => void;
  isFavorite: (listingId: string) => boolean;

  // Actions Locataire
  submitRentalRequest: (params: {
    listingId: string;
    fullName: string;
    phone: string;
    email?: string;
    message?: string;
    desiredVisitDate?: string;
    consentCdp: boolean;
    honeypot?: string;
  }) => Promise<{ success: boolean; requestId?: string; error?: string }>;
  incrementListingViews: (listingId: string) => void;

  // Actions Agence
  addListing: (listingData: Omit<Listing, 'id' | 'slug' | 'viewsCount' | 'confirmationToken' | 'lastAvailabilityConfirmedAt' | 'createdAt' | 'updatedAt'>) => Promise<Listing>;
  updateListing: (id: string, updates: Partial<Listing>) => void;
  deleteListing: (id: string) => void;
  updateListingStatus: (id: string, newStatus: ListingStatus) => void;
  confirmListingAvailability: (tokenOrId: string) => boolean;
  registerAgency: (data: { name: string; contactEmail: string; phone: string; password: string; address?: string; ninea?: string }) => Promise<Agency>;

  // Actions Admin
  updateAgencyStatus: (agencyId: string, status: 'approved' | 'rejected' | 'suspended' | 'pending', reason?: string) => void;
  updateRequestStatus: (requestId: string, status: RequestStatus) => void;
  resendRequestEmail: (requestId: string) => Promise<{ success: boolean; message: string }>;
  toggleNeighborhoodStatus: (id: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEY_LISTINGS = 'imovex_listings_v2';
const STORAGE_KEY_NEIGHBORHOODS = 'imovex_neighborhoods_v2';
const STORAGE_KEY_TENANT = 'imovex_tenant_profile_v2';
const STORAGE_KEY_ADMIN_SESSION = 'imovex_admin_session_v1';
const STORAGE_KEY_AGENCY_SESSION = 'imovex_agency_session_v1';
const STORAGE_KEY_AGENCY_TOKEN = 'imovex_agency_token_v1';
const STORAGE_KEY_ADMIN_TOKEN = 'imovex_admin_token_v1';
const STORAGE_KEY_FAVORITES = 'imovex_favorites_v1';

function normalizeListings(raw: any[]): Listing[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const rawPhotos = Array.isArray(item?.photos) ? item.photos : [];
    const photos: ListingPhoto[] = rawPhotos
      .map((p: any, idx: number) => {
        if (typeof p === 'string') {
          const safeUrl = sanitizeImageUrl(p);
          if (!safeUrl) return null;
          return {
            id: `${item.id || 'listing'}-p-${idx}`,
            listingId: item.id || '',
            storagePath: safeUrl,
            publicUrl: safeUrl,
            position: idx + 1,
            isPrimary: idx === 0,
          };
        }
        if (p && typeof p === 'object' && p.publicUrl) {
          const safeUrl = sanitizeImageUrl(p.publicUrl);
          if (!safeUrl) return null;
          return {
            id: p.id || `${item.id || 'listing'}-p-${idx}`,
            listingId: p.listingId || item.id || '',
            storagePath: sanitizeImageUrl(p.storagePath) || safeUrl,
            publicUrl: safeUrl,
            position: p.position ?? idx + 1,
            isPrimary: typeof p.isPrimary === 'boolean' ? p.isPrimary : idx === 0,
          };
        }
        return null;
      })
      .filter((x: ListingPhoto | null): x is ListingPhoto => Boolean(x));

    return {
      ...item,
      features: Array.isArray(item?.features) ? item.features : [],
      photos,
    } as Listing;
  });
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY_ADMIN_TOKEN) || localStorage.getItem(STORAGE_KEY_ADMIN_TOKEN);
    } catch {
      return null;
    }
  });
  const [isCredentialAdmin, setIsCredentialAdmin] = useState<boolean>(() => {
    try {
      const hasFlag =
        sessionStorage.getItem(STORAGE_KEY_ADMIN_SESSION) === 'true' ||
        localStorage.getItem(STORAGE_KEY_ADMIN_SESSION) === 'true';
      const hasTok = Boolean(
        sessionStorage.getItem(STORAGE_KEY_ADMIN_TOKEN) ||
        localStorage.getItem(STORAGE_KEY_ADMIN_TOKEN)
      );
      return hasFlag && hasTok;
    } catch {
      return false;
    }
  });

  const isAdminAuthenticated = Boolean(isCredentialAdmin && adminToken);
  const [savedAgencySession, setSavedAgencySession] = useState<Agency | null>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY_AGENCY_SESSION) || localStorage.getItem(STORAGE_KEY_AGENCY_SESSION);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [currentRole, setCurrentRoleState] = useState<UserRole>(() => {
    try {
      if (
        sessionStorage.getItem(STORAGE_KEY_ADMIN_SESSION) === 'true' ||
        localStorage.getItem(STORAGE_KEY_ADMIN_SESSION) === 'true'
      ) {
        return 'admin';
      }
      const agencyRaw = sessionStorage.getItem(STORAGE_KEY_AGENCY_SESSION) || localStorage.getItem(STORAGE_KEY_AGENCY_SESSION);
      if (agencyRaw) {
        return 'agency';
      }
    } catch {
      // ignore
    }
    return 'tenant';
  });
  const [activeAgencyId, setActiveAgencyIdState] = useState<string | null>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY_AGENCY_SESSION) || localStorage.getItem(STORAGE_KEY_AGENCY_SESSION);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed?.id || null;
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [agencyToken, setAgencyToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY_AGENCY_TOKEN) || localStorage.getItem(STORAGE_KEY_AGENCY_TOKEN);
    } catch {
      return null;
    }
  });

  // Efface toute session administrateur locale (jeton expiré, révoqué ou déconnexion)
  const clearAdminLocalSession = useCallback(() => {
    setIsCredentialAdmin(false);
    setAdminToken(null);
    setRequests([]);
    setCurrentRoleState((prev) => (prev === 'admin' ? 'tenant' : prev));
    try {
      sessionStorage.removeItem(STORAGE_KEY_ADMIN_SESSION);
      localStorage.removeItem(STORAGE_KEY_ADMIN_SESSION);
      sessionStorage.removeItem(STORAGE_KEY_ADMIN_TOKEN);
      localStorage.removeItem(STORAGE_KEY_ADMIN_TOKEN);
    } catch {
      // ignore
    }
  }, []);

  // Efface toute session agence locale (jeton expiré, compte suspendu, déconnexion)
  const clearAgencyLocalSession = useCallback(() => {
    setActiveAgencyIdState(null);
    setSavedAgencySession(null);
    setAgencyToken(null);
    setCurrentRoleState((prev) => (prev === 'agency' ? 'tenant' : prev));
    try {
      localStorage.removeItem(STORAGE_KEY_AGENCY_SESSION);
      sessionStorage.removeItem(STORAGE_KEY_AGENCY_SESSION);
      localStorage.removeItem(STORAGE_KEY_AGENCY_TOKEN);
      sessionStorage.removeItem(STORAGE_KEY_AGENCY_TOKEN);
    } catch {
      // ignore
    }
  }, []);
  const [isFirestoreSyncing, setIsFirestoreSyncing] = useState<boolean>(false);

  // Tenant profile for direct in-app connection without external links
  const [tenantProfile, setTenantProfile] = useState<TenantProfile | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TENANT);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Synchroniser automatiquement un client déjà connecté dans le navigateur vers Supabase
  useEffect(() => {
    if (!tenantProfile?.fullName) return;
    const syncKey = `imovex_tenant_synced_${tenantProfile.email || tenantProfile.phone || ''}`;
    try {
      if (sessionStorage.getItem(syncKey) === '1') return;
      sessionStorage.setItem(syncKey, '1');
    } catch {
      // ignore
    }
    void supabase.rpc('register_tenant_login', {
      p_full_name: tenantProfile.fullName,
      p_phone: tenantProfile.phone || null,
      p_email: tenantProfile.email || null,
      p_provider: 'direct',
    });
  }, [tenantProfile]);

  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_NEIGHBORHOODS);
      return saved ? JSON.parse(saved) : INITIAL_NEIGHBORHOODS;
    } catch {
      return INITIAL_NEIGHBORHOODS;
    }
  });

  const [agencies, setAgencies] = useState<Agency[]>([]);

  const [listings, setListings] = useState<Listing[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LISTINGS);
      return saved ? normalizeListings(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });

  const [requests, setRequests] = useState<RentalRequest[]>([]);

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FAVORITES);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const toggleFavorite = useCallback((listingId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(listingId)
        ? prev.filter((id) => id !== listingId)
        : [...prev, listingId];
      try {
        localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const isFavorite = useCallback((listingId: string) => favoriteIds.includes(listingId), [favoriteIds]);

  // Firebase identity controls optional tenant/partner auth; admin requires Supabase server session.
  useEffect(() => {
    const unsubscribe = initAuth(
      async (user) => {
        setCurrentUser(user);
        if (isCredentialAdmin) {
          setCurrentRoleState('admin');
          setActiveAgencyIdState(null);
          return;
        }
        try {
          const profile = await getDoc(doc(db, 'agencies', user.uid));
          if (profile.exists()) {
            const agency = { ...(profile.data() as Agency), id: profile.id };
            setAgencies((previous) => [...previous.filter((item) => item.id !== agency.id), agency]);
            setActiveAgencyIdState(user.uid);
            setCurrentRoleState('agency');
          } else {
            setActiveAgencyIdState(null);
            if (!isCredentialAdmin) {
              setCurrentRoleState('tenant');
            }
          }
        } catch {
          setActiveAgencyIdState(null);
          if (!isCredentialAdmin) {
            setCurrentRoleState('tenant');
          }
        }
      },
      () => {
        setCurrentUser(null);
        setActiveAgencyIdState(null);
        if (!isCredentialAdmin) {
          setRequests([]);
          setCurrentRoleState('tenant');
        }
      }
    );
    return () => unsubscribe();
  }, [isCredentialAdmin]);

  // Synchronisation directe avec Supabase (PostgreSQL + RLS)
  const applyAdminOverview = useCallback((overview: any) => {
    if (!overview) return;
    if (Array.isArray(overview.agencies)) setAgencies(overview.agencies);
    if (Array.isArray(overview.listings)) setListings(normalizeListings(overview.listings));
    if (Array.isArray(overview.requests)) setRequests(overview.requests);
    if (Array.isArray(overview.neighborhoods) && overview.neighborhoods.length > 0) {
      setNeighborhoods(overview.neighborhoods);
    }
  }, []);

  const refreshAdminOverview = useCallback(async () => {
    if (!adminToken) {
      clearAdminLocalSession();
      return;
    }
    try {
      const { data: overview } = await supabase.rpc('admin_get_overview', { p_token: adminToken });
      if (overview && !Array.isArray(overview) && overview.code === 'ADMIN_SESSION_REQUIRED') {
        clearAdminLocalSession();
        return;
      }
      applyAdminOverview(overview);
    } catch (err) {
      console.warn('[imovex Supabase] Erreur actualisation admin overview:', err);
    }
  }, [adminToken, applyAdminOverview, clearAdminLocalSession]);

  const syncWithSupabase = useCallback(async () => {
    setIsFirestoreSyncing(true);
    try {
      let loadedAdminNeighborhoods = false;
      if (isAdminAuthenticated && adminToken) {
        const { data: overview } = await supabase.rpc('admin_get_overview', { p_token: adminToken });
        if (overview && !Array.isArray(overview) && overview.code === 'ADMIN_SESSION_REQUIRED') {
          clearAdminLocalSession();
        } else {
          applyAdminOverview(overview);
          loadedAdminNeighborhoods = Boolean(
            overview && Array.isArray(overview.neighborhoods) && overview.neighborhoods.length > 0
          );
        }
      } else if (activeAgencyId && !agencyToken) {
        // Pas de jeton serveur : aucune session agence valide
        clearAgencyLocalSession();
      } else if (activeAgencyId && agencyToken) {
        const [pubRes, agRes] = await Promise.all([
          supabase.rpc('get_public_listings'),
          supabase.rpc('agency_get_my_listings', { p_token: agencyToken })
        ]);
        const publicListings = normalizeListings(pubRes.data || []);
        if (agRes.data && !Array.isArray(agRes.data) && agRes.data.code === 'SESSION_EXPIRED') {
          // Session expirée, compte suspendu ou non validé : retour à l'écran de connexion
          clearAgencyLocalSession();
          if (publicListings.length > 0) setListings(publicListings);
        } else {
          const agencyListings = normalizeListings(Array.isArray(agRes.data) ? agRes.data : []);
          const combined = [...agencyListings, ...publicListings.filter((p: Listing) => p.agencyId !== activeAgencyId)];
          setListings(combined);
        }
      } else {
        const { data: publicListings } = await supabase.rpc('get_public_listings');
        if (Array.isArray(publicListings)) {
          setListings(normalizeListings(publicListings));
        }
      }

      // Charger les quartiers actifs de Dakar depuis Supabase pour le site public et les agences
      if (!loadedAdminNeighborhoods) {
        const { data: neighData } = await supabase
          .from('neighborhoods')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true });
        if (neighData && Array.isArray(neighData) && neighData.length > 0) {
          const formattedNeighs: Neighborhood[] = neighData.map((n: any) => ({
            id: n.id,
            name: n.name,
            slug: n.slug,
            city: n.city,
            department: n.department,
            isPopular: n.is_popular,
            isActive: n.is_active,
            displayOrder: n.display_order,
            createdAt: n.created_at,
          }));
          setNeighborhoods(formattedNeighs);
        }
      }
    } catch (err) {
      console.warn('[imovex Supabase] Synchronisation:', err);
    } finally {
      setIsFirestoreSyncing(false);
    }
  }, [isAdminAuthenticated, adminToken, activeAgencyId, agencyToken, applyAdminOverview, clearAdminLocalSession, clearAgencyLocalSession]);

  useEffect(() => {
    syncWithSupabase();
  }, [syncWithSupabase]);

  // Sync state to local storage for instant offline resilience
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LISTINGS, JSON.stringify(listings));
    } catch (e) {
      console.warn('Storage quota exceeded for listings', e);
    }
  }, [listings]);

  const setCurrentRole = (role: UserRole) => {
    setCurrentRoleState(role);
  };

  const setActiveAgencyId = (id: string | null) => {
    if (agencyToken && savedAgencySession && !isAdminAuthenticated && id !== savedAgencySession.id) {
      return;
    }
    setActiveAgencyIdState(id);
  };

  const activeAgency =
    (activeAgencyId && agencies.find((a) => a.id === activeAgencyId)) ||
    (savedAgencySession && (!activeAgencyId || savedAgencySession.id === activeAgencyId) ? savedAgencySession : null);

  // Direct In-App Tenant Auth (no external redirect or external links)
  const loginTenantDirect = (profile: { fullName: string; phone: string; email?: string }) => {
    const fullProfile: TenantProfile = {
      fullName: profile.fullName.trim(),
      phone: profile.phone.trim(),
      email: profile.email?.trim() || undefined,
      connectedAt: new Date().toISOString(),
    };
    setTenantProfile(fullProfile);
    try {
      localStorage.setItem(STORAGE_KEY_TENANT, JSON.stringify(fullProfile));
    } catch {
      // ignore
    }
    void supabase.rpc('register_tenant_login', {
      p_full_name: fullProfile.fullName,
      p_phone: fullProfile.phone,
      p_email: fullProfile.email || null,
      p_provider: 'direct',
    });
  };

  const loginTenantWithGoogle = async (): Promise<boolean> => {
    try {
      const result = await signInWithGoogle();
      if (result?.user) {
        setCurrentUser(result.user);
        const fullProfile: TenantProfile = {
          fullName: result.user.displayName || 'Locataire imovex',
          email: result.user.email || undefined,
          phone: result.user.phoneNumber || '+221 ',
          connectedAt: new Date().toISOString(),
        };
        setTenantProfile(fullProfile);
        try {
          localStorage.setItem(STORAGE_KEY_TENANT, JSON.stringify(fullProfile));
        } catch {
          // ignore
        }
        void supabase.rpc('register_tenant_login', {
          p_full_name: fullProfile.fullName,
          p_phone: fullProfile.phone,
          p_email: fullProfile.email || null,
          p_provider: 'google',
        });
        return true;
      }
      return false;
    } catch (err) {
      console.error('Connexion locataire interrompue:', err);
      return false;
    }
  };

  const logoutTenant = () => {
    setTenantProfile(null);
    try {
      localStorage.removeItem(STORAGE_KEY_TENANT);
    } catch {
      // ignore
    }
  };

  // Direct Admin Auth Logic for /admin link (server-verified session + bcrypt + anti-brute-force)
  const loginAdminWithCredentials = async (
    username: string,
    pass: string
  ): Promise<boolean | { success: boolean; error?: string }> => {
    try {
      const { data, error } = await supabase.rpc('admin_login', {
        p_username: String(username || '').trim(),
        p_password: String(pass || ''),
      });
      if (error || !data?.success || !data?.token) {
        return {
          success: false,
          error: data?.error || 'Identifiant ou mot de passe incorrect.',
        };
      }
      const token = String(data.token);
      setAdminToken(token);
      setIsCredentialAdmin(true);
      setCurrentRoleState('admin');
      try {
        sessionStorage.setItem(STORAGE_KEY_ADMIN_SESSION, 'true');
        localStorage.setItem(STORAGE_KEY_ADMIN_SESSION, 'true');
        sessionStorage.setItem(STORAGE_KEY_ADMIN_TOKEN, token);
        localStorage.setItem(STORAGE_KEY_ADMIN_TOKEN, token);
      } catch {
        // ignore
      }
      void supabase.rpc('admin_get_overview', { p_token: token }).then(({ data: overview }: any) => {
        applyAdminOverview(overview);
      });
      return true;
    } catch {
      return { success: false, error: 'Erreur lors de la vérification des identifiants.' };
    }
  };

  const listTenantAccounts = useCallback(async (): Promise<{ success: boolean; tenants?: TenantAccount[]; code?: string }> => {
    if (!adminToken) return { success: false, code: 'ADMIN_SESSION_REQUIRED' };
    try {
      const { data, error } = await supabase.rpc('admin_list_tenants', { p_token: adminToken });
      if (error || !data) return { success: false, code: 'ERROR' };
      if (!data.success) return { success: false, code: data.code || 'ERROR' };
      return { success: true, tenants: Array.isArray(data.tenants) ? data.tenants : [] };
    } catch {
      return { success: false, code: 'ERROR' };
    }
  }, [adminToken]);

  const loginAdminWithGoogle = async (): Promise<boolean> => {
    try {
      const result = await signInWithGoogle();
      const user = result?.user;
      const allowedEmails = [ADMIN_EMAIL, 'laminend2462@gmail.com', 'lmsite.creator@gmail.com'];
      if (!user || !user.emailVerified || !allowedEmails.includes(user.email || '')) {
        await signOutGoogle();
        setCurrentUser(null);
        return false;
      }
      setCurrentUser(user);
      setCurrentRoleState('admin');
      return true;
    } catch (err) {
      console.error('Échec authentification administrateur:', err);
      return false;
    }
  };

  const logoutAdmin = () => {
    if (adminToken) {
      void supabase.rpc('admin_logout', { p_token: adminToken });
    }
    clearAdminLocalSession();
    void logoutUser();
  };

  const isAgencyAuthenticated = Boolean(
    agencyToken &&
    activeAgency &&
    activeAgency.status === 'approved'
  );

  const loginAgency = async (email: string, password: string): Promise<boolean | { success: boolean; error?: string }> => {
    const rawIdent = String(email || '').trim();
    const rawPass = String(password || '').trim();

    try {
      const { data, error } = await supabase.rpc('login_agency', {
        p_email: rawIdent,
        p_password: rawPass
      });

      if (error || !data || !data.success) {
        const errorMsg = data?.error || 'Adresse, mot de passe incorrects ou compte agence introuvable.';
        return { success: false, error: errorMsg };
      }

      const agency = data.agency as Agency;
      const token = String(data.token || '');
      if (!token) {
        return { success: false, error: 'Connexion impossible : session non créée.' };
      }
      setAgencies((prev) => [...prev.filter((a) => a.id !== agency.id), agency]);
      setActiveAgencyIdState(agency.id);
      setSavedAgencySession(agency);
      setAgencyToken(token);
      setCurrentRoleState('agency');

      try {
        localStorage.setItem(STORAGE_KEY_AGENCY_SESSION, JSON.stringify(agency));
        sessionStorage.setItem(STORAGE_KEY_AGENCY_SESSION, JSON.stringify(agency));
        localStorage.setItem(STORAGE_KEY_AGENCY_TOKEN, token);
        sessionStorage.setItem(STORAGE_KEY_AGENCY_TOKEN, token);
      } catch {
        // ignore
      }

      // Charger uniquement les annonces de cette agence (y compris en_attente)
      const { data: agencyListings } = await supabase.rpc('agency_get_my_listings', { p_token: token });
      if (Array.isArray(agencyListings)) {
        const normalized = normalizeListings(agencyListings);
        setListings((prev) => [...normalized, ...prev.filter((l) => l.agencyId !== agency.id)]);
      }

      return true;
    } catch (err: any) {
      console.warn('[imovex Supabase Auth] Connexion agence impossible:', err);
      return { success: false, error: err?.message || 'Erreur lors de la connexion agence.' };
    }
  };

  const logoutAgency = () => {
    if (agencyToken) {
      void supabase.rpc('agency_logout', { p_token: agencyToken });
    }
    clearAgencyLocalSession();
    if (!isCredentialAdmin) {
      setCurrentRoleState('tenant');
    }
  };

  // Authentification alternative administrateur ou partenaire
  const loginWithGoogle = async () => {
    try {
      const result = await signInWithGoogle();
      if (result?.user) {
        setCurrentUser(result.user);
        setCurrentRoleState('tenant');
      }
    } catch (err) {
      console.error('Échec authentification:', err);
    }
  };

  const logoutUser = async () => {
    await signOutGoogle();
    setCurrentUser(null);
    setActiveAgencyIdState(null);
    setRequests([]);
    setCurrentRoleState('tenant');
  };

  // View count increment with Firestore update
  const getVisitorSessionId = () => {
    try {
      let sid = localStorage.getItem('imovex_visitor_id_v1');
      if (!sid) {
        sid = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem('imovex_visitor_id_v1', sid);
      }
      return sid;
    } catch {
      return `vis-session-${Date.now()}`;
    }
  };

  const trackSiteVisit = useCallback(async (path: string, listingId?: string) => {
    try {
      const sessionId = getVisitorSessionId();
      await supabase.rpc('track_site_event', {
        p_session_id: sessionId,
        p_path: path || '/',
        p_listing_id: listingId || null,
        p_user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
      });
    } catch {
      // Non-blocking analytics bot
    }
  }, []);

  const getAnalyticsReport = useCallback(async () => {
    if (!adminToken) return null;
    try {
      const { data, error } = await supabase.rpc('admin_get_analytics_report', { p_token: adminToken });
      if (error || !data) return null;
      if (data.code === 'ADMIN_SESSION_REQUIRED') {
        clearAdminLocalSession();
        return null;
      }
      return data;
    } catch {
      return null;
    }
  }, [adminToken, clearAdminLocalSession]);

  const incrementListingViews = async (listingId: string) => {
    setListings((prev) =>
      prev.map((item) =>
        item.id === listingId ? { ...item, viewsCount: (item.viewsCount || 0) + 1 } : item
      )
    );
    void trackSiteVisit(`/annonce/${listingId}`, listingId);
  };

  // Soumission d'une demande de visite locataire
  const submitRentalRequest = async (params: {
    listingId: string;
    fullName: string;
    phone: string;
    email?: string;
    message?: string;
    desiredVisitDate?: string;
    consentCdp: boolean;
    honeypot?: string;
  }): Promise<{ success: boolean; requestId?: string; error?: string }> => {
    // 1. Validation & Anti-Spam
    const validation = validateRentalRequest(params);
    if (validation.isSpam) {
      return { success: true, requestId: 'spam-dropped' };
    }
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0] || 'Veuillez vérifier les informations saisies.';
      return { success: false, error: firstError };
    }

    const listing = listings.find((l) => l.id === params.listingId);
    if (!listing) {
      return { success: false, error: 'Annonce introuvable.' };
    }

    const agency = agencies.find((a) => a.id === listing.agencyId);
    const agencyName = agency ? agency.name : listing.agencyName;

    // Enregistrement sécurisé dans Supabase via RPC
    const { data: rpcReq, error: rpcErr } = await supabase.rpc('submit_rental_request', {
      p_listing_id: listing.id,
      p_full_name: validation.sanitized.fullName,
      p_phone: validation.sanitized.phone,
      p_email: validation.sanitized.email || null,
      p_message: validation.sanitized.message || null,
      p_desired_visit_date: validation.sanitized.desiredVisitDate || null,
    });

    if (rpcErr || !rpcReq?.success) {
      return {
        success: false,
        error: rpcReq?.error || "Impossible d'enregistrer votre demande pour le moment. Veuillez réessayer.",
      };
    }

    const newRequestId = String(rpcReq.requestId || crypto.randomUUID());
    const newRequest: RentalRequest = {
      id: newRequestId,
      listingId: listing.id,
      listingTitle: listing.title,
      listingNeighborhood: listing.neighborhoodName,
      listingRent: listing.monthlyRent,
      agencyId: listing.agencyId,
      agencyName,
      fullName: validation.sanitized.fullName,
      phone: validation.sanitized.phone,
      consentCdp: true,
      email: validation.sanitized.email || '',
      message: validation.sanitized.message || '',
      desiredVisitDate: validation.sanitized.desiredVisitDate || '',
      status: 'nouvelle',
      emailStatus: 'envoye',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setRequests((prev) => [newRequest, ...prev]);

    // Notification email complémentaire si le relais serveur est actif
    try {
      const gmailResult = await sendVisitEmailViaGmail({
        requestId: newRequestId,
        listingId: listing.id,
        listingTitle: listing.title,
        listingNeighborhood: listing.neighborhoodName,
        listingRent: listing.monthlyRent,
        agencyName,
        fullName: validation.sanitized.fullName,
        phone: validation.sanitized.phone,
        email: validation.sanitized.email || '',
        message: validation.sanitized.message || '',
        desiredVisitDate: validation.sanitized.desiredVisitDate || '',
      });

      if (gmailResult.success) {
        setRequests((prev) =>
          prev.map((r) =>
            r.id === newRequestId
              ? {
                  ...r,
                  emailStatus: 'envoye',
                  resendEmailId: gmailResult.messageId,
                  emailSentAt: new Date().toISOString(),
                }
              : r
          )
        );
      }
    } catch {
      // Non bloquant : la demande est déjà enregistrée dans Supabase et visible sur /admin
    }

    // Le locataire a toujours confirmation de sa demande
    return { success: true, requestId: newRequestId };
  };

  const uploadListingPhotos = async (photosList: ListingPhoto[]): Promise<string[]> => {
    const photoUrls: string[] = [];
    const safeSlice = (photosList || []).slice(0, 10);
    for (let i = 0; i < safeSlice.length; i++) {
      const p = safeSlice[i];
      const safeInputUrl = sanitizeImageUrl(p.publicUrl);
      if (!safeInputUrl) continue;
      if (safeInputUrl.startsWith('data:')) {
        try {
          const res = await fetch(safeInputUrl);
          const blob = await res.blob();
          const allowedTypes: Record<string, string> = {
            'image/jpeg': 'jpg',
            'image/jpg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
          };
          const ext = allowedTypes[blob.type] || 'jpg';
          if (blob.size > 5 * 1024 * 1024 || !allowedTypes[blob.type]) {
            continue;
          }
          const fileName = `${Date.now()}-${i}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
          const { data: upData } = await supabase.storage.from('property-photos').upload(fileName, blob, {
            contentType: blob.type || 'image/jpeg',
            upsert: false,
          });
          if (upData) {
            const { data: urlData } = supabase.storage.from('property-photos').getPublicUrl(fileName);
            const cleanStored = sanitizeImageUrl(urlData.publicUrl);
            if (cleanStored) photoUrls.push(cleanStored);
          } else {
            photoUrls.push(safeInputUrl);
          }
        } catch {
          photoUrls.push(safeInputUrl);
        }
      } else {
        photoUrls.push(safeInputUrl);
      }
    }
    return photoUrls;
  };

  // Add listing with Supabase persistence (created in 'en_attente' status until admin validates)
  const addListing = async (
    listingData: Omit<Listing, 'id' | 'slug' | 'viewsCount' | 'confirmationToken' | 'lastAvailabilityConfirmedAt' | 'createdAt' | 'updatedAt'>
  ): Promise<Listing> => {
    const targetAgencyId = activeAgency?.id || listingData.agencyId;
    if (!agencyToken) {
      throw new Error('Session agence expirée. Reconnectez-vous pour publier une annonce.');
    }

    const photoUrls = await uploadListingPhotos(listingData.photos || []);

    const { data: rpcRes, error } = await supabase.rpc('agency_submit_listing', {
      p_token: agencyToken,
      p_neighborhood_id: listingData.neighborhoodId,
      p_title: listingData.title,
      p_property_type: listingData.propertyType,
      p_monthly_rent: Number(listingData.monthlyRent),
      p_deposit_advance: Number(listingData.depositAdvance) || 0,
      p_charges_included: Boolean(listingData.chargesIncluded),
      p_bedrooms: Number(listingData.bedrooms) || 0,
      p_bathrooms: Number(listingData.bathrooms) || 0,
      p_surface_area: listingData.surfaceArea ? Number(listingData.surfaceArea) : 0,
      p_is_furnished: Boolean(listingData.isFurnished),
      p_description: listingData.description,
      p_features: listingData.features || [],
      p_photos: photoUrls,
    });

    if (error || !rpcRes || !rpcRes.success) {
      throw new Error(rpcRes?.error || error?.message || 'Erreur lors de l\'enregistrement de l\'annonce');
    }

    const newId = rpcRes.listingId || `list-${Date.now()}`;
    const newListing: Listing = {
      ...listingData,
      id: newId,
      agencyId: targetAgencyId,
      status: 'en_attente',
      photos: photoUrls.map((url, idx) => ({
        id: `p-${idx}`,
        listingId: newId,
        storagePath: url,
        publicUrl: url,
        position: idx + 1,
        isPrimary: idx === 0,
      })),
      slug: generateListingSlug(listingData.title, listingData.neighborhoodName),
      viewsCount: 0,
      confirmationToken: `token-${Math.random().toString(36).substring(2, 10)}`,
      lastAvailabilityConfirmedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setListings((prev) => [newListing, ...prev]);

    if (targetAgencyId) {
      void supabase.rpc('agency_get_my_listings', { p_token: agencyToken }).then(({ data: agencyListings }: any) => {
        if (agencyListings && Array.isArray(agencyListings)) {
          const normalized = normalizeListings(agencyListings);
          setListings((prev) => [...normalized, ...prev.filter((l) => l.agencyId !== targetAgencyId)]);
        }
      });
    }

    return newListing;
  };

  // Update listing with Supabase persistence
  const updateListing = async (id: string, updates: Partial<Listing>) => {
    const uploadedUrls = updates.photos ? await uploadListingPhotos(updates.photos) : null;
    const normalizedPhotos: ListingPhoto[] | undefined = uploadedUrls
      ? uploadedUrls.map((url, idx) => ({
          id: updates.photos?.[idx]?.id || `p-${idx}`,
          listingId: id,
          storagePath: url,
          publicUrl: url,
          position: idx + 1,
          isPrimary: idx === 0,
        }))
      : undefined;

    setListings((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              ...updates,
              ...(normalizedPhotos ? { photos: normalizedPhotos } : {}),
              updatedAt: new Date().toISOString(),
            }
          : l
      )
    );

    if (agencyToken) {
      try {
        const { data: res } = await supabase.rpc('agency_save_listing_edits', {
          p_token: agencyToken,
          p_listing_id: id,
          p_neighborhood_id: updates.neighborhoodId || null,
          p_title: updates.title || null,
          p_property_type: updates.propertyType || null,
          p_monthly_rent: updates.monthlyRent != null ? Number(updates.monthlyRent) : null,
          p_deposit_advance: updates.depositAdvance != null ? Number(updates.depositAdvance) : null,
          p_charges_included: typeof updates.chargesIncluded === 'boolean' ? updates.chargesIncluded : null,
          p_bedrooms: updates.bedrooms != null ? Number(updates.bedrooms) : null,
          p_bathrooms: updates.bathrooms != null ? Number(updates.bathrooms) : null,
          p_surface_area: updates.surfaceArea != null ? Number(updates.surfaceArea) : null,
          p_is_furnished: typeof updates.isFurnished === 'boolean' ? updates.isFurnished : null,
          p_description: updates.description || null,
          p_features: Array.isArray(updates.features) ? updates.features : null,
          p_photos: uploadedUrls && uploadedUrls.length > 0 ? uploadedUrls : null,
        });
        if (res?.code === 'SESSION_EXPIRED') {
          clearAgencyLocalSession();
        } else if (res?.success) {
          void supabase.rpc('agency_get_my_listings', { p_token: agencyToken }).then(({ data: agencyListings }: any) => {
            if (Array.isArray(agencyListings)) {
              const normalized = normalizeListings(agencyListings);
              setListings((prev) => [...normalized, ...prev.filter((l) => l.agencyId !== activeAgency?.id)]);
            }
          });
        }
      } catch (err) {
        console.warn('[imovex Supabase] Erreur mise à jour annonce:', err);
      }
    }
  };

  // Delete listing
  const deleteListing = async (id: string) => {
    if (!isAdminAuthenticated && agencyToken) {
      // Une agence ne supprime jamais définitivement : l'annonce est masquée (seul l'admin supprime)
      const { data: res } = await supabase.rpc('agency_update_listing_status', {
        p_token: agencyToken,
        p_listing_id: id,
        p_status: 'masque',
      });
      if (res?.success) {
        setListings((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'masque' as ListingStatus } : l)));
      } else if (res?.code === 'SESSION_EXPIRED') {
        clearAgencyLocalSession();
      }
      return;
    }

    if (!isAdminAuthenticated || !adminToken) return;
    setListings((prev) => prev.filter((l) => l.id !== id));
    try {
      const { data: res } = await supabase.rpc('admin_remove_listing', {
        p_token: adminToken,
        p_listing_id: id,
      });
      if (res?.code === 'ADMIN_SESSION_REQUIRED') {
        clearAdminLocalSession();
      }
    } catch (err) {
      console.warn('[imovex Supabase] Suppression annonce:', err);
    }
  };

  // Update status (disponible, reserve, loue, masque, en_attente) with Supabase persistence
  const updateListingStatus = async (id: string, newStatus: ListingStatus) => {
    if (!isAdminAuthenticated && agencyToken) {
      const { data: res } = await supabase.rpc('agency_update_listing_status', {
        p_token: agencyToken,
        p_listing_id: id,
        p_status: newStatus,
      });
      if (res?.success) {
        setListings((prev) =>
          prev.map((l) => (l.id === id ? { ...l, status: newStatus, updatedAt: new Date().toISOString() } : l))
        );
      } else if (res?.code === 'SESSION_EXPIRED') {
        clearAgencyLocalSession();
      }
      return;
    }

    if (!isAdminAuthenticated || !adminToken) return;

    setListings((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              status: newStatus,
              lastAvailabilityConfirmedAt:
                newStatus === 'disponible' ? new Date().toISOString() : l.lastAvailabilityConfirmedAt,
              updatedAt: new Date().toISOString(),
            }
          : l
      )
    );

    try {
      const { data: res } = await supabase.rpc('admin_set_listing_status', {
        p_token: adminToken,
        p_listing_id: id,
        p_status: newStatus,
      });
      if (res?.code === 'ADMIN_SESSION_REQUIRED') {
        clearAdminLocalSession();
      }
    } catch (err) {
      console.warn('[imovex Supabase] Mise à jour statut annonce:', err);
    }
  };

  // Confirm availability
  const confirmListingAvailability = (tokenOrId: string): boolean => {
    const target = listings.find((l) => l.confirmationToken === tokenOrId || l.id === tokenOrId);
    if (!target) return false;
    if (target.status !== 'en_attente') {
      void updateListingStatus(target.id, 'disponible');
    }
    return true;
  };

  // Register agency via Supabase
  const registerAgency = async (data: {
    name: string;
    contactEmail: string;
    phone: string;
    password: string;
    address?: string;
    ninea?: string;
  }): Promise<Agency> => {
    const { data: res, error } = await supabase.rpc('register_agency', {
      p_name: data.name.trim(),
      p_email: data.contactEmail.trim().toLowerCase(),
      p_password: data.password,
      p_phone: data.phone.trim(),
      p_address: data.address?.trim() || '',
      p_ninea: data.ninea?.trim() || '',
    });

    if (error || !res || !res.success) {
      throw new Error(res?.error || error?.message || 'Erreur lors de la création du compte agence');
    }

    const dummyAgency: Agency = {
      id: `temp-${Date.now()}`,
      name: data.name.trim(),
      slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      contactEmail: data.contactEmail.trim().toLowerCase(),
      phone: data.phone.trim(),
      address: data.address || '',
      ninea: data.ninea || '',
      status: 'pending',
      isAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setAgencies((previous) => [...previous.filter((item) => item.contactEmail !== dummyAgency.contactEmail), dummyAgency]);
    return dummyAgency;
  };

  // Admin update agency status via Supabase (protégé par jeton admin_sessions)
  const updateAgencyStatus = async (agencyId: string, status: 'approved' | 'rejected' | 'suspended' | 'pending', reason?: string) => {
    if (!isAdminAuthenticated || !adminToken) return;
    setAgencies((prev) =>
      prev.map((a) =>
        a.id === agencyId ? { ...a, status, rejectionReason: reason, updatedAt: new Date().toISOString() } : a
      )
    );

    try {
      const { data: res } = await supabase.rpc('admin_set_agency_status', {
        p_token: adminToken,
        p_agency_id: agencyId,
        p_status: status,
        p_reason: reason || null,
      });
      if (res?.code === 'ADMIN_SESSION_REQUIRED') {
        clearAdminLocalSession();
      }
    } catch (err) {
      console.warn('[imovex Supabase] Erreur mise à jour agence:', err);
    }
  };

  // Admin update request status via Supabase (protégé par jeton admin_sessions)
  const updateRequestStatus = async (requestId: string, status: RequestStatus) => {
    if (!isAdminAuthenticated || !adminToken) return;
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId ? { ...r, status, updatedAt: new Date().toISOString() } : r
      )
    );

    try {
      const { data: res } = await supabase.rpc('admin_set_request_status', {
        p_token: adminToken,
        p_request_id: requestId,
        p_status: status,
      });
      if (res?.code === 'ADMIN_SESSION_REQUIRED') {
        clearAdminLocalSession();
      }
    } catch (err) {
      console.warn('[imovex Supabase] Mise à jour statut demande:', err);
    }
  };

  // Admin resend email or confirm centralized Supabase sync
  const resendRequestEmail = async (requestId: string): Promise<{ success: boolean; message: string }> => {
    const req = requests.find((r) => r.id === requestId);
    if (!req) return { success: false, message: 'Demande introuvable.' };

    const gmailResult = await sendVisitEmailViaGmail({
      requestId: req.id,
      listingId: req.listingId,
      listingTitle: req.listingTitle,
      listingNeighborhood: req.listingNeighborhood,
      listingRent: req.listingRent,
      agencyName: req.agencyName,
      fullName: req.fullName,
      phone: req.phone,
      email: req.email,
      message: req.message,
      desiredVisitDate: req.desiredVisitDate,
    });

    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, emailStatus: 'envoye', emailErrorMessage: undefined, emailSentAt: new Date().toISOString() }
          : r
      )
    );

    if (gmailResult.success) {
      return { success: true, message: `Email expédié vers ${ADMIN_EMAIL} et enregistré dans Supabase !` };
    }
    return {
      success: true,
      message: `Demande synchronisée dans Supabase et accessible en temps réel sur /admin (${ADMIN_EMAIL}).`,
    };
  };

  const toggleNeighborhoodStatus = async (id: string) => {
    if (!isAdminAuthenticated || !adminToken) return;
    setNeighborhoods((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isActive: !n.isActive } : n))
    );
    try {
      const { data: res } = await supabase.rpc('admin_switch_neighborhood', {
        p_token: adminToken,
        p_neighborhood_id: id,
      });
      if (res?.code === 'ADMIN_SESSION_REQUIRED') {
        clearAdminLocalSession();
      }
    } catch (err) {
      console.warn('[imovex Supabase] Erreur bascule quartier:', err);
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        currentRole,
        setCurrentRole,
        activeAgency,
        setActiveAgencyId,
        adminEmail: ADMIN_EMAIL,
        isGoogleAuthenticated: Boolean(currentUser),
        loginWithGoogle,
        logoutUser,
        tenantProfile,
        loginTenantDirect,
        loginTenantWithGoogle,
        logoutTenant,
        isAdminAuthenticated,
        adminToken,
        loginAdminWithCredentials,
        loginAdminWithGoogle,
        logoutAdmin,
        refreshAdminOverview,
        listTenantAccounts,
        trackSiteVisit,
        getAnalyticsReport,
        isAgencyAuthenticated,
        loginAgency,
        logoutAgency,
        neighborhoods,
        listings,
        agencies,
        requests,
        isFirestoreSyncing,
        favoriteIds,
        toggleFavorite,
        isFavorite,
        submitRentalRequest,
        incrementListingViews,
        addListing,
        updateListing,
        deleteListing,
        updateListingStatus,
        confirmListingAvailability,
        registerAgency,
        updateAgencyStatus,
        updateRequestStatus,
        resendRequestEmail,
        toggleNeighborhoodStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextType {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
