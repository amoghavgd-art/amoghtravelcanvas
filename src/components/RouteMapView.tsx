import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useAdvancedMarkerRef,
  useMap as useGoogleMap,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline as LeafletPolyline,
  useMap as useLeafletMap,
} from 'react-leaflet';
import L from 'leaflet';
import { Heart, MapPin } from 'lucide-react';
import { ActiveLocation } from '../types';
import { formatCoord, getFallbackImage } from '../lib/curatedMedia';

interface RouteMapViewProps {
  activeLocations: ActiveLocation[];
  pinnedLocations: ActiveLocation[];
  focusedLocationId: string | null;
  onTogglePin: (loc: ActiveLocation) => void;
  onSelectLocation: (loc: ActiveLocation) => void;
}

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

/* ---------- Google Maps Implementation (@vis.gl/react-google-maps) ---------- */

function GoogleRouteLine({
  pathKey,
  positions,
  isPinnedRoute,
}: {
  pathKey: string;
  positions: Array<{ lat: number; lng: number }>;
  isPinnedRoute: boolean;
}) {
  const map = useGoogleMap();
  const polyRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (polyRef.current) {
      polyRef.current.setMap(null);
      polyRef.current = null;
    }
    if (!map || positions.length < 2 || typeof google === 'undefined' || !google.maps?.Polyline) {
      return;
    }

    const lineSymbol: google.maps.Symbol = {
      path: 'M 0,-1 0,1',
      strokeOpacity: isPinnedRoute ? 0.9 : 0.45,
      scale: isPinnedRoute ? 3 : 2,
    };

    const polyline = new google.maps.Polyline({
      path: positions,
      geodesic: true,
      strokeOpacity: 0,
      strokeColor: isPinnedRoute ? '#E05A47' : '#1A1A1A',
      icons: [
        {
          icon: lineSymbol,
          offset: '0',
          repeat: '14px',
        },
      ],
      map,
    });
    polyRef.current = polyline;

    return () => {
      if (polyRef.current) {
        polyRef.current.setMap(null);
        polyRef.current = null;
      }
    };
  }, [map, pathKey, isPinnedRoute]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

function GoogleBoundsController({
  boundsKey,
  points,
  focusedLocation,
}: {
  boundsKey: string;
  points: ActiveLocation[];
  focusedLocation: ActiveLocation | null;
}) {
  const map = useGoogleMap();

  useEffect(() => {
    if (!map || typeof google === 'undefined') return;

    if (
      focusedLocation &&
      Number.isFinite(focusedLocation.lat) &&
      Number.isFinite(focusedLocation.lng)
    ) {
      map.panTo({ lat: focusedLocation.lat, lng: focusedLocation.lng });
      map.setZoom(11);
      return;
    }

    const valid = points.filter(
      (p) =>
        Number.isFinite(p.lat) &&
        Number.isFinite(p.lng) &&
        Math.abs(p.lat) <= 90 &&
        Math.abs(p.lng) <= 180
    );
    if (valid.length === 0) return;

    if (valid.length === 1) {
      map.panTo({ lat: valid[0].lat, lng: valid[0].lng });
      map.setZoom(10);
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    valid.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
    map.fitBounds(bounds, { top: 80, right: 64, bottom: 80, left: 64 });
  }, [map, boundsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

function GoogleStopMarker({
  loc,
  pinnedIndex,
  isPinned,
  isFocused,
  onTogglePin,
  onSelectLocation,
}: {
  loc: ActiveLocation;
  pinnedIndex: number;
  isPinned: boolean;
  isFocused: boolean;
  onTogglePin: (loc: ActiveLocation) => void;
  onSelectLocation: (loc: ActiveLocation) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isFocused) setOpen(true);
  }, [isFocused]);

  const img = loc.imageUrl || getFallbackImage(loc.category, `${loc.name} ${loc.region}`);
  const size = isFocused ? 36 : 30;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: loc.lat, lng: loc.lng }}
        onClick={() => setOpen(true)}
        title={loc.name}
      >
        <div
          style={{
            width: `${size}px`,
            height: `${size}px`,
            borderRadius: '9999px',
            background: isPinned ? '#E05A47' : '#1A1A1A',
            color: '#FAF9F6',
            border: '2.5px solid #FAF9F6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: isPinned ? '12px' : '16px',
            fontWeight: 500,
            boxShadow: isFocused
              ? '0 0 0 5px rgba(224,90,71,0.28)'
              : '0 4px 12px rgba(26,26,26,0.26)',
            cursor: 'pointer',
          }}
        >
          {isPinned ? String(pinnedIndex + 1) : '•'}
        </div>
      </AdvancedMarker>

      {open && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={256}
          onCloseClick={() => setOpen(false)}
          headerDisabled
        >
          <div className="w-[240px] overflow-hidden rounded-xl bg-[#FAF9F6] text-[#1A1A1A]">
            <div className="relative h-28 w-full bg-[#E5DFD5]">
              <img
                src={img}
                alt={loc.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <span className="absolute bottom-2 left-3 text-[10px] font-mono tracking-wide text-white/90">
                {formatCoord(loc.lat, 'N', 'S')} · {formatCoord(loc.lng, 'E', 'W')}
              </span>
            </div>
            <div className="p-3 space-y-2">
              <div>
                <p className="text-[10px] text-[#665F56] font-medium">{loc.region}</p>
                <h4 className="font-serif text-[16px] leading-snug font-semibold text-[#1A1A1A]">
                  {loc.name}
                </h4>
              </div>
              <p className="text-[11.5px] leading-relaxed text-[#5C564E]">{loc.tagline}</p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onTogglePin(loc)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                    isPinned
                      ? 'bg-[#E05A47] text-white hover:bg-[#C84836]'
                      : 'bg-[#1A1A1A] text-white hover:bg-[#333]'
                  }`}
                >
                  <Heart className={`w-3 h-3 ${isPinned ? 'fill-white' : ''}`} />
                  {isPinned ? 'Pinned' : 'Pin stop'}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectLocation(loc)}
                  className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-[#F2EEE7] text-[#1A1A1A] hover:bg-[#E5DFD5] transition-colors cursor-pointer"
                >
                  Inspect
                </button>
              </div>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function GoogleMapInner({
  allMarkers,
  pinnedLocations,
  focusedLocation,
  activeLinePositions,
  isPinnedRoute,
  onTogglePin,
  onSelectLocation,
  onFallback,
}: {
  allMarkers: ActiveLocation[];
  pinnedLocations: ActiveLocation[];
  focusedLocation: ActiveLocation | null;
  activeLinePositions: Array<{ lat: number; lng: number }>;
  isPinnedRoute: boolean;
  onTogglePin: (loc: ActiveLocation) => void;
  onSelectLocation: (loc: ActiveLocation) => void;
  onFallback: () => void;
}) {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
      onFallback();
    }
  }, [status, onFallback]);

  const boundsKey = `${focusedLocation?.id || 'none'}:${allMarkers
    .map((m) => `${m.id}@${m.lat.toFixed(3)},${m.lng.toFixed(3)}`)
    .join('|')}`;
  const pathKey = activeLinePositions.map((p) => `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join('|');

  return (
    <GoogleMap
      defaultCenter={{ lat: 36.2, lng: 14.5 }}
      defaultZoom={3}
      mapId="DEMO_MAP_ID"
      gestureHandling="greedy"
      disableDefaultUI={false}
      mapTypeControl={false}
      streetViewControl={false}
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      style={{ width: '100%', height: '100%' }}
    >
      <GoogleBoundsController
        boundsKey={boundsKey}
        points={allMarkers}
        focusedLocation={focusedLocation}
      />

      <GoogleRouteLine
        pathKey={pathKey}
        positions={activeLinePositions}
        isPinnedRoute={isPinnedRoute}
      />

      {allMarkers.map((loc) => {
        const pinnedIndex = pinnedLocations.findIndex((p) => p.id === loc.id);
        const isPinned = pinnedIndex !== -1;
        return (
          <GoogleStopMarker
            key={loc.id}
            loc={loc}
            pinnedIndex={pinnedIndex}
            isPinned={isPinned}
            isFocused={loc.id === focusedLocation?.id}
            onTogglePin={onTogglePin}
            onSelectLocation={onSelectLocation}
          />
        );
      })}
    </GoogleMap>
  );
}

/* ---------- OpenStreetMap / Leaflet Fallback Implementation ---------- */

function createLeafletPinIcon(index: number | null, isPinned: boolean, isFocused: boolean) {
  const size = isFocused ? 36 : 30;
  const bg = isPinned ? '#E05A47' : '#1A1A1A';
  const ring = isFocused ? '0 0 0 5px rgba(224,90,71,0.28)' : '0 4px 12px rgba(26,26,26,0.24)';
  const label = index !== null ? String(index + 1) : '•';

  return L.divIcon({
    className: 'drift-custom-marker',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${bg};
      color:#FAF9F6;
      border:2.5px solid #FAF9F6;
      display:flex;
      align-items:center;
      justify-content:center;
      font-family:'IBM Plex Mono', monospace;
      font-size:${isPinned ? '12px' : '16px'};
      font-weight:500;
      box-shadow:${ring};
    ">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
}

function LeafletBoundsController({
  points,
  focusedLocation,
}: {
  points: ActiveLocation[];
  focusedLocation: ActiveLocation | null;
}) {
  const map = useLeafletMap();

  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 120);
    return () => clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (
      focusedLocation &&
      Number.isFinite(focusedLocation.lat) &&
      Number.isFinite(focusedLocation.lng)
    ) {
      map.flyTo([focusedLocation.lat, focusedLocation.lng], 11, { duration: 1.0 });
      return;
    }

    const valid = points.filter(
      (p) =>
        Number.isFinite(p.lat) &&
        Number.isFinite(p.lng) &&
        Math.abs(p.lat) <= 90 &&
        Math.abs(p.lng) <= 180
    );
    if (valid.length === 0) return;

    if (valid.length === 1) {
      map.flyTo([valid[0].lat, valid[0].lng], 10, { duration: 0.9 });
      return;
    }

    const bounds = L.latLngBounds(valid.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [70, 70], maxZoom: 12, animate: true, duration: 0.9 });
  }, [map, points, focusedLocation]);

  return null;
}

export function RouteMapView({
  activeLocations,
  pinnedLocations,
  focusedLocationId,
  onTogglePin,
  onSelectLocation,
}: RouteMapViewProps) {
  const [useFallbackMap, setUseFallbackMap] = useState(!GOOGLE_MAPS_API_KEY);

  // Use plain dictionary object to avoid shadowing global `Map`
  const allMarkers = useMemo(() => {
    const dict: Record<string, ActiveLocation> = {};
    pinnedLocations.forEach((loc) => {
      dict[loc.id] = loc;
    });
    activeLocations.forEach((loc) => {
      if (!dict[loc.id]) dict[loc.id] = loc;
    });
    return Object.values(dict).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  }, [activeLocations, pinnedLocations]);

  const focusedLocation = useMemo(
    () => allMarkers.find((m) => m.id === focusedLocationId) || null,
    [allMarkers, focusedLocationId]
  );

  const pinnedLinePositions = useMemo(
    () =>
      pinnedLocations
        .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
        .map((p) => ({ lat: p.lat, lng: p.lng })),
    [pinnedLocations]
  );

  const isPinnedRoute = pinnedLinePositions.length >= 2;

  const activeLinePositions = useMemo(
    () =>
      isPinnedRoute
        ? pinnedLinePositions
        : activeLocations
            .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
            .map((p) => ({ lat: p.lat, lng: p.lng })),
    [isPinnedRoute, pinnedLinePositions, activeLocations]
  );

  return (
    <div className="relative w-full h-full">
      {!useFallbackMap && GOOGLE_MAPS_API_KEY ? (
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker']}>
          <GoogleMapInner
            allMarkers={allMarkers}
            pinnedLocations={pinnedLocations}
            focusedLocation={focusedLocation}
            activeLinePositions={activeLinePositions}
            isPinnedRoute={isPinnedRoute}
            onTogglePin={onTogglePin}
            onSelectLocation={onSelectLocation}
            onFallback={() => setUseFallbackMap(true)}
          />
        </APIProvider>
      ) : (
        <MapContainer center={[36.2, 14.5]} zoom={3} scrollWheelZoom className="w-full h-full z-0">
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
          />

          <LeafletBoundsController points={allMarkers} focusedLocation={focusedLocation} />

          {activeLinePositions.length >= 2 && (
            <LeafletPolyline
              positions={activeLinePositions.map((p) => [p.lat, p.lng] as [number, number])}
              pathOptions={{
                color: isPinnedRoute ? '#E05A47' : '#1A1A1A',
                weight: isPinnedRoute ? 2.5 : 1.75,
                opacity: isPinnedRoute ? 0.85 : 0.42,
                dashArray: isPinnedRoute ? '6 8' : '4 8',
              }}
            />
          )}

          {allMarkers.map((loc) => {
            const pinnedIndex = pinnedLocations.findIndex((p) => p.id === loc.id);
            const isPinned = pinnedIndex !== -1;
            const isFocused = loc.id === focusedLocationId;
            const img = loc.imageUrl || getFallbackImage(loc.category, `${loc.name} ${loc.region}`);

            return (
              <Marker
                key={loc.id}
                position={[loc.lat, loc.lng]}
                icon={createLeafletPinIcon(isPinned ? pinnedIndex : null, isPinned, isFocused)}
              >
                <Popup>
                  <div className="overflow-hidden">
                    <div className="relative h-28 w-full bg-[#E5DFD5]">
                      <img
                        src={img}
                        alt={loc.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                      <span className="absolute bottom-2 left-3 text-[10px] font-mono tracking-wide text-white/90">
                        {formatCoord(loc.lat, 'N', 'S')} · {formatCoord(loc.lng, 'E', 'W')}
                      </span>
                    </div>
                    <div className="p-3.5 space-y-2">
                      <div>
                        <p className="text-[10px] text-[#665F56] font-medium">{loc.region}</p>
                        <h4 className="font-serif text-[16px] leading-snug font-semibold text-[#1A1A1A]">
                          {loc.name}
                        </h4>
                      </div>
                      <p className="text-[11.5px] leading-relaxed text-[#5C564E]">{loc.tagline}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onTogglePin(loc)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                            isPinned
                              ? 'bg-[#E05A47] text-white hover:bg-[#C84836]'
                              : 'bg-[#1A1A1A] text-white hover:bg-[#333]'
                          }`}
                        >
                          <Heart className={`w-3 h-3 ${isPinned ? 'fill-white' : ''}`} />
                          {isPinned ? 'Pinned' : 'Pin stop'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectLocation(loc)}
                          className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-[#F2EEE7] text-[#1A1A1A] hover:bg-[#E5DFD5] transition-colors cursor-pointer"
                        >
                          Inspect
                        </button>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      )}

      {/* Subtle Floating Legend */}
      <div className="absolute bottom-5 left-5 z-[400] bg-[#FAF9F6]/88 backdrop-blur-md border border-[#1A1A1A]/10 rounded-full px-4 py-2 flex items-center gap-4 text-[11px] text-[#5C564E] shadow-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E05A47]" />
          Pinned ({pinnedLocations.length})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1A1A1A]" />
          Stage ({activeLocations.length})
        </span>
        <span aria-hidden="true">·</span>
        <span>{!useFallbackMap && GOOGLE_MAPS_API_KEY ? 'Google Maps' : 'OpenStreetMap'}</span>
      </div>

      {/* Empty Map Overlay Hint */}
      {allMarkers.length === 0 && (
        <div className="absolute inset-0 z-[390] pointer-events-none flex items-center justify-center p-6">
          <div className="bg-[#FAF9F6]/90 backdrop-blur-md border border-[#E5DFD5] rounded-2xl px-6 py-5 text-center max-w-xs shadow-lg">
            <MapPin className="w-5 h-5 text-[#E05A47] mx-auto mb-2" />
            <p className="font-serif text-lg text-[#1A1A1A]">No pins on the map yet</p>
            <p className="text-xs text-[#665F56] mt-1 leading-relaxed">
              Ask DriftCanvas for a destination or click a starter prompt to chart your route.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
