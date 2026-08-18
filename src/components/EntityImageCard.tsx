import React, { useState } from 'react';
import { ImageCardData, EntityType, VisualGalleryItem } from '../types';
import {
  Sparkles,
  ExternalLink,
  MapPin,
  User,
  Landmark,
  Box,
  Lightbulb,
  Compass,
  ImageOff,
  Navigation,
  Globe,
  Palette,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Layers,
  Crown,
  Building2,
  Shield,
  Scroll,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EntityImageCardProps {
  imageCard?: ImageCardData;
  entityType: EntityType;
  imageQuery: string;
  wikimediaImage?: {
    imageUrl?: string;
    thumbnailUrl?: string;
    caption?: string;
    summary?: string;
    sourceUrl?: string;
    coordinates?: { lat: number; lon: number };
    source?: string;
    authorOrArtist?: string;
    dateOrEra?: string;
    medium?: string;
    locationOrMuseum?: string;
    gallery?: VisualGalleryItem[];
  } | null;
  isLoadingImage?: boolean;
}

export const EntityImageCard: React.FC<EntityImageCardProps> = ({
  imageCard,
  entityType,
  imageQuery,
  wikimediaImage,
  isLoadingImage,
}) => {
  const [imageError, setImageError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState<number>(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Collect all available gallery images (from API gallery, primary wikimedia, and imageCard)
  const galleryItems: VisualGalleryItem[] = [];

  if (wikimediaImage?.gallery && wikimediaImage.gallery.length > 0) {
    wikimediaImage.gallery.forEach((item) => {
      if (item.imageUrl && !galleryItems.some((g) => g.imageUrl === item.imageUrl)) {
        galleryItems.push(item);
      }
    });
  }

  if (wikimediaImage?.imageUrl && !galleryItems.some((g) => g.imageUrl === wikimediaImage.imageUrl)) {
    galleryItems.unshift({
      imageUrl: wikimediaImage.imageUrl,
      thumbnailUrl: wikimediaImage.thumbnailUrl || wikimediaImage.imageUrl,
      caption: wikimediaImage.caption,
      description: wikimediaImage.summary,
      sourceUrl: wikimediaImage.sourceUrl,
      source: wikimediaImage.source,
      authorOrArtist: wikimediaImage.authorOrArtist,
      dateOrEra: wikimediaImage.dateOrEra,
      medium: wikimediaImage.medium,
      locationOrMuseum: wikimediaImage.locationOrMuseum,
      coordinates: wikimediaImage.coordinates,
    });
  }

  if (imageCard?.imageUrl && !galleryItems.some((g) => g.imageUrl === imageCard.imageUrl)) {
    galleryItems.push({
      imageUrl: imageCard.imageUrl,
      caption: imageCard.imageCaption || imageCard.title,
      sourceUrl: imageCard.sourceUrl,
    });
  }

  const currentItem: VisualGalleryItem = galleryItems[selectedGalleryIdx] || {
    imageUrl: wikimediaImage?.imageUrl || imageCard?.imageUrl,
    caption: wikimediaImage?.caption || imageCard?.title || imageQuery,
    description: wikimediaImage?.summary,
    sourceUrl: wikimediaImage?.sourceUrl || imageCard?.sourceUrl,
    source: wikimediaImage?.source || 'Verified Art Archive',
    coordinates: wikimediaImage?.coordinates,
    authorOrArtist: wikimediaImage?.authorOrArtist,
    dateOrEra: wikimediaImage?.dateOrEra,
    medium: wikimediaImage?.medium,
    locationOrMuseum: wikimediaImage?.locationOrMuseum,
  };

  const displayImageUrl = !imageError && currentItem.imageUrl;

  const getEntityBadge = () => {
    switch (entityType) {
      case 'painting':
        return {
          icon: <Palette className="w-3.5 h-3.5 text-rose-500" />,
          label: 'Masterpiece Painting',
          bg: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20',
        };
      case 'sculpture':
        return {
          icon: <Crown className="w-3.5 h-3.5 text-amber-500" />,
          label: 'Classical Sculpture / Statue',
          bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
        };
      case 'artwork':
        return {
          icon: <Sparkles className="w-3.5 h-3.5 text-purple-500" />,
          label: 'Fine Art / Masterwork',
          bg: 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20',
        };
      case 'artifact':
        return {
          icon: <Scroll className="w-3.5 h-3.5 text-amber-600" />,
          label: 'Historical Artifact',
          bg: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/20',
        };
      case 'monument':
        return {
          icon: <Shield className="w-3.5 h-3.5 text-indigo-500" />,
          label: 'Historical Monument',
          bg: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
        };
      case 'architecture':
        return {
          icon: <Building2 className="w-3.5 h-3.5 text-teal-500" />,
          label: 'Architectural Wonder',
          bg: 'bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20',
        };
      case 'historic_figure':
      case 'person':
        return {
          icon: <User className="w-3.5 h-3.5 text-emerald-500" />,
          label: 'Historical Figure',
          bg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
        };
      case 'place':
        return {
          icon: <MapPin className="w-3.5 h-3.5 text-rose-500" />,
          label: 'Historical Place',
          bg: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20',
        };
      case 'landmark':
        return {
          icon: <Landmark className="w-3.5 h-3.5 text-amber-500" />,
          label: 'Historic Landmark',
          bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
        };
      default:
        return {
          icon: <Compass className="w-3.5 h-3.5 text-indigo-500" />,
          label: `${entityType.replace(/_/g, ' ')} Card`,
          bg: 'bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/20',
        };
    }
  };

  const badge = getEntityBadge();
  const hasCoordinates = Boolean(currentItem.coordinates?.lat && currentItem.coordinates?.lon);

  // Extract artist, era, medium, museum from imageCard or currentItem
  const artist = imageCard?.artistOrCreator || currentItem.authorOrArtist;
  const era = imageCard?.yearOrEra || currentItem.dateOrEra;
  const medium = imageCard?.mediumOrMaterial || currentItem.medium;
  const museum = imageCard?.currentLocationOrMuseum || currentItem.locationOrMuseum;

  return (
    <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 shadow-sm transition-all">
      {/* Header Bar */}
      <div className="px-3.5 py-2 bg-stone-100/90 dark:bg-stone-800/90 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge.bg}`}>
            {badge.icon}
            <span className="capitalize">{badge.label}</span>
          </span>
          {imageCard?.category && (
            <span className="text-stone-500 dark:text-stone-400 text-xs truncate hidden sm:inline">
              · {imageCard.category}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {hasCoordinates && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${currentItem.coordinates!.lat},${currentItem.coordinates!.lon}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800/60"
              title="View on Google Maps"
            >
              <Navigation className="w-3 h-3" />
              <span>Map</span>
            </a>
          )}

          {currentItem.sourceUrl && (
            <a
              href={currentItem.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-[11px] text-stone-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
              title="View Original Encyclopedia / Museum Entry"
            >
              <span>{currentItem.source || 'Museum Source'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Main High-Res Image Area */}
      <div className="relative w-full aspect-video bg-stone-900 overflow-hidden flex items-center justify-center group">
        {isLoadingImage && (
          <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-stone-200 via-stone-300 to-stone-200 dark:from-stone-800 dark:via-stone-700 dark:to-stone-800 flex items-center justify-center">
            <span className="text-xs text-stone-500 font-medium">Loading verified museum artwork...</span>
          </div>
        )}

        {displayImageUrl ? (
          <>
            <img
              src={displayImageUrl}
              alt={currentItem.caption || imageCard?.title || imageQuery}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImageError(true)}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-contain object-center transition-opacity duration-300 cursor-zoom-in ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              onClick={() => setIsZoomOpen(true)}
            />

            {/* Hover Zoom Prompt */}
            <button
              onClick={() => setIsZoomOpen(true)}
              className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-[11px] font-medium shadow-md cursor-pointer"
              title="Inspect in High-Resolution"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Zoom</span>
            </button>

            {/* Bottom Caption Overlay */}
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2.5 text-[11px] text-stone-200 backdrop-blur-[1px] flex items-center justify-between gap-2">
              <span className="truncate pr-2 font-medium">
                {currentItem.caption || imageCard?.title || imageQuery}
              </span>
              {galleryItems.length > 1 && (
                <span className="flex-shrink-0 px-1.5 py-0.5 rounded bg-black/60 text-stone-300 text-[10px] font-mono">
                  {selectedGalleryIdx + 1}/{galleryItems.length}
                </span>
              )}
            </div>
          </>
        ) : (
          !isLoadingImage && (
            <div className="flex flex-col items-center justify-center p-4 text-center text-stone-400 dark:text-stone-600">
              <ImageOff className="w-7 h-7 mb-1.5 opacity-50" />
              <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                {imageCard?.title || imageQuery}
              </p>
              <p className="text-[11px] text-stone-500">
                {entityType === 'painting'
                  ? 'Masterpiece Painting'
                  : entityType === 'sculpture'
                  ? 'Historical Sculpture'
                  : entityType === 'place'
                  ? 'Geographic Location / Landmark'
                  : 'Historical Entity'}
              </p>
            </div>
          )
        )}
      </div>

      {/* Gallery Selector Strip if multiple views / angles exist */}
      {galleryItems.length > 1 && (
        <div className="px-3 py-1.5 bg-stone-100 dark:bg-stone-800/80 border-b border-stone-200 dark:border-stone-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1 flex-shrink-0">
            <Layers className="w-3 h-3" />
            Views:
          </span>
          {galleryItems.map((item, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSelectedGalleryIdx(idx);
                setImageError(false);
                setImgLoaded(false);
              }}
              className={`relative flex-shrink-0 w-10 h-7 rounded overflow-hidden border transition-all cursor-pointer ${
                selectedGalleryIdx === idx
                  ? 'border-amber-500 ring-1 ring-amber-500 shadow-sm'
                  : 'border-stone-300 dark:border-stone-700 opacity-60 hover:opacity-100'
              }`}
              title={item.caption || `View ${idx + 1}`}
            >
              <img
                src={item.thumbnailUrl || item.imageUrl}
                alt=""
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </button>
          ))}
        </div>
      )}

      {/* Museum Specifications & Provenance Shelf */}
      {(artist || era || medium || museum) && (
        <div className="px-3.5 py-2.5 bg-amber-50/60 dark:bg-amber-950/20 border-b border-amber-200/50 dark:border-amber-900/30 grid grid-cols-2 gap-2 text-xs">
          {artist && (
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                Artist / Creator
              </span>
              <span className="font-semibold text-stone-800 dark:text-stone-200 truncate block">
                {artist}
              </span>
            </div>
          )}

          {era && (
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                Date / Era
              </span>
              <span className="font-semibold text-stone-800 dark:text-stone-200 truncate block">
                {era}
              </span>
            </div>
          )}

          {medium && (
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                Medium / Material
              </span>
              <span className="text-stone-700 dark:text-stone-300 truncate block">
                {medium}
              </span>
            </div>
          )}

          {museum && (
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                Location / Museum
              </span>
              <span className="text-stone-700 dark:text-stone-300 truncate block">
                {museum}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Entity Summary & Facts */}
      <div className="p-3.5 space-y-2.5">
        {/* Verified Encyclopedia / Museum Summary */}
        {currentItem.description || wikimediaImage?.summary ? (
          <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-normal">
            {currentItem.description || wikimediaImage?.summary}
          </p>
        ) : (
          imageCard?.oneSentenceBio && (
            <p className="text-xs font-medium text-stone-800 dark:text-stone-200 leading-relaxed">
              {imageCard.oneSentenceBio}
            </p>
          )
        )}

        {/* Key Historical & Artistic Facts */}
        {imageCard?.keyFacts && imageCard.keyFacts.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-stone-200/60 dark:border-stone-800/60">
            <span className="text-[10px] font-bold tracking-wider uppercase text-stone-400 dark:text-stone-500 block">
              {entityType === 'painting' || entityType === 'sculpture' || entityType === 'artwork'
                ? 'Art Historical Context & Significance'
                : entityType === 'place' || entityType === 'landmark'
                ? 'Geographical & Historical Context'
                : 'Key Historical Facts'}
            </span>
            <ul className="space-y-1">
              {imageCard.keyFacts.map((fact, idx) => (
                <li
                  key={idx}
                  className="text-xs text-stone-600 dark:text-stone-300 flex items-start gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 flex-shrink-0" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Fullscreen High-Definition Lightbox Modal */}
      <AnimatePresence>
        {isZoomOpen && displayImageUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-between p-4 backdrop-blur-md"
            onClick={() => setIsZoomOpen(false)}
          >
            {/* Top Toolbar */}
            <div
              className="w-full max-w-5xl flex items-center justify-between text-white z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-amber-500 text-black font-bold text-xs uppercase">
                  HD Visual Inspector
                </span>
                <span className="text-sm font-semibold truncate max-w-xs sm:max-w-md">
                  {currentItem.caption || imageCard?.title || imageQuery}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setZoomLevel((z) => Math.min(z + 0.5, 3.5))}
                  className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setZoomLevel((z) => Math.max(z - 0.5, 0.75))}
                  className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setZoomLevel(1)}
                  className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors cursor-pointer"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsZoomOpen(false)}
                  className="p-2 rounded-lg bg-stone-800 hover:bg-rose-600 text-stone-200 transition-colors cursor-pointer ml-2"
                  title="Close Lightbox"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* High-Resolution Zoom Pan Canvas */}
            <div
              className="relative flex-1 w-full max-w-5xl flex items-center justify-center overflow-auto p-2"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={displayImageUrl}
                alt=""
                style={{
                  transform: `scale(${zoomLevel})`,
                  transition: 'transform 0.2s ease-out',
                }}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] object-contain rounded shadow-2xl"
              />
            </div>

            {/* Bottom Details Footer */}
            <div
              className="w-full max-w-5xl p-3 rounded-xl bg-stone-900/90 border border-stone-800 text-stone-300 text-xs flex flex-wrap items-center justify-between gap-3 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-0.5">
                <span className="font-medium text-white">
                  {artist ? `${artist} • ` : ''}
                  {era ? `${era} • ` : ''}
                  {museum || 'World Cultural Heritage'}
                </span>
                {medium && <p className="text-[11px] text-stone-400">Medium: {medium}</p>}
              </div>

              {currentItem.sourceUrl && (
                <a
                  href={currentItem.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs text-amber-400 hover:underline font-semibold"
                >
                  <span>Open Museum Record</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
