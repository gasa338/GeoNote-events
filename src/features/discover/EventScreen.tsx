/**
 * **Event** — one event from `discover.json`: picture, title, "Now / Today /
 * Soon", the next date and time (repeating events show the next one), the
 * place, description, tags, price, link, and "Remind me when I'm near"
 * (creates a normal zone around the place).
 *
 * Route: `src/app/(tabs)/places/event/[id].tsx`.
 *
 * @module features/discover/EventScreen
 * @category Feature: Discover
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { SheetScreen } from '@/components/SheetScreen';
import { AppText, Button, Icon, IconTile } from '@/components/ui';
import { usePosition } from '@/hooks/usePosition';
import { useLanguage, useT } from '@/i18n/useT';
import { spacing, useTheme } from '@/theme';
import { distanceMeters, formatDistance } from '@/utils/geo';

import { EventBadgePill } from './components/ResultRows';
import { useDiscoverData } from './discoverStore';
import { categoryLine, categoryLook, eventWhen, pick, tagNames } from './logic/format';
import { eventBadge, nextOccurrence } from './logic/time';
import { useNow } from './logic/useNow';

export default function EventScreen() {
  const t = useT();
  const language = useLanguage();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useDiscoverData();
  const position = usePosition();
  const now = useNow();

  const event = data.events.find((candidate) => candidate.id === id);
  const place = event ? data.places.find((candidate) => candidate.id === event.placeId) : undefined;
  const occurrence = event ? nextOccurrence(event, now) : null;

  if (!event || !place || !occurrence) {
    return (
      <SheetScreen backLabel={t.discover.eventsTitle}>
        <AppText color="textSecondary">{t.discover.missingEvent}</AppText>
      </SheetScreen>
    );
  }

  const look = categoryLook(data, place.categoryId);
  const distance = position ? distanceMeters(position, place) : null;

  function remindMe() {
    if (!event || !place) return;
    router.push({
      pathname: '/edit-zone/[id]',
      params: { id: 'new', name: `${pick(event.title, language)} · ${place.name}`, lat: String(place.latitude), lng: String(place.longitude) },
    });
  }

  return (
    <SheetScreen backLabel={t.common.back} cover={event.image ?? undefined} mapHeight={230} headerRight={null}>
      <View style={{ gap: spacing.sm }}>
        <View style={styles.inline}>
          <EventBadgePill badge={eventBadge(occurrence, now)} />
          <AppText variant="caption" color="textSecondary">
            {categoryLine(data, event.categoryId, event.subcategoryId, language)}
          </AppText>
        </View>
        <AppText variant="display">{pick(event.title, language)}</AppText>
        <View style={styles.inline}>
          <Icon name="calendar-outline" size={16} color="primary" />
          <AppText variant="body" style={{ fontWeight: '600', flex: 1 }}>
            {eventWhen(event, occurrence, t, language)}
          </AppText>
        </View>
        {event.price ? (
          <View style={styles.inline}>
            <Icon name="pricetag-outline" size={16} color="textSecondary" />
            <AppText variant="body" color="textSecondary">
              {pick(event.price, language)}
            </AppText>
          </View>
        ) : null}
      </View>

      {/* The place */}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/places/[id]', params: { id: place.id } })}
        style={({ pressed }) => [styles.placeCard, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}>
        <IconTile name={look.icon} color={look.color} size={44} />
        <View style={{ flex: 1 }}>
          <AppText variant="headline">{place.name}</AppText>
          <AppText variant="caption" color="textSecondary">
            {[place.address, distance !== null ? formatDistance(distance) : null].filter(Boolean).join(' · ')}
          </AppText>
        </View>
        <AppText variant="caption" color="primary" style={{ fontWeight: '600' }}>
          {t.discover.viewPlace}
        </AppText>
      </Pressable>

      {pick(event.summary, language) ? <AppText variant="body">{pick(event.summary, language)}</AppText> : null}

      {event.tagIds.length > 0 ? (
        <View style={styles.tags}>
          {tagNames(data, event.tagIds, language).map((name) => (
            <View key={name} style={[styles.tag, { backgroundColor: colors.surfaceMuted }]}>
              <AppText variant="caption" color="textSecondary" style={{ fontSize: 12 }}>
                {name}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: spacing.sm }}>
        <Button title={t.discover.remindMe} icon="notifications-outline" onPress={remindMe} />
        {event.link ? <Button title={t.discover.moreInfo} icon="open-outline" variant="soft" onPress={() => void Linking.openURL(event.link as string)} /> : null}
      </View>
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  placeCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth * 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
});
