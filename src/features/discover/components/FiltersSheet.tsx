/**
 * **Filters** (design: "2 · Filteri") — a sheet over the Discover screen.
 *
 * Top to bottom, each part depends on the one above it:
 * show (all / places / events) → main categories → their subcategories →
 * tags found in that choice (with counts) → when (events) → distance → open now.
 * Changes apply at once; the button shows how many results remain.
 *
 * @module features/discover/components/FiltersSheet
 * @category Feature: Discover
 */
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Icon, SegmentedControl, type IconName } from '@/components/ui';
import { useLanguage, useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';
import { formatDistance, type LatLng } from '@/utils/geo';

import { DISCOVER_CONFIG } from '../discoverConfig';
import { useDiscoverStore } from '../discoverStore';
import { availableSubcategories, availableTags, mainCategories } from '../logic/filter';
import { pick } from '../logic/format';
import type { WhenFilter } from '../logic/time';

export interface FiltersSheetProps {
  visible: boolean;
  onClose: () => void;
  /** How many results the current filters give (shown on the button). */
  resultCount: number;
  position: LatLng | null;
  now: number;
}

/** A small round choice ("Weekend", "#free · 9"). */
function Pill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.pill, { backgroundColor: selected ? colors.primary : colors.surfaceMuted }]}>
      <AppText variant="caption" style={{ fontSize: 13, fontWeight: selected ? '600' : '400', color: selected ? colors.onPrimary : colors.text }}>
        {label}
      </AppText>
    </Pressable>
  );
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.sectionTitle}>
      <AppText variant="headline" style={{ fontSize: 15 }}>
        {title}
      </AppText>
      {hint ? (
        <AppText variant="caption" color="textSecondary" style={{ fontSize: 12 }}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function FiltersSheet({ visible, onClose, resultCount, position, now }: FiltersSheetProps) {
  const t = useT();
  const language = useLanguage();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const data = useDiscoverStore((state) => state.data);
  const filters = useDiscoverStore((state) => state.filters);
  const setFilters = useDiscoverStore((state) => state.setFilters);
  const resetFilters = useDiscoverStore((state) => state.resetFilters);
  const toggleCategory = useDiscoverStore((state) => state.toggleCategory);
  const toggleSubcategory = useDiscoverStore((state) => state.toggleSubcategory);
  const toggleTag = useDiscoverStore((state) => state.toggleTag);
  const [allTags, setAllTags] = useState(false);

  const categories = mainCategories(data, filters, now);
  const subcategories = availableSubcategories(data, filters, now);
  const tags = availableTags(data, filters, position, now);
  const visibleTags = allTags ? tags : tags.slice(0, DISCOVER_CONFIG.visibleTags);

  const whenOptions: { value: WhenFilter; label: string }[] = [
    { value: 'any', label: t.discover.whenAny },
    { value: 'today', label: t.discover.whenToday },
    { value: 'weekend', label: t.discover.whenWeekend },
    { value: 'month', label: t.discover.whenMonth },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t.discover.close} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + spacing.md }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <View style={styles.header}>
            <AppText variant="title">{t.discover.filters}</AppText>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t.discover.close}
              hitSlop={8}
              style={[styles.close, { backgroundColor: colors.surfaceMuted }]}>
              <Icon name="close" size={20} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            {/* 1. Show */}
            <View style={styles.section}>
              <SectionTitle title={t.discover.showWhat} />
              <SegmentedControl
                value={filters.kind}
                options={[
                  { value: 'all', label: t.discover.kindAll },
                  { value: 'places', label: t.discover.kindPlaces },
                  { value: 'events', label: t.discover.kindEvents },
                ]}
                onChange={(value) => setFilters({ kind: value as typeof filters.kind })}
              />
            </View>

            {/* 2. Main categories (OR) */}
            <View style={styles.section}>
              <SectionTitle title={t.discover.mainCategory} hint={t.discover.mainCategoryHint} />
              <View style={styles.grid}>
                {categories.map((category) => {
                  const selected = filters.categoryIds.includes(category.id);
                  return (
                    <Pressable
                      key={category.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      onPress={() => toggleCategory(category.id)}
                      style={[
                        styles.categoryTile,
                        { borderColor: selected ? category.color : colors.border, backgroundColor: selected ? `${category.color}1A` : colors.surface },
                      ]}>
                      <Icon name={category.icon as IconName} size={20} color={selected ? 'text' : 'textSecondary'} />
                      <AppText variant="caption" numberOfLines={1} style={{ fontSize: 12, fontWeight: selected ? '600' : '500', color: selected ? category.color : colors.text }}>
                        {pick(category.name, language)}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 3. Subcategories of the chosen categories */}
            {subcategories.length > 0 ? (
              <View style={styles.section}>
                <SectionTitle title={t.discover.subcategory} />
                <View style={styles.wrap}>
                  {subcategories.map((category) => (
                    <Pill
                      key={category.id}
                      label={pick(category.name, language)}
                      selected={filters.subcategoryIds.includes(category.id)}
                      onPress={() => toggleSubcategory(category.id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* 4. Tags related to the choice above (AND) */}
            <View style={styles.section}>
              <SectionTitle title={t.discover.tags} hint={t.discover.tagsHint} />
              {tags.length === 0 ? (
                <AppText variant="caption" color="textSecondary">
                  {t.discover.tagsEmpty}
                </AppText>
              ) : (
                <View style={styles.wrap}>
                  {visibleTags.map(({ tag, count }) => (
                    <Pill
                      key={tag.id}
                      label={`#${pick(tag.name, language)} · ${count}`}
                      selected={filters.tagIds.includes(tag.id)}
                      onPress={() => toggleTag(tag.id)}
                    />
                  ))}
                  {tags.length > DISCOVER_CONFIG.visibleTags ? (
                    <Pressable onPress={() => setAllTags(!allTags)} accessibilityRole="button" style={styles.more}>
                      <AppText variant="caption" color="primary" style={{ fontSize: 13, fontWeight: '600' }}>
                        {allTags ? t.discover.fewerTags : t.discover.moreTags(tags.length - DISCOVER_CONFIG.visibleTags)}
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
              )}
            </View>

            {/* 5. When (events) */}
            {filters.kind !== 'places' ? (
              <View style={styles.section}>
                <SectionTitle title={t.discover.when} hint={t.discover.whenHint} />
                <View style={styles.wrap}>
                  {whenOptions.map((option) => (
                    <Pill key={option.value} label={option.label} selected={filters.when === option.value} onPress={() => setFilters({ when: option.value })} />
                  ))}
                </View>
              </View>
            ) : null}

            {/* 6. Distance */}
            <View style={styles.section}>
              <SectionTitle title={t.discover.distance} />
              <View style={styles.wrap}>
                <Pill label={t.discover.anyDistance} selected={filters.maxDistance === null} onPress={() => setFilters({ maxDistance: null })} />
                {DISCOVER_CONFIG.distanceOptions.map((meters) => (
                  <Pill
                    key={meters}
                    label={t.discover.upTo(formatDistance(meters))}
                    selected={filters.maxDistance === meters}
                    onPress={() => setFilters({ maxDistance: meters })}
                  />
                ))}
              </View>
            </View>

            {/* 7. Open now */}
            <View style={styles.switchRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="headline" style={{ fontSize: 15 }}>
                  {t.discover.openNow}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {t.discover.openNowHint}
                </AppText>
              </View>
              <Switch
                value={filters.openNow}
                onValueChange={(openNow) => setFilters({ openNow })}
                trackColor={{ true: colors.primary, false: colors.border }}
                thumbColor="#FFFFFF"
              />
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <View>
              <Button title={t.discover.reset} variant="secondary" onPress={resetFilters} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title={t.discover.show(resultCount)} onPress={onClose} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)' },
  sheet: { maxHeight: '90%', borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  handle: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.screen, paddingTop: spacing.md },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.screen, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.xl },
  section: { gap: spacing.sm },
  sectionTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  categoryTile: { width: '31.5%', height: 60, borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 },
  more: { paddingHorizontal: 4, paddingVertical: 7 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  footer: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.screen, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
