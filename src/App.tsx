import { useState, useEffect, useCallback, useRef } from 'react';
import { MotionConfig } from 'framer-motion';
import { User } from 'firebase/auth';
import { Compass, MessageSquare } from 'lucide-react';
import { Header } from './components/Header';
import { VisualStage } from './components/VisualStage';
import { ConversationFlow } from './components/ConversationFlow';
import { ItineraryDrawer } from './components/ItineraryDrawer';
import {
  ActiveLocation,
  DrawerMode,
  EditorialEntry,
  PlanAPIResponse,
  SavedItinerary,
  ViewMode,
} from './types';
import { getFallbackImage } from './lib/curatedMedia';
import {
  subscribeToAuth,
  signInWithGoogle,
  signOutUser,
  fetchUserItineraries,
  saveItinerary,
  updateItinerary,
  deleteItinerary,
} from './lib/firebase';

const LOCAL_PINNED_KEY = 'driftcanvas_pocket_trip_v1';

function makeId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function fetchLiveImage(query: string): Promise<{
  url: string | null;
  attribution: string | null;
  source: 'wikimedia' | 'fallback';
}> {
  try {
    const resp = await fetch(`/api/images/search?q=${encodeURIComponent(query)}`);
    if (!resp.ok) return { url: null, attribution: null, source: 'fallback' };
    return (await resp.json()) as {
      url: string | null;
      attribution: string | null;
      source: 'wikimedia' | 'fallback';
    };
  } catch {
    return { url: null, attribution: null, source: 'fallback' };
  }
}

export default function App() {
  const [chaosLevel, setChaosLevel] = useState(65);
  const [viewMode, setViewMode] = useState<ViewMode>('collage');
  const [mobilePane, setMobilePane] = useState<'stage' | 'chat'>('stage');
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('none');

  const [tripTitle, setTripTitle] = useState('');
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [activeLocations, setActiveLocations] = useState<ActiveLocation[]>([]);
  const [pinnedLocations, setPinnedLocations] = useState<ActiveLocation[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_PINNED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 24);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [focusedLocationId, setFocusedLocationId] = useState<string | null>(null);
  const [entries, setEntries] = useState<EditorialEntry[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Firebase Auth & Cloud Itineraries
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedItineraries, setSavedItineraries] = useState<SavedItinerary[]>([]);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);
  const [authError, setAuthError] = useState('');
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const generationCounterRef = useRef(0);

  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Persist guest pocket trip locally
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_PINNED_KEY, JSON.stringify(pinnedLocations));
    } catch {
      // ignore
    }
  }, [pinnedLocations]);

  // Subscribe to Firebase Auth
  const loadSavedForUser = useCallback(async (uid: string) => {
    setIsLoadingSaved(true);
    try {
      const items = await fetchUserItineraries(uid);
      setSavedItineraries(items);
    } catch (err) {
      console.error('Could not load saved itineraries:', err);
    } finally {
      setIsLoadingSaved(false);
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeToAuth((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadSavedForUser(nextUser.uid);
      } else {
        setSavedItineraries([]);
        setActiveSavedId(null);
      }
    });
    return unsub;
  }, [loadSavedForUser]);

  const handleSignIn = useCallback(async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Google sign-in could not complete. Please allow popups and try again.');
      }
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  }, []);

  const handleTogglePin = useCallback((loc: ActiveLocation) => {
    setPinnedLocations((prev) => {
      const exists = prev.some((p) => p.id === loc.id || p.name.toLowerCase() === loc.name.toLowerCase());
      if (exists) {
        return prev.filter((p) => p.id !== loc.id && p.name.toLowerCase() !== loc.name.toLowerCase());
      }
      return [...prev.slice(0, 23), loc];
    });
  }, []);

  const handleTossCard = useCallback((id: string) => {
    setActiveLocations((prev) => prev.filter((loc) => loc.id !== id));
  }, []);

  const handleFocusOnMap = useCallback((loc: ActiveLocation) => {
    setFocusedLocationId(loc.id);
    setViewMode('map');
    setMobilePane('stage');
  }, []);

  const handleJumpToLocation = useCallback(
    (id: string) => {
      const existsOnStage = activeLocations.some((l) => l.id === id);
      if (existsOnStage) {
        setFocusedLocationId(id);
        setViewMode('map');
        setMobilePane('stage');
      } else {
        const pinned = pinnedLocations.find((l) => l.id === id);
        if (pinned) {
          setFocusedLocationId(pinned.id);
          setViewMode('map');
          setMobilePane('stage');
        }
      }
    },
    [activeLocations, pinnedLocations]
  );

  const handleSendPrompt = useCallback(
    async (text: string) => {
      const prompt = text.trim();
      if (!prompt || isGenerating) return;

      const userEntry: EditorialEntry = {
        id: makeId('user'),
        role: 'user',
        text: prompt,
        chaosLevel,
        timestamp: Date.now(),
      };
      setEntries((prev) => [...prev, userEntry]);
      setIsGenerating(true);

      const currentRun = ++generationCounterRef.current;

      try {
        const history = entries.slice(-6).map((e) => ({
          role: e.role,
          text: e.text.slice(0, 500),
        }));

        const resp = await fetch('/api/drift/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: prompt,
            chaosLevel,
            currentViewMode: viewMode,
            activeLocationNames: activeLocations.map((l) => l.name),
            pinnedLocationNames: pinnedLocations.map((l) => l.name),
            history,
          }),
        });

        if (!resp.ok) {
          const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
          throw new Error(errBody.error || 'Could not reach the travel editor.');
        }

        const data = (await resp.json()) as PlanAPIResponse;
        if (currentRun !== generationCounterRef.current) return;

        // Build immediate location objects with curated fallbacks so cards slide in instantaneously
        const newLocs: ActiveLocation[] = (data.active_locations || []).slice(0, 4).map((item) => {
          const fallbackUrl = getFallbackImage(
            item.category,
            `${item.name} ${item.region} ${item.image_search_query}`
          );
          return {
            id: makeId('loc'),
            name: item.name,
            region: item.region,
            tagline: item.tagline,
            detourNote: item.detour_note,
            imageSearchQuery: item.image_search_query,
            category: item.category,
            lat: item.lat,
            lng: item.lng,
            chaosFactor: item.chaos_factor,
            imageUrl: fallbackUrl,
            imageSource: 'fallback',
            isLoadingImage: true,
          };
        });

        // Apply AI live UI control actions
        const actions = data.ui_actions;
        if (actions) {
          if (typeof actions.set_chaos_level === 'number' && actions.set_chaos_level >= 0 && actions.set_chaos_level <= 100) {
            setChaosLevel(Math.round(actions.set_chaos_level));
          }
          if (actions.view_mode === 'map' || actions.view_mode === 'collage') {
            setViewMode(actions.view_mode);
          }
          if (actions.open_drawer === 'itinerary' || actions.open_drawer === 'saved') {
            setDrawerMode(actions.open_drawer);
          }
          if (actions.clear_stage_only) {
            setActiveLocations([]);
            setFocusedLocationId(null);
          }
        }

        if (data.trip_title && data.trip_title.trim()) {
          setTripTitle(data.trip_title.trim());
        }

        // Update Left Visual Stage with spring slide transitions
        if (newLocs.length > 0) {
          setFocusedLocationId(null);
          if (data.clear_previous_visuals) {
            // Brief gap lets old cards cleanly swipe off-screen to the left
            setActiveLocations([]);
            setTimeout(() => {
              setActiveLocations(newLocs);
            }, 140);
          } else {
            setActiveLocations((prev) => {
              const merged = [...newLocs, ...prev];
              return merged.slice(0, 4);
            });
          }

          if (actions?.pin_all_new) {
            setPinnedLocations((prev) => {
              const existingNames = new Set(prev.map((p) => p.name.toLowerCase()));
              const additions = newLocs.filter((n) => !existingNames.has(n.name.toLowerCase()));
              return [...prev, ...additions].slice(0, 24);
            });
          }

          // Upgrade images in the background from free Wikimedia Commons API
          newLocs.forEach((loc) => {
            void fetchLiveImage(loc.imageSearchQuery || `${loc.name} ${loc.region}`).then((res) => {
              setActiveLocations((prev) =>
                prev.map((item) =>
                  item.id === loc.id
                    ? {
                        ...item,
                        imageUrl: res.url || item.imageUrl,
                        imageAttribution: res.attribution || undefined,
                        imageSource: res.url ? 'wikimedia' : 'fallback',
                        isLoadingImage: false,
                      }
                    : item
                )
              );
              if (res.url) {
                setPinnedLocations((prev) =>
                  prev.map((item) =>
                    item.id === loc.id ? { ...item, imageUrl: res.url || item.imageUrl } : item
                  )
                );
              }
            });
          });
        }

        const assistantEntry: EditorialEntry = {
          id: makeId('ai'),
          role: 'assistant',
          title: data.title,
          text: data.reply,
          chaosLevel:
            actions && actions.set_chaos_level >= 0 && actions.set_chaos_level <= 100
              ? Math.round(actions.set_chaos_level)
              : chaosLevel,
          timestamp: Date.now(),
          locations: newLocs.map((l) => ({ id: l.id, name: l.name, region: l.region })),
          actionNote: actions?.action_note || undefined,
          followUps: Array.isArray(data.follow_up_prompts) ? data.follow_up_prompts : [],
        };
        setEntries((prev) => [...prev, assistantEntry]);

        // On mobile, briefly show stage if new locations arrived and no drawer opened
        if (window.innerWidth < 1024 && newLocs.length > 0 && actions?.open_drawer === 'none') {
          setMobilePane('stage');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Something went sideways. Try again.';
        setEntries((prev) => [
          ...prev,
          {
            id: makeId('err'),
            role: 'assistant',
            title: 'Signal Lost Briefly',
            text: msg,
            chaosLevel,
            timestamp: Date.now(),
            isError: true,
          },
        ]);
      } finally {
        if (currentRun === generationCounterRef.current) {
          setIsGenerating(false);
        }
      }
    },
    [activeLocations, chaosLevel, entries, isGenerating, pinnedLocations, viewMode]
  );

  const handleSaveTrip = useCallback(
    async (notes: string) => {
      if (!user) return;
      const summary =
        [...entries].reverse().find((e) => e.role === 'assistant' && !e.isError)?.text.slice(0, 500) ||
        `${pinnedLocations.length} handpicked stops from DriftCanvas.`;
      const title = tripTitle.trim() || pinnedLocations[0]?.region || 'Untitled Drift';

      if (activeSavedId) {
        await updateItinerary(activeSavedId, {
          title,
          summary,
          chaosLevel,
          stops: pinnedLocations,
          notes,
        });
      } else {
        const newId = await saveItinerary({
          ownerId: user.uid,
          title,
          summary,
          chaosLevel,
          stops: pinnedLocations,
          notes,
        });
        setActiveSavedId(newId);
      }
      await loadSavedForUser(user.uid);
    },
    [activeSavedId, chaosLevel, entries, loadSavedForUser, pinnedLocations, tripTitle, user]
  );

  const handleLoadItinerary = useCallback((itinerary: SavedItinerary) => {
    const restored: ActiveLocation[] = itinerary.stops.map((s) => ({
      id: s.id || makeId('loc'),
      name: s.name,
      region: s.region,
      tagline: s.tagline,
      detourNote: s.detourNote,
      imageSearchQuery: s.imageSearchQuery,
      category: s.category,
      lat: s.lat,
      lng: s.lng,
      chaosFactor: s.chaosFactor,
      imageUrl: s.imageUrl || getFallbackImage(s.category, s.name),
      imageSource: s.imageUrl?.startsWith('http') ? 'wikimedia' : 'fallback',
    }));

    setTripTitle(itinerary.title);
    setChaosLevel(itinerary.chaosLevel);
    setPinnedLocations(restored);
    setActiveLocations(restored.slice(0, 4));
    setActiveSavedId(itinerary.id);
    setViewMode('collage');
    setDrawerMode('none');
    setMobilePane('stage');
    setEntries([
      {
        id: makeId('ai'),
        role: 'assistant',
        title: itinerary.title,
        text:
          itinerary.summary ||
          `Loaded ${restored.length} saved stops back onto the stage. Ready to remix or switch to the Route Map?`,
        chaosLevel: itinerary.chaosLevel,
        timestamp: Date.now(),
        locations: restored.map((l) => ({ id: l.id, name: l.name, region: l.region })),
        actionNote: 'Loaded saved cloud itinerary',
        followUps: ['Pull up the map', 'Add a wild local detour'],
      },
    ]);
  }, []);

  const handleDeleteItinerary = useCallback(
    async (id: string) => {
      if (!user) return;
      await deleteItinerary(id);
      if (activeSavedId === id) setActiveSavedId(null);
      await loadSavedForUser(user.uid);
    },
    [activeSavedId, loadSavedForUser, user]
  );

  const handleResetHome = useCallback(() => {
    setActiveLocations([]);
    setEntries([]);
    setFocusedLocationId(null);
    setViewMode('collage');
    setActiveSavedId(null);
    setTripTitle('');
    setMobilePane('stage');
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#FAF9F6] text-[#1A1A1A]">
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm shrink-0">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
        <Header
          chaosLevel={chaosLevel}
          onChaosChange={setChaosLevel}
          pinnedCount={pinnedLocations.length}
          savedCount={savedItineraries.length}
          user={user}
          authReady={authReady}
          onOpenItinerary={() => setDrawerMode('itinerary')}
          onOpenSaved={() => setDrawerMode('saved')}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onResetHome={handleResetHome}
        />

        {authError && (
          <div className="bg-[#FFF5F3] border-b border-[#E05A47]/25 px-6 py-2 text-xs text-[#8F2D20] flex items-center justify-between">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError('')}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Mobile Split Switcher (<lg) */}
        <div className="lg:hidden flex border-b border-[#E5DFD5] bg-[#FAF9F6] shrink-0">
          <button
            type="button"
            onClick={() => setMobilePane('stage')}
            className={`flex-1 py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              mobilePane === 'stage'
                ? 'border-[#E05A47] text-[#1A1A1A]'
                : 'border-transparent text-[#665F56]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Visual Stage</span>
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('chat')}
            className={`flex-1 py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              mobilePane === 'chat'
                ? 'border-[#E05A47] text-[#1A1A1A]'
                : 'border-transparent text-[#665F56]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Editorial Flow</span>
          </button>
        </div>

        {/* 60 / 40 Split-Screen Spatial Architecture */}
        <main className="flex-1 min-h-0 flex w-full relative overflow-hidden">
          <div
            className={`w-full lg:w-[60%] h-full min-h-0 shrink-0 ${
              mobilePane === 'stage' ? 'block' : 'hidden lg:block'
            }`}
          >
            <VisualStage
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              activeLocations={activeLocations}
              pinnedLocations={pinnedLocations}
              tripTitle={tripTitle}
              focusedLocationId={focusedLocationId}
              isGenerating={isGenerating}
              onTogglePin={handleTogglePin}
              onTossCard={handleTossCard}
              onClearStage={() => {
                setActiveLocations([]);
                setFocusedLocationId(null);
              }}
              onFocusOnMap={handleFocusOnMap}
            />
          </div>

          <div
            className={`w-full lg:w-[40%] h-full min-h-0 shrink-0 ${
              mobilePane === 'chat' ? 'block' : 'hidden lg:block'
            }`}
          >
            <ConversationFlow
              entries={entries}
              chaosLevel={chaosLevel}
              isGenerating={isGenerating}
              onChaosChange={setChaosLevel}
              onSendPrompt={handleSendPrompt}
              onJumpToLocation={handleJumpToLocation}
            />
          </div>
        </main>

        {/* Collapsible Pocket Itinerary & Cloud Saved Trips Drawer */}
        <ItineraryDrawer
          mode={drawerMode}
          onModeChange={setDrawerMode}
          onClose={() => setDrawerMode('none')}
          pinnedLocations={pinnedLocations}
          tripTitle={tripTitle}
          onTripTitleChange={setTripTitle}
          chaosLevel={chaosLevel}
          activeSavedId={activeSavedId}
          savedItineraries={savedItineraries}
          isLoadingSaved={isLoadingSaved}
          user={user}
          onSignIn={handleSignIn}
          onRemovePinned={(id) =>
            setPinnedLocations((prev) => prev.filter((p) => p.id !== id))
          }
          onClearPinned={() => setPinnedLocations([])}
          onFocusLocation={(loc) => {
            setDrawerMode('none');
            handleFocusOnMap(loc);
          }}
          onSaveTrip={handleSaveTrip}
          onLoadItinerary={handleLoadItinerary}
          onDeleteItinerary={handleDeleteItinerary}
        />
      </div>
    </MotionConfig>
  );
}
