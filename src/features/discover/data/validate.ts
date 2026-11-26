/**
 * **Checks the Discover JSON** before the app uses it.
 *
 * Every mistake becomes a readable message (shown on the Discover screen while
 * `DISCOVER_CONFIG.showDataProblems` is on). A record with a serious mistake
 * (missing id, unknown category, bad date, bad position…) is left out; small
 * ones (an unknown tag, a missing picture) are only reported.
 *
 * @module features/discover/data/validate
 * @category Feature: Discover
 */
import { LOCAL_IMAGES } from './images';
import type { DataProblem, DiscoverJson, JsonCategory, JsonEvent, JsonPlace, JsonPost, JsonTag, JsonText } from './types';

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const HOURS_PATTERN = /^\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\s*(,\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\s*)*$/;

/** Checks `json` and returns only the usable records, plus the problems found. */
export function validateDiscoverJson(json: unknown): { clean: DiscoverJson; problems: DataProblem[] } {
  const problems: DataProblem[] = [];
  const report = (where: string, message: string) => problems.push({ where, message });
  const root = (json ?? {}) as Partial<DiscoverJson>;

  const listOf = <T,>(key: keyof DiscoverJson): T[] => {
    const value = root[key];
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
      report(String(key), 'must be a list [ … ]');
      return [];
    }
    return value as T[];
  };

  // ---- Categories ------------------------------------------------------------
  const categories = uniqueById(listOf<JsonCategory>('categories'), 'categories', report).filter((category, index) => {
    const where = label('categories', index, category.id);
    if (!isText(category.name)) return fail(report, where, 'needs "name" ({ "sr": …, "en": … } or text)');
    if (category.color && !/^#[0-9a-fA-F]{6}$/.test(category.color)) report(where, `"color" should look like "#7C3AED" (is "${category.color}")`);
    return true;
  });
  const categoryIds = new Set(categories.map((category) => category.id));
  const mainIds = new Set(categories.filter((category) => !category.parent_id).map((category) => category.id));
  const cleanCategories = categories.filter((category, index) => {
    if (category.parent_id && !mainIds.has(category.parent_id)) {
      return fail(report, label('categories', index, category.id), `"parent_id" "${category.parent_id}" is not a main category`);
    }
    return true;
  });
  const subParent = new Map(cleanCategories.filter((category) => category.parent_id).map((category) => [category.id, category.parent_id as string]));

  // ---- Tags ------------------------------------------------------------------
  const tags = uniqueById(listOf<JsonTag>('tags'), 'tags', report).filter((tag, index) =>
    isText(tag.name) ? true : fail(report, label('tags', index, tag.id), 'needs "name"'),
  );
  const tagIds = new Set(tags.map((tag) => tag.id));

  /** Category + subcategory + tags of a place or event (reports problems, returns false if unusable). */
  function checkClassification(where: string, record: { category_id?: string | null; subcategory_id?: string | null; tag_ids?: string[] }, required: boolean): boolean {
    if (record.category_id == null) {
      if (required) return fail(report, where, 'needs "category_id"');
    } else if (!mainIds.has(record.category_id)) {
      return fail(report, where, categoryIds.has(record.category_id) ? `"category_id" "${record.category_id}" is a subcategory — put it in "subcategory_id"` : `unknown "category_id" "${record.category_id}"`);
    }
    if (record.subcategory_id) {
      const parent = subParent.get(record.subcategory_id);
      if (!parent) report(where, `unknown "subcategory_id" "${record.subcategory_id}" (ignored)`);
      else if (record.category_id && parent !== record.category_id) report(where, `"subcategory_id" "${record.subcategory_id}" belongs to "${parent}", not "${record.category_id}"`);
    }
    if (record.tag_ids !== undefined && !Array.isArray(record.tag_ids)) return fail(report, where, '"tag_ids" must be a list');
    for (const tagId of record.tag_ids ?? []) if (!tagIds.has(tagId)) report(where, `unknown tag "${tagId}" — add it to "tags"`);
    return true;
  }

  // ---- Places ----------------------------------------------------------------
  const places = uniqueById(listOf<JsonPlace>('places'), 'places', report).filter((place, index) => {
    const where = label('places', index, place.id);
    if (!place.name) return fail(report, where, 'needs "name"');
    if (!place.address) report(where, 'has no "address"');
    if (!isLatitude(place.latitude) || !isLongitude(place.longitude)) return fail(report, where, '"latitude"/"longitude" must be numbers (e.g. 44.8049, 20.4742)');
    if (!checkClassification(where, place, true)) return false;
    checkImage(where, 'thumbnail', place.thumbnail, report);
    checkImage(where, 'cover', place.cover, report);
    for (const [day, value] of Object.entries(place.opening_hours ?? {})) {
      if (!WEEKDAYS.includes(day)) report(where, `opening_hours: unknown day "${day}" (use mon, tue, wed, thu, fri, sat, sun)`);
      else if (value && !HOURS_PATTERN.test(value)) report(where, `opening_hours.${day}: "${value}" should look like "10:00-20:00" or "10:00-14:00,17:00-20:00"`);
    }
    (place.story ?? []).forEach((slide, slideIndex) => checkImage(where, `story[${slideIndex}].image`, slide.image, report));
    return true;
  });
  const placeIds = new Set(places.map((place) => place.id));

  // ---- Events ----------------------------------------------------------------
  const events = uniqueById(listOf<JsonEvent>('events'), 'events', report).filter((event, index) => {
    const where = label('events', index, event.id);
    if (!placeIds.has(event.place_id)) return fail(report, where, `unknown "place_id" "${event.place_id}"`);
    if (!isText(event.title)) return fail(report, where, 'needs "title"');
    if (!isDate(event.starts_at)) return fail(report, where, `"starts_at" must be a date like "2026-11-28T17:00:00+01:00" (is "${event.starts_at}")`);
    if (event.ends_at && !isDate(event.ends_at)) report(where, `"ends_at" is not a date (ignored)`);
    else if (event.ends_at && Date.parse(event.ends_at) < Date.parse(event.starts_at)) report(where, '"ends_at" is before "starts_at"');
    if (event.repeat && !['none', 'weekly', 'monthly'].includes(event.repeat)) report(where, `"repeat" must be "none", "weekly" or "monthly"`);
    if (event.repeat_until && !isDate(event.repeat_until)) report(where, '"repeat_until" is not a date (ignored)');
    if (!checkClassification(where, event, false)) return false;
    checkImage(where, 'image', event.image, report);
    return true;
  });

  // ---- Posts -----------------------------------------------------------------
  const posts = uniqueById(listOf<JsonPost>('posts'), 'posts', report).filter((post, index) => {
    const where = label('posts', index, post.id);
    if (!placeIds.has(post.place_id)) return fail(report, where, `unknown "place_id" "${post.place_id}"`);
    if (!isDate(post.published_at)) return fail(report, where, '"published_at" must be a date');
    checkImage(where, 'image', post.image, report);
    return true;
  });

  return {
    clean: { version: root.version ?? 1, updated_at: root.updated_at, categories: cleanCategories, tags, places, events, posts },
    problems,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Report = (where: string, message: string) => void;

/** Reports and returns false (so it can end a `.filter`). */
function fail(report: Report, where: string, message: string): false {
  report(where, `${message} — left out`);
  return false;
}

function label(list: string, index: number, id: unknown): string {
  return `${list}[${index}]${typeof id === 'string' && id ? ` "${id}"` : ''}`;
}

/** Drops records without an id or with an id used before. */
function uniqueById<T extends { id: string }>(items: T[], list: string, report: Report): T[] {
  const seen = new Set<string>();
  return items.filter((item, index) => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id) return fail(report, `${list}[${index}]`, 'needs a text "id"');
    if (seen.has(item.id)) return fail(report, label(list, index, item.id), 'the same "id" is used twice');
    seen.add(item.id);
    return true;
  });
}

function isText(value: JsonText | undefined | null): boolean {
  if (typeof value === 'string') return value.length > 0;
  return !!value && typeof value === 'object' && (typeof value.sr === 'string' || typeof value.en === 'string');
}

function isDate(value: unknown): boolean {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isLatitude(value: unknown): boolean {
  return typeof value === 'number' && value >= -90 && value <= 90;
}

function isLongitude(value: unknown): boolean {
  return typeof value === 'number' && value >= -180 && value <= 180;
}

function checkImage(where: string, field: string, value: string | null | undefined, report: Report): void {
  if (!value || value.startsWith('https://') || value.startsWith('http://')) return;
  if (!LOCAL_IMAGES[value]) report(where, `${field}: picture "${value}" is not in images.ts (use a key from there or an https:// link)`);
}
