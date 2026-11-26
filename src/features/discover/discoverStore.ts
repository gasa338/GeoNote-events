/**
 * **Discover state**: the loaded data and the chosen filters.
 *
 * - `load()` reads the data once (from `data/source.ts`); `reload()` reads it again.
 * - The filters live here, so the Discover screen and the filter sheet share them.
 *
 * @module features/discover/discoverStore
 * @category Feature: Discover
 */
import { useEffect } from 'react';
import { create } from 'zustand';

import type { DataProblem, DiscoverData, DiscoverEvent, Place } from './data/types';
import { loadDiscoverData } from './data/source';
import { cleanSubcategories, EMPTY_FILTERS, type DiscoverFilters } from './logic/filter';

const EMPTY_DATA: DiscoverData = { categories: [], tags: [], places: [], events: [], posts: [] };

export interface DiscoverState {
  data: DiscoverData;
  problems: DataProblem[];
  loadedFrom: 'file' | 'remote' | null;
  status: 'idle' | 'loading' | 'ready';
  filters: DiscoverFilters;

  /** Loads the data the first time (does nothing later). */
  load: () => Promise<void>;
  /** Loads the data again (e.g. after changing the remote JSON). */
  reload: () => Promise<void>;

  setFilters: (change: Partial<DiscoverFilters>) => void;
  resetFilters: () => void;
  toggleCategory: (id: string) => void;
  toggleSubcategory: (id: string) => void;
  toggleTag: (id: string) => void;
}

/** Adds or removes `id` from a list. */
function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export const useDiscoverStore = create<DiscoverState>((set, get) => ({
  data: EMPTY_DATA,
  problems: [],
  loadedFrom: null,
  status: 'idle',
  filters: EMPTY_FILTERS,

  load: async () => {
    if (get().status !== 'idle') return;
    await get().reload();
  },

  reload: async () => {
    set({ status: 'loading' });
    const result = await loadDiscoverData();
    if (result.problems.length > 0) console.warn(`[discover] ${result.problems.length} problem(s) in the data`, result.problems);
    set({ data: result.data, problems: result.problems, loadedFrom: result.loadedFrom, status: 'ready' });
  },

  setFilters: (change) => set({ filters: { ...get().filters, ...change } }),
  resetFilters: () => set({ filters: { ...EMPTY_FILTERS, query: get().filters.query } }),

  toggleCategory: (id) => {
    const filters = { ...get().filters, categoryIds: toggle(get().filters.categoryIds, id) };
    // Un-choosing a category also un-chooses its subcategories.
    set({ filters: { ...filters, subcategoryIds: cleanSubcategories(filters, get().data.categories) } });
  },
  toggleSubcategory: (id) => set({ filters: { ...get().filters, subcategoryIds: toggle(get().filters.subcategoryIds, id) } }),
  toggleTag: (id) => set({ filters: { ...get().filters, tagIds: toggle(get().filters.tagIds, id) } }),
}));

/** The Discover data, loading it on first use. */
export function useDiscoverData(): DiscoverData {
  const load = useDiscoverStore((state) => state.load);
  useEffect(() => {
    void load();
  }, [load]);
  return useDiscoverStore((state) => state.data);
}

/** One place by id. */
export function usePlace(id: string | undefined): Place | undefined {
  const data = useDiscoverData();
  return data.places.find((place) => place.id === id);
}

/** One event by id. */
export function useEvent(id: string | undefined): DiscoverEvent | undefined {
  const data = useDiscoverData();
  return data.events.find((event) => event.id === id);
}
