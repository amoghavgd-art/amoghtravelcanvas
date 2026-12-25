import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  X,
  Map as MapIcon,
  LayoutGrid,
  Compass,
  MapPin,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ActiveLocation, ViewMode } from '../types';
import { HERO_AMBIENT_IMAGE, formatCoord, getFallbackImage } from '../lib/curatedMedia';
import { RouteMapView } from './RouteMapView';

interface VisualStageProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  activeLocations: ActiveLocation[];
  pinnedLocations: ActiveLocation[];
  tripTitle: string;
  focusedLocationId: string | null;
  isGenerating: boolean;
  onTogglePin: (loc: ActiveLocation) => void;
  onTossCard: (id: string) => void;
  onClearStage: () => void;
  onFocusOnMap: (loc: ActiveLocation) => void;
}

function VibeCard({
  loc,
  index,
  total,
  isPinned,
  onTogglePin,
  onToss,
  onFocusMap,
  onInspect,
}: {
  loc: ActiveLocation;
  index: number;
  total: number;
  isPinned: boolean;
  onTogglePin: () => void;
  onToss: () => void;
  onFocusMap: () => void;
  onInspect: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const fallback = getFallbackImage(loc.category, `${loc.name} ${loc.region}`);
  const src = imgFailed ? fallback : loc.imageUrl || fallback;

  // Editorial masonry span orchestration
  const spanClass =
    total === 1
      ? 'md:col-span-2 md:row-span-2 min-h-[380px] md:min-h-full'
      : total === 2
      ? 'md:col-span-1 md:row-span-2 min-h-[300px] md:min-h-full'
      : total === 3
      ? index === 0
        ? 'md:col-span-1 md:row-span-2 min-h-[300px] md:min-h-full'
        : 'md:col-span-1 md:row-span-1 min-h-[220px]'
      : index === 0
      ? 'md:col-span-1 md:row-span-1 min-h-[240px]'
      : 'md:col-span-1 md:row-span-1 min-h-[240px]';

  return (
    <motion.article
      layout
      initial={{ x: '-115%', opacity: 0, rotate: -2.2, scale: 0.96 }}
      animate={{ x: 0, opacity: 1, rotate: 0, scale: 1 }}
      exit={{ x: '-125%', opacity: 0, rotate: -4.5, scale: 0.92 }}
      transition={{
        type: 'spring',
        stiffness: 245,
        damping: 26,
        mass: 0.9,
        delay: Math.min(index * 0.09, 0.3),
      }}
      onClick={onInspect}
      className={`group relative rounded-2xl overflow-hidden bg-[#E5DFD5] shadow-[0_10px_30px_rgba(26,26,26,0.1)] cursor-pointer select-none ${spanClass}`}
    >
      <img
        src={src}
        alt={loc.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045] ${
          loc.isLoadingImage ? 'opacity-85' : 'opacity-100'
        }`}
      />

      {/* Contrast Scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/28 to-black/10 transition-opacity duration-300" />

      {/* Top Interactive Hover Controls */}
      <div
        className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onFocusMap}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-[#FAF9F6]/85 backdrop-blur-md text-[#1A1A1A] hover:bg-white transition-all opacity-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer shadow-sm"
          title="Locate on map"
        >
          <MapPin className="w-3 h-3 text-[#E05A47]" />
          <span>Map</span>
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onTogglePin}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-medium backdrop-blur-md transition-all cursor-pointer shadow-sm ${
              isPinned
                ? 'bg-[#E05A47] text-white opacity-100'
                : 'bg-[#FAF9F6]/88 text-[#1A1A1A] hover:bg-white opacity-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100'
            }`}
            aria-label={isPinned ? `Remove ${loc.name} from trip` : `Pin ${loc.name} to trip`}
          >
            <Heart className={`w-3.5 h-3.5 ${isPinned ? 'fill-white' : ''}`} />
            <span>{isPinned ? 'Pinned' : 'Pin'}</span>
          </button>

          <button
            type="button"
            onClick={onToss}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#1A1A1A]/70 backdrop-blur-md text-[#FAF9F6] hover:bg-[#1A1A1A] transition-all opacity-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer shadow-sm"
            aria-label={`Toss away ${loc.name}`}
            title="Toss Away"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editorial Caption */}
      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-[#FAF9F6] z-10">
        <div className="flex items-center gap-2 text-[11px] text-[#FAF9F6]/78 font-medium mb-1">
          <span>{loc.region}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[10.5px]">
            {formatCoord(loc.lat, 'N', 'S')}, {formatCoord(loc.lng, 'E', 'W')}
          </span>
        </div>
        <h3 className="font-serif text-xl sm:text-[23px] leading-tight font-semibold tracking-tight text-white">
          {loc.name}
        </h3>
        <p className="text-[12.5px] leading-relaxed text-[#FAF9F6]/88 mt-1 line-clamp-2 max-w-md">
          {loc.tagline}
        </p>
      </div>
    </motion.article>
  );
}

export function VisualStage({
  viewMode,
  onViewModeChange,
  activeLocations,
  pinnedLocations,
  tripTitle,
  focusedLocationId,
  isGenerating,
  onTogglePin,
  onTossCard,
  onClearStage,
  onFocusOnMap,
}: VisualStageProps) {
  const [selectedLoc, setSelectedLoc] = useState<ActiveLocation | null>(null);
  const pinnedIds = new Set(pinnedLocations.map((p) => p.id));

  const showHero = viewMode === 'collage' && activeLocations.length === 0;

  return (
    <section className="relative w-full h-full bg-[#EFEBE3] overflow-hidden">
      {/* Floating Glass Control Bar */}
      <div className="absolute top-4 left-4 right-4 z-[450] flex items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center p-1 rounded-full bg-[#FAF9F6]/82 backdrop-blur-md border border-[#1A1A1A]/10 shadow-sm">
          <button
            type="button"
            onClick={() => onViewModeChange('collage')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'collage'
                ? 'bg-[#1A1A1A] text-[#FAF9F6]'
                : 'text-[#5C564E] hover:text-[#1A1A1A]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Live Collage</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('map')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[#1A1A1A] text-[#FAF9F6]'
                : 'text-[#5C564E] hover:text-[#1A1A1A]'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Route Map</span>
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {tripTitle && !showHero && (
            <div className="hidden xl:flex items-center px-3.5 py-1.5 rounded-full bg-[#FAF9F6]/82 backdrop-blur-md border border-[#1A1A1A]/10 text-xs font-serif italic text-[#1A1A1A] shadow-sm max-w-[260px] truncate">
              {tripTitle}
            </div>
          )}
          {activeLocations.length > 0 && viewMode === 'collage' && (
            <button
              type="button"
              onClick={onClearStage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF9F6]/82 backdrop-blur-md border border-[#1A1A1A]/10 text-xs font-medium text-[#5C564E] hover:text-[#1A1A1A] hover:bg-white transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              title="Swipe all cards away"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Stage Body */}
      <AnimatePresence mode="wait">
        {viewMode === 'map' ? (
          <motion.div
            key="map-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full h-full"
          >
            <RouteMapView
              activeLocations={activeLocations}
              pinnedLocations={pinnedLocations}
              focusedLocationId={focusedLocationId}
              onTogglePin={onTogglePin}
              onSelectLocation={(loc) => setSelectedLoc(loc)}
            />
          </motion.div>
        ) : showHero ? (
          <motion.div
            key="hero-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, x: '-8%' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full h-full"
          >
            <motion.img
              src={HERO_AMBIENT_IMAGE}
              alt="Misty coastal road at golden hour"
              referrerPolicy="no-referrer"
              initial={{ scale: 1.06 }}
              animate={{ scale: 1.0 }}
              transition={{ duration: 10, ease: 'easeOut' }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A]/75 via-[#1A1A1A]/20 to-[#1A1A1A]/15" />

            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-10 lg:p-14 text-[#FAF9F6]">
              <p className="text-[12px] tracking-wide text-[#FAF9F6]/80 font-medium mb-3">
                Editorial Travel Moodboard · Living Route Stage
              </p>
              <h1 className="font-serif text-[clamp(2.25rem,4.4vw,3.85rem)] leading-[1.06] font-medium tracking-tight max-w-xl [text-wrap:balance]">
                Where are we getting <span className="italic font-normal">lost</span> next?
              </h1>
              <p className="text-sm sm:text-[15px] text-[#FAF9F6]/82 max-w-md mt-4 leading-relaxed">
                Pick a mood on the right or dial up the spontaneity slider. Visual dispatches slide straight onto this canvas as we chart the route.
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="collage-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full pt-16 px-4 pb-4 sm:px-5 sm:pb-5 overflow-y-auto md:overflow-hidden"
          >
            <div
              className={`w-full h-full grid gap-3.5 sm:gap-4 ${
                activeLocations.length === 1
                  ? 'grid-cols-1'
                  : 'grid-cols-1 md:grid-cols-2 md:grid-rows-2'
              }`}
            >
              <AnimatePresence mode="popLayout">
                {activeLocations.slice(0, 4).map((loc, idx) => (
                  <VibeCard
                    key={loc.id}
                    loc={loc}
                    index={idx}
                    total={Math.min(activeLocations.length, 4)}
                    isPinned={pinnedIds.has(loc.id)}
                    onTogglePin={() => onTogglePin(loc)}
                    onToss={() => onTossCard(loc.id)}
                    onFocusMap={() => onFocusOnMap(loc)}
                    onInspect={() => setSelectedLoc(loc)}
                  />
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Curating Shimmer Pill when AI is fetching */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-5 right-5 z-[460] bg-[#FAF9F6]/90 backdrop-blur-md border border-[#1A1A1A]/10 rounded-full px-4 py-2 flex items-center gap-2 text-xs font-medium text-[#1A1A1A] shadow-md"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E05A47] animate-spin" />
            <span>Curating your next scene…</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox Detail Modal */}
      <AnimatePresence>
        {selectedLoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedLoc(null)}
            className="fixed inset-0 z-[1000] bg-[#1A1A1A]/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl bg-[#FAF9F6] rounded-3xl overflow-hidden shadow-2xl border border-[#E5DFD5] grid grid-cols-1 md:grid-cols-12"
            >
              <div className="md:col-span-7 relative aspect-[4/3] md:aspect-auto md:min-h-[380px] bg-[#E5DFD5]">
                <img
                  src={
                    selectedLoc.imageUrl ||
                    getFallbackImage(selectedLoc.category, `${selectedLoc.name} ${selectedLoc.region}`)
                  }
                  alt={selectedLoc.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {selectedLoc.imageAttribution && selectedLoc.imageSource === 'wikimedia' && (
                  <p className="absolute bottom-2.5 left-3 right-3 text-[10px] text-white/80 drop-shadow truncate">
                    Photo: {selectedLoc.imageAttribution} (Wikimedia Commons)
                  </p>
                )}
              </div>

              <div className="md:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[11px] font-medium text-[#665F56]">
                      {selectedLoc.region} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatCoord(selectedLoc.lat, 'N', 'S')}, {formatCoord(selectedLoc.lng, 'E', 'W')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedLoc(null)}
                      className="p-1.5 rounded-full hover:bg-[#F2EEE7] text-[#5C564E] transition-colors cursor-pointer"
                      aria-label="Close detail"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <h2 className="font-serif text-2xl sm:text-[28px] leading-tight font-semibold text-[#1A1A1A]">
                    {selectedLoc.name}
                  </h2>
                  <p className="text-sm text-[#5C564E] leading-relaxed">{selectedLoc.tagline}</p>

                  <div className="pt-3 border-t border-[#E5DFD5]">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#E05A47] mb-1.5">
                      <Compass className="w-3.5 h-3.5" />
                      <span>Detour Note · Chaos {selectedLoc.chaosFactor}%</span>
                    </div>
                    <p className="text-[13px] text-[#1A1A1A] leading-relaxed">
                      {selectedLoc.detourNote}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => onTogglePin(selectedLoc)}
                    className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      pinnedIds.has(selectedLoc.id)
                        ? 'bg-[#E05A47] text-white hover:bg-[#C84836]'
                        : 'bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#333]'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${pinnedIds.has(selectedLoc.id) ? 'fill-white' : ''}`}
                    />
                    {pinnedIds.has(selectedLoc.id) ? 'Pinned to Trip' : 'Pin to Trip'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedLoc;
                      setSelectedLoc(null);
                      onFocusOnMap(target);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium bg-[#F2EEE7] text-[#1A1A1A] hover:bg-[#E5DFD5] transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#E05A47]" />
                    Map
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
