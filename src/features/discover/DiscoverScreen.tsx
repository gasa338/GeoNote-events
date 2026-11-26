/**
 * **Discover** (design: "1 · Otkrij") — places and events from `discover.json`.
 *
 * - Map on top with a marker for every place in the results (tap → place).
 * - Search, filter button (with the number of active filters).
 * - Main categories as chips; Places / Events / All with counts.
 * - Active filters as removable chips + "Reset".
 * - "Don't miss": events happening now, today, tomorrow or soon.
 * - The results list.
 *
 * Route: `src/app/(tabs)/places/index.tsx` (the "places" section, shown as "Discover").
 *
 * @module features/discover/DiscoverScreen
 * @category Feature: Discover
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MapZone, WebMapProps } from '@/components/map/WebMap';
import { SheetScreen } from '@/components/SheetScreen';
import { AppText, Chip, Divider, Icon, SegmentedControl } from '@/components/ui';
import { usePosition } from '@/hooks/usePosition';
import { useLanguage, useT } from '@/i18n/useT';
import { isInTabBar } from '@/navigation/features';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useTheme } from '@/theme';
import { formatDistance } from '@/utils/geo';

import { DataProblems } from './components/DataProblems';
import { FiltersSheet } from './components/FiltersSheet';
import { EventCard, EventRow, PlaceRow } from './components/ResultRows';
import { useDiscoverData, useDiscoverStore } from './discoverStore';
import { countActiveFilters, filterItems, mainCategories, soonEvents, type DiscoverItem } from './logic/filter';
import { categoryLook, pick } from './logic/format';
import { useNow } from './logic/useNow';

/** Where the map starts without results (Belgrade). */
const FALLBACK_CENTER = { lat: 44.8, lng: 20.47 };
const MAP_HEIGHT = 230;

/** Opens a result. */
function openItem(item: DiscoverItem) {
  if (item.kind === 'place') router.push({ pathname: '/places/[id]', params: { id: item.place.id } });
  else router.push({ pathname: '/places/event/[id]', params: { id: item.event.id } });
}

export default function DiscoverScreen() {
  const t = useT();
  const language = useLanguage();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const position = usePosition();
  const now = useNow();
  const tabBar = useAppStore((state) => state.settings.tabBar);

  const data = useDiscoverData();
  const filters = useDiscoverStore((state) => state.filters);
  const setFilters = useDiscoverStore((state) => state.setFilters);
  const resetFilters = useDiscoverStore((state) => state.resetFilters);
  const toggleCategory = useDiscoverStore((state) => state.toggleCategory);
  const toggleSubcategory = useDiscoverStore((state) => state.toggleSubcategory);
  const toggleTag = useDiscoverStore((state) => state.toggleTag);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Results for every kind (for the counts), then the chosen kind.
  const allKinds = filterItems(data, { ...filters, kind: 'all' }, position, now, language);
  const placeCount = allKinds.filter((item) => item.kind === 'place').length;
  const eventCount = allKinds.length - placeCount;
  const items = filters.kind === 'all' ? allKinds : allKinds.filter((item) => (filters.kind === 'places' ? item.kind === 'place' : item.kind === 'event'));
  const dontMiss = filters.kind === 'all' ? soonEvents(items, now) : [];
  const list = items.filter((item) => !dontMiss.some((soon) => soon.id === item.id));
  const activeCount = countActiveFilters(filters);

  // ---- Map: one marker per place in the results ----------------------------
  const placesOnMap = new Map<string, MapZone>();
  for (const item of items) {
    if (placesOnMap.has(item.place.id)) continue;
    const look = categoryLook(data, item.place.categoryId);
    placesOnMap.set(item.place.id, {
      id: item.place.id,
      lat: item.place.latitude,
      lng: item.place.longitude,
      radius: 25,
      label: item.place.name,
      icon: look.icon,
      color: look.color,
      active: true,
    });
  }
  const markers = [...placesOnMap.values()];
  const padding = { top: insets.top + 70, bottom: windowHeight - insets.top - MAP_HEIGHT + 20 };
  const points: [number, number][] = markers.map((marker) => [marker.lat, marker.lng]);
  const map: WebMapProps = {
    zones: markers,
    user: position,
    showLabels: false,
    onZonePress: (placeId) => router.push({ pathname: '/places/[id]', params: { id: placeId } }),
    view:
      points.length > 1
        ? { key: `fit-${points.map((point) => point.join()).join('|')}`, fit: points, padding }
        : points.length === 1
          ? { key: `one-${points[0].join()}`, center: { lat: points[0][0], lng: points[0][1] }, zoom: 15, padding }
          : { key: 'fallback', center: FALLBACK_CENTER, zoom: 13 },
  };

  // ---- Active filter chips (removable) ------------------------------------
  const activeChips: { key: string; label: string; remove: () => void }[] = [
    ...filters.categoryIds.map((id) => ({
      key: `c-${id}`,
      label: pick(data.categories.find((category) => category.id === id)?.name ?? { sr: id, en: id }, language),
      remove: () => toggleCategory(id),
    })),
    ...filters.subcategoryIds.map((id) => ({
      key: `s-${id}`,
      label: pick(data.categories.find((category) => category.id === id)?.name ?? { sr: id, en: id }, language),
      remove: () => toggleSubcategory(id),
    })),
    ...filters.tagIds.map((id) => ({
      key: `t-${id}`,
      label: `#${pick(data.tags.find((tag) => tag.id === id)?.name ?? { sr: id, en: id }, language)}`,
      remove: () => toggleTag(id),
    })),
  ];
  if (filters.when !== 'any') {
    const whenLabel = { today: t.discover.whenToday, weekend: t.discover.whenWeekend, month: t.discover.whenMonth }[filters.when];
    activeChips.push({ key: 'when', label: whenLabel, remove: () => setFilters({ when: 'any' }) });
  }
  if (filters.maxDistance !== null) activeChips.push({ key: 'dist', label: t.discover.upTo(formatDistance(filters.maxDistance)), remove: () => setFilters({ maxDistance: null }) });
  if (filters.openNow) activeChips.push({ key: 'open', label: t.discover.openNow, remove: () => setFilters({ openNow: false }) });

  const categories = mainCategories(data, { ...filters, kind: 'all' }, now);

  return (
    <SheetScreen backLabel={isInTabBar(tabBar, 'places') ? undefined : t.more.back} mapHeight={MAP_HEIGHT} map={map}>
      <AppText variant="display">{t.discover.title}</AppText>

      {/* Search + filters */}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={[styles.search, { backgroundColor: colors.surfaceMuted }]}>
          <Icon name="search" size={20} color="textSecondary" />
          <TextInput
            value={filters.query}
            onChangeText={(query) => setFilters({ query })}
            placeholder={t.discover.searchPlaceholder}
            placeholderTextColor={colors.textTertiary}
            returnKeyType="search"
            style={[typography.body, { flex: 1, color: colors.text, paddingVertical: spacing.md }]}
          />
          {filters.query ? (
            <Pressable onPress={() => setFilters({ query: '' })} hitSlop={8} accessibilityRole="button" accessibilityLabel={t.discover.reset}>
              <Icon name="close-circle" size={18} color="textTertiary" />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.discover.filtersButton(activeCount)}
          onPress={() => setFiltersOpen(true)}
          style={[styles.filterButton, { backgroundColor: colors.primary }]}>
          <Icon name="options-outline" size={22} color="onPrimary" />
          {activeCount > 0 ? (
            <View style={[styles.filterBadge, { backgroundColor: colors.warning, borderColor: colors.surface }]}>
              <AppText variant="caption" style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                {activeCount}
              </AppText>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Main categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {categories.map((category) => (
          <Chip
            key={category.id}
            label={pick(category.name, language)}
            selected={filters.categoryIds.includes(category.id)}
            onPress={() => toggleCategory(category.id)}
          />
        ))}
      </ScrollView>

      {/* All / Places / Events */}
      <SegmentedControl
        value={filters.kind}
        options={[
          { value: 'all', label: t.discover.kindAll },
          { value: 'places', label: t.discover.kindCount(t.discover.kindPlaces, placeCount) },
          { value: 'events', label: t.discover.kindCount(t.discover.kindEvents, eventCount) },
        ]}
        onChange={(value) => setFilters({ kind: value as typeof filters.kind })}
      />

      {/* Active filters */}
      {activeChips.length > 0 ? (
        <View style={styles.activeRow}>
          {activeChips.map((chip) => (
            <Pressable
              key={chip.key}
              onPress={chip.remove}
              accessibilityRole="button"
              style={[styles.activeChip, { backgroundColor: colors.primarySoft }]}>
              <AppText variant="caption" color="primary" style={{ fontSize: 12, fontWeight: '600' }}>
                {chip.label}
              </AppText>
              <Icon name="close" size={14} color="primary" />
            </Pressable>
          ))}
          <Pressable onPress={resetFilters} accessibilityRole="button" hitSlop={6}>
            <AppText variant="caption" color="textSecondary" style={{ fontSize: 12, fontWeight: '600' }}>
              {t.discover.reset}
            </AppText>
          </Pressable>
        </View>
      ) : null}

      <DataProblems />

      {/* Don't miss */}
      {dontMiss.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <Icon name="flash-outline" size={18} color="warning" />
            <AppText variant="headline">{t.discover.dontMiss}</AppText>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
            {dontMiss.map((item) => (
              <EventCard key={item.id} item={item} now={now} onPress={() => openItem(item)} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Results */}
      <View>
        {items.length === 0 ? (
          <View style={{ gap: spacing.xs, paddingVertical: spacing.lg }}>
            <AppText variant="headline">{data.places.length === 0 ? t.discover.empty : t.discover.noResults}</AppText>
            {data.places.length > 0 ? (
              <AppText variant="body" color="textSecondary">
                {t.discover.noResultsHint}
              </AppText>
            ) : null}
          </View>
        ) : null}
        {list.map((item, index) => (
          <View key={item.id}>
            {index > 0 ? <Divider /> : null}
            {item.kind === 'place' ? (
              <PlaceRow item={item} now={now} onPress={() => openItem(item)} />
            ) : (
              <EventRow item={item} now={now} onPress={() => openItem(item)} />
            )}
          </View>
        ))}
      </View>

      <FiltersSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} resultCount={items.length} position={position} now={now} />
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.lg, paddingHorizontal: spacing.lg },
  filterButton: { width: 52, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  filterBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  activeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  activeChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 },
});
