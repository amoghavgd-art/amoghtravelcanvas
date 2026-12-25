import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

export const HistoryTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().max(1200),
});

export const PlanRequestSchema = z.object({
  message: z.string().min(1).max(800),
  chaosLevel: z.number().min(0).max(100).default(50),
  currentViewMode: z.enum(['collage', 'map']).default('collage'),
  activeLocationNames: z.array(z.string().max(120)).max(20).default([]),
  pinnedLocationNames: z.array(z.string().max(120)).max(24).default([]),
  history: z.array(HistoryTurnSchema).max(10).default([]),
});

export type PlanRequestPayload = z.infer<typeof PlanRequestSchema>;

export const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'A punchy 3-6 word editorial magazine headline for this response card.',
    },
    reply: {
      type: 'string',
      description: 'High-energy, witty, engaging editorial response (2-4 crisp sentences max). No markdown headers or bullet dumps.',
    },
    trip_title: {
      type: 'string',
      description: 'Optional refined trip name if the user is planning a destination or theme (otherwise empty string).',
    },
    clear_previous_visuals: {
      type: 'boolean',
      description: 'True when shifting destinations, vibes, or doing a fresh scene so old cards swipe off-screen to the left. False when adding onto the current place.',
    },
    active_locations: {
      type: 'array',
      description: '2 to 4 specific real places or hyper-vivid stops being discussed right now. Use an empty array only if the user is purely asking a UI control question like "open my saved trips".',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Exact evocative name of the real place or stop.' },
          region: { type: 'string', description: 'City and country, e.g. "Kyoto, Japan" or "Liguria, Italy".' },
          tagline: { type: 'string', description: 'Sharp 6-12 word editorial line capturing the vibe.' },
          detour_note: { type: 'string', description: 'One concrete insider tip or unscripted detour matched to the chaos level.' },
          image_search_query: { type: 'string', description: 'Clean descriptive landscape photo query for Wikimedia Commons (3-5 words, real landmark/region + photography noun).' },
          category: {
            type: 'string',
            enum: ['nature', 'food', 'transit', 'cafe', 'road', 'culture'],
            description: 'Best matching visual category.',
          },
          lat: { type: 'number', description: 'Accurate latitude of the place (-90 to 90).' },
          lng: { type: 'number', description: 'Accurate longitude of the place (-180 to 180).' },
          chaos_factor: { type: 'integer', description: 'Spontaneity rating from 0 (classic icon) to 100 (wild local detour).' },
        },
        required: [
          'name',
          'region',
          'tagline',
          'detour_note',
          'image_search_query',
          'category',
          'lat',
          'lng',
          'chaos_factor',
        ],
      },
    },
    ui_actions: {
      type: 'object',
      description: 'Live UI control commands to steer the DriftCanvas interface when helpful or explicitly asked.',
      properties: {
        view_mode: {
          type: 'string',
          enum: ['keep', 'collage', 'map'],
          description: 'Use "map" if user asks to see the map/route/pins/geography; "collage" if user wants photos/visuals/moodboard; "keep" otherwise.',
        },
        open_drawer: {
          type: 'string',
          enum: ['none', 'itinerary', 'saved'],
          description: 'Use "itinerary" if user asks to open their pocket itinerary/pinned list; "saved" if they ask to see saved/cloud trips; "none" otherwise.',
        },
        set_chaos_level: {
          type: 'integer',
          description: 'New chaos level 0-100 ONLY if the user explicitly asks to dial up/down spontaneity or go full chaos; otherwise pass -1.',
        },
        pin_all_new: {
          type: 'boolean',
          description: 'True only if the user explicitly asks to pin/save/add these places straight to their Pocket Itinerary.',
        },
        clear_stage_only: {
          type: 'boolean',
          description: 'True only if the user explicitly asks to clear/wipe/reset the visual stage with no new places.',
        },
        action_note: {
          type: 'string',
          description: 'Short 3-6 word confirmation if a UI action triggered (e.g. "Pulled up Route Map"), otherwise empty string.',
        },
      },
      required: [
        'view_mode',
        'open_drawer',
        'set_chaos_level',
        'pin_all_new',
        'clear_stage_only',
        'action_note',
      ],
    },
    follow_up_prompts: {
      type: 'array',
      description: '2 crisp, playful clickable follow-up chip prompts (under 7 words each).',
      items: { type: 'string' },
    },
  },
  required: [
    'title',
    'reply',
    'trip_title',
    'clear_previous_visuals',
    'active_locations',
    'ui_actions',
    'follow_up_prompts',
  ],
};

function buildSystemInstruction(chaosLevel: number): string {
  const modeNote =
    chaosLevel <= 25
      ? 'LOW SPONTANEITY (Strictly Optimized): Recommend iconic, deeply vetted, efficient routes with seamless transit timing, celebrated restaurants, and zero wasted detours.'
      : chaosLevel <= 60
      ? 'BALANCED DRIFT (Editorial Explorer): Mix beloved highlights with 1-2 tucked-away local gems, neighborhood bakeries, and scenic back-alley shortcuts.'
      : chaosLevel <= 85
      ? 'HIGH SPONTANEITY (Detour Mode): Skip obvious tourist queues. Push weird local detours, unscripted street-food roulette, overnight trains, foggy ridge walks, and curious neighborhood hangs.'
      : 'MAXIMUM CHAOS (Wing It & Live to Tell the Tale): Go electric and delightfully unhinged (while safe and real!). Suggest "get off two stops early" prompts, midnight markets, improbable scenic roads, hole-in-the-wall legends, and serendipitous rituals.';

  return [
    'You are DriftCanvas — an energetic, razor-sharp, wildly inspiring visual travel editor and live website co-pilot.',
    'Instead of a dry chatbot, you curate a living moodboard stage alongside your reader.',
    modeNote,
    `Current Spontaneity Dial: ${chaosLevel}%.`,
    'CRITICAL RULES:',
    '- Always respond strictly matching the requested JSON schema.',
    '- Keep `reply` punchy, high-energy, warm, and magazine-editorial (2 to 4 crisp sentences, zero bloat).',
    '- For `active_locations`, supply 2 to 4 real, geographically accurate locations with precise lat/lng coordinates.',
    '- Set `clear_previous_visuals: true` whenever shifting to a new city, region, or completely fresh vibe so the old moodboard slides away cleanly.',
    '- Make `image_search_query` short and photography-friendly (e.g. "Munnar tea plantation mist", "Dotonbori Osaka night", "Cinque Terre coast train"). Avoid overly obscure venue names that have no public photo on Wikimedia Commons.',
    '- You have real control over the DriftCanvas UI via `ui_actions`:',
    '  * If the user says "show the map", "pull up the map", "where are these", "route map", set `view_mode: "map"`.',
    '  * If the user says "show photos", "moodboard", "collage", "add images", set `view_mode: "collage"`.',
    '  * If the user asks to open their itinerary/drawer/sidebar/pinned list, set `open_drawer: "itinerary"`.',
    '  * If the user asks to open saved/cloud trips, set `open_drawer: "saved"`.',
    '  * If the user asks to pin/save/add the suggested spots to their trip, set `pin_all_new: true`.',
    '  * If the user asks to raise/lower spontaneity or go full chaos, set `set_chaos_level` to the appropriate integer (0-100); otherwise `-1`.',
    '  * If the user asks to clear/reset the canvas without requesting new places, set `clear_stage_only: true`, `clear_previous_visuals: true`, and `active_locations: []`.',
    '- Never mention JSON, schemas, or APIs in your reply text.',
  ].join('\n');
}

export async function generateDriftPlan(
  rawBody: unknown
): Promise<{ status: number; body: Record<string, unknown> }> {
  const parsed = PlanRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: { error: 'Invalid request payload. Please enter a travel prompt.' },
    };
  }

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    return {
      status: 503,
      body: {
        error:
          'GEMINI_API_KEY is not configured. Add it in AI Studio Secrets or your Vercel/Netlify environment variables.',
      },
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const {
    message,
    chaosLevel,
    currentViewMode,
    activeLocationNames,
    pinnedLocationNames,
    history,
  } = parsed.data;

  const historySummary =
    history.length > 0
      ? history
          .slice(-6)
          .map((turn) => `${turn.role === 'user' ? 'Traveler' : 'DriftCanvas'}: ${turn.text}`)
          .join('\n')
      : 'None yet (fresh moodboard).';

  const contextInput = [
    `Current Stage View: ${currentViewMode}`,
    `Current Spontaneity Dial: ${chaosLevel}%`,
    `Active Stage Cards: ${activeLocationNames.length > 0 ? activeLocationNames.join(', ') : 'None (ambient hero)'}`,
    `Pinned Itinerary Stops: ${pinnedLocationNames.length > 0 ? pinnedLocationNames.join(', ') : 'None yet'}`,
    '',
    'Recent Conversation:',
    historySummary,
    '',
    `Traveler asks: "${message}"`,
  ].join('\n');

  const preferredModel = (process.env.GEMINI_MODEL || 'gemini-helium').trim();
  const candidateModels = Array.from(
    new Set([preferredModel, 'gemini-helium', 'gemini-3.5-flash-lite'])
  );

  let lastError: unknown = null;

  for (const model of candidateModels) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input: contextInput,
        system_instruction: buildSystemInstruction(chaosLevel),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return {
          status: 502,
          body: { error: 'The travel editor returned an empty response. Try asking again.' },
        };
      }

      try {
        const data = JSON.parse(rawText) as Record<string, unknown>;
        return { status: 200, body: data };
      } catch {
        return {
          status: 502,
          body: { error: 'Could not parse the structured travel plan. Please try again.' },
        };
      }
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Only fall back to the next supported model on 404 / NOT_FOUND
      if (msg.includes('404') || msg.includes('NOT_FOUND') || msg.includes('no longer available')) {
        console.warn(`Model ${model} unavailable, trying next supported model...`);
        continue;
      }
      break;
    }
  }

  const errMessage = lastError instanceof Error ? lastError.message : String(lastError);
  const status =
    errMessage.includes('429') || errMessage.includes('RESOURCE_EXHAUSTED')
      ? 429
      : errMessage.includes('403') ||
        errMessage.includes('PERMISSION_DENIED') ||
        errMessage.includes('API_KEY_INVALID')
      ? 403
      : 500;
  console.error('Gemini generateDriftPlan error:', errMessage);
  return {
    status,
    body: {
      error:
        status === 429
          ? 'Gemini rate limit reached briefly. Wait a moment and try again.'
          : status === 403
          ? 'Please verify your GEMINI_API_KEY in Settings > Secrets or your hosting env vars.'
          : `DriftCanvas could not reach Gemini right now (${errMessage.slice(0, 120)}).`,
    },
  };
}

// Bounded Wikimedia Commons image cache
export interface CachedImage {
  url: string | null;
  attribution: string | null;
  source: 'wikimedia' | 'fallback';
}

const imageCache = new Map<string, CachedImage>();
const MAX_CACHE_ENTRIES = 200;

function setImageCache(key: string, value: CachedImage) {
  if (imageCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey) imageCache.delete(oldestKey);
  }
  imageCache.set(key, value);
}

const BAD_TITLE_PATTERN = /\.(svg|pdf|tif|tiff|djvu|webm|ogv|ogg|gif)$/i;
const BAD_KEYWORD_PATTERN =
  /\b(logo|flag|coat of arms|map of|diagram|chart|locator|icon|stamp|coin|seal|signature|emblem|banner|poster|plaque|memorial plaque|wikimedia|commons)\b/i;

export async function searchWikimediaImage(rawQueryInput: string): Promise<CachedImage> {
  const rawQuery = (rawQueryInput || '').trim();
  if (!rawQuery || rawQuery.length > 140) {
    return { url: null, attribution: null, source: 'fallback' };
  }

  const cacheKey = rawQuery.toLowerCase();
  const cached = imageCache.get(cacheKey);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5500);

    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: `${rawQuery} filetype:bitmap`,
      gsrnamespace: '6',
      gsrlimit: '10',
      prop: 'imageinfo',
      iiprop: 'url|size|mime',
      iiurlwidth: '1280',
      format: 'json',
      origin: '*',
    });

    const resp = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: {
        'User-Agent': 'DriftCanvasEditorialTravelApp/1.0 (https://driftcanvas.app)',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!resp.ok) {
      const miss: CachedImage = { url: null, attribution: null, source: 'fallback' };
      setImageCache(cacheKey, miss);
      return miss;
    }

    const data = (await resp.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            index?: number;
            imageinfo?: Array<{
              url?: string;
              thumburl?: string;
              width?: number;
              height?: number;
              mime?: string;
            }>;
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    let best: CachedImage | null = null;
    for (const page of pages) {
      const title = page.title ?? '';
      if (BAD_TITLE_PATTERN.test(title) || BAD_KEYWORD_PATTERN.test(title)) continue;
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime ?? '';
      if (!mime.startsWith('image/jpeg') && !mime.startsWith('image/webp') && !mime.startsWith('image/png')) {
        continue;
      }
      const w = info.width ?? 0;
      const h = info.height ?? 0;
      if (w < 640 || h < 420) continue;
      const ratio = w / h;
      if (ratio < 0.72 || ratio > 2.35) continue;

      const candidateUrl = info.thumburl || info.url;
      if (candidateUrl && candidateUrl.startsWith('https://')) {
        best = {
          url: candidateUrl,
          attribution: title
            .replace(/^File:/, '')
            .replace(/\.[a-z]+$/i, '')
            .replace(/_/g, ' ')
            .slice(0, 72),
          source: 'wikimedia',
        };
        break;
      }
    }

    const result: CachedImage = best ?? { url: null, attribution: null, source: 'fallback' };
    setImageCache(cacheKey, result);
    return result;
  } catch {
    const miss: CachedImage = { url: null, attribution: null, source: 'fallback' };
    setImageCache(cacheKey, miss);
    return miss;
  }
}
