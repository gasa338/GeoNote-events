/**
 * **Where the Discover data comes from** — the only file that knows.
 *
 * Today: `discover.json` inside the app (or `DISCOVER_CONFIG.remoteUrl`, if set).
 * Next phase: the Django API returns the same JSON — set `remoteUrl` to the
 * API address (or change {@link fetchDiscoverJson}) and nothing else changes.
 *
 * Steps: read the JSON → check it (`validate.ts`) → turn it into the shapes the
 * screens use (`types.ts`). Broken records are skipped and reported, so one
 * typo in the JSON never breaks the whole screen.
 *
 * @module features/discover/data/source
 * @category Feature: Discover
 */
import { DISCOVER_CONFIG } from '../discoverConfig';

import bundledJson from './discover.json';
import { resolveImage } from './images';
import type {
  Category,
  DataProblem,
  DiscoverData,
  DiscoverEvent,
  DiscoverJson,
  JsonPlace,
  JsonSyncFields,
  JsonText,
  LocalizedText,
  Place,
  Post,
  SyncFields,
  Weekday,
} from './types';
import { validateDiscoverJson } from './validate';

/** Result of loading. */
export interface LoadResult {
  data: DiscoverData;
  problems: DataProblem[];
  /** `file` = discover.json in the app, `remote` = from `remoteUrl`. */
  loadedFrom: 'file' | 'remote';
}

/** Reads the raw JSON: from `remoteUrl` if set (falls back to the file), else the file. */
export async function fetchDiscoverJson(): Promise<{ json: unknown; loadedFrom: 'file' | 'remote'; problems: DataProblem[] }> {
  if (DISCOVER_CONFIG.remoteUrl) {
    try {
      const response = await fetch(DISCOVER_CONFIG.remoteUrl, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { json: await response.json(), loadedFrom: 'remote', problems: [] };
    } catch (error) {
      const message = `Could not load ${DISCOVER_CONFIG.remoteUrl} (${error instanceof Error ? error.message : String(error)}) — using the file in the app.`;
      return { json: bundledJson, loadedFrom: 'file', problems: [{ where: 'remoteUrl', message }] };
    }
  }
  return { json: bundledJson, loadedFrom: 'file', problems: [] };
}

/** Loads, checks and converts the Discover data. Never throws. */
export async function loadDiscoverData(): Promise<LoadResult> {
  const { json, loadedFrom, problems: fetchProblems } = await fetchDiscoverJson();
  const { clean, problems } = validateDiscoverJson(json);
  return { data: convert(clean), problems: [...fetchProblems, ...problems], loadedFrom };
}

// ---------------------------------------------------------------------------
// JSON → screen shapes
// ---------------------------------------------------------------------------

/** `"Atelje"` or `{ sr, en }` → `{ sr, en }`. */
export function toText(value: JsonText | null | undefined): LocalizedText {
  if (!value) return { sr: '', en: '' };
  if (typeof value === 'string') return { sr: value, en: value };
  return { sr: value.sr ?? value.en ?? '', en: value.en ?? value.sr ?? '' };
}

function toSync(record: JsonSyncFields): SyncFields {
  return { origin: record.origin ?? 'local', updatedAt: record.updated_at ?? null, syncState: record.sync_state ?? 'new' };
}

/** `"10:00-14:00,17:00-20:00"` → `[[600, 840], [1020, 1200]]`. */
export function parseHours(value: string): [number, number][] {
  return value
    .split(',')
    .map((range) => range.trim().split('-'))
    .filter((parts) => parts.length === 2)
    .map(([open, close]) => [toMinutes(open), toMinutes(close)] as [number, number])
    .filter(([open, close]) => !Number.isNaN(open) && !Number.isNaN(close));
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.trim().split(':').map(Number);
  return hours * 60 + (minutes || 0);
}

function convertHours(hours: JsonPlace['opening_hours']): Place['openingHours'] {
  if (!hours) return null;
  const result: Place['openingHours'] = {};
  for (const [day, value] of Object.entries(hours)) if (value) result[day as Weekday] = parseHours(value);
  return result;
}

function convert(json: DiscoverJson): DiscoverData {
  const categories: Category[] = json.categories
    .map((category) => {
      const parent = json.categories.find((other) => other.id === category.parent_id);
      return {
        id: category.id,
        parentId: category.parent_id ?? null,
        name: toText(category.name),
        // Subcategories use the icon and color of their main category unless they have their own.
        icon: category.icon ?? parent?.icon ?? 'location-outline',
        color: category.color ?? parent?.color ?? '#3370EA',
        order: category.order ?? 99,
      };
    })
    .sort((a, b) => a.order - b.order);

  const places: Place[] = json.places.map((place) => ({
    ...toSync(place),
    id: place.id,
    name: place.name,
    categoryId: place.category_id,
    subcategoryId: place.subcategory_id ?? null,
    tagIds: place.tag_ids ?? [],
    address: place.address,
    area: place.area ?? '',
    city: place.city ?? '',
    latitude: place.latitude,
    longitude: place.longitude,
    description: toText(place.description),
    thumbnail: resolveImage(place.thumbnail ?? place.cover),
    cover: resolveImage(place.cover ?? place.thumbnail),
    openingHours: convertHours(place.opening_hours),
    website: place.website ?? null,
    phone: place.phone ?? null,
    followers: place.followers ?? 0,
    highlights: (place.highlights ?? []).map((highlight) => ({ id: highlight.id, icon: highlight.icon, label: toText(highlight.label) })),
    story: (place.story ?? []).map((slide) => ({
      image: resolveImage(slide.image),
      caption: toText(slide.caption),
      title: toText(slide.title),
      text: toText(slide.text),
    })),
  }));

  const events: DiscoverEvent[] = json.events.map((event) => {
    const place = places.find((candidate) => candidate.id === event.place_id);
    const startsAt = Date.parse(event.starts_at);
    const endsAt = event.ends_at ? Date.parse(event.ends_at) : startsAt;
    return {
      ...toSync(event),
      id: event.id,
      placeId: event.place_id,
      title: toText(event.title),
      summary: toText(event.summary),
      startsAt,
      durationMs: Math.max(0, endsAt - startsAt),
      repeat: event.repeat ?? 'none',
      repeatUntil: event.repeat_until ? Date.parse(event.repeat_until) : null,
      // An event without its own category gets the place's.
      categoryId: event.category_id ?? place?.categoryId ?? '',
      subcategoryId: event.category_id ? (event.subcategory_id ?? null) : (place?.subcategoryId ?? null),
      tagIds: event.tag_ids ?? [],
      price: event.price ? toText(event.price) : null,
      link: event.link ?? null,
      image: resolveImage(event.image) ?? place?.cover ?? null,
    };
  });

  const posts: Post[] = (json.posts ?? [])
    .map((post) => ({
      id: post.id,
      placeId: post.place_id,
      publishedAt: Date.parse(post.published_at),
      title: toText(post.title),
      text: toText(post.text),
      image: resolveImage(post.image),
      likes: post.likes ?? 0,
      isExample: post.is_example ?? false,
    }))
    .sort((a, b) => b.publishedAt - a.publishedAt);

  return { categories, tags: json.tags.map((tag) => ({ id: tag.id, name: toText(tag.name) })), places, events, posts };
}
