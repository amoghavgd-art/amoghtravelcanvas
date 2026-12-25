export type VisualCategory = 'nature' | 'food' | 'transit' | 'cafe' | 'road' | 'culture';
export type ViewMode = 'collage' | 'map';
export type DrawerMode = 'none' | 'itinerary' | 'saved';

export interface ActiveLocation {
  id: string;
  name: string;
  region: string;
  tagline: string;
  detourNote: string;
  imageSearchQuery: string;
  category: VisualCategory;
  lat: number;
  lng: number;
  chaosFactor: number;
  imageUrl?: string;
  imageAttribution?: string;
  imageSource?: 'wikimedia' | 'fallback';
  isLoadingImage?: boolean;
}

export interface UIActions {
  view_mode: 'keep' | 'collage' | 'map';
  open_drawer: 'none' | 'itinerary' | 'saved';
  set_chaos_level: number;
  pin_all_new: boolean;
  clear_stage_only: boolean;
  action_note: string;
}

export interface PlanAPIResponse {
  title: string;
  reply: string;
  trip_title: string;
  clear_previous_visuals: boolean;
  active_locations: Array<{
    name: string;
    region: string;
    tagline: string;
    detour_note: string;
    image_search_query: string;
    category: VisualCategory;
    lat: number;
    lng: number;
    chaos_factor: number;
  }>;
  ui_actions: UIActions;
  follow_up_prompts: string[];
}

export interface EditorialEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  title?: string;
  chaosLevel: number;
  timestamp: number;
  locations?: Array<{ id: string; name: string; region: string }>;
  actionNote?: string;
  followUps?: string[];
  isError?: boolean;
}

export interface SavedStop {
  id: string;
  name: string;
  region: string;
  tagline: string;
  detourNote: string;
  imageSearchQuery: string;
  category: VisualCategory;
  lat: number;
  lng: number;
  chaosFactor: number;
  imageUrl: string;
}

export interface SavedItinerary {
  id: string;
  ownerId: string;
  title: string;
  summary: string;
  chaosLevel: number;
  stops: SavedStop[];
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
