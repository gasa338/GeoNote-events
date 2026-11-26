/**
 * **Filtering and sorting** of places and events. Plain functions — the
 * screens call them with the data, the chosen filters, the position and "now".
 *
 * Rules (from the plan):
 * 1. Show: everything / places / events.
 * 2. Categories: **any** of the chosen ones (OR). A chosen subcategory narrows
 *    its own main category.
 * 3. Tags: **all** chosen tags must be on the item (AND).
 * 4. When (events only): today · weekend · this month.
 * 5. Distance and "open now".
 * 6. Search in name/title, address, area, category and tag names.
 *
 * Offered subcategories and tags depend on what is chosen above them
 * ({@link availableSubcategories}, {@link availableTags}), so the user only
 * sees choices that lead to results.
 *
 * @module features/discover/logic/filter
 * @category Feature: Discover
 */
import type { Language } from '@/data/types';
import { distanceMeters, type LatLng } from '@/utils/geo';

import type { Category, DiscoverData, DiscoverEvent, Place, Tag } from '../data/types';

import { isOpenNow, isSoon, matchesWhen, nextOccurrence, type Occurrence, type WhenFilter } from './time';

/** Everything the user can choose. */
export interface DiscoverFilters {
  kind: 'all' | 'places' | 'events';
  /** Main categories (OR). */
  categoryIds: string[];
  /** Subcategories (each narrows its main category). */
  subcategoryIds: string[];
  /** Tags (AND). */
  tagIds: string[];
  when: WhenFilter;
  /** Meters, or null = any distance. */
  maxDistance: number | null;
  openNow: boolean;
  query: string;
}

export const EMPTY_FILTERS: DiscoverFilters = {
  kind: 'all',
  categoryIds: [],
  subcategoryIds: [],
  tagIds: [],
  when: 'any',
  maxDistance: null,
  openNow: false,
  query: '',
};

/** One row of results. */
export type DiscoverItem =
  | { kind: 'place'; id: string; place: Place; distance: number | null }
  | { kind: 'event'; id: string; event: DiscoverEvent; place: Place; occurrence: Occurrence; distance: number | null };

/** How many filters are on (for the badge on the filter button; search not counted). */
export function countActiveFilters(filters: DiscoverFilters): number {
  return (
    filters.categoryIds.length +
    filters.subcategoryIds.length +
    filters.tagIds.length +
    (filters.when !== 'any' ? 1 : 0) +
    (filters.maxDistance !== null ? 1 : 0) +
    (filters.openNow ? 1 : 0) +
    (filters.kind !== 'all' ? 1 : 0)
  );
}

/** All places and upcoming events as rows (no filters yet). */
function allItems(data: DiscoverData, position: LatLng | null, now: number): DiscoverItem[] {
  const items: DiscoverItem[] = data.places.map((place) => ({
    kind: 'place',
    id: `place:${place.id}`,
    place,
    distance: position ? distanceMeters(position, place) : null,
  }));
  for (const event of data.events) {
    const place = data.places.find((candidate) => candidate.id === event.placeId);
    const occurrence = nextOccurrence(event, now);
    if (!place || !occurrence) continue; // past events are not shown
    items.push({ kind: 'event', id: `event:${event.id}`, event, place, occurrence, distance: position ? distanceMeters(position, place) : null });
  }
  return items;
}

function classification(item: DiscoverItem): { categoryId: string; subcategoryId: string | null; tagIds: string[] } {
  return item.kind === 'place'
    ? { categoryId: item.place.categoryId, subcategoryId: item.place.subcategoryId, tagIds: item.place.tagIds }
    : { categoryId: item.event.categoryId, subcategoryId: item.event.subcategoryId, tagIds: item.event.tagIds };
}

function matchesKind(item: DiscoverItem, filters: DiscoverFilters): boolean {
  return filters.kind === 'all' || (filters.kind === 'places' ? item.kind === 'place' : item.kind === 'event');
}

function matchesCategories(item: DiscoverItem, filters: DiscoverFilters, categories: Category[]): boolean {
  const { categoryId, subcategoryId } = classification(item);
  if (filters.categoryIds.length > 0 && !filters.categoryIds.includes(categoryId)) return false;
  // Subcategories chosen inside this item's main category → the item must be one of them.
  const chosenHere = filters.subcategoryIds.filter((id) => categories.find((category) => category.id === id)?.parentId === categoryId);
  return chosenHere.length === 0 || (subcategoryId !== null && chosenHere.includes(subcategoryId));
}

function matchesTags(item: DiscoverItem, filters: DiscoverFilters): boolean {
  const { tagIds } = classification(item);
  return filters.tagIds.every((tagId) => tagIds.includes(tagId));
}

function matchesRest(item: DiscoverItem, filters: DiscoverFilters, now: number): boolean {
  if (item.kind === 'event' && !matchesWhen(item.occurrence, filters.when, now)) return false;
  if (filters.maxDistance !== null && (item.distance === null || item.distance > filters.maxDistance)) return false;
  if (filters.openNow) {
    if (item.kind === 'place' && isOpenNow(item.place, now) !== true) return false;
    if (item.kind === 'event' && !(item.occurrence.start <= now && now <= item.occurrence.end)) return false;
  }
  return true;
}

function matchesQuery(item: DiscoverItem, query: string, data: DiscoverData, language: Language): boolean {
  const search = query.trim().toLowerCase();
  if (!search) return true;
  const { categoryId, subcategoryId, tagIds } = classification(item);
  const names = [
    item.kind === 'place' ? item.place.name : `${item.event.title[language]} ${item.place.name}`,
    item.place.address,
    item.place.area,
    ...[categoryId, subcategoryId].map((id) => data.categories.find((category) => category.id === id)?.name[language] ?? ''),
    ...tagIds.map((id) => data.tags.find((tag) => tag.id === id)?.name[language] ?? ''),
  ];
  return names.join(' ').toLowerCase().includes(search);
}

/**
 * The results, sorted:
 * - events: soonest first;
 * - places: nearest first;
 * - everything: events happening soon first, then places, then later events.
 */
export function filterItems(data: DiscoverData, filters: DiscoverFilters, position: LatLng | null, now: number, language: Language): DiscoverItem[] {
  const items = allItems(data, position, now).filter(
    (item) =>
      matchesKind(item, filters) &&
      matchesCategories(item, filters, data.categories) &&
      matchesTags(item, filters) &&
      matchesRest(item, filters, now) &&
      matchesQuery(item, filters.query, data, language),
  );

  const rank = (item: DiscoverItem) => {
    if (item.kind === 'event') return isSoon(item.occurrence, now) ? 0 : 2;
    return 1;
  };
  return items.sort((a, b) => {
    if (filters.kind === 'all' && rank(a) !== rank(b)) return rank(a) - rank(b);
    if (a.kind === 'event' && b.kind === 'event') return a.occurrence.start - b.occurrence.start;
    return (a.distance ?? 0) - (b.distance ?? 0);
  });
}

/** Events happening soon that match the filters (for the "Don't miss" strip). */
export function soonEvents(items: DiscoverItem[], now: number): Extract<DiscoverItem, { kind: 'event' }>[] {
  return items.filter((item): item is Extract<DiscoverItem, { kind: 'event' }> => item.kind === 'event' && isSoon(item.occurrence, now));
}

/** Main categories that have at least one item (of the chosen kind). */
export function mainCategories(data: DiscoverData, filters: DiscoverFilters, now: number): Category[] {
  const items = allItems(data, null, now).filter((item) => matchesKind(item, filters));
  return data.categories.filter((category) => category.parentId === null && items.some((item) => classification(item).categoryId === category.id));
}

/** Subcategories of the chosen main categories that have items. */
export function availableSubcategories(data: DiscoverData, filters: DiscoverFilters, now: number): Category[] {
  if (filters.categoryIds.length === 0) return [];
  const items = allItems(data, null, now).filter((item) => matchesKind(item, filters));
  return data.categories.filter(
    (category) =>
      category.parentId !== null &&
      filters.categoryIds.includes(category.parentId) &&
      items.some((item) => classification(item).subcategoryId === category.id),
  );
}

/**
 * Tags that appear on items matching the chosen kind, categories and
 * subcategories — so only related tags are offered — with how many items
 * would remain if the tag were added. Most used first; chosen tags always included.
 */
export function availableTags(
  data: DiscoverData,
  filters: DiscoverFilters,
  position: LatLng | null,
  now: number,
): { tag: Tag; count: number }[] {
  const base = allItems(data, position, now).filter(
    (item) => matchesKind(item, filters) && matchesCategories(item, filters, data.categories) && matchesRest(item, filters, now),
  );
  const withChosen = base.filter((item) => matchesTags(item, filters));
  return data.tags
    .map((tag) => ({
      tag,
      count: filters.tagIds.includes(tag.id) ? withChosen.length : withChosen.filter((item) => classification(item).tagIds.includes(tag.id)).length,
    }))
    .filter(({ tag, count }) => count > 0 || filters.tagIds.includes(tag.id))
    .sort((a, b) => b.count - a.count);
}

/** Keeps only subcategories whose main category is still chosen (after un-choosing a category). */
export function cleanSubcategories(filters: DiscoverFilters, categories: Category[]): string[] {
  return filters.subcategoryIds.filter((id) => {
    const parent = categories.find((category) => category.id === id)?.parentId;
    return parent !== null && parent !== undefined && filters.categoryIds.includes(parent);
  });
}
