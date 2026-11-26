/**
 * Rows of the Discover lists: {@link PlaceRow}, {@link EventRow},
 * {@link EventCard} (the "Don't miss" strip) and {@link EventBadgePill}.
 *
 * @module features/discover/components/ResultRows
 * @category Feature: Discover
 */
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { AppText, IconTile } from '@/components/ui';
import { useLanguage, useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';
import { formatDistance } from '@/utils/geo';

import type { DiscoverItem } from '../logic/filter';
import { categoryLine, categoryLook, clockTime, eventWhen, pick, tagNames } from '../logic/format';
import { eventBadge, isOpenNow, type EventBadge } from '../logic/time';
import { useDiscoverData } from '../discoverStore';

type PlaceItem = Extract<DiscoverItem, { kind: 'place' }>;
type EventItem = Extract<DiscoverItem, { kind: 'event' }>;

/** Small "Now / Today / Tomorrow / Soon" label. */
export function EventBadgePill({ badge }: { badge: EventBadge }) {
  const t = useT();
  const { colors } = useTheme();
  if (!badge) return null;
  const strong = badge === 'now' || badge === 'today';
  return (
    <View style={[styles.badge, { backgroundColor: strong ? colors.warning : colors.warningSoft }]}>
      <AppText variant="caption" style={{ fontSize: 11, fontWeight: '700', color: strong ? '#FFFFFF' : colors.warning }}>
        {t.discover.badge[badge]}
      </AppText>
    </View>
  );
}

/** Tags as small grey labels (at most 3). */
function TagLine({ tagIds }: { tagIds: string[] }) {
  const language = useLanguage();
  const { colors } = useTheme();
  const data = useDiscoverData();
  const names = tagNames(data, tagIds, language).slice(0, 3);
  if (names.length === 0) return null;
  return (
    <View style={styles.tags}>
      {names.map((name) => (
        <View key={name} style={[styles.tag, { backgroundColor: colors.surfaceMuted }]}>
          <AppText variant="caption" color="textSecondary" style={{ fontSize: 11 }}>
            {name}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/** A place: photo (or category icon) · name · category · distance · open/closed · tags. */
export function PlaceRow({ item, now, onPress }: { item: PlaceItem; now: number; onPress: () => void }) {
  const t = useT();
  const language = useLanguage();
  const data = useDiscoverData();
  const { place, distance } = item;
  const look = categoryLook(data, place.categoryId);
  const open = isOpenNow(place, now);

  const details = [categoryLine(data, place.categoryId, place.subcategoryId, language)];
  if (distance !== null) details.push(formatDistance(distance));

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={place.name} onPress={onPress} style={({ pressed }) => [styles.row, { opacity: pressed ? 0.8 : 1 }]}>
      {place.thumbnail ? (
        <Image source={place.thumbnail} style={styles.thumb} resizeMode="cover" />
      ) : (
        <IconTile name={look.icon} color={look.color} size={64} />
      )}
      <View style={styles.text}>
        <AppText variant="headline" numberOfLines={1}>
          {place.name}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {details.join(' · ')}
          {open !== null ? (
            <AppText variant="caption" color={open ? 'success' : 'textTertiary'}>
              {' · '}
              {open ? t.discover.open : t.discover.closed}
            </AppText>
          ) : null}
        </AppText>
        <TagLine tagIds={place.tagIds} />
      </View>
    </Pressable>
  );
}

/** Date tile: "SUB / 29" in the category color. */
function DateTile({ time, color }: { time: number; color: string }) {
  const t = useT();
  const date = new Date(time);
  return (
    <View style={[styles.dateTile, { backgroundColor: `${color}1F` }]}>
      <AppText variant="caption" style={{ fontSize: 11, fontWeight: '700', color, textTransform: 'uppercase' }}>
        {t.discover.weekdays[date.getDay()]}
      </AppText>
      <AppText variant="title" style={{ fontSize: 22, lineHeight: 26, color }}>
        {date.getDate()}
      </AppText>
    </View>
  );
}

/** An event: date tile · title · time and place · distance · tags · badge. */
export function EventRow({ item, now, onPress }: { item: EventItem; now: number; onPress: () => void }) {
  const t = useT();
  const language = useLanguage();
  const data = useDiscoverData();
  const { event, place, occurrence, distance } = item;
  const look = categoryLook(data, event.categoryId);
  const details = [`${t.discover.event} · ${clockTime(occurrence.start)}`, place.name];
  if (distance !== null) details.push(formatDistance(distance));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pick(event.title, language)}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.8 : 1 }]}>
      <DateTile time={occurrence.start} color={look.color} />
      <View style={styles.text}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <AppText variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
            {pick(event.title, language)}
          </AppText>
          <EventBadgePill badge={eventBadge(occurrence, now)} />
        </View>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {details.join(' · ')}
        </AppText>
        <TagLine tagIds={event.tagIds} />
      </View>
    </Pressable>
  );
}

/** A wide card for the "Don't miss" strip. */
export function EventCard({ item, now, onPress }: { item: EventItem; now: number; onPress: () => void }) {
  const t = useT();
  const language = useLanguage();
  const { colors } = useTheme();
  const { event, place, occurrence } = item;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pick(event.title, language)}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1 }]}>
      {event.image ? <Image source={event.image} style={styles.cardImage} resizeMode="cover" /> : null}
      <View style={{ position: 'absolute', top: spacing.sm, left: spacing.sm }}>
        <EventBadgePill badge={eventBadge(occurrence, now)} />
      </View>
      <View style={{ padding: spacing.md, gap: 2 }}>
        <AppText variant="headline" numberOfLines={1}>
          {pick(event.title, language)}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {eventWhen(event, occurrence, t, language)}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {place.name}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  text: { flex: 1, minWidth: 0, gap: 3 },
  thumb: { width: 64, height: 64, borderRadius: radius.md },
  dateTile: { width: 64, height: 64, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  tag: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  card: { width: 240, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth * 2, overflow: 'hidden' },
  cardImage: { width: '100%', height: 110 },
});
