import React from 'react';
import { Listing } from '../../types/database.ts';
import { formatFCFA, getWhatsAppListingShareUrl } from '../../lib/utils/formatters.ts';
import { useApp } from '../../lib/store/appStore.tsx';
import { useThemeLanguage } from '../../lib/i18n/ThemeLanguageContext.tsx';
import { WhatsAppIcon } from '../common/WhatsAppIcon.tsx';
import { Camera, MapPin, Building, BedDouble, Bath, Maximize2, Heart } from 'lucide-react';

interface ListingCardProps {
  listing: Listing;
  onClick: () => void;
  index?: number;
}

export const ListingCard: React.FC<ListingCardProps> = ({ listing, onClick, index }) => {
  const { t, language } = useThemeLanguage();
  const { isFavorite, toggleFavorite } = useApp();
  const liked = isFavorite(listing.id);
  const primaryPhoto = listing.photos[0]?.publicUrl || '';
  const isRented = listing.status === 'loue';
  const isReserved = listing.status === 'reserve';

  // Translate property type
  const typeKey = listing.propertyType === 'appartement' ? 'typeApartment'
    : listing.propertyType === 'villa' ? 'typeVilla'
    : listing.propertyType === 'studio' ? 'typeStudio'
    : listing.propertyType === 'maison' ? 'typeHouse'
    : listing.propertyType === 'chambre' ? 'typeRoom'
    : 'typeApartment';

  const indexLabel = typeof index === 'number' ? String(index + 1).padStart(2, '0') : null;

  return (
    <article
      onClick={onClick}
      className="group bg-white dark:bg-neutral-950 rounded-sm border border-black/12 dark:border-white/15 hover:border-black/45 dark:hover:border-white/45 hover:-translate-y-1 hover:shadow-[0_22px_45px_-18px_rgba(0,0,0,0.16)] dark:hover:shadow-[0_22px_45px_-18px_rgba(255,255,255,0.08)] overflow-hidden transition-all duration-300 cursor-pointer flex flex-col h-full"
    >
      {/* Top Noble Gallery Index Strip */}
      <div className="px-4 py-2.5 border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-2 bg-[#faf9f7] dark:bg-black text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
        <span className="truncate font-semibold text-black dark:text-white">
          {indexLabel ? `N° ${indexLabel} · ` : ''}{t(typeKey as any)}
        </span>
        <span className="truncate">{listing.neighborhoodName}</span>
      </div>

      {/* Photo Container */}
      <div className="relative aspect-[4/3] w-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden border-b border-black/8 dark:border-white/10">
        {primaryPhoto ? (
          <img
            src={primaryPhoto}
            alt={listing.title}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out ${
              isRented ? 'grayscale opacity-75' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-neutral-900 text-slate-400">
            <Building className="w-8 h-8 mb-1" />
            <span className="text-xs">Photo</span>
          </div>
        )}

        {/* Quiet status or photo counter */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          {isRented && (
            <span className="bg-slate-900/90 text-white text-xs font-semibold px-2.5 py-1 rounded">
              {t('cardRented')}
            </span>
          )}
          {isReserved && (
            <span className="bg-amber-600/90 text-white text-xs font-semibold px-2.5 py-1 rounded">
              {t('cardReserved')}
            </span>
          )}
          {listing.isFurnished && (
            <span className="bg-slate-900/80 backdrop-blur-xs text-white text-[11px] font-medium px-2 py-0.5 rounded">
              {t('cardFurnished')}
            </span>
          )}
        </div>

        {/* Boutons rapides : Favori & WhatsApp */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(listing.id);
            }}
            className={`w-8 h-8 rounded-full shadow-md flex items-center justify-center transition-all duration-200 cursor-pointer ${
              liked
                ? 'bg-rose-600 text-white'
                : 'bg-white/95 dark:bg-black/95 text-neutral-700 dark:text-neutral-200 hover:text-rose-600'
            }`}
            title={liked ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            aria-label={liked ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const url = getWhatsAppListingShareUrl(listing, language);
              window.open(url, '_blank', 'noopener,noreferrer');
            }}
            className="w-8 h-8 rounded-full bg-white/95 dark:bg-black/95 hover:bg-[#25D366] text-[#25D366] hover:text-white dark:text-[#25D366] dark:hover:text-white shadow-md flex items-center justify-center transition-all duration-200 cursor-pointer group/wa"
            title={t('shareWhatsAppTooltip')}
            aria-label={t('shareWhatsAppTooltip')}
          >
            <WhatsAppIcon className="w-4 h-4 fill-current group-hover/wa:scale-110 transition-transform" />
          </button>
        </div>

        <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium px-2 py-0.5 rounded flex items-center gap-1">
          <Camera className="w-3 h-3" />
          <span>{listing.photos.length || 1}</span>
        </div>
      </div>

      {/* Content Details */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3.5">
        <div>
          {/* Title */}
          <h3 className="font-luxury text-xl font-semibold leading-snug text-black dark:text-white line-clamp-2 group-hover:opacity-80 transition-opacity mb-3">
            {listing.title}
          </h3>

          {/* Key Specs Architectural Grid */}
          <div className="grid grid-cols-3 border border-black/10 dark:border-white/12 divide-x divide-black/10 dark:divide-white/12 text-[11px] text-neutral-600 dark:text-neutral-300 bg-[#faf9f7]/60 dark:bg-black/40">
            <div className="px-2 py-2 flex items-center justify-center gap-1 font-medium truncate">
              <BedDouble className="w-3.5 h-3.5 text-black dark:text-white shrink-0" />
              <span className="truncate">{listing.bedrooms} {t('cardBedrooms')}</span>
            </div>
            <div className="px-2 py-2 flex items-center justify-center gap-1 font-medium truncate">
              <Bath className="w-3.5 h-3.5 text-black dark:text-white shrink-0" />
              <span className="truncate">{listing.bathrooms} {t('cardBathrooms')}</span>
            </div>
            <div className="px-2 py-2 flex items-center justify-center gap-1 font-mono font-medium truncate">
              {listing.surfaceArea ? (
                <span>{listing.surfaceArea} m²</span>
              ) : listing.chargesIncluded ? (
                <span className="truncate">{t('cardChargesIncluded')}</span>
              ) : (
                <span>Dakar</span>
              )}
            </div>
          </div>
        </div>

        {/* Footer: Price in FCFA and Call to Action */}
        <div className="pt-3.5 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">{t('cardMonthlyRent')}</div>
            <div className="font-display text-base font-bold text-black dark:text-white tabular-nums mt-0.5">
              {formatFCFA(listing.monthlyRent, true)}
            </div>
          </div>
          <span className="inline-flex items-center px-3.5 py-2 rounded-sm bg-black text-white dark:bg-white dark:text-black text-[10px] font-mono font-bold uppercase tracking-[0.14em] group-hover:opacity-85 transition-opacity shrink-0">
            Découvrir →
          </span>
        </div>
      </div>
    </article>
  );
};
