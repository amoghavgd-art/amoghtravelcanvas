import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User } from 'firebase/auth';
import {
  X,
  Trash2,
  MapPin,
  CloudUpload,
  LogIn,
  Bookmark,
  Heart,
  Check,
  ArrowRight,
} from 'lucide-react';
import { ActiveLocation, DrawerMode, SavedItinerary } from '../types';
import { getChaosLabel, getFallbackImage } from '../lib/curatedMedia';

interface ItineraryDrawerProps {
  mode: DrawerMode;
  onModeChange: (mode: DrawerMode) => void;
  onClose: () => void;
  pinnedLocations: ActiveLocation[];
  tripTitle: string;
  onTripTitleChange: (val: string) => void;
  chaosLevel: number;
  activeSavedId: string | null;
  savedItineraries: SavedItinerary[];
  isLoadingSaved: boolean;
  user: User | null;
  onSignIn: () => void;
  onRemovePinned: (id: string) => void;
  onClearPinned: () => void;
  onFocusLocation: (loc: ActiveLocation) => void;
  onSaveTrip: (notes: string) => Promise<void>;
  onLoadItinerary: (itinerary: SavedItinerary) => void;
  onDeleteItinerary: (id: string) => Promise<void>;
}

export function ItineraryDrawer({
  mode,
  onModeChange,
  onClose,
  pinnedLocations,
  tripTitle,
  onTripTitleChange,
  chaosLevel,
  activeSavedId,
  savedItineraries,
  isLoadingSaved,
  user,
  onSignIn,
  onRemovePinned,
  onClearPinned,
  onFocusLocation,
  onSaveTrip,
  onLoadItinerary,
  onDeleteItinerary,
}: ItineraryDrawerProps) {
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setSaveError('');
    setSavedFeedback(false);
  }, [mode, activeSavedId]);

  const handleSave = async () => {
    setSaveError('');
    if (!user) {
      onSignIn();
      return;
    }
    if (pinnedLocations.length === 0) {
      setSaveError('Pin at least one spot before saving your trip.');
      return;
    }
    setSaving(true);
    try {
      await onSaveTrip(notes);
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2600);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save itinerary right now.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {mode !== 'none' && (
        <>
          {/* Soft backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1A1A1A]/30 backdrop-blur-[2px] z-[800]"
          />

          {/* Right Slide-Over Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 310, damping: 32 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-[420px] bg-[#FAF9F6] border-l border-[#E5DFD5] shadow-2xl z-[810] flex flex-col"
          >
            {/* Header & Tabs */}
            <div className="px-6 pt-5 pb-4 border-b border-[#E5DFD5] flex items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 bg-[#F2EEE7] rounded-full">
                <button
                  type="button"
                  onClick={() => onModeChange('itinerary')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'itinerary'
                      ? 'bg-[#1A1A1A] text-[#FAF9F6]'
                      : 'text-[#5C564E] hover:text-[#1A1A1A]'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>Pocket Trip ({pinnedLocations.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('saved')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'saved'
                      ? 'bg-[#1A1A1A] text-[#FAF9F6]'
                      : 'text-[#5C564E] hover:text-[#1A1A1A]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Saved ({savedItineraries.length})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full hover:bg-[#F2EEE7] text-[#5C564E] transition-colors cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {mode === 'itinerary' ? (
              <>
                <div className="flex-1 overflow-y-auto editorial-scroll px-6 py-5 space-y-5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="trip-title-input"
                      className="text-[11px] font-medium text-[#665F56]"
                    >
                      Itinerary title
                    </label>
                    <input
                      id="trip-title-input"
                      type="text"
                      maxLength={120}
                      value={tripTitle}
                      onChange={(e) => onTripTitleChange(e.target.value)}
                      placeholder="e.g. Misty Hill Escape"
                      className="w-full font-serif text-xl font-medium bg-transparent border-b border-[#D8D1C6] pb-1.5 text-[#1A1A1A] placeholder:text-[#9D9589] focus:outline-none focus:border-[#E05A47]"
                    />
                    <p className="text-[11px] text-[#665F56] font-mono tabular-nums pt-0.5">
                      Spontaneity {chaosLevel}% · {getChaosLabel(chaosLevel)}
                    </p>
                  </div>

                  {pinnedLocations.length === 0 ? (
                    <div className="py-12 text-center space-y-2 border border-dashed border-[#D8D1C6] rounded-2xl px-6">
                      <Heart className="w-5 h-5 text-[#E05A47] mx-auto" />
                      <p className="font-serif text-lg text-[#1A1A1A]">Pocket trip is empty</p>
                      <p className="text-xs text-[#665F56] leading-relaxed">
                        Hover any visual card on the left stage and click Pin to collect stops here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pinnedLocations.map((loc, idx) => (
                        <div
                          key={loc.id}
                          className="group flex items-start gap-3 p-2.5 bg-white border border-[#E5DFD5] rounded-2xl hover:border-[#D3CBBF] transition-colors"
                        >
                          <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-[#E5DFD5] shrink-0">
                            <img
                              src={
                                loc.imageUrl ||
                                getFallbackImage(loc.category, `${loc.name} ${loc.region}`)
                              }
                              alt={loc.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-[#E05A47] text-white font-mono text-[10px] font-medium flex items-center justify-center">
                              {idx + 1}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[10.5px] text-[#665F56] truncate">{loc.region}</p>
                            <h4 className="font-serif text-[15px] leading-snug font-semibold text-[#1A1A1A] truncate">
                              {loc.name}
                            </h4>
                            <p className="text-[11.5px] text-[#5C564E] line-clamp-1 mt-0.5">
                              {loc.tagline}
                            </p>
                            <div className="flex items-center gap-3 mt-1.5">
                              <button
                                type="button"
                                onClick={() => onFocusLocation(loc)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E05A47] hover:underline cursor-pointer"
                              >
                                <MapPin className="w-3 h-3" />
                                Show on map
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemovePinned(loc.id)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#8A8277] hover:text-[#1A1A1A] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={onClearPinned}
                          className="text-[11.5px] text-[#8A8277] hover:text-[#C84836] transition-colors cursor-pointer"
                        >
                          Clear all stops
                        </button>
                      </div>
                    </div>
                  )}

                  {pinnedLocations.length > 0 && (
                    <div className="space-y-1.5 pt-2">
                      <label htmlFor="trip-notes" className="text-[11px] font-medium text-[#665F56]">
                        Field notes (optional)
                      </label>
                      <textarea
                        id="trip-notes"
                        rows={3}
                        maxLength={1000}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Flight ideas, packing reminders, or wildcard dares…"
                        className="w-full rounded-xl bg-white border border-[#E5DFD5] p-3 text-xs text-[#1A1A1A] placeholder:text-[#9D9589] focus:outline-none focus:border-[#E05A47] resize-none"
                      />
                    </div>
                  )}
                </div>

                {/* Sticky Save Footer */}
                <div className="px-6 py-4 border-t border-[#E5DFD5] bg-[#FAF9F6] space-y-2">
                  {saveError && (
                    <p className="text-xs text-[#C84836] font-medium">{saveError}</p>
                  )}
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
                      savedFeedback
                        ? 'bg-[#2E6B4F] text-white'
                        : 'bg-[#E05A47] text-white hover:bg-[#C84836]'
                    }`}
                  >
                    {savedFeedback ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Saved to your cloud trips</span>
                      </>
                    ) : !user ? (
                      <>
                        <LogIn className="w-4 h-4" />
                        <span>Sign in with Google to Save Trip</span>
                      </>
                    ) : (
                      <>
                        <CloudUpload className="w-4 h-4" />
                        <span>
                          {saving
                            ? 'Saving…'
                            : activeSavedId
                            ? 'Update Saved Itinerary'
                            : 'Save Itinerary to Cloud'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto editorial-scroll px-6 py-5 space-y-4">
                {!user ? (
                  <div className="py-12 text-center space-y-4 border border-dashed border-[#D8D1C6] rounded-2xl px-6">
                    <Bookmark className="w-6 h-6 text-[#E05A47] mx-auto" />
                    <div className="space-y-1.5">
                      <p className="font-serif text-xl text-[#1A1A1A]">Keep every drift forever</p>
                      <p className="text-xs text-[#665F56] leading-relaxed">
                        Sign in with Google to remember your profile and reopen saved itineraries on any device.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium bg-[#E05A47] text-white hover:bg-[#C84836] transition-colors cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Continue with Google
                    </button>
                  </div>
                ) : isLoadingSaved ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="h-24 rounded-2xl bg-[#F2EEE7] animate-pulse" />
                    ))}
                  </div>
                ) : savedItineraries.length === 0 ? (
                  <div className="py-12 text-center space-y-2 border border-dashed border-[#D8D1C6] rounded-2xl px-6">
                    <p className="font-serif text-lg text-[#1A1A1A]">No saved trips yet</p>
                    <p className="text-xs text-[#665F56] leading-relaxed">
                      Pin places from the visual stage, then hit Save Itinerary in your Pocket Trip tab.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {savedItineraries.map((trip) => (
                      <article
                        key={trip.id}
                        className={`p-4 rounded-2xl border bg-white space-y-2.5 transition-colors ${
                          trip.id === activeSavedId ? 'border-[#E05A47]' : 'border-[#E5DFD5]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono tabular-nums text-[#665F56]">
                              {trip.stops.length} stop{trip.stops.length === 1 ? '' : 's'} ·{' '}
                              {trip.chaosLevel}% {getChaosLabel(trip.chaosLevel)}
                            </p>
                            <h4 className="font-serif text-lg font-semibold text-[#1A1A1A] leading-snug truncate">
                              {trip.title}
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteItinerary(trip.id)}
                            aria-label={`Delete ${trip.title}`}
                            className="p-1.5 rounded-full text-[#8A8277] hover:bg-[#FFF5F3] hover:text-[#C84836] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {trip.summary && (
                          <p className="text-xs text-[#5C564E] line-clamp-2 leading-relaxed">
                            {trip.summary}
                          </p>
                        )}

                        {trip.stops.length > 0 && (
                          <div className="flex -space-x-2 overflow-hidden pt-0.5">
                            {trip.stops.slice(0, 5).map((s) => (
                              <img
                                key={s.id}
                                src={s.imageUrl || getFallbackImage(s.category, s.name)}
                                alt={s.name}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-full object-cover ring-2 ring-white"
                              />
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onLoadItinerary(trip)}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-medium bg-[#F2EEE7] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors cursor-pointer"
                        >
                          <span>Load onto canvas</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
