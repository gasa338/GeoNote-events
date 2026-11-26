/**
 * **Shapes of the Discover data.**
 *
 * Two sets of types:
 * - `Json…` — exactly what `discover.json` (and later the Django API) contains,
 *   with snake_case names like a Django serializer outputs.
 * - The others (`Category`, `Place`, `DiscoverEvent`, `Post`, …) — what the
 *   screens use (camelCase, images resolved, dates parsed).
 *
 * `source.ts` turns the first into the second. Field-by-field description: `data/README.md`.
 *
 * @module features/discover/data/types
 * @category Feature: Discover
 */
import type { ImageSourcePropType } from 'react-native';

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

/** A text in both languages, or one text for both (e.g. a proper name). */
export type JsonText = string | { sr: string; en: string };

/** Ready for the API: where a record came from and whether it was sent. */
export interface SyncFields {
  /** `local` = written in the JSON / on the phone, `server` = came from the API. */
  origin: 'local' | 'server';
  /** Last change (ISO date). */
  updatedAt: string | null;
  /** `new` / `changed` = not sent to the server yet, `synced` = sent. */
  syncState: 'new' | 'changed' | 'synced';
}

/** Days used in opening hours. */
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

// ---------------------------------------------------------------------------
// The JSON file / API response
// ---------------------------------------------------------------------------

export interface JsonCategory {
  id: string;
  /** `null` = main category; otherwise the id of its main category (this is a subcategory). */
  parent_id: string | null;
  name: JsonText;
  /** Ionicons name (main categories). Map markers can only draw icons listed in scripts/generate-map-assets.js. */
  icon?: string;
  /** Hex color (main categories), e.g. "#7C3AED". */
  color?: string;
  order?: number;
}

export interface JsonTag {
  id: string;
  name: JsonText;
}

export interface JsonStorySlide {
  image: string;
  caption: JsonText;
  title: JsonText;
  text: JsonText;
}

export interface JsonHighlight {
  id: string;
  icon: string;
  label: JsonText;
}

export interface JsonSyncFields {
  origin?: 'local' | 'server';
  updated_at?: string | null;
  sync_state?: 'new' | 'changed' | 'synced';
}

export interface JsonPlace extends JsonSyncFields {
  id: string;
  name: string;
  category_id: string;
  subcategory_id?: string | null;
  tag_ids?: string[];
  address: string;
  area?: string;
  city?: string;
  latitude: number;
  longitude: number;
  description?: JsonText;
  /** Image key from `images.ts` (e.g. "demo/mala-polica") or a full https:// link. */
  thumbnail?: string | null;
  cover?: string | null;
  /** `{ "mon": "10:00-20:00", "sat": "10:00-14:00,17:00-20:00" }`; a missing day = closed; `null` = unknown. */
  opening_hours?: Partial<Record<Weekday, string>> | null;
  website?: string | null;
  phone?: string | null;
  followers?: number;
  highlights?: JsonHighlight[];
  story?: JsonStorySlide[];
}

export interface JsonEvent extends JsonSyncFields {
  id: string;
  place_id: string;
  title: JsonText;
  summary?: JsonText;
  /** ISO date with time zone, e.g. "2026-11-28T17:00:00+01:00". */
  starts_at: string;
  ends_at?: string | null;
  /** `weekly` / `monthly` = repeats from `starts_at` until `repeat_until` (or forever). */
  repeat?: 'none' | 'weekly' | 'monthly';
  repeat_until?: string | null;
  /** Missing = taken from the place. */
  category_id?: string | null;
  subcategory_id?: string | null;
  tag_ids?: string[];
  price?: JsonText | null;
  link?: string | null;
  image?: string | null;
}

export interface JsonPost {
  id: string;
  place_id: string;
  published_at: string;
  title: JsonText;
  text: JsonText;
  image?: string | null;
  likes?: number;
  is_example?: boolean;
}

/** The whole `discover.json` file. */
export interface DiscoverJson {
  version: number;
  updated_at?: string;
  categories: JsonCategory[];
  tags: JsonTag[];
  places: JsonPlace[];
  events: JsonEvent[];
  posts?: JsonPost[];
}

// ---------------------------------------------------------------------------
// What the screens use
// ---------------------------------------------------------------------------

/** A text in both languages (always both after loading). */
export interface LocalizedText {
  sr: string;
  en: string;
}

export interface Category {
  id: string;
  parentId: string | null;
  name: LocalizedText;
  icon: string;
  color: string;
  order: number;
}

export interface Tag {
  id: string;
  name: LocalizedText;
}

export interface StorySlide {
  image: ImageSourcePropType | null;
  caption: LocalizedText;
  title: LocalizedText;
  text: LocalizedText;
}

export interface Highlight {
  id: string;
  icon: string;
  label: LocalizedText;
}

export interface Place extends SyncFields {
  id: string;
  name: string;
  categoryId: string;
  subcategoryId: string | null;
  tagIds: string[];
  address: string;
  area: string;
  city: string;
  latitude: number;
  longitude: number;
  description: LocalizedText;
  thumbnail: ImageSourcePropType | null;
  cover: ImageSourcePropType | null;
  /** `null` = unknown. Each day: list of [open, close] in minutes after midnight. */
  openingHours: Partial<Record<Weekday, [number, number][]>> | null;
  website: string | null;
  phone: string | null;
  followers: number;
  highlights: Highlight[];
  story: StorySlide[];
}

export interface DiscoverEvent extends SyncFields {
  id: string;
  placeId: string;
  title: LocalizedText;
  summary: LocalizedText;
  /** First start (ms). */
  startsAt: number;
  /** Length in ms (0 = no end time given). */
  durationMs: number;
  repeat: 'none' | 'weekly' | 'monthly';
  /** Last day of repeating (ms), or null. */
  repeatUntil: number | null;
  categoryId: string;
  subcategoryId: string | null;
  tagIds: string[];
  price: LocalizedText | null;
  link: string | null;
  image: ImageSourcePropType | null;
}

export interface Post {
  id: string;
  placeId: string;
  publishedAt: number;
  title: LocalizedText;
  text: LocalizedText;
  image: ImageSourcePropType | null;
  likes: number;
  isExample: boolean;
}

/** Everything the Discover screens show. */
export interface DiscoverData {
  categories: Category[];
  tags: Tag[];
  places: Place[];
  events: DiscoverEvent[];
  posts: Post[];
}

/** One problem found in the JSON (shown on the Discover screen while testing). */
export interface DataProblem {
  /** Where, e.g. `places[2] "mala-polica"`. */
  where: string;
  message: string;
}
